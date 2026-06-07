interface Props {
  qrUrl: string
  sessionCode: string
  joinUrl: string
}

export default function QRCodeDisplay({ qrUrl, sessionCode, joinUrl }: Props) {
  return (
    <div className="flex flex-col items-center gap-3">
      {qrUrl && (
        <img src={qrUrl} alt="QR Code" className="rounded-3xl border-2 border-gold/30" style={{ width: 400, height: 400 }} />
      )}
      <div className="text-center">
        <div className="text-muted text-sm uppercase tracking-widest mb-2">Session Code</div>
        <div className="font-fredoka text-6xl font-bold text-gold tracking-[0.3em]">{sessionCode}</div>
      </div>
      <div className="text-muted text-sm">{joinUrl}</div>
    </div>
  )
}
