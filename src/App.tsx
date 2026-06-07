import { useEffect } from 'react'
import { GameContext, useGameReducer } from './store'
import { getSocket } from './socket'
import Home from './pages/Home'
import Lobby from './pages/Lobby'
import HostView from './pages/HostView'
import PlayerView from './pages/PlayerView'
import JuryView from './pages/JuryView'

export default function App() {
  const [state, dispatch] = useGameReducer()
  const { myRole, phase } = state

  useEffect(() => {
    const socket = getSocket()

    socket.on('connect', () => {
      // identity is set explicitly when user creates/joins — nothing to do on initial connect
    })

    socket.on('session_created', (data: { code: string; qrUrl: string; joinUrl: string }) => {
      dispatch({ type: 'SESSION_CREATED', code: data.code, qrUrl: data.qrUrl, joinUrl: data.joinUrl })
      dispatch({ type: 'SET_IDENTITY', socketId: socket.id!, role: 'host', name: 'Host' })
    })

    socket.on('joined', (data: { player: any; sessionCode: string }) => {
      dispatch({ type: 'JOINED', code: data.sessionCode, player: data.player })
      dispatch({ type: 'SET_IDENTITY', socketId: socket.id!, role: data.player.role ?? 'player', name: data.player.name })
    })

    socket.on('player_joined', (data: { player: any }) => {
      dispatch({ type: 'PLAYER_JOINED', player: data.player })
    })

    socket.on('player_left', (data: { playerId: string }) => {
      dispatch({ type: 'PLAYER_LEFT', playerId: data.playerId })
    })

    socket.on('role_changed', (data: { playerId: string; role: 'player' | 'jury' }) => {
      dispatch({ type: 'ROLE_CHANGED', playerId: data.playerId, role: data.role })
    })

    socket.on('timer_set', (data: { duration: number }) => {
      dispatch({ type: 'TIMER_SET', duration: data.duration })
    })

    socket.on('timer_tick', (data: { remaining: number }) => {
      dispatch({ type: 'TIMER_TICK', remaining: data.remaining })
    })

    socket.on('game_started', (data: { hostBoard: number[] }) => {
      dispatch({ type: 'GAME_STARTED', hostBoard: data.hostBoard })
    })

    socket.on('board_submitted', (data: { playerId: string }) => {
      dispatch({ type: 'BOARD_SUBMITTED', playerId: data.playerId })
    })

    socket.on('phase_changed', (data: { phase: any }) => {
      dispatch({ type: 'PHASE_CHANGED', phase: data.phase })
    })

    socket.on('spin_result', (data: { number: number; description: string; hostCellIndex: number; hostLines: number[][] }) => {
      dispatch({ type: 'SPIN_RESULT', ...data })
    })

    socket.on('card_appeared', (data: { playerId: string; playerName: string }) => {
      dispatch({ type: 'CARD_APPEARED', playerId: data.playerId, playerName: data.playerName })
    })

    socket.on('card_revealed', (data: { playerId: string; character: string; characterIndex: number }) => {
      dispatch({ type: 'CARD_REVEALED', ...data })
    })

    socket.on('cell_marked', (data: { playerId: string; cellIndex: number; bingoLines: number[][] }) => {
      dispatch({ type: 'CELL_MARKED', ...data })
    })

    socket.on('card_forwarded', (data: { playerId: string }) => {
      dispatch({ type: 'CARD_FORWARDED', playerId: data.playerId })
    })

    socket.on('card_rejected', (data: { playerId: string }) => {
      dispatch({ type: 'CARD_REJECTED', playerId: data.playerId })
    })

    socket.on('jury_vote_update', (data: any) => {
      dispatch({ type: 'JURY_VOTE_UPDATE', ...data })
    })

    socket.on('winner', (data: { role: 'host' | 'player'; name: string }) => {
      dispatch({ type: 'WINNER', role: data.role, name: data.name })
    })

    socket.on('session_reset', (data: { players: any[] }) => {
      dispatch({ type: 'SESSION_RESET', players: data.players })
    })

    socket.on('state_sync', (data: { state: any }) => {
      dispatch({ type: 'STATE_SYNC', state: data.state })
    })

    return () => { socket.removeAllListeners() }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function renderView() {
    if (!myRole) return <Home />
    if (myRole === 'host') {
      if (phase === 'LOBBY') return <Lobby />
      return <HostView />
    }
    if (myRole === 'jury') {
      if (phase === 'LOBBY') return <Lobby />
      return <JuryView />
    }
    if (phase === 'LOBBY') return <Lobby />
    return <PlayerView />
  }

  return (
    <GameContext.Provider value={{ state, dispatch }}>
      {renderView()}
    </GameContext.Provider>
  )
}
