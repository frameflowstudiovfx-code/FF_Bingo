import type { PendingCard } from '../types'

interface Props {
  card: PendingCard
  isHost: boolean
  onReveal?: () => void
  onJudge?: (verdict: 'approve' | 'reject' | 'forward') => void
}

const verdictStyles: Record<string, string> = {
  approved: 'border-green/60 bg-green/10',
  rejected: 'border-red/40 bg-red/5 opacity-60',
  forwarded: 'border-yellow/60 bg-yellow/10',
  pending: 'border-gold/30 bg-surface',
}

export default function PlayerCard({ card, isHost, onReveal, onJudge }: Props) {
  const verdict = card.verdict ?? 'pending'
  const juryApprove = Object.values(card.juryVotes).filter(v => v === 'approve').length
  const juryReject = Object.values(card.juryVotes).filter(v => v === 'reject').length

  return (
    <div className={`rounded-2xl border-2 p-4 transition-all duration-300 ${verdictStyles[verdict]}`}>
      {/* Player name */}
      <div className="font-fredoka text-base text-muted mb-3 text-center truncate">
        {card.playerName}
      </div>

      {/* Card flip — flipped class must be on outer .card-flip */}
      <div className={`card-flip mb-3 ${card.revealed ? 'flipped' : ''}`} style={{ height: 120 }}>
        <div
          className="card-flip-inner"
          style={{ position: 'relative', width: '100%', height: '100%', transformStyle: 'preserve-3d', transition: 'transform 0.6s cubic-bezier(0.4,0,0.2,1)' }}
        >
          {/* Front — hidden */}
          <div
            className="card-front flex items-center justify-center rounded-xl bg-bg border border-gold/20"
            style={{ backfaceVisibility: 'hidden', position: 'absolute', inset: 0 }}
          >
            <span className="text-4xl">🎴</span>
          </div>
          {/* Back — character name */}
          <div
            className="card-back flex items-center justify-center rounded-xl bg-gold/10 border border-gold/40"
            style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)', position: 'absolute', inset: 0 }}
          >
            <span className="font-fredoka font-bold text-cream text-center text-lg px-3 leading-snug">
              {card.character ?? '?'}
            </span>
          </div>
        </div>
      </div>

      {/* Reveal button */}
      {isHost && !card.revealed && (
        <button
          onClick={onReveal}
          className="w-full py-2 rounded-xl bg-gold/20 hover:bg-gold/40 text-gold text-base font-fredoka transition-colors"
        >
          เปิดดู
        </button>
      )}

      {/* Judge buttons */}
      {isHost && card.revealed && verdict === 'pending' && (
        <div className="flex gap-1.5 mt-1">
          <button onClick={() => onJudge?.('approve')}
            className="flex-1 py-2 rounded-xl bg-green/20 hover:bg-green/40 text-green text-sm font-fredoka transition-colors">
            ✓ Pass
          </button>
          <button onClick={() => onJudge?.('forward')}
            className="flex-1 py-2 rounded-xl bg-yellow/20 hover:bg-yellow/40 text-yellow text-sm font-fredoka transition-colors">
            ⚖️ Jury
          </button>
          <button onClick={() => onJudge?.('reject')}
            className="flex-1 py-2 rounded-xl bg-red/20 hover:bg-red/40 text-red text-sm font-fredoka transition-colors">
            ✗ No
          </button>
        </div>
      )}

      {/* Jury vote dots */}
      {verdict === 'forwarded' && (
        <div className="flex justify-center gap-2 mt-2">
          {[...Array(3)].map((_, i) => {
            const votes = Object.values(card.juryVotes)
            const v = votes[i]
            return (
              <div key={i} className={`w-7 h-7 rounded-full border-2 flex items-center justify-center text-xs
                ${v === 'approve' ? 'border-green bg-green/30' : v === 'reject' ? 'border-red bg-red/30' : 'border-muted/30'}`}>
                {v === 'approve' ? '✓' : v === 'reject' ? '✗' : '?'}
              </div>
            )
          })}
        </div>
      )}

      {/* Status badge */}
      {verdict !== 'pending' && (
        <div className="text-center text-sm mt-2 font-fredoka">
          {verdict === 'approved' && <span className="text-green">✓ Approved</span>}
          {verdict === 'rejected' && <span className="text-red">✗ Rejected</span>}
          {verdict === 'forwarded' && <span className="text-yellow">{juryApprove}A {juryReject}R</span>}
        </div>
      )}
    </div>
  )
}
