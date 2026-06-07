import { useState, useEffect, useRef } from 'react'

interface Props {
  targetNumber: number | null
  isSpinning: boolean
  onDone?: () => void
}

export default function SpinAnimation({ targetNumber, isSpinning, onDone }: Props) {
  const [display, setDisplay] = useState<number | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (!isSpinning || targetNumber === null) return

    let speed = 50
    let elapsed = 0
    const duration = 2000

    function tick() {
      setDisplay(Math.floor(Math.random() * 75) + 1)
      elapsed += speed

      if (elapsed >= duration) {
        if (intervalRef.current) clearInterval(intervalRef.current)
        setDisplay(targetNumber)
        timeoutRef.current = setTimeout(() => onDone?.(), 400)
        return
      }

      // gradually slow down
      if (elapsed > duration * 0.6) speed = 120
      else if (elapsed > duration * 0.8) speed = 200
    }

    intervalRef.current = setInterval(tick, speed)
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
      if (timeoutRef.current) clearTimeout(timeoutRef.current)
    }
  }, [isSpinning, targetNumber])

  return (
    <div className="relative flex items-center justify-center">
      {/* Outer ring */}
      <div className={[
        'w-72 h-72 rounded-full flex items-center justify-center',
        'border-4 border-gold/40 bg-surface',
        isSpinning ? 'shadow-[0_0_60px_rgba(181,140,71,0.5)]' : '',
      ].join(' ')}>
        <div className={[
          'w-52 h-52 rounded-full flex items-center justify-center',
          'bg-bg border-2 border-gold/20',
        ].join(' ')}>
          <span className={[
            'font-fredoka font-bold text-gold transition-all',
            display !== null ? 'text-8xl' : 'text-4xl text-muted',
            isSpinning && display !== targetNumber ? 'slot-spinning' : '',
          ].join(' ')}>
            {display ?? '?'}
          </span>
        </div>
      </div>

      {/* Decorative dots */}
      {[...Array(8)].map((_, i) => (
        <div
          key={i}
          className="absolute w-3 h-3 rounded-full bg-gold/30"
          style={{
            transform: `rotate(${i * 45}deg) translateY(-148px)`,
            transformOrigin: 'center center',
          }}
        />
      ))}
    </div>
  )
}
