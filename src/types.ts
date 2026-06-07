export type Phase = 'LOBBY' | 'SETUP' | 'SPIN' | 'PLAY' | 'END'
export type Role = 'host' | 'player' | 'jury'

export interface Player {
  socketId: string
  name: string
  role: 'player' | 'jury'
  characterBoard: string[]
  markedCells: boolean[]
  submitted: boolean
  pickedIndex: number | null
}

export interface PendingCard {
  playerId: string
  playerName: string
  character?: string          // only visible after reveal
  characterIndex?: number
  revealed: boolean
  juryVotes: Record<string, 'approve' | 'reject'>
  verdict?: 'approved' | 'rejected' | 'forwarded' | 'pending'
}

export interface GameState {
  // identity
  mySocketId: string
  myRole: Role | null
  myName: string
  sessionCode: string
  joinUrl: string
  qrUrl: string

  // game
  phase: Phase
  players: Player[]
  jury: string[]
  setupTimerDuration: number
  setupTimerRemaining: number | null

  // host board
  hostBoard: number[]
  hostMarkedCells: boolean[]
  hostBingoLines: number[][]

  // my board (player/jury)
  myCharacterBoard: string[]
  myMarkedCells: boolean[]
  myBingoLines: number[][]

  // spin
  spunNumbers: number[]
  currentClue: { number: number; description: string } | null

  // play
  pendingCards: PendingCard[]

  // end
  winner: { role: Role; name: string } | null
}

export const initialState: GameState = {
  mySocketId: '',
  myRole: null,
  myName: '',
  sessionCode: '',
  joinUrl: '',
  qrUrl: '',
  phase: 'LOBBY',
  players: [],
  jury: [],
  setupTimerDuration: 900,
  setupTimerRemaining: null,
  hostBoard: [],
  hostMarkedCells: Array(25).fill(false),
  hostBingoLines: [],
  myCharacterBoard: Array(25).fill(''),
  myMarkedCells: Array(25).fill(false),
  myBingoLines: [],
  spunNumbers: [],
  currentClue: null,
  pendingCards: [],
  winner: null,
}
