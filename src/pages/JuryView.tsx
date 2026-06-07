import { useState } from 'react'
import { useGame } from '../store'
import { getSocket } from '../socket'
import BingoBoard from '../components/BingoBoard'
import JuryVoting from '../components/JuryVoting'
import WinnerPopup from '../components/WinnerPopup'
import HomeButton from '../components/HomeButton'

export default function JuryView() {
  const { state } = useGame()
  const { phase, pendingCards, currentClue, mySocketId, winner,
    myCharacterBoard, myMarkedCells, myBingoLines } = state
  const socket = getSocket()
  const [showWinner, setShowWinner] = useState(false)

  if (winner && !showWinner) setShowWinner(true)

  const forwardedCards = pendingCards.filter(
    c => c.verdict === 'forwarded' && c.revealed && !c.juryVotes[mySocketId]
  )

  function handleVote(playerId: string, vote: 'approve' | 'reject') {
    socket.emit('jury_vote', { playerId, vote })
  }

  return (
    <div className="min-h-dvh bg-bg flex flex-col">
      {/* Header */}
      <div className="border-b border-gold/10 px-4 py-3 flex items-center justify-between">
        <HomeButton />
        <div className="flex items-center gap-2">
          <span className="text-yellow text-sm font-fredoka">⚖️ Jury</span>
          <div className={`px-3 py-1 rounded-full font-fredoka text-xs font-bold ${
            phase === 'SETUP' ? 'bg-yellow/20 text-yellow' :
            phase === 'SPIN' ? 'bg-gold/20 text-gold' :
            'bg-green/20 text-green'
          }`}>{phase}</div>
        </div>
      </div>

      <div className="flex flex-col items-center gap-5 p-4 pb-8">
        {/* Current clue */}
        {currentClue && (
          <div className="bg-surface border border-gold/30 rounded-3xl px-6 py-3 text-center w-full max-w-sm">
            <div className="text-muted text-xs uppercase tracking-wider mb-1">Clue ล่าสุด</div>
            <div className="font-fredoka text-4xl font-bold text-gold">#{currentClue.number}</div>
            <div className="text-cream text-base mt-1">{currentClue.description}</div>
          </div>
        )}

        {/* Forwarded cards to vote */}
        {forwardedCards.length > 0 ? (
          <div className="w-full max-w-sm flex flex-col gap-4">
            {forwardedCards.map(card => (
              <JuryVoting
                key={card.playerId}
                card={card}
                mySocketId={mySocketId}
                onVote={(vote) => handleVote(card.playerId, vote)}
              />
            ))}
          </div>
        ) : (
          <div className="bg-surface/50 rounded-3xl p-8 text-center max-w-sm w-full">
            <div className="text-4xl mb-3">⚖️</div>
            <div className="text-muted">รอ Host Forward case มา...</div>
          </div>
        )}

        {/* Own board (jury also has a character board) */}
        {myCharacterBoard.some(c => c) && (
          <div className="flex flex-col items-center gap-2">
            <div className="text-muted text-xs font-fredoka">ตารางของคุณ</div>
            <BingoBoard cells={myCharacterBoard} markedCells={myMarkedCells} bingoLines={myBingoLines} size="sm" />
          </div>
        )}
      </div>

      {/* Winner popup */}
      {showWinner && winner && (
        <WinnerPopup
          winner={winner}
          isHost={false}
          onContinue={() => setShowWinner(false)}
          onEndGame={() => {}}
          onReSession={() => {}}
        />
      )}
    </div>
  )
}
