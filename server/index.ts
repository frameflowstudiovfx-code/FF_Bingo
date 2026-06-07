import express from 'express'
import { createServer } from 'http'
import { Server } from 'socket.io'
import { networkInterfaces } from 'os'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import QRCode from 'qrcode'
import { GameSession } from './game.js'
import type {
  JoinPayload, AssignJuryPayload, SetTimerPayload,
  SubmitBoardPayload, SubmitPickPayload, RevealCardPayload,
  JudgePayload, JuryVotePayload
} from './types.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const DIST_CLIENT = join(__dirname, '..', 'dist')

const app = express()
const httpServer = createServer(app)
const io = new Server(httpServer, {
  cors: { origin: '*' }
})

// Serve Vite build in production
app.use(express.static(DIST_CLIENT))
app.get(/^\/(?!socket\.io).*/, (_req, res) => {
  res.sendFile(join(DIST_CLIENT, 'index.html'))
})

const sessions = new Map<string, GameSession>()
const socketToSession = new Map<string, string>()

function getLocalIP(): string {
  const nets = networkInterfaces()
  // Prefer 192.168.x.x or 10.x.x.x (LAN) over VPN/Tailscale addresses
  const candidates: string[] = []
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] ?? []) {
      if (net.family === 'IPv4' && !net.internal) candidates.push(net.address)
    }
  }
  return candidates.find(ip => ip.startsWith('192.168.') || ip.startsWith('10.'))
    ?? candidates[0]
    ?? 'localhost'
}

function generateCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 5; i++) code += chars[Math.floor(Math.random() * chars.length)]
  // Ensure uniqueness
  if (sessions.has(code)) return generateCode()
  return code
}

io.on('connection', (socket) => {

  // ── CREATE SESSION (Host) ────────────────────────────────────────────────
  socket.on('create_session', async () => {
    const code = generateCode()
    const session = new GameSession(code, socket.id)

    session.onTimerTick = (remaining) => {
      io.to(code).emit('timer_tick', { remaining })
    }
    session.onTimerEnd = () => {
      io.to(code).emit('timer_tick', { remaining: 0 })
    }

    sessions.set(code, session)
    socketToSession.set(socket.id, code)
    socket.join(code)

    const ip = getLocalIP()
    const url = PUBLIC_URL ?? `http://${ip}:5173`
    const qrData = await QRCode.toDataURL(url)

    socket.emit('session_created', { code, qrUrl: qrData, joinUrl: url })
  })

  // ── JOIN SESSION (Player / Jury) ─────────────────────────────────────────
  socket.on('join_session', ({ code, name }: JoinPayload) => {
    const session = sessions.get(code)
    if (!session) { socket.emit('error', { message: 'Session not found' }); return }
    if (session.phase !== 'LOBBY') { socket.emit('error', { message: 'Game already started' }); return }

    const player = session.addPlayer(socket.id, name)
    socketToSession.set(socket.id, code)
    socket.join(code)

    socket.emit('joined', { player, sessionCode: code })
    io.to(code).emit('player_joined', { player })
  })

  // ── ASSIGN / REMOVE JURY ────────────────────────────────────────────────
  socket.on('assign_jury', ({ playerId }: AssignJuryPayload) => {
    const session = getSessionForHost(socket.id)
    if (!session) return
    const ok = session.assignJury(playerId)
    if (ok) {
      const player = session.players.find(p => p.socketId === playerId)
      io.to(session.code).emit('role_changed', { playerId, role: 'jury', playerName: player?.name })
    }
  })

  socket.on('remove_jury', ({ playerId }: AssignJuryPayload) => {
    const session = getSessionForHost(socket.id)
    if (!session) return
    session.removeJury(playerId)
    const player = session.players.find(p => p.socketId === playerId)
    io.to(session.code).emit('role_changed', { playerId, role: 'player', playerName: player?.name })
  })

  // ── SET TIMER ───────────────────────────────────────────────────────────
  socket.on('set_timer', ({ duration }: SetTimerPayload) => {
    const session = getSessionForHost(socket.id)
    if (!session) return
    session.setTimer(duration)
    io.to(session.code).emit('timer_set', { duration: session.setupTimer.duration })
  })

  // ── START GAME ──────────────────────────────────────────────────────────
  socket.on('start_game', () => {
    const session = getSessionForHost(socket.id)
    if (!session || session.phase !== 'LOBBY') return
    session.startGame()
    io.to(session.code).emit('game_started', {
      hostBoard: session.host.numberBoard,
      setupTimer: session.setupTimer,
    })
  })

  // ── SUBMIT BOARD (Player) ────────────────────────────────────────────────
  socket.on('submit_board', ({ characters }: SubmitBoardPayload) => {
    const session = getSessionForSocket(socket.id)
    if (!session || session.phase !== 'SETUP') return
    const ok = session.submitBoard(socket.id, characters)
    if (ok) {
      const player = session.players.find(p => p.socketId === socket.id)
      io.to(session.code).emit('board_submitted', { playerId: socket.id, playerName: player?.name })
    } else {
      socket.emit('error', { message: 'Invalid board — check for empty or duplicate names' })
    }
  })

  // ── START SPIN (Host) ────────────────────────────────────────────────────
  socket.on('start_spin', () => {
    const session = getSessionForHost(socket.id)
    if (!session) return
    session.startSpin()
    io.to(session.code).emit('phase_changed', { phase: 'SPIN' })
  })

  // ── SPIN ─────────────────────────────────────────────────────────────────
  socket.on('spin', () => {
    const session = getSessionForHost(socket.id)
    if (!session || session.phase !== 'SPIN') return
    const clue = session.spin()
    if (!clue) {
      socket.emit('spin_pool_empty')
      return
    }
    const hostLines = session.checkHostBingo()
    io.to(session.code).emit('spin_result', {
      number: clue.number,
      description: clue.description,
      hostCellIndex: session.host.numberBoard.indexOf(clue.number),
      hostLines,
    })
    if (hostLines.length >= 1) {
      io.to(session.code).emit('winner', { role: 'host', name: 'Host' })
    }
  })

  // ── ENTER PLAY ───────────────────────────────────────────────────────────
  socket.on('enter_play', () => {
    const session = getSessionForHost(socket.id)
    if (!session || session.phase !== 'SPIN') return
    session.enterPlay()
    io.to(session.code).emit('phase_changed', { phase: 'PLAY' })
  })

  // ── SUBMIT PICK (Player) ─────────────────────────────────────────────────
  socket.on('submit_pick', ({ characterIndex }: SubmitPickPayload) => {
    const session = getSessionForSocket(socket.id)
    if (!session || session.phase !== 'PLAY') return
    const ok = session.submitPick(socket.id, characterIndex)
    if (ok) {
      const player = session.players.find(p => p.socketId === socket.id)
      io.to(session.code).emit('card_appeared', { playerId: socket.id, playerName: player?.name })
    }
  })

  // ── REVEAL CARD (Host) ───────────────────────────────────────────────────
  socket.on('reveal_card', ({ playerId }: RevealCardPayload) => {
    const session = getSessionForHost(socket.id)
    if (!session) return
    const card = session.revealCard(playerId)
    if (card) {
      io.to(session.code).emit('card_revealed', {
        playerId: card.playerId,
        character: card.character,
        characterIndex: card.characterIndex,
      })
    }
  })

  // ── JUDGE (Host) ─────────────────────────────────────────────────────────
  socket.on('judge', ({ playerId, verdict }: JudgePayload) => {
    const session = getSessionForHost(socket.id)
    if (!session) return
    const outcome = session.judge(playerId, verdict)

    if (outcome.result === 'approved') {
      const player = session.players.find(p => p.socketId === playerId)
      io.to(session.code).emit('cell_marked', {
        playerId,
        cellIndex: outcome.cellIndex,
        bingoLines: outcome.bingoLines,
      })
      if ((outcome.bingoLines?.length ?? 0) >= 3) {
        io.to(session.code).emit('winner', { role: 'player', name: player?.name })
      }
    } else if (outcome.result === 'forwarded') {
      io.to(session.code).emit('card_forwarded', { playerId })
    } else {
      io.to(session.code).emit('card_rejected', { playerId })
    }
  })

  // ── JURY VOTE ────────────────────────────────────────────────────────────
  socket.on('jury_vote', ({ playerId, vote }: JuryVotePayload) => {
    const session = getSessionForSocket(socket.id)
    if (!session) return
    const result = session.juryVote(playerId, socket.id, vote)
    io.to(session.code).emit('jury_vote_update', {
      playerId,
      votes: result.votes,
      resolved: result.resolved,
      result: result.result,
    })
    if (result.resolved && result.result === 'approved') {
      const player = session.players.find(p => p.socketId === playerId)
      io.to(session.code).emit('cell_marked', {
        playerId,
        cellIndex: result.cellIndex,
        bingoLines: result.bingoLines,
      })
      if ((result.bingoLines?.length ?? 0) >= 3) {
        io.to(session.code).emit('winner', { role: 'player', name: player?.name })
      }
    } else if (result.resolved && result.result === 'rejected') {
      io.to(session.code).emit('card_rejected', { playerId })
    }
  })

  // ── NEXT SPIN (Host) ─────────────────────────────────────────────────────
  socket.on('next_spin', () => {
    const session = getSessionForHost(socket.id)
    if (!session) return
    session.startSpin()
    io.to(session.code).emit('phase_changed', { phase: 'SPIN' })
  })

  // ── END GAME ─────────────────────────────────────────────────────────────
  socket.on('end_game', () => {
    const session = getSessionForHost(socket.id)
    if (!session) return
    session.destroy()
    io.to(session.code).emit('game_ended')
    sessions.delete(session.code)
  })

  // ── RE-SESSION ───────────────────────────────────────────────────────────
  socket.on('re_session', () => {
    const session = getSessionForHost(socket.id)
    if (!session) return
    session.reset()
    io.to(session.code).emit('session_reset', { players: session.players })
  })

  // ── RECONNECT SYNC ───────────────────────────────────────────────────────
  socket.on('request_sync', ({ code }: { code: string }) => {
    const session = sessions.get(code)
    if (!session) { socket.emit('error', { message: 'Session expired' }); return }
    socket.join(code)
    socket.emit('state_sync', { state: session.getState() })
  })

  // ── DISCONNECT ───────────────────────────────────────────────────────────
  socket.on('disconnect', () => {
    const code = socketToSession.get(socket.id)
    if (!code) return
    socketToSession.delete(socket.id)
    const session = sessions.get(code)
    if (!session) return

    if (session.host.socketId === socket.id) {
      // Host disconnected — notify but keep session alive for reconnect
      io.to(code).emit('host_disconnected')
    } else {
      session.removePlayer(socket.id)
      io.to(code).emit('player_left', { playerId: socket.id })
    }
  })

  // helpers
  function getSessionForHost(socketId: string): GameSession | null {
    const code = socketToSession.get(socketId)
    if (!code) return null
    const session = sessions.get(code)
    if (!session) return null
    if (session.host.socketId !== socketId) return null
    return session
  }

  function getSessionForSocket(socketId: string): GameSession | null {
    const code = socketToSession.get(socketId)
    if (!code) return null
    return sessions.get(code) ?? null
  }
})

const PORT = parseInt(process.env.PORT ?? '3001', 10)
const PUBLIC_URL = process.env.PUBLIC_URL

httpServer.on('error', (err: NodeJS.ErrnoException) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is in use, retrying in 2s...`)
    setTimeout(() => httpServer.listen(PORT), 2000)
  } else {
    throw err
  }
})

httpServer.listen(PORT, () => {
  const ip = getLocalIP()
  console.log(`FF_Bingo server running on http://localhost:${PORT}`)
  if (PUBLIC_URL) console.log(`Public URL: ${PUBLIC_URL}`)
  else console.log(`Local network: http://${ip}:${PORT}`)
})
