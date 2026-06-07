import { useRef } from 'react'

const HEADERS = ['B', 'I', 'N', 'G', 'O']

interface Props {
  board: string[]
  onChange: (board: string[]) => void
  submitted: boolean
  duplicateIndices?: Set<number>
  onClearDuplicate?: (index: number) => void
}

export default function SetupGrid({ board, onChange, submitted, duplicateIndices = new Set(), onClearDuplicate }: Props) {
  const inputRefs = useRef<(HTMLInputElement | null)[]>([])

  function fontSizeForLength(len: number): string {
    if (len <= 5) return '12px'
    if (len <= 8) return '9px'
    if (len <= 11) return '7.5px'
    return '6.5px'
  }

  function handleChange(index: number, value: string) {
    const newBoard = [...board]
    newBoard[index] = value
    onChange(newBoard)
    if (duplicateIndices.has(index)) onClearDuplicate?.(index)
  }

  function handleKeyDown(e: React.KeyboardEvent, index: number) {
    if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault()
      const next = inputRefs.current[index + 1]
      if (next) next.focus()
    }
  }

  const filledCount = board.filter(n => n.trim()).length
  const hasDupes = duplicateIndices.size > 0

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="text-muted text-sm">{filledCount}/25 ช่อง</div>

      {/* Header */}
      <div className="flex gap-1">
        {HEADERS.map(h => (
          <div key={h} className="w-14 text-center font-fredoka font-bold text-gold text-sm">{h}</div>
        ))}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-5 gap-1">
        {board.map((cell, i) => {
          const isDupe = duplicateIndices.has(i)
          return (
            <input
              key={i}
              ref={el => { inputRefs.current[i] = el }}
              value={cell}
              onChange={e => handleChange(i, e.target.value)}
              onKeyDown={e => handleKeyDown(e, i)}
              disabled={submitted}
              placeholder={`${i + 1}`}
              maxLength={20}
              style={{ fontSize: fontSizeForLength(cell.trim().length) }}
              className={[
                'w-14 h-14 text-center rounded-xl border-2 bg-surface outline-none transition-all',
                'placeholder:text-muted/30 font-mitr leading-tight',
                isDupe
                  ? 'border-red bg-red/15 text-red'
                  : cell.trim()
                    ? 'border-gold/60 bg-gold/10 text-cream'
                    : 'border-surface/60 focus:border-gold/50 text-cream',
                submitted ? 'opacity-60 cursor-not-allowed' : '',
              ].join(' ')}
            />
          )
        })}
      </div>

      {hasDupes && (
        <div className="text-red text-sm font-mitr">ชื่อซ้ำกัน — แก้ไขช่องสีแดงก่อน</div>
      )}
      {!hasDupes && filledCount > 0 && filledCount < 25 && (
        <div className="text-muted text-xs">กรอกให้ครบ 25 ช่อง ({filledCount}/25)</div>
      )}
    </div>
  )
}

export function validateBoard(board: string[]): { valid: boolean; duplicates: Set<number> } {
  const names = board.map(n => n.trim()).filter(Boolean)
  if (names.length < 25) return { valid: false, duplicates: new Set() }
  const seen = new Map<string, number[]>()
  board.forEach((cell, i) => {
    const v = cell.trim().toLowerCase()
    if (!v) return
    if (!seen.has(v)) seen.set(v, [])
    seen.get(v)!.push(i)
  })
  const dupes = new Set<number>()
  seen.forEach(indices => { if (indices.length > 1) indices.forEach(i => dupes.add(i)) })
  return { valid: dupes.size === 0, duplicates: dupes }
}
