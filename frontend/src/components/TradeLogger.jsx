import { useState, useRef, useEffect } from 'react'
import api from '../api.js'
import { useJournal } from '../context/JournalContext.jsx'

const QUESTIONS = [
  { id: 'instrument', text: 'What did you trade?', placeholder: 'NIFTY, BANKNIFTY, RELIANCE…' },
  { id: 'direction', text: 'Long or Short?', placeholder: 'Long / Short' },
  { id: 'entry_price', text: 'What was your entry price?', placeholder: '22500' },
  { id: 'exit_price', text: 'What was your exit price?', placeholder: '22680' },
  { id: 'quantity', text: 'How many lots/shares?', placeholder: '50' },
  { id: 'trade_type', text: 'Intraday or Swing?', placeholder: 'Intraday / Swing' },
  { id: 'strategy', text: 'Which setup did you use?', placeholder: 'EMA breakout, S/R, VWAP…' },
  { id: 'emotion', text: 'How were you feeling before the trade?', placeholder: 'Calm, Anxious, Excited…' },
  { id: 'rule_violation', text: 'Any rule violations? (or "None")', placeholder: 'None' },
]

// Index of the strategy question
const STRATEGY_Q_INDEX = 6

function formatINR(amount) {
  const abs = Math.abs(amount)
  const formatted = new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR',
    minimumFractionDigits: 0, maximumFractionDigits: 0,
  }).format(abs)
  return amount < 0 ? `-${formatted}` : formatted
}

export default function TradeLogger() {
  const { activeJournal } = useJournal()
  const [messages, setMessages] = useState([])
  const [currentQ, setCurrentQ] = useState(0)
  const [answers, setAnswers] = useState({})
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [done, setDone] = useState(false)
  const [strategies, setStrategies] = useState([])
  const bottomRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    setMessages([{ role: 'ai', text: QUESTIONS[0].text }])
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    api.get('/strategies').then(({ data }) => setStrategies(data)).catch(() => {})
  }, [])

  const processAnswer = async (answer, questionsArr, currentIdx, currentAnswers, currentMessages) => {
    const question = questionsArr[currentIdx]
    const newMessages = [...currentMessages, { role: 'user', text: answer }]
    const newAnswers = { ...currentAnswers, [question.id]: answer }

    if (currentIdx < questionsArr.length - 1) {
      newMessages.push({ role: 'ai', text: questionsArr[currentIdx + 1].text })
      setMessages(newMessages)
      setAnswers(newAnswers)
      setCurrentQ(currentIdx + 1)
    } else {
      newMessages.push({ role: 'ai', text: 'Analysing your trade…' })
      setMessages(newMessages)
      setAnswers(newAnswers)
      setDone(true)
      setLoading(true)
      try {
        const { data } = await api.post('/ai/log-trade', {
          answers: newAnswers,
          journal_id: activeJournal?.id ?? null,
        })
        setResult(data)
        setMessages(prev => [
          ...prev.slice(0, -1),
          { role: 'ai', text: `Trade logged! Here's your summary:` },
        ])
      } catch (err) {
        setMessages(prev => [
          ...prev.slice(0, -1),
          { role: 'ai', text: `Error: ${err.response?.data?.detail || 'Failed to log trade'}` },
        ])
        setDone(false)
      } finally {
        setLoading(false)
      }
    }
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!input.trim() || loading || done) return
    const answer = input.trim()
    setInput('')
    await processAnswer(answer, QUESTIONS, currentQ, answers, messages)
  }

  const handleStrategyChip = async (name) => {
    if (loading || done) return
    setInput('')
    await processAnswer(name, QUESTIONS, currentQ, answers, messages)
  }

  const reset = () => {
    setMessages([{ role: 'ai', text: QUESTIONS[0].text }])
    setCurrentQ(0)
    setAnswers({})
    setInput('')
    setResult(null)
    setDone(false)
  }

  const currentPlaceholder = done ? '' : QUESTIONS[currentQ]?.placeholder || ''
  const showStrategyChips = !done && currentQ === STRATEGY_Q_INDEX && strategies.length > 0

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Log a Trade</div>
          <div className="page-subtitle">
            Answer 9 quick questions — done in under 30 seconds
            {activeJournal && (
              <span style={{ marginLeft: 8, color: 'var(--green)', fontWeight: 500 }}>
                · {activeJournal.name}
              </span>
            )}
          </div>
        </div>
        {done && (
          <button className="btn btn-secondary" onClick={reset}>Log Another</button>
        )}
      </div>

      <div className="chat-container">
        <div className="chat-messages">
          {messages.map((msg, i) => (
            <div key={i} className={`chat-bubble ${msg.role === 'ai' ? 'ai' : 'user'}`}>
              <div className={`chat-avatar ${msg.role === 'ai' ? '' : 'user-avatar'}`}>
                {msg.role === 'ai' ? 'AI' : 'U'}
              </div>
              <div className="chat-text">{msg.text}</div>
            </div>
          ))}

          {result && (
            <div className={`trade-result ${result.outcome}`}>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                {result.instrument} · {result.direction} · {result.outcome.toUpperCase()}
                {result.strategy && ` · ${result.strategy}`}
              </div>
              <div className={`trade-result-pnl ${result.pnl >= 0 ? 'positive' : 'negative'}`}>
                {result.pnl >= 0 ? '+' : ''}{formatINR(result.pnl)}
              </div>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
                Entry ₹{result.entry_price?.toLocaleString('en-IN')} → Exit ₹{result.exit_price?.toLocaleString('en-IN')} · Qty {result.quantity}
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {!done && (
          <form className="chat-input-area" onSubmit={submit} style={{ flexDirection: 'column', gap: 0 }}>
            {showStrategyChips && (
              <div style={{
                display: 'flex', flexWrap: 'nowrap', overflowX: 'auto', gap: 8,
                padding: '10px 14px 8px', scrollbarWidth: 'none',
              }}>
                {strategies.map(s => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleStrategyChip(s.name)}
                    disabled={loading}
                    style={{
                      flexShrink: 0, padding: '5px 13px', borderRadius: 20,
                      border: '1px solid var(--green)', background: 'rgba(29,158,117,0.1)',
                      color: 'var(--green)', fontSize: 13, fontWeight: 500,
                      cursor: 'pointer', whiteSpace: 'nowrap', transition: 'background 0.15s',
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = 'rgba(29,158,117,0.2)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'rgba(29,158,117,0.1)'}
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            )}
            <div style={{ display: 'flex', gap: 8, padding: showStrategyChips ? '0 0 0 0' : undefined, width: '100%' }}>
              <input
                ref={inputRef}
                className="chat-input"
                value={input}
                onChange={e => setInput(e.target.value)}
                placeholder={currentPlaceholder}
                autoFocus
                disabled={loading}
                style={{ flex: 1 }}
              />
              <button className="btn btn-primary" type="submit" disabled={!input.trim() || loading}>
                Send
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
