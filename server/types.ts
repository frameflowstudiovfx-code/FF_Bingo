export type Phase = 'LOBBY' | 'SETUP' | 'SPIN' | 'PLAY' | 'END'
export type Role = 'host' | 'player' | 'jury'
export type Verdict = 'approve' | 'reject' | 'forward'
export type JuryVote = 'approve' | 'reject'

export interface Clue {
  number: number
  description: string
}

export interface Player {
  socketId: string
  name: string
  role: 'player' | 'jury'
  characterBoard: string[]   // 25 slots, "" = empty
  markedCells: boolean[]     // 25 slots
  submitted: boolean
  pickedIndex: number | null
}

export interface HostState {
  socketId: string
  numberBoard: number[]      // 25 numbers from 1-75
  markedCells: boolean[]     // 25 slots
}

export interface PendingCard {
  playerId: string
  characterIndex: number
  character: string
  revealed: boolean
  juryVotes: Record<string, JuryVote>
}

export interface SetupTimer {
  duration: number           // seconds
  startedAt: number | null   // Date.now()
}

export interface GameSessionState {
  code: string
  phase: Phase
  host: HostState
  players: Player[]
  jury: string[]             // socketIds max 3
  setupTimer: SetupTimer
  spunNumbers: number[]
  currentClue: Clue | null
  pendingCards: PendingCard[]
}

// Socket event payloads
export interface JoinPayload { code: string; name: string }
export interface AssignJuryPayload { playerId: string }
export interface SetTimerPayload { duration: number }
export interface SubmitBoardPayload { characters: string[] }
export interface SubmitPickPayload { characterIndex: number }
export interface RevealCardPayload { playerId: string }
export interface JudgePayload { playerId: string; verdict: Verdict }
export interface JuryVotePayload { playerId: string; vote: JuryVote }
