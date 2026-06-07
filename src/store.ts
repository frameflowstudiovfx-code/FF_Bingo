import { createContext, useContext, useReducer } from 'react'
import type { Dispatch } from 'react'
import type { GameState, Player, Phase } from './types'
import { initialState } from './types'

type Action =
  | { type: 'SET_IDENTITY'; socketId: string; role: 'host' | 'player' | 'jury'; name: string }
  | { type: 'SESSION_CREATED'; code: string; qrUrl: string; joinUrl: string }
  | { type: 'JOINED'; code: string; player: Player }
  | { type: 'PLAYER_JOINED'; player: Player }
  | { type: 'PLAYER_LEFT'; playerId: string }
  | { type: 'ROLE_CHANGED'; playerId: string; role: 'player' | 'jury' }
  | { type: 'TIMER_SET'; duration: number }
  | { type: 'TIMER_TICK'; remaining: number }
  | { type: 'GAME_STARTED'; hostBoard: number[] }
  | { type: 'BOARD_SUBMITTED'; playerId: string }
  | { type: 'PHASE_CHANGED'; phase: Phase }
  | { type: 'SPIN_RESULT'; number: number; description: string; hostCellIndex: number; hostLines: number[][] }
  | { type: 'CARD_APPEARED'; playerId: string; playerName: string }
  | { type: 'CARD_REVEALED'; playerId: string; character: string; characterIndex: number }
  | { type: 'CELL_MARKED'; playerId: string; cellIndex: number; bingoLines: number[][] }
  | { type: 'CARD_FORWARDED'; playerId: string }
  | { type: 'CARD_REJECTED'; playerId: string }
  | { type: 'JURY_VOTE_UPDATE'; playerId: string; votes: Record<string, 'approve' | 'reject'>; resolved: boolean; result?: string }
  | { type: 'WINNER'; role: 'host' | 'player'; name: string }
  | { type: 'SESSION_RESET'; players: Player[] }
  | { type: 'STATE_SYNC'; state: Partial<GameState> }
  | { type: 'SET_MY_BOARD'; board: string[] }
  | { type: 'RESET' }

export function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'SET_IDENTITY':
      return { ...state, mySocketId: action.socketId, myRole: action.role, myName: action.name }

    case 'SESSION_CREATED':
      return { ...state, sessionCode: action.code, qrUrl: action.qrUrl, joinUrl: action.joinUrl }

    case 'JOINED': {
      const players = state.players.filter(p => p.socketId !== action.player.socketId)
      return {
        ...state,
        sessionCode: action.code,
        players: [...players, action.player],
        myCharacterBoard: action.player.characterBoard,
        myMarkedCells: action.player.markedCells,
      }
    }

    case 'PLAYER_JOINED': {
      const players = state.players.filter(p => p.socketId !== action.player.socketId)
      return { ...state, players: [...players, action.player] }
    }

    case 'PLAYER_LEFT':
      return { ...state, players: state.players.filter(p => p.socketId !== action.playerId) }

    case 'ROLE_CHANGED': {
      const players = state.players.map(p =>
        p.socketId === action.playerId ? { ...p, role: action.role } : p
      )
      const jury = action.role === 'jury'
        ? [...state.jury.filter(id => id !== action.playerId), action.playerId]
        : state.jury.filter(id => id !== action.playerId)
      const myRole = action.playerId === state.mySocketId ? action.role : state.myRole
      return { ...state, players, jury, myRole }
    }

    case 'TIMER_SET':
      return { ...state, setupTimerDuration: action.duration }

    case 'TIMER_TICK':
      return { ...state, setupTimerRemaining: action.remaining }

    case 'GAME_STARTED':
      return {
        ...state,
        phase: 'SETUP',
        hostBoard: action.hostBoard,
        hostMarkedCells: Array(25).fill(false),
        setupTimerRemaining: state.setupTimerDuration,
      }

    case 'BOARD_SUBMITTED': {
      const players = state.players.map(p =>
        p.socketId === action.playerId ? { ...p, submitted: true } : p
      )
      return { ...state, players }
    }

    case 'PHASE_CHANGED':
      return { ...state, phase: action.phase, pendingCards: action.phase === 'SPIN' ? [] : state.pendingCards }

    case 'SPIN_RESULT': {
      const hostMarkedCells = [...state.hostMarkedCells]
      if (action.hostCellIndex !== -1) hostMarkedCells[action.hostCellIndex] = true
      return {
        ...state,
        currentClue: { number: action.number, description: action.description },
        hostMarkedCells,
        hostBingoLines: action.hostLines,
        spunNumbers: [...state.spunNumbers, action.number],
      }
    }

    case 'CARD_APPEARED': {
      const exists = state.pendingCards.some(c => c.playerId === action.playerId)
      if (exists) return state
      return {
        ...state,
        pendingCards: [...state.pendingCards, {
          playerId: action.playerId,
          playerName: action.playerName,
          revealed: false,
          juryVotes: {},
          verdict: 'pending',
        }],
      }
    }

    case 'CARD_REVEALED': {
      const pendingCards = state.pendingCards.map(c =>
        c.playerId === action.playerId
          ? { ...c, revealed: true, character: action.character, characterIndex: action.characterIndex }
          : c
      )
      return { ...state, pendingCards }
    }

    case 'CELL_MARKED': {
      const isMe = action.playerId === state.mySocketId
      const myMarkedCells = isMe
        ? state.myMarkedCells.map((v, i) => i === action.cellIndex ? true : v)
        : state.myMarkedCells
      const myBingoLines = isMe ? action.bingoLines : state.myBingoLines
      const players = state.players.map(p => {
        if (p.socketId !== action.playerId) return p
        const markedCells = p.markedCells.map((v, i) => i === action.cellIndex ? true : v)
        return { ...p, markedCells }
      })
      const pendingCards = state.pendingCards.map(c =>
        c.playerId === action.playerId ? { ...c, verdict: 'approved' as const } : c
      )
      return { ...state, myMarkedCells, myBingoLines, players, pendingCards }
    }

    case 'CARD_FORWARDED': {
      const pendingCards = state.pendingCards.map(c =>
        c.playerId === action.playerId ? { ...c, verdict: 'forwarded' as const } : c
      )
      return { ...state, pendingCards }
    }

    case 'CARD_REJECTED': {
      const pendingCards = state.pendingCards.map(c =>
        c.playerId === action.playerId ? { ...c, verdict: 'rejected' as const } : c
      )
      return { ...state, pendingCards }
    }

    case 'JURY_VOTE_UPDATE': {
      const pendingCards = state.pendingCards.map(c =>
        c.playerId === action.playerId ? { ...c, juryVotes: action.votes } : c
      )
      return { ...state, pendingCards }
    }

    case 'WINNER':
      return { ...state, winner: { role: action.role, name: action.name } }

    case 'SESSION_RESET': {
      const myPlayer = action.players.find(p => p.socketId === state.mySocketId)
      return {
        ...initialState,
        mySocketId: state.mySocketId,
        myRole: state.myRole,
        myName: state.myName,
        sessionCode: state.sessionCode,
        joinUrl: state.joinUrl,
        qrUrl: state.qrUrl,
        players: action.players,
        myCharacterBoard: myPlayer?.characterBoard ?? Array(25).fill(''),
        myMarkedCells: Array(25).fill(false),
      }
    }

    case 'STATE_SYNC':
      return { ...state, ...action.state }

    case 'RESET':
      return { ...initialState }

    case 'SET_MY_BOARD':
      return { ...state, myCharacterBoard: action.board }

    default:
      return state
  }
}

export const GameContext = createContext<{
  state: GameState
  dispatch: Dispatch<Action>
} | null>(null)

export function useGame() {
  const ctx = useContext(GameContext)
  if (!ctx) throw new Error('useGame must be used within GameProvider')
  return ctx
}

export function useGameReducer() {
  return useReducer(reducer, initialState)
}
