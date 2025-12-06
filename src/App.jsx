import React, { useEffect, useMemo, useState, useRef } from 'react'

const LINES = [
  [0,1,2],[3,4,5],[6,7,8],
  [0,3,6],[1,4,7],[2,5,8],
  [0,4,8],[2,4,6]
]

function calculateWinner(squares) {
  for (const [a,b,c] of LINES) {
    if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c]) {
      return { winner: squares[a], line: [a,b,c] }
    }
  }
  if (squares.every(Boolean)) return { winner: null, line: [] }
  return null
}

function bestMove(squares, player) {
  const cache = new Map()
  function mm(board, turn) {
    const key = board.join('') + turn
    if (cache.has(key)) return cache.get(key)
    const res = calculateWinner(board)
    if (res) {
      if (res.winner === 'X') return { score: 1 }
      if (res.winner === 'O') return { score: -1 }
      return { score: 0 }
    }
    const moves = []
    for (let i=0;i<9;i++){
      if (!board[i]){
        const nb = board.slice(); nb[i] = turn
        const next = mm(nb, turn === 'X' ? 'O' : 'X')
        moves.push({ i, score: next.score })
      }
    }
    let best
    if (turn === 'X') best = moves.reduce((a,b)=> a.score > b.score ? a : b)
    else best = moves.reduce((a,b)=> a.score < b.score ? a : b)
    cache.set(key, best)
    return best
  }
  const pick = mm(squares, player)
  return pick?.i ?? null
}

function useLocalStorage(key, initial) {
  const [state, setState] = useState(()=> {
    try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : initial } catch(e){ return initial }
  })
  useEffect(()=> { try{ localStorage.setItem(key, JSON.stringify(state)) }catch(e){} },[key,state])
  return [state, setState]
}

function Square({value, onClick, highlight, idx}) {
  return (
    <button
      onClick={onClick}
      className={`
        relative w-24 h-24 md:w-32 md:h-32 rounded-2xl
        bg-gradient-to-b from-zinc-800/80 to-zinc-900/90
        border border-zinc-700/60 backdrop-blur-xl
        shadow-2xl shadow-black/50
        transition-all duration-300 group
        ${highlight 
          ? 'ring-4 ring-emerald-500/70 shadow-emerald-500/40 scale-105' 
          : 'hover:scale-105 hover:border-zinc-500 hover:shadow-xl'
        }
        active:scale-95
      `}
    >
     
      <div className="absolute inset-0 rounded-2xl bg-gradient-to-b from-emerald-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
      

      <span className={`
        absolute inset-0 flex items-center justify-center text-6xl md:text-8xl font-black
        bg-clip-text text-transparent drop-shadow-2xl
        ${value === 'X' 
          ? 'bg-gradient-to-br from-cyan-400 to-emerald-400' 
          : value === 'O'
          ? 'bg-gradient-to-br from-rose-400 to-pink-500'
          : ''
        }
        ${highlight ? 'animate-pulse' : ''}
      `}>
        {value}
      </span>

     
      {highlight && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-2xl">
          {[...Array(8)].map((_, i) => (
            <div
              key={i}
              className="absolute w-1 h-1 bg-emerald-300 rounded-full animate-ping"
              style={{
                top: `${Math.random() * 100}%`,
                left: `${Math.random() * 100}%`,
                animationDelay: `${i * 0.1}s`,
                animationDuration: '1.5s'
              }}
            />
          ))}
        </div>
      )}
    </button>
  )
}

export default function App() {
  const [history, setHistory] = useLocalStorage('ttt:history', [{squares: Array(9).fill(null), turn: 'X'}])
  const [step, setStep] = useLocalStorage('ttt:step', 0)
  const [mode, setMode] = useLocalStorage('ttt:mode', 'local')
  const [scores, setScores] = useLocalStorage('ttt:scores', {X:0,O:0,draws:0})
  const [lastMove, setLastMove] = useState(null)

  const current = history[step]
  const winnerInfo = useMemo(()=> calculateWinner(current.squares), [current.squares])
  const nextPlayer = current.turn
  const isGameOver = winnerInfo !== null

  useEffect(()=> {
    if (mode === 'ai' && !isGameOver && nextPlayer === 'O') {
      const i = bestMove(current.squares, 'O')
      if (i !== null) setTimeout(()=> handleMove(i), 600)
    }
  }, [mode, nextPlayer, isGameOver, current.squares])

  function handleMove(i){
    if (isGameOver || current.squares[i]) return
    const sq = current.squares.slice()
    sq[i] = nextPlayer
    const newTurn = nextPlayer === 'X' ? 'O' : 'X'
    const newHistory = history.slice(0, step+1).concat([{squares: sq, turn: newTurn}])
    setHistory(newHistory)
    setStep(prev=> prev+1)
    setLastMove(i)

    const res = calculateWinner(sq)
    if (res) {
      if (res.winner === 'X') setScores(s => ({...s, X: s.X+1}))
      else if (res.winner === 'O') setScores(s => ({...s, O: s.O+1}))
      else setScores(s => ({...s, draws: s.draws+1}))
    }
  }

  function jumpTo(s){ setStep(s); setLastMove(null) }
  function reset(full=false){
    if (full) setScores({X:0,O:0,draws:0})
    setHistory([{squares: Array(9).fill(null), turn: 'X'}])
    setStep(0)
    setLastMove(null)
  }

  return (
    <>
      <div className="min-h-screen bg-gradient-to-b from-zinc-950 via-zinc-900 to-black flex items-center justify-center p-6">
        
        
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-0 -left-40 w-96 h-96 bg-emerald-600/20 rounded-full blur-3xl animate-pulse" />
          <div className="absolute bottom-0 -right-40 w-96 h-96 bg-rose-600/20 rounded-full blur-3xl animate-pulse delay-1000" />
        </div>

        <div className="relative z-10 max-w-5xl w-full grid grid-cols-1 lg:grid-cols-3 gap-10">

          
          <div className="lg:col-span-2">
            <div className="bg-black/40 backdrop-blur-2xl rounded-3xl border border-zinc-800/80 shadow-2xl p-10">
              
              <div className="text-center mb-10">
                <h1 className="text-6xl md:text-7xl font-black bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 via-emerald-400 to-rose-400">
                  Tic Tac Toe
                </h1>
                <p className="mt-3 text-zinc-400 text-lg">
                  {mode === 'ai' ? 'Against Unbeatable AI' : mode === 'pass' ? 'Pass & Play' : 'Local 2-Player'}
                </p>
              </div>

              <div className="flex justify-center">
                <div className="grid grid-cols-3 gap-6 p-10 rounded-3xl bg-zinc-900/60 border border-zinc-800">
                  {current.squares.map((val, i) => (
                    <Square
                      key={i}
                      idx={i}
                      value={val}
                      onClick={() => handleMove(i)}
                      highlight={winnerInfo?.line?.includes(i) || i === lastMove}
                    />
                  ))}
                </div>
              </div>

              {winnerInfo && (
                <div className="mt-12 text-center">
                  <h2 className="text-4xl font-bold text-white mb-4">
                    {winnerInfo.winner ? `${winnerInfo.winner} Wins!` : "Draw!"}
                  </h2>
                  <div className="flex justify-center gap-6 mt-8">
                    <button onClick={() => reset(false)} className="px-10 py-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-white font-bold shadow-lg transform hover:scale-105 transition duration-300">
                      Play Again
                    </button>
                    <button onClick={() => reset(true)} className="px-10 py-4 rounded-2xl border border-zinc-600 text-zinc-300 hover:bg-zinc-800 font-bold transition">
                      Reset Scores
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

        
          <div className="space-y-8">

            
            <div className="bg-zinc-900/70 backdrop-blur-xl rounded-2xl border border-zinc-800 p-6">
              <h3 className="text-xl font-bold text-white mb-4">Game Mode</h3>
              <select
                value={mode}
                onChange={(e) => { setMode(e.target.value); reset(); }}
                className="w-full p-4 rounded-xl bg-zinc-800/80 border border-zinc-700 text-white focus:outline-none focus:border-emerald-500 transition"
              >
                <option value="local">Local 2-Player</option>
                <option value="ai">vs AI (Impossible)</option>
                <option value="pass">Pass & Play</option>
              </select>
            </div>

          
            <div className="bg-zinc-900/70 backdrop-blur-xl rounded-2xl border border-zinc-800 p-6">
              <h3 className="text-2xl font-bold text-white text-center mb-6">Scoreboard</h3>
              <div className="grid grid-cols-3 gap-6">
                <div className="text-center">
                  <div className="text-5xl font-black text-cyan-400">X</div>
                  <div className="text-4xl font-bold text-white mt-2">{scores.X}</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-semibold text-zinc-500">Draw</div>
                  <div className="text-4xl font-bold text-white mt-2">{scores.draws}</div>
                </div>
                <div className="text-center">
                  <div className="text-5xl font-black text-rose-400">O</div>
                  <div className="text-4xl font-bold text-white mt-2">{scores.O}</div>
                </div>
              </div>
            </div>

          
            <div className="bg-zinc-900/70 backdrop-blur-xl rounded-2xl border border-zinc-800 p-6 max-h-64 overflow-y-auto">
              <h3 className="text-xl font-bold text-white mb-4">Move History</h3>
              <div className="space-y-2">
                {history.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => jumpTo(i)}
                    className={`w-full text-left p-3 rounded-lg text-sm transition ${
                      i === step 
                        ? 'bg-emerald-500/20 border border-emerald-500 text-emerald-300' 
                        : 'hover:bg-zinc-800 border border-transparent text-zinc-400'
                    }`}
                  >
                    Move {i === 0 ? 'Start' : i} → {i === step ? 'Current' : history[i].turn + "'s turn"}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}