interface Props {
  cells: (string | number)[]
  markedCells: boolean[]
  bingoLines?: number[][]
  selectable?: boolean
  selectedIndex?: number | null
  onSelect?: (index: number) => void
  size?: 'sm' | 'md' | 'lg' | 'xl'
}

const HEADERS = ['B', 'I', 'N', 'G', 'O']

export default function BingoBoard({
  cells, markedCells, bingoLines = [], selectable = false,
  selectedIndex = null, onSelect, size = 'md'
}: Props) {
  const inBingoLine = new Set(bingoLines.flat())

  const cellSize = size === 'sm' ? 'w-10 h-10 text-xs' : size === 'lg' ? 'w-20 h-20 text-base' : size === 'xl' ? 'w-28 h-28 text-lg' : 'w-14 h-14 text-sm'
  const headerSize = size === 'sm' ? 'w-10 h-6 text-xs' : size === 'lg' ? 'w-20 h-8 text-lg' : size === 'xl' ? 'w-28 h-10 text-xl' : 'w-14 h-7 text-sm'

  return (
    <div className="inline-block">
      {/* Header row */}
      <div className="flex">
        {HEADERS.map(h => (
          <div key={h} className={`${headerSize} flex items-center justify-center font-fredoka font-bold text-gold`}>
            {h}
          </div>
        ))}
      </div>
      {/* Grid */}
      <div className="grid grid-cols-5 gap-1">
        {cells.map((cell, i) => {
          const marked = markedCells[i]
          const inLine = inBingoLine.has(i)
          const isSelected = selectedIndex === i

          return (
            <button
              key={i}
              onClick={() => selectable && onSelect?.(i)}
              disabled={!selectable}
              className={[
                cellSize,
                'flex items-center justify-center rounded-xl border-2 font-semibold transition-all duration-200 leading-tight text-center overflow-hidden p-0.5',
                marked && inLine
                  ? 'bg-gold border-gold text-bg bingo-cell-marked'
                  : marked
                    ? 'bg-gold/70 border-gold/70 text-bg'
                    : isSelected
                      ? 'bg-yellow/20 border-yellow text-yellow scale-105'
                      : 'bg-surface border-surface/60 text-cream hover:border-gold/50',
                selectable && !marked ? 'cursor-pointer hover:scale-105' : '',
              ].join(' ')}
            >
              <span className="truncate w-full text-center px-0.5">
                {cell || '—'}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
