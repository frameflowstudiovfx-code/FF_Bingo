import { useState } from 'react'
import { useGame } from '../store'
import { getSocket } from '../socket'
import BingoBoard from '../components/BingoBoard'
import SpinAnimation from '../components/SpinAnimation'
import CluePopup from '../components/CluePopup'
import PlayerCard from '../components/PlayerCard'
import Countdown from '../components/Countdown'
import WinnerPopup from '../components/WinnerPopup'
import HomeButton from '../components/HomeButton'

export default function HostView() {
  const { state, dispatch } = useGame()
  const { phase, players, hostBoard, hostMarkedCells, hostBingoLines,
    currentClue, pendingCards, setupTimerRemaining, setupTimerDuration,
    spunNumbers, winner } = state
  const socket = getSocket()

  const [isSpinning, setIsSpinning] = useState(false)
  const [spinTarget, setSpinTarget] = useState<number | null>(null)
  const [showClue, setShowClue] = useState(false)
  const [showWinner, setShowWinner] = useState(!!winner)

  // Sync winner popup
  if (winner && !showWinner) setShowWinner(true)

  function handleSpin() {
    setIsSpinning(true)
    socket.emit('spin')
  }

  // Called from socket when spin_result comes in — update target
  // (handled in App.tsx via dispatch, we listen to state change)
  const prevClue = currentClue
  if (currentClue && spinTarget !== currentClue.number && isSpinning) {
    setSpinTarget(currentClue.number)
  }

  function handleSpinDone() {
    setIsSpinning(false)
    setShowClue(true)
  }

  function handleClueClose() {
    setShowClue(false)
    socket.emit('enter_play')
  }

  function handleReveal(playerId: string) {
    socket.emit('reveal_card', { playerId })
  }

  function handleJudge(playerId: string, verdict: 'approve' | 'reject' | 'forward') {
    socket.emit('judge', { playerId, verdict })
  }

  function handleNextSpin() {
    socket.emit('next_spin')
  }

  function handleStartSpin() {
    socket.emit('start_spin')
  }

  const allCardsProcessed = pendingCards.length > 0 &&
    pendingCards.every(c => c.verdict && c.verdict !== 'pending')

  const submittedCount = players.filter(p => p.submitted).length

  return (
    <div className="min-h-dvh bg-bg flex flex-col">
      {/* Header */}
      <div className="border-b border-gold/10 px-6 py-3 flex items-center justify-between">
        <HomeButton />
        <div className="flex items-center gap-3 text-sm text-muted">
          <span className={`px-3 py-1 rounded-full font-fredoka text-xs font-bold ${
            phase === 'SETUP' ? 'bg-yellow/20 text-yellow' :
            phase === 'SPIN' ? 'bg-gold/20 text-gold' :
            'bg-green/20 text-green'
          }`}>{phase}</span>
          <span>{spunNumbers.length}/75 spun</span>
        </div>
      </div>

      {/* ── SETUP PHASE ──────────────────────────────────────────────── */}
      {phase === 'SETUP' && (
        <div className="flex flex-1 flex-col lg:flex-row">
          {/* Host board — 50% */}
          <div className="lg:w-1/2 border-b lg:border-b-0 lg:border-r border-gold/10 p-8 flex flex-col items-center justify-center gap-4">
            <div className="font-fredoka text-gold text-lg">ตาราง Host</div>
            <BingoBoard cells={hostBoard} markedCells={hostMarkedCells} bingoLines={hostBingoLines} size="xl" />
          </div>

          {/* Player progress — 50% */}
          <div className="lg:w-1/2 p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="font-fredoka text-xl text-cream">Player Setup</div>
              <div className="text-muted text-sm">{submittedCount}/{players.length} submitted</div>
            </div>

            {setupTimerRemaining !== null && (
              <div className="max-w-xs">
                <Countdown remaining={setupTimerRemaining} duration={setupTimerDuration} />
              </div>
            )}

            <div className="flex flex-col gap-2">
              {players.map(p => (
                <div key={p.socketId} className="flex items-center gap-3 bg-surface rounded-2xl px-4 py-3">
                  <div className={`w-3 h-3 rounded-full ${p.submitted ? 'bg-green' : 'bg-muted/40'}`} />
                  <span className="font-mitr text-cream flex-1">{p.name}</span>
                  {p.role === 'jury' && <span className="text-xs text-yellow">⚖️</span>}
                  <span className={`text-xs font-fredoka ${p.submitted ? 'text-green' : 'text-muted'}`}>
                    {p.submitted ? 'Ready ✓' : 'กรอกอยู่...'}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-auto pt-4">
              <button
                onClick={handleStartSpin}
                className="w-full py-4 rounded-2xl font-fredoka font-bold text-xl text-bg transition-all hover:scale-105 active:scale-95"
                style={{ background: 'linear-gradient(135deg, #B58C47, #D4A85A)' }}
              >
                🎰 เริ่ม Spin!
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── SPIN PHASE ───────────────────────────────────────────────── */}
      {phase === 'SPIN' && (
        <div className="flex flex-1 flex-col lg:flex-row">
          {/* Spin center */}
          <div className="flex-1 flex flex-col items-center justify-center gap-6 p-8">
            {currentClue && !isSpinning && (
              <div className="text-center mb-2">
                <div className="text-muted text-sm mb-1">clue ล่าสุด</div>
                <div className="font-fredoka text-2xl text-gold">#{currentClue.number}</div>
                <div className="text-cream">{currentClue.description}</div>
              </div>
            )}

            <SpinAnimation
              targetNumber={spinTarget}
              isSpinning={isSpinning}
              onDone={handleSpinDone}
            />

            <button
              onClick={handleSpin}
              disabled={isSpinning}
              className={`px-12 py-4 rounded-2xl font-fredoka font-bold text-2xl transition-all ${
                isSpinning
                  ? 'bg-muted/20 text-muted cursor-not-allowed'
                  : 'text-bg hover:scale-105 active:scale-95 shadow-lg'
              }`}
              style={!isSpinning ? { background: 'linear-gradient(135deg, #B58C47, #FFD93D)' } : {}}
            >
              {isSpinning ? '🎰 หมุน...' : '🎰 SPIN!'}
            </button>
          </div>

          {/* Host board + history */}
          <div className="lg:w-80 border-t lg:border-t-0 lg:border-l border-gold/10 p-6 flex flex-col gap-4">
            <div className="font-fredoka text-gold text-lg text-center">ตาราง Host</div>
            <BingoBoard cells={hostBoard} markedCells={hostMarkedCells} bingoLines={hostBingoLines} size="sm" />
            <div className="font-fredoka text-muted text-sm">Bingo lines: {hostBingoLines.length}</div>
            <div>
              <div className="font-fredoka text-muted text-xs mb-2">เลขที่สุ่มแล้ว ({spunNumbers.length}/75)</div>
              <div className="flex flex-wrap gap-1">
                {spunNumbers.map(n => (
                  <span key={n} className="bg-surface text-muted text-xs px-1.5 py-0.5 rounded-lg font-fredoka">{n}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── PLAY PHASE ───────────────────────────────────────────────── */}
      {phase === 'PLAY' && (
        <div className="flex flex-1 flex-col lg:flex-row">
          {/* Cards area */}
          <div className="flex-1 p-6 flex flex-col gap-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="font-fredoka text-lg text-muted mb-1">Play Round</div>
                {currentClue && (
                  <div className="bg-surface/60 border border-gold/20 rounded-2xl px-5 py-3">
                    <span className="font-fredoka font-bold text-gold text-4xl">#{currentClue.number}</span>
                    <span className="text-cream text-2xl font-mitr ml-4">{currentClue.description}</span>
                  </div>
                )}
              </div>
              <div className="text-muted text-sm shrink-0 pt-2">{pendingCards.length}/{players.length} cards</div>
            </div>

            {pendingCards.length === 0 ? (
              <div className="flex-1 flex items-center justify-center text-muted">
                รอ player submit...
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {pendingCards.map(card => (
                  <PlayerCard
                    key={card.playerId}
                    card={card}
                    isHost={true}
                    onReveal={() => handleReveal(card.playerId)}
                    onJudge={(v) => handleJudge(card.playerId, v)}
                  />
                ))}
              </div>
            )}

            <div className="mt-auto pt-4">
              <button
                onClick={handleNextSpin}
                className={`w-full py-4 rounded-2xl font-fredoka font-bold text-xl transition-all ${
                  allCardsProcessed
                    ? 'text-bg hover:scale-105 active:scale-95'
                    : 'border border-gold/30 text-gold hover:bg-gold/10'
                }`}
                style={allCardsProcessed ? { background: 'linear-gradient(135deg, #B58C47, #D4A85A)' } : {}}
              >
                🎰 Next Spin
              </button>
            </div>
          </div>

          {/* Host board sidebar */}
          <div className="lg:w-80 border-t lg:border-t-0 lg:border-l border-gold/10 p-6 flex flex-col items-center gap-3">
            <div className="font-fredoka text-gold">ตาราง Host</div>
            <BingoBoard cells={hostBoard} markedCells={hostMarkedCells} bingoLines={hostBingoLines} size="md" />
            <div className="text-muted text-xs">Bingo: {hostBingoLines.length} line</div>
          </div>
        </div>
      )}

      {/* Clue popup */}
      {showClue && currentClue && (
        <CluePopup number={currentClue.number} description={currentClue.description} onClose={handleClueClose} />
      )}

      {/* Winner popup */}
      {showWinner && winner && (
        <WinnerPopup
          winner={winner}
          isHost={true}
          onContinue={() => setShowWinner(false)}
          onEndGame={() => { socket.emit('end_game') }}
          onReSession={() => { socket.emit('re_session'); setShowWinner(false) }}
        />
      )}
    </div>
  )
}
