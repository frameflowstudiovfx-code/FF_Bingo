import { useState } from 'react'
import { useGame } from '../store'
import { getSocket } from '../socket'
import QRCodeDisplay from '../components/QRCodeDisplay'
import HomeButton from '../components/HomeButton'

const TIMER_OPTIONS = [
  { label: '3 นาที', value: 180 },
  { label: '5 นาที', value: 300 },
  { label: '10 นาที', value: 600 },
  { label: '15 นาที', value: 900 },
  { label: '20 นาที', value: 1200 },
]

export default function Lobby() {
  const { state } = useGame()
  const { myRole, players, jury, qrUrl, sessionCode, joinUrl, setupTimerDuration } = state
  const isHost = myRole === 'host'
  const socket = getSocket()
  const [selectedTimer, setSelectedTimer] = useState(setupTimerDuration || 900)

  function handleTimerChange(value: number) {
    setSelectedTimer(value)
    socket.emit('set_timer', { duration: value })
  }

  function handleAssignJury(playerId: string) {
    socket.emit('assign_jury', { playerId })
  }

  function handleRemoveJury(playerId: string) {
    socket.emit('remove_jury', { playerId })
  }

  function handleStartGame() {
    socket.emit('start_game')
  }

  const canStart = players.length >= 1

  return (
    <div className="min-h-dvh flex flex-col bg-bg">
      {isHost ? (
        // ── HOST LOBBY ──────────────────────────────────────────────────────
        <div className="grid grid-cols-2 min-h-dvh divide-x divide-gold/10">

          {/* Column 1 — QR + Session Code, centered */}
          <div className="flex flex-col items-center justify-center gap-6 p-10 bg-surface/30">
            <HomeButton />
            <QRCodeDisplay qrUrl={qrUrl} sessionCode={sessionCode} joinUrl={joinUrl} />
            <div className="text-muted text-xs text-center">
              สแกน QR หรือกรอก Session Code เพื่อเข้าร่วม
            </div>
          </div>

          {/* Column 2 — Players + Timer + Start */}
          <div className="flex flex-col p-8 gap-6">
            <div className="flex items-center justify-between">
              <h2 className="font-fredoka text-2xl font-bold text-cream">
                Lobby ({players.length} คน)
              </h2>
              <div className="text-muted text-sm">Jury: {jury.length}/3</div>
            </div>

            {/* Player list */}
            <div className="flex flex-col gap-2 flex-1">
              {players.length === 0 ? (
                <div className="text-muted text-center py-8">รอ player เข้าร่วม...</div>
              ) : (
                players.map(p => (
                  <div key={p.socketId} className="flex items-center justify-between bg-surface rounded-2xl px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-2 h-2 rounded-full ${p.role === 'jury' ? 'bg-yellow' : 'bg-green'}`} />
                      <span className="font-mitr text-cream">{p.name}</span>
                      {p.role === 'jury' && (
                        <span className="text-xs bg-yellow/20 text-yellow px-2 py-0.5 rounded-full font-fredoka">
                          ⚖️ Jury
                        </span>
                      )}
                    </div>
                    <div className="flex gap-2">
                      {p.role !== 'jury' ? (
                        jury.length < 3 && (
                          <button
                            onClick={() => handleAssignJury(p.socketId)}
                            className="text-xs text-muted hover:text-yellow border border-muted/20 hover:border-yellow/40 px-2 py-1 rounded-xl transition-colors"
                          >
                            + Jury
                          </button>
                        )
                      ) : (
                        <button
                          onClick={() => handleRemoveJury(p.socketId)}
                          className="text-xs text-muted hover:text-red border border-muted/20 hover:border-red/40 px-2 py-1 rounded-xl transition-colors"
                        >
                          ลบออก
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Timer config */}
            <div className="bg-surface rounded-2xl p-4">
              <div className="font-fredoka text-gold mb-3">⏱️ เวลา Setup</div>
              <div className="flex flex-wrap gap-2">
                {TIMER_OPTIONS.map(opt => (
                  <button
                    key={opt.value}
                    onClick={() => handleTimerChange(opt.value)}
                    className={`px-3 py-1.5 rounded-xl text-sm font-fredoka transition-colors ${
                      selectedTimer === opt.value
                        ? 'bg-gold text-bg'
                        : 'bg-bg text-muted hover:text-cream border border-muted/20'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Start button */}
            <button
              onClick={handleStartGame}
              disabled={!canStart}
              className={`py-4 rounded-2xl font-fredoka font-bold text-xl transition-all ${
                canStart
                  ? 'text-bg hover:scale-105 active:scale-95'
                  : 'bg-muted/20 text-muted cursor-not-allowed'
              }`}
              style={canStart ? { background: 'linear-gradient(135deg, #B58C47, #D4A85A)' } : {}}
            >
              {canStart ? '🎮 เริ่มเกม!' : 'รอ player อย่างน้อย 1 คน'}
            </button>
          </div>
        </div>
      ) : (
        // ── PLAYER LOBBY ────────────────────────────────────────────────────
        <div className="flex flex-col items-center justify-center min-h-dvh px-6 gap-8">
          <HomeButton />

          <div className="bg-surface rounded-3xl p-6 w-full max-w-sm text-center">
            <div className="text-muted text-sm mb-1">Session</div>
            <div className="font-fredoka text-3xl font-bold text-gold tracking-widest">{sessionCode}</div>
          </div>

          <div className="bg-surface rounded-3xl p-6 w-full max-w-sm">
            <div className="font-fredoka text-gold mb-3 text-center">ผู้เล่น ({players.length})</div>
            <div className="flex flex-col gap-2">
              {players.map(p => (
                <div key={p.socketId} className="flex items-center gap-2 text-cream">
                  <div className={`w-2 h-2 rounded-full ${p.role === 'jury' ? 'bg-yellow' : 'bg-green'}`} />
                  <span className="font-mitr">{p.name}</span>
                  {p.role === 'jury' && <span className="text-xs text-yellow ml-auto">⚖️ Jury</span>}
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 text-muted">
            <div className="w-2 h-2 rounded-full bg-gold animate-pulse" />
            <span className="text-sm">รอ Host เริ่มเกม...</span>
          </div>
        </div>
      )}
    </div>
  )
}
