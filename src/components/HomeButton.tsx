import { useGame } from '../store'
import { getSocket } from '../socket'

export default function HomeButton() {
  const { dispatch } = useGame()
  const socket = getSocket()

  function handleHome() {
    socket.emit('end_game')
    socket.disconnect()
    dispatch({ type: 'RESET' })
    // reconnect fresh for next session
    setTimeout(() => socket.connect(), 100)
  }

  return (
    <button
      onClick={handleHome}
      className="font-fredoka text-xl font-bold text-gold hover:text-gold-light transition-colors cursor-pointer"
    >
      FF BINGO
    </button>
  )
}
