import { useEffect, useRef } from 'react'
import confetti from 'canvas-confetti'

interface Props {
  winner: { role: string; name: string }
  isHost: boolean
  onContinue: () => void
  onEndGame: () => void
  onReSession: () => void
}

export default function WinnerPopup({ winner, isHost, onContinue, onEndGame, onReSession }: Props) {
  const fired = useRef(false)

  useEffect(() => {
    if (fired.current) return
    fired.current = true
    const end = Date.now() + 3000
    const colors = ['#B58C47', '#FFD93D', '#FF6B6B', '#6BCB77', '#F2F2EF']

    function frame() {
      confetti({ particleCount: 3, angle: 60, spread: 55, origin: { x: 0 }, colors })
      confetti({ particleCount: 3, angle: 120, spread: 55, origin: { x: 1 }, colors })
      if (Date.now() < end) requestAnimationFrame(frame)
    }
    frame()
  }, [])

  const isWinnerMe = winner.role === 'host' ? isHost : !isHost

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm">
      <div className="text-center px-6 max-w-sm mx-auto">
        <div className="text-6xl mb-4">{isWinnerMe ? '🎉' : '🎊'}</div>

        <h1 className="font-fredoka text-5xl font-bold mb-2" style={{ color: '#FFD93D' }}>
          BINGO!
        </h1>
        <div className="font-fredoka text-2xl text-cream mb-1">
          {winner.role === 'host' ? '🖥️ Host' : `👤 ${winner.name}`}
        </div>
        <div className="text-muted mb-8">ชนะแล้ว!</div>

        <button
          onClick={onContinue}
          className="w-full py-3 rounded-2xl bg-gold text-bg font-fredoka font-bold text-lg mb-3 hover:bg-gold-light transition-colors"
        >
          เล่นต่อ
        </button>

        {isHost && (
          <div className="flex gap-3">
            <button
              onClick={onReSession}
              className="flex-1 py-2.5 rounded-2xl border border-gold/40 text-gold font-fredoka hover:bg-gold/10 transition-colors"
            >
              Re-Session
            </button>
            <button
              onClick={onEndGame}
              className="flex-1 py-2.5 rounded-2xl border border-red/40 text-red font-fredoka hover:bg-red/10 transition-colors"
            >
              End Game
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
