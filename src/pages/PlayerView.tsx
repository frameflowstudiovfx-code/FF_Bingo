import { useState } from 'react'
import { useGame } from '../store'
import { getSocket } from '../socket'
import BingoBoard from '../components/BingoBoard'
import SetupGrid, { validateBoard } from '../components/SetupGrid'
import Countdown from '../components/Countdown'
import WinnerPopup from '../components/WinnerPopup'
import HomeButton from '../components/HomeButton'

export default function PlayerView() {
  const { state, dispatch } = useGame()
  const {
    phase, myCharacterBoard, myMarkedCells, myBingoLines,
    currentClue, setupTimerRemaining, setupTimerDuration,
    winner, mySocketId, players
  } = state

  const socket = getSocket()
  const [board, setBoard] = useState<string[]>(myCharacterBoard)
  const [submitError, setSubmitError] = useState('')
  const [duplicateIndices, setDuplicateIndices] = useState<Set<number>>(new Set())
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const [hasPicked, setHasPicked] = useState(false)
  const [showWinner, setShowWinner] = useState(false)

  const myPlayer = players.find(p => p.socketId === mySocketId)
  const submitted = myPlayer?.submitted ?? false

  if (winner && !showWinner) setShowWinner(true)
  // Reset picked when phase returns to SPIN
  if (phase === 'SPIN' && hasPicked) setHasPicked(false)

  function handleBoardChange(newBoard: string[]) {
    setBoard(newBoard)
    dispatch({ type: 'SET_MY_BOARD', board: newBoard })
  }

  function handleSubmitBoard() {
    const names = board.map(n => n.trim())
    if (names.filter(Boolean).length < 25) {
      setSubmitError('กรอกให้ครบ 25 ช่อง')
      return
    }
    const { valid, duplicates } = validateBoard(board)
    if (!valid) {
      setDuplicateIndices(duplicates)
      setSubmitError('')
      return
    }
    setDuplicateIndices(new Set())
    setSubmitError('')
    socket.emit('submit_board', { characters: names })
  }

  function handleSelectCell(index: number) {
    if (phase !== 'PLAY' || hasPicked || myMarkedCells[index]) return
    if (!board[index]) return
    setSelectedIndex(index)
  }

  function handleSubmitPick() {
    if (selectedIndex === null) return
    socket.emit('submit_pick', { characterIndex: selectedIndex })
    setHasPicked(true)
    setSelectedIndex(null)
  }

  return (
    <div className="min-h-dvh bg-bg flex flex-col">
      {/* Header */}
      <div className="border-b border-gold/10 px-4 py-3 flex items-center justify-between">
        <HomeButton />
        <div className={`px-3 py-1 rounded-full font-fredoka text-xs font-bold ${
          phase === 'SETUP' ? 'bg-yellow/20 text-yellow' :
          phase === 'SPIN' ? 'bg-gold/20 text-gold' :
          'bg-green/20 text-green'
        }`}>{phase}</div>
      </div>

      {/* ── SETUP ── */}
      {phase === 'SETUP' && (
        <div className="flex flex-col items-center gap-5 p-4 pb-8">
          <div className="text-center">
            <div className="font-fredoka text-2xl font-bold text-cream">ใส่ชื่อ Character</div>
            <div className="text-muted text-sm mt-1">25 ตัว ห้ามซ้ำ วางช่องไหนก็ได้</div>
          </div>

          {setupTimerRemaining !== null && (
            <div className="w-full max-w-xs">
              <Countdown remaining={setupTimerRemaining} duration={setupTimerDuration} />
            </div>
          )}

          {submitted ? (
            <div className="flex flex-col items-center gap-4 py-4">
              <div className="text-green text-4xl">✓</div>
              <div className="font-fredoka text-green text-xl">Submit แล้ว!</div>
              <div className="text-muted text-sm">รอ Host เริ่ม Spin</div>
              <BingoBoard cells={board} markedCells={myMarkedCells} size="sm" />
            </div>
          ) : (
            <>
              <SetupGrid
                board={board}
                onChange={b => { handleBoardChange(b); setDuplicateIndices(new Set()) }}
                submitted={submitted}
                duplicateIndices={duplicateIndices}
                onClearDuplicate={idx => setDuplicateIndices(prev => { const s = new Set(prev); s.delete(idx); return s })}
              />
              {submitError && <div className="text-red text-sm">{submitError}</div>}
              <button
                onClick={handleSubmitBoard}
                className="w-full max-w-xs py-4 rounded-2xl font-fredoka font-bold text-xl text-bg transition-all hover:scale-105 active:scale-95 mt-2"
                style={{ background: 'linear-gradient(135deg, #B58C47, #D4A85A)' }}
              >
                Submit Board ✓
              </button>
            </>
          )}
        </div>
      )}

      {/* ── SPIN / PLAY ── */}
      {(phase === 'SPIN' || phase === 'PLAY') && (
        <div className="flex flex-col items-center gap-5 p-4 pb-8">
          {/* Current clue */}
          {currentClue ? (
            <div className="bg-surface border-2 border-gold/40 rounded-3xl px-6 py-4 text-center w-full max-w-sm">
              <div className="text-muted text-xs uppercase tracking-wider mb-1">Clue</div>
              <div className="font-fredoka text-5xl font-bold text-gold"># {currentClue.number}</div>
              <div className="text-cream text-lg mt-2">{currentClue.description}</div>
            </div>
          ) : (
            <div className="bg-surface rounded-3xl p-6 text-center w-full max-w-sm">
              <div className="text-muted animate-pulse">รอ Host Spin...</div>
            </div>
          )}

          {/* Bingo info */}
          <div className="text-muted text-sm">
            Bingo: {myBingoLines.length}/3 lines
          </div>

          {/* Board */}
          <BingoBoard
            cells={board}
            markedCells={myMarkedCells}
            bingoLines={myBingoLines}
            selectable={phase === 'PLAY' && !hasPicked}
            selectedIndex={selectedIndex}
            onSelect={handleSelectCell}
            size="sm"
          />

          {/* Play phase actions */}
          {phase === 'PLAY' && (
            <div className="w-full max-w-xs flex flex-col gap-3">
              {hasPicked ? (
                <div className="text-center py-3 text-green font-fredoka">
                  ✓ Submit แล้ว รอผล...
                </div>
              ) : (
                <>
                  {selectedIndex !== null && (
                    <div className="bg-gold/10 border border-gold/30 rounded-2xl px-4 py-2 text-center">
                      <div className="text-muted text-xs">เลือก</div>
                      <div className="font-fredoka text-cream font-bold">{board[selectedIndex]}</div>
                    </div>
                  )}
                  <button
                    onClick={handleSubmitPick}
                    disabled={selectedIndex === null}
                    className={`w-full py-4 rounded-2xl font-fredoka font-bold text-xl transition-all ${
                      selectedIndex !== null
                        ? 'text-bg hover:scale-105 active:scale-95'
                        : 'bg-muted/20 text-muted cursor-not-allowed'
                    }`}
                    style={selectedIndex !== null ? { background: 'linear-gradient(135deg, #B58C47, #D4A85A)' } : {}}
                  >
                    {selectedIndex !== null ? `Submit: ${board[selectedIndex]}` : 'เลือก Character ก่อน'}
                  </button>
                  <div className="text-muted text-xs text-center">กดที่ช่องบนตารางเพื่อเลือก</div>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* Winner popup */}
      {showWinner && winner && (
        <WinnerPopup
          winner={winner}
          isHost={false}
          onContinue={() => setShowWinner(false)}
          onEndGame={() => {}}
          onReSession={() => {}}
        />
      )}
    </div>
  )
}
