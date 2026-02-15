import { useState, useEffect, useRef, useCallback } from 'react'
import { pickRandom } from './words'
import { saveResult, getResults, type SessionResult } from './storage'
import ForgettingCurve from './ForgettingCurve'

type Phase = 'intro' | 'study' | 'test1' | 'reinforcement' | 'waiting' | 'test2' | 'results'

function normalize(w: string) { return w.trim().toLowerCase().replace(/[^a-z]/g, '') }

function matchWord(input: string, words: string[]): string | null {
  const n = normalize(input)
  if (!n) return null
  return words.find(w => normalize(w) === n) || null
}

export default function App() {
  const [phase, setPhase] = useState<Phase>('intro')
  const [words, setWords] = useState<string[]>([])
  const [reinforced, setReinforced] = useState<string[]>([])
  const [notReinforced, setNotReinforced] = useState<string[]>([])
  const [timer, setTimer] = useState(30)
  const [input, setInput] = useState('')
  const [recalled1, setRecalled1] = useState<string[]>([])
  const [recalled2, setRecalled2] = useState<string[]>([])
  const [waitTime, setWaitTime] = useState(300) // 5 min
  const [result, setResult] = useState<SessionResult | null>(null)
  const [history, setHistory] = useState<SessionResult[]>([])
  const [showHistory, setShowHistory] = useState(false)
  const [showEducation, setShowEducation] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const timerRef = useRef<ReturnType<typeof setInterval>>(undefined)

  useEffect(() => { setHistory(getResults()) }, [])

  // Study timer
  useEffect(() => {
    if (phase === 'study') {
      setTimer(30)
      timerRef.current = setInterval(() => {
        setTimer(t => {
          if (t <= 1) { clearInterval(timerRef.current!); setPhase('test1'); return 0 }
          return t - 1
        })
      }, 1000)
      return () => clearInterval(timerRef.current!)
    }
  }, [phase])

  // Wait timer
  useEffect(() => {
    if (phase === 'waiting') {
      setWaitTime(300)
      timerRef.current = setInterval(() => {
        setWaitTime(t => {
          if (t <= 1) { clearInterval(timerRef.current!); setPhase('test2'); return 0 }
          return t - 1
        })
      }, 1000)
      return () => clearInterval(timerRef.current!)
    }
  }, [phase])

  // Reinforcement timer
  useEffect(() => {
    if (phase === 'reinforcement') {
      const t = setTimeout(() => setPhase('waiting'), 8000)
      return () => clearTimeout(t)
    }
  }, [phase])

  useEffect(() => {
    if ((phase === 'test1' || phase === 'test2') && inputRef.current) inputRef.current.focus()
  }, [phase])

  const startExperiment = () => {
    const w = pickRandom(20)
    setWords(w)
    const shuffled = [...w].sort(() => Math.random() - 0.5)
    setReinforced(shuffled.slice(0, 10))
    setNotReinforced(shuffled.slice(10))
    setRecalled1([])
    setRecalled2([])
    setResult(null)
    setPhase('study')
  }

  const handleSubmit = useCallback((isTest2: boolean) => {
    const matched = matchWord(input, words)
    if (!matched) { setInput(''); return }
    const list = isTest2 ? recalled2 : recalled1
    if (list.includes(matched)) { setInput(''); return }
    if (isTest2) setRecalled2(p => [...p, matched])
    else setRecalled1(p => [...p, matched])
    setInput('')
  }, [input, words, recalled1, recalled2])

  const finishTest1 = () => {
    setPhase('reinforcement')
  }

  const finishTest2 = () => {
    const delayMin = (300 - waitTime) / 60 || 5
    const r: SessionResult = {
      date: new Date().toISOString(),
      words,
      reinforced,
      notReinforced,
      immediateRecalled: recalled1,
      delayedRecalled: recalled2,
      immediateScore: recalled1.length,
      delayedScoreReinforced: recalled2.filter(w => reinforced.includes(w)).length,
      delayedScoreNotReinforced: recalled2.filter(w => notReinforced.includes(w)).length,
      delayMinutes: Math.round(delayMin * 10) / 10,
    }
    saveResult(r)
    setResult(r)
    setHistory(getResults())
    setPhase('results')
  }

  const shareText = result
    ? `I remembered ${result.immediateScore}/20 words immediately and ${result.delayedScoreReinforced + result.delayedScoreNotReinforced}/20 after ${result.delayMinutes} min on The Forgetting Curve test. Reinforced words: ${result.delayedScoreReinforced}/10, Unreinforced: ${result.delayedScoreNotReinforced}/10 🧠`
    : ''

  const share = () => {
    if (navigator.share) navigator.share({ text: shareText, url: location.href })
    else { navigator.clipboard.writeText(shareText + ' ' + location.href); alert('Copied to clipboard!') }
  }

  return (
    <div className="fade-in">
      {/* INTRO */}
      {phase === 'intro' && (
        <div>
          <h1 style={{ marginBottom: '.3rem' }}>The Forgetting Curve</h1>
          <p style={{ fontSize: '1.1rem', marginBottom: '1.5rem', fontStyle: 'italic' }}>
            A visual memory decay experiment
          </p>
          <div style={{ background: 'var(--paper)', border: '1.5px solid rgba(0,0,0,.08)', borderRadius: 8, padding: '1.5rem', marginBottom: '1.5rem' }}>
            <h3>How it works</h3>
            <ol style={{ paddingLeft: '1.2rem', color: 'var(--ink-light)', lineHeight: 1.8 }}>
              <li><strong>Study</strong> — 20 words for 30 seconds</li>
              <li><strong>Test</strong> — Type every word you remember</li>
              <li><strong>Reinforcement</strong> — Half the words are shown again briefly</li>
              <li><strong>Wait</strong> — 5 minutes (or skip ahead)</li>
              <li><strong>Retest</strong> — Type them again. See what stuck.</li>
            </ol>
            <p style={{ marginTop: '.8rem', fontSize: '.9rem' }}>
              Your results are plotted on Ebbinghaus's famous Forgetting Curve — proving how fast memory fades, and how spaced repetition fights it.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            <button className="primary" onClick={startExperiment}>Begin Experiment</button>
            {history.length > 0 && <button onClick={() => setShowHistory(!showHistory)}>Past Results ({history.length})</button>}
            <button onClick={() => setShowEducation(!showEducation)}>About Ebbinghaus</button>
          </div>

          {showEducation && (
            <div className="section fade-in" style={{ background: 'var(--paper)', padding: '1.5rem', borderRadius: 8, border: '1.5px solid rgba(0,0,0,.08)' }}>
              <h3>Hermann Ebbinghaus (1885)</h3>
              <p>German psychologist Hermann Ebbinghaus conducted the first scientific study of memory, using himself as the only subject. He memorized lists of nonsense syllables and tested his retention at increasing intervals.</p>
              <p style={{ marginTop: '.5rem' }}>His discovery: memory decays exponentially. Within 20 minutes, you forget ~40%. Within a day, ~70%. But each review "resets" the curve, making the memory more durable. This is the foundation of <strong>spaced repetition</strong> — the most powerful learning technique ever discovered.</p>
              <p style={{ marginTop: '.5rem' }}>The equation: <code style={{ fontFamily: 'var(--font-mono)', background: 'rgba(0,0,0,.05)', padding: '2px 6px', borderRadius: 3 }}>R = e^(-t/S)</code> where R is retention, t is time, and S is memory strength.</p>
            </div>
          )}

          {showHistory && history.length > 0 && (
            <div className="section fade-in">
              <h3>Your History</h3>
              {history.slice().reverse().map((h, i) => (
                <div key={i} style={{ background: 'var(--paper)', padding: '1rem', borderRadius: 6, marginTop: '.5rem', border: '1px solid rgba(0,0,0,.06)' }}>
                  <div style={{ fontSize: '.8rem', color: 'var(--ink-light)', fontFamily: 'var(--font-mono)' }}>
                    {new Date(h.date).toLocaleDateString()} — {new Date(h.date).toLocaleTimeString()}
                  </div>
                  <div className="stat-row">
                    <div className="stat"><div className="num">{h.immediateScore}/20</div><div className="label">Immediate</div></div>
                    <div className="stat"><div className="num" style={{ color: 'var(--orange)' }}>{h.delayedScoreReinforced}/10</div><div className="label">Reinforced</div></div>
                    <div className="stat"><div className="num" style={{ color: 'var(--gray)' }}>{h.delayedScoreNotReinforced}/10</div><div className="label">Unreinforced</div></div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* STUDY PHASE */}
      {phase === 'study' && (
        <div className="fade-in" style={{ textAlign: 'center' }}>
          <h2>Phase 1: Study</h2>
          <p style={{ margin: '0 auto .5rem' }}>Memorize these 20 words</p>
          <div className="timer-ring">{timer}s</div>
          <div style={{ width: '100%', height: 4, background: 'rgba(0,0,0,.06)', borderRadius: 2, margin: '.5rem 0 1rem' }}>
            <div style={{ width: `${(timer / 30) * 100}%`, height: '100%', background: 'var(--orange)', borderRadius: 2, transition: 'width 1s linear' }} />
          </div>
          <div className="word-grid">
            {words.map((w, i) => (
              <span key={w} className="word-chip" style={{ animationDelay: `${i * 40}ms` }}>{w}</span>
            ))}
          </div>
        </div>
      )}

      {/* TEST 1 */}
      {phase === 'test1' && (
        <div className="fade-in">
          <h2>Phase 2: Immediate Recall</h2>
          <p>Type every word you remember, one at a time. Press Enter after each.</p>
          <form onSubmit={e => { e.preventDefault(); handleSubmit(false) }} style={{ marginTop: '1rem' }}>
            <input ref={inputRef} type="text" value={input} onChange={e => setInput(e.target.value)} placeholder="Type a word..." autoComplete="off" autoCapitalize="off" />
          </form>
          <div className="recalled-list">
            {recalled1.map(w => <span key={w} className="tag remembered">✓ {w}</span>)}
          </div>
          <p style={{ fontSize: '.9rem', marginTop: '.5rem' }}>{recalled1.length}/20 recalled</p>
          <button onClick={finishTest1} style={{ marginTop: '1rem' }}>Done — I can't remember more</button>
        </div>
      )}

      {/* REINFORCEMENT */}
      {phase === 'reinforcement' && (
        <div className="fade-in" style={{ textAlign: 'center' }}>
          <h2>Phase 3: Reinforcement</h2>
          <p style={{ margin: '0 auto 1rem' }}>These 10 words are being shown again briefly. The other 10 are not.</p>
          <div className="word-grid">
            {reinforced.map(w => (
              <span key={w} className="word-chip" style={{ borderColor: 'var(--orange)', color: 'var(--orange)' }}>{w}</span>
            ))}
          </div>
          <p style={{ fontSize: '.85rem', color: 'var(--ink-light)', marginTop: '1rem' }}>This window closes automatically in a few seconds...</p>
        </div>
      )}

      {/* WAITING */}
      {phase === 'waiting' && (
        <div className="fade-in" style={{ textAlign: 'center' }}>
          <h2>Phase 4: The Wait</h2>
          <p style={{ margin: '0 auto 1rem' }}>Memory is decaying right now. Stay on this page.</p>
          <div className="timer-ring">{Math.floor(waitTime / 60)}:{(waitTime % 60).toString().padStart(2, '0')}</div>
          <p style={{ fontSize: '.85rem', color: 'var(--ink-light)', margin: '1rem auto' }}>
            Do something else. Browse another tab. Let your memory fade naturally.
          </p>
          <button onClick={() => { clearInterval(timerRef.current!); setPhase('test2') }} style={{ marginTop: '1rem' }}>
            Skip wait — test me now
          </button>
        </div>
      )}

      {/* TEST 2 */}
      {phase === 'test2' && (
        <div className="fade-in">
          <h2>Phase 5: Delayed Recall</h2>
          <p>Type every word you remember again. Let's see what stuck.</p>
          <form onSubmit={e => { e.preventDefault(); handleSubmit(true) }} style={{ marginTop: '1rem' }}>
            <input ref={inputRef} type="text" value={input} onChange={e => setInput(e.target.value)} placeholder="Type a word..." autoComplete="off" autoCapitalize="off" />
          </form>
          <div className="recalled-list">
            {recalled2.map(w => (
              <span key={w} className={`tag remembered ${reinforced.includes(w) ? 'reinforced' : ''}`}>
                ✓ {w} {reinforced.includes(w) ? '(R)' : ''}
              </span>
            ))}
          </div>
          <p style={{ fontSize: '.9rem', marginTop: '.5rem' }}>{recalled2.length}/20 recalled</p>
          <button onClick={finishTest2} style={{ marginTop: '1rem' }}>Done — Show my results</button>
        </div>
      )}

      {/* RESULTS */}
      {phase === 'results' && result && (
        <div className="fade-in">
          <h2>Your Forgetting Curve</h2>
          <ForgettingCurve
            immediateTotal={result.immediateScore}
            delayedReinforced={result.delayedScoreReinforced}
            delayedNotReinforced={result.delayedScoreNotReinforced}
            delayMinutes={result.delayMinutes}
            totalWords={20}
          />

          <div className="stat-row" style={{ justifyContent: 'center', marginTop: '1.5rem' }}>
            <div className="stat"><div className="num">{result.immediateScore}/20</div><div className="label">Immediate recall</div></div>
            <div className="stat"><div className="num" style={{ color: 'var(--orange)' }}>{result.delayedScoreReinforced}/10</div><div className="label">Reinforced</div></div>
            <div className="stat"><div className="num" style={{ color: 'var(--gray)' }}>{result.delayedScoreNotReinforced}/10</div><div className="label">Unreinforced</div></div>
          </div>

          <div className="section" style={{ background: 'var(--paper)', padding: '1.5rem', borderRadius: 8, border: '1.5px solid rgba(0,0,0,.08)' }}>
            <h3>What happened</h3>
            {result.delayedScoreReinforced > result.delayedScoreNotReinforced ? (
              <p>Reinforced words had <strong>{Math.round((result.delayedScoreReinforced / 10) * 100)}% retention</strong> vs <strong>{Math.round((result.delayedScoreNotReinforced / 10) * 100)}%</strong> for unreinforced. That brief second exposure made a measurable difference — spaced repetition works, even with just one review.</p>
            ) : result.delayedScoreReinforced === result.delayedScoreNotReinforced ? (
              <p>Interesting — both groups retained equally at <strong>{Math.round((result.delayedScoreReinforced / 10) * 100)}%</strong>. This can happen with short delays. Try again with the full 5-minute wait to see the effect more clearly.</p>
            ) : (
              <p>Surprisingly, unreinforced words scored higher this time! Memory is messy — individual variation is normal. The effect becomes clearer over multiple trials and longer delays.</p>
            )}
          </div>

          <div className="section">
            <h3>All 20 words</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.3rem' }}>
              {words.map(w => {
                const inImm = result.immediateRecalled.includes(w)
                const inDel = result.delayedRecalled.includes(w)
                const isR = reinforced.includes(w)
                return (
                  <span key={w} className={`tag ${inDel ? 'remembered' : 'forgotten'} ${isR ? 'reinforced' : ''}`}>
                    {w} {isR ? '®' : ''} {inImm ? '①' : ''} {inDel ? '②' : ''}
                  </span>
                )
              })}
            </div>
            <p style={{ fontSize: '.8rem', marginTop: '.5rem' }}>
              ® = reinforced · ① = recalled immediately · ② = recalled after delay
            </p>
          </div>

          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginTop: '1.5rem' }}>
            <button className="primary" onClick={startExperiment}>Try Again</button>
            <button onClick={share}>Share Results</button>
            <button onClick={() => { setPhase('intro'); setShowHistory(false) }}>Home</button>
          </div>
        </div>
      )}
    </div>
  )
}
