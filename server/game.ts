import { CLUES } from './clues.js'
import {
  Phase, Player, HostState, PendingCard, SetupTimer, GameSessionState, Clue
} from './types.js'

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function checkBingo(marked: boolean[]): number[][] {
  const lines: number[][] = []
  // rows
  for (let r = 0; r < 5; r++) {
    const line = [r*5, r*5+1, r*5+2, r*5+3, r*5+4]
    if (line.every(i => marked[i])) lines.push(line)
  }
  // cols
  for (let c = 0; c < 5; c++) {
    const line = [c, c+5, c+10, c+15, c+20]
    if (line.every(i => marked[i])) lines.push(line)
  }
  // diagonals
  const d1 = [0, 6, 12, 18, 24]
  const d2 = [4, 8, 12, 16, 20]
  if (d1.every(i => marked[i])) lines.push(d1)
  if (d2.every(i => marked[i])) lines.push(d2)
  return lines
}

export class GameSession {
  code: string
  phase: Phase = 'LOBBY'
  host: HostState
  players: Player[] = []
  jury: string[] = []
  setupTimer: SetupTimer = { duration: 900, startedAt: null }
  spunNumbers: number[] = []
  currentClue: Clue | null = null
  pendingCards: PendingCard[] = []
  private timerInterval: ReturnType<typeof setInterval> | null = null
  onTimerTick?: (remaining: number) => void
  onTimerEnd?: () => void

  constructor(code: string, hostSocketId: string) {
    this.code = code
    const nums = shuffle([...Array(75)].map((_, i) => i + 1)).slice(0, 25)
    this.host = {
      socketId: hostSocketId,
      numberBoard: nums,
      markedCells: Array(25).fill(false),
    }
  }

  addPlayer(socketId: string, name: string): Player {
    const player: Player = {
      socketId,
      name,
      role: 'player',
      characterBoard: Array(25).fill(''),
      markedCells: Array(25).fill(false),
      submitted: false,
      pickedIndex: null,
    }
    this.players.push(player)
    return player
  }

  removePlayer(socketId: string): void {
    this.players = this.players.filter(p => p.socketId !== socketId)
    this.jury = this.jury.filter(id => id !== socketId)
  }

  assignJury(playerId: string): boolean {
    const player = this.players.find(p => p.socketId === playerId)
    if (!player) return false
    if (this.jury.length >= 3) return false
    if (this.jury.includes(playerId)) return false
    this.jury.push(playerId)
    player.role = 'jury'
    return true
  }

  removeJury(playerId: string): void {
    this.jury = this.jury.filter(id => id !== playerId)
    const player = this.players.find(p => p.socketId === playerId)
    if (player) player.role = 'player'
  }

  setTimer(duration: number): void {
    this.setupTimer.duration = Math.max(10, Math.min(600, duration))
  }

  startGame(): void {
    this.phase = 'SETUP'
    this.setupTimer.startedAt = Date.now()
    this.startTimerInterval()
  }

  private startTimerInterval(): void {
    if (this.timerInterval) clearInterval(this.timerInterval)
    this.timerInterval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - (this.setupTimer.startedAt ?? 0)) / 1000)
      const remaining = Math.max(0, this.setupTimer.duration - elapsed)
      this.onTimerTick?.(remaining)
      if (remaining === 0) {
        clearInterval(this.timerInterval!)
        this.timerInterval = null
        this.onTimerEnd?.()
      }
    }, 1000)
  }

  stopTimer(): void {
    if (this.timerInterval) {
      clearInterval(this.timerInterval)
      this.timerInterval = null
    }
  }

  submitBoard(playerId: string, characters: string[]): boolean {
    const player = this.players.find(p => p.socketId === playerId)
    if (!player) return false
    if (characters.length !== 25) return false
    const names = characters.map(c => c.trim()).filter(Boolean)
    if (new Set(names).size !== names.length) return false // duplicates
    player.characterBoard = characters.map(c => c.trim())
    player.submitted = true
    return true
  }

  startSpin(): void {
    this.stopTimer()
    this.phase = 'SPIN'
    this.pendingCards = []
    this.players.forEach(p => { p.pickedIndex = null })
  }

  spin(): Clue | null {
    const available = CLUES.filter(c => !this.spunNumbers.includes(c.number))
    if (available.length === 0) return null
    const clue = available[Math.floor(Math.random() * available.length)]
    this.spunNumbers.push(clue.number)
    this.currentClue = clue

    // auto-mark host board
    const idx = this.host.numberBoard.indexOf(clue.number)
    if (idx !== -1) this.host.markedCells[idx] = true

    return clue
  }

  checkHostBingo(): number[][] {
    return checkBingo(this.host.markedCells)
  }

  enterPlay(): void {
    this.phase = 'PLAY'
    this.pendingCards = []
    this.players.forEach(p => { p.pickedIndex = null })
  }

  submitPick(playerId: string, characterIndex: number): boolean {
    const player = this.players.find(p => p.socketId === playerId)
    if (!player || !player.submitted) return false
    if (characterIndex < 0 || characterIndex > 24) return false
    if (!player.characterBoard[characterIndex]) return false
    if (this.pendingCards.some(c => c.playerId === playerId)) return false // already submitted
    player.pickedIndex = characterIndex
    this.pendingCards.push({
      playerId,
      characterIndex,
      character: player.characterBoard[characterIndex],
      revealed: false,
      juryVotes: {},
    })
    return true
  }

  revealCard(playerId: string): PendingCard | null {
    const card = this.pendingCards.find(c => c.playerId === playerId && !c.revealed)
    if (!card) return null
    card.revealed = true
    return card
  }

  judge(playerId: string, verdict: 'approve' | 'reject' | 'forward'): {
    result: 'approved' | 'rejected' | 'forwarded'
    cellIndex?: number
    bingoLines?: number[][]
  } {
    const card = this.pendingCards.find(c => c.playerId === playerId)
    if (!card) return { result: 'rejected' }

    if (verdict === 'approve') {
      return this.approveCard(card)
    } else if (verdict === 'forward') {
      return { result: 'forwarded' }
    } else {
      return { result: 'rejected' }
    }
  }

  juryVote(targetPlayerId: string, jurorId: string, vote: 'approve' | 'reject'): {
    resolved: boolean
    result?: 'approved' | 'rejected'
    cellIndex?: number
    bingoLines?: number[][]
    votes: Record<string, 'approve' | 'reject'>
  } {
    const card = this.pendingCards.find(c => c.playerId === targetPlayerId)
    if (!card) return { resolved: false, votes: {} }

    card.juryVotes[jurorId] = vote

    const approveCount = Object.values(card.juryVotes).filter(v => v === 'approve').length
    const rejectCount = Object.values(card.juryVotes).filter(v => v === 'reject').length

    if (approveCount >= 2) {
      const outcome = this.approveCard(card)
      return { resolved: true, result: 'approved', ...outcome, votes: card.juryVotes }
    }
    if (rejectCount >= 2) {
      return { resolved: true, result: 'rejected', votes: card.juryVotes }
    }
    return { resolved: false, votes: card.juryVotes }
  }

  private approveCard(card: PendingCard): {
    result: 'approved'
    cellIndex: number
    bingoLines: number[][]
  } {
    const player = this.players.find(p => p.socketId === card.playerId)!
    player.markedCells[card.characterIndex] = true
    const lines = checkBingo(player.markedCells)
    return { result: 'approved', cellIndex: card.characterIndex, bingoLines: lines }
  }

  checkPlayerBingo(playerId: string): number[][] {
    const player = this.players.find(p => p.socketId === playerId)
    if (!player) return []
    return checkBingo(player.markedCells)
  }

  getState(): GameSessionState {
    return {
      code: this.code,
      phase: this.phase,
      host: this.host,
      players: this.players,
      jury: this.jury,
      setupTimer: this.setupTimer,
      spunNumbers: this.spunNumbers,
      currentClue: this.currentClue,
      pendingCards: this.pendingCards,
    }
  }

  reset(): void {
    this.stopTimer()
    const nums = shuffle([...Array(75)].map((_, i) => i + 1)).slice(0, 25)
    this.host.numberBoard = nums
    this.host.markedCells = Array(25).fill(false)
    this.players.forEach(p => {
      p.characterBoard = Array(25).fill('')
      p.markedCells = Array(25).fill(false)
      p.submitted = false
      p.pickedIndex = null
    })
    this.spunNumbers = []
    this.currentClue = null
    this.pendingCards = []
    this.phase = 'LOBBY'
    this.setupTimer = { duration: this.setupTimer.duration, startedAt: null }
  }

  destroy(): void {
    this.stopTimer()
  }
}
