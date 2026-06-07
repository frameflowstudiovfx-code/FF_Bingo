import { useState } from 'react'
import { getSocket } from '../socket'

export default function Home() {
  const [mode, setMode] = useState<'choose' | 'join'>('choose')
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')

  const socket = getSocket()

  function handleHost() {
    socket.emit('create_session')
  }

  function handleJoin() {
    if (!name.trim()) { setError('ใส่ชื่อด้วย'); return }
    if (!code.trim()) { setError('ใส่ session code ด้วย'); return }
    setError('')
    socket.emit('join_session', { code: code.toUpperCase().trim(), name: name.trim() })
  }

  socket.once('error', (data: { message: string }) => {
    setError(data.message)
  })

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center px-4 py-8 bg-bg">
      {/* Logo */}
      <div className="text-center mb-10">
        <div className="font-fredoka text-7xl font-bold mb-2" style={{
          background: 'linear-gradient(135deg, #B58C47, #FFD93D, #B58C47)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
        }}>
          FF BINGO
        </div>
        <div className="text-muted text-sm tracking-widest uppercase">Frameflow Party Game</div>
      </div>

      {mode === 'choose' ? (
        <div className="flex flex-col gap-4 w-full max-w-xs">
          <button
            onClick={handleHost}
            className="py-5 rounded-2xl font-fredoka font-bold text-xl text-bg transition-all hover:scale-105 active:scale-95"
            style={{ background: 'linear-gradient(135deg, #B58C47, #D4A85A)' }}
          >
            🖥️ สร้าง Session (Host)
          </button>
          <button
            onClick={() => setMode('join')}
            className="py-5 rounded-2xl font-fredoka font-bold text-xl text-cream border-2 border-gold/40 hover:border-gold/80 hover:bg-gold/10 transition-all"
          >
            📱 เข้าร่วมเกม (Player)
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-4 w-full max-w-xs">
          <button
            onClick={() => setMode('choose')}
            className="text-muted text-sm self-start hover:text-cream transition-colors"
          >
            ← กลับ
          </button>

          <div className="flex flex-col gap-2">
            <label className="text-muted text-sm font-fredoka">ชื่อของคุณ</label>
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="เช่น ฟีฟ่า"
              maxLength={20}
              className="w-full py-3 px-4 rounded-2xl bg-surface border-2 border-surface/60 focus:border-gold/60 outline-none text-cream font-mitr text-lg transition-colors"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-muted text-sm font-fredoka">Session Code</label>
            <input
              value={code}
              onChange={e => setCode(e.target.value.toUpperCase())}
              placeholder="XXXXX"
              maxLength={5}
              className="w-full py-3 px-4 rounded-2xl bg-surface border-2 border-surface/60 focus:border-gold/60 outline-none text-cream font-fredoka text-2xl text-center tracking-[0.3em] transition-colors uppercase"
            />
          </div>

          {error && <div className="text-red text-sm text-center">{error}</div>}

          <button
            onClick={handleJoin}
            className="py-4 rounded-2xl font-fredoka font-bold text-xl text-bg transition-all hover:scale-105 active:scale-95 mt-2"
            style={{ background: 'linear-gradient(135deg, #B58C47, #D4A85A)' }}
          >
            เข้าร่วม →
          </button>
        </div>
      )}
      <div className="text-muted text-xs mt-8">Created by Thanapat C. @2026</div>
    </div>
  )
}
