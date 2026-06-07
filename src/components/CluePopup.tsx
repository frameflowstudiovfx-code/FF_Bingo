interface Props {
  number: number
  description: string
  onClose: () => void
}

export default function CluePopup({ number, description, onClose }: Props) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-surface border-2 border-gold/50 rounded-3xl p-10 max-w-lg w-full mx-4 text-center shadow-[0_0_80px_rgba(181,140,71,0.4)]"
        onClick={e => e.stopPropagation()}
      >
        <div className="text-muted text-base uppercase tracking-widest mb-3">หมายเลข</div>
        <div className="font-fredoka font-bold text-gold mb-4" style={{ fontSize: '9rem', lineHeight: 1 }}>
          {number}
        </div>
        <div className="w-20 h-0.5 bg-gold/30 mx-auto mb-5" />
        <div className="text-cream text-3xl font-mitr leading-relaxed mb-8">
          {description}
        </div>
        <button
          onClick={onClose}
          className="bg-gold text-bg font-fredoka font-bold text-xl px-12 py-4 rounded-2xl hover:bg-gold-light transition-colors"
        >
          ตกลง
        </button>
      </div>
    </div>
  )
}
