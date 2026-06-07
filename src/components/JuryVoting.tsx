import type { PendingCard } from '../types'

interface Props {
  card: PendingCard
  mySocketId: string
  onVote: (vote: 'approve' | 'reject') => void
}

export default function JuryVoting({ card, mySocketId, onVote }: Props) {
  const myVote = card.juryVotes[mySocketId]
  const approveCount = Object.values(card.juryVotes).filter(v => v === 'approve').length
  const rejectCount = Object.values(card.juryVotes).filter(v => v === 'reject').length

  return (
    <div className="bg-surface border-2 border-yellow/50 rounded-3xl p-6 text-center max-w-sm mx-auto">
      <div className="text-yellow font-fredoka text-xl font-bold mb-1">⚖️ ส่งมาให้ลูกขุน</div>
      <div className="text-muted text-sm mb-3">{card.playerName}</div>

      <div className="bg-bg border border-gold/20 rounded-2xl p-4 mb-4">
        <div className="font-fredoka font-bold text-cream text-2xl">{card.character}</div>
      </div>

      {/* Vote tally */}
      <div className="flex justify-center gap-4 mb-4">
        <div className="text-center">
          <div className="font-fredoka text-3xl font-bold text-green">{approveCount}</div>
          <div className="text-xs text-muted">Approve</div>
        </div>
        <div className="text-muted self-center text-xl">vs</div>
        <div className="text-center">
          <div className="font-fredoka text-3xl font-bold text-red">{rejectCount}</div>
          <div className="text-xs text-muted">Reject</div>
        </div>
      </div>

      {myVote ? (
        <div className="py-3 text-muted font-fredoka">
          โหวตแล้ว: <span className={myVote === 'approve' ? 'text-green' : 'text-red'}>
            {myVote === 'approve' ? '✓ Approve' : '✗ Reject'}
          </span>
        </div>
      ) : (
        <div className="flex gap-3">
          <button
            onClick={() => onVote('approve')}
            className="flex-1 py-3 rounded-2xl bg-green/20 hover:bg-green/40 border border-green/40 text-green font-fredoka font-bold text-lg transition-all"
          >
            ✓ Approve
          </button>
          <button
            onClick={() => onVote('reject')}
            className="flex-1 py-3 rounded-2xl bg-red/20 hover:bg-red/40 border border-red/40 text-red font-fredoka font-bold text-lg transition-all"
          >
            ✗ Reject
          </button>
        </div>
      )}
    </div>
  )
}
