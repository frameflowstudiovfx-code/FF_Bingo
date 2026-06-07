interface Props {
  remaining: number | null
  duration: number
}

export default function Countdown({ remaining, duration }: Props) {
  if (remaining === null) return null
  const mins = Math.floor(remaining / 60)
  const secs = remaining % 60
  const isUrgent = remaining <= 30 && remaining > 0
  const isDone = remaining === 0

  return (
    <div className={`font-fredoka text-center ${isUrgent ? 'timer-urgent' : ''}`}>
      <div className={`text-5xl font-bold tabular-nums ${isDone ? 'text-red' : isUrgent ? 'text-red' : 'text-gold'}`}>
        {mins}:{secs.toString().padStart(2, '0')}
      </div>
      {isDone && (
        <div className="text-red text-lg font-semibold mt-1 animate-bounce">Time's up!</div>
      )}
      <div className="w-full h-1.5 bg-surface rounded-full mt-2 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-1000"
          style={{
            width: `${(remaining / duration) * 100}%`,
            background: isUrgent ? '#FF6B6B' : '#B58C47',
          }}
        />
      </div>
    </div>
  )
}
