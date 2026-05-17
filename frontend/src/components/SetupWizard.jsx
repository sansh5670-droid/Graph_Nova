import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api.js'
import { useJournal } from '../context/JournalContext.jsx'

const MARKET_TYPES = [
  { value: 'stocks',  label: 'Stocks',  icon: '📈', desc: 'NSE · BSE equities' },
  { value: 'options', label: 'Options', icon: '⚡', desc: 'Nifty · BankNifty options' },
  { value: 'futures', label: 'Futures', icon: '🔮', desc: 'Index and commodity futures' },
  { value: 'crypto',  label: 'Crypto',  icon: '₿',  desc: 'Bitcoin · Ethereum · altcoins' },
  { value: 'forex',   label: 'Forex',   icon: '💱', desc: 'Currency pairs' },
  { value: 'other',   label: 'Other',   icon: '📊', desc: 'Everything else' },
]

const STARTER_STRATEGIES = [
  'VWAP Reclaim', 'EMA Breakout', 'ORB 15m', 'S/R Bounce', 'Trend Follow',
  'Gap Fill', 'Breakout Retest', 'Scalp', 'Opening Range', 'CPR Trade',
]

const COLORS = ['#1D9E75', '#3B82F6', '#8B5CF6', '#F59E0B', '#EF4444', '#EC4899']

export default function SetupWizard() {
  const navigate = useNavigate()
  const { addJournal } = useJournal()

  const [step, setStep] = useState(1)
  const [journalName, setJournalName] = useState('')
  const [marketType, setMarketType] = useState('stocks')
  const [color, setColor] = useState('#1D9E75')
  const [selectedStrategies, setSelectedStrategies] = useState([])
  const [customStrategy, setCustomStrategy] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const toggleStrategy = (name) => {
    setSelectedStrategies(prev =>
      prev.includes(name) ? prev.filter(s => s !== name) : [...prev, name]
    )
  }

  const addCustomStrategy = () => {
    const s = customStrategy.trim()
    if (!s) return
    if (!selectedStrategies.includes(s)) {
      setSelectedStrategies(prev => [...prev, s])
    }
    setCustomStrategy('')
  }

  const handleStep1Next = () => {
    if (!journalName.trim()) {
      setError('Please enter a journal name')
      return
    }
    setError('')
    setStep(2)
  }

  const handleFinish = async () => {
    setSaving(true)
    setError('')
    try {
      // Create journal
      const { data: journal } = await api.post('/journals', {
        name: journalName.trim(),
        market_type: marketType,
        color,
        is_default: true,
      })
      addJournal(journal)

      // Create strategies
      if (selectedStrategies.length > 0) {
        await Promise.all(
          selectedStrategies.map(name =>
            api.post('/strategies', { name })
          )
        )
      }

      navigate('/app/')
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to save. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const handleSkip = () => {
    navigate('/app/')
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
      <div style={{ width: '100%', maxWidth: 560, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: '40px 36px' }}>

        {/* Progress */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 32 }}>
          {[1, 2].map(n => (
            <div key={n} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{
                width: 28, height: 28, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 12, fontWeight: 700,
                background: step >= n ? 'var(--green)' : 'var(--surface-raised)',
                color: step >= n ? '#fff' : 'var(--text-muted)',
                border: step >= n ? 'none' : '1px solid var(--border)',
              }}>
                {step > n ? '✓' : n}
              </div>
              {n < 2 && (
                <div style={{ width: 40, height: 2, background: step > n ? 'var(--green)' : 'var(--border)', borderRadius: 2 }} />
              )}
            </div>
          ))}
          <span style={{ marginLeft: 8, fontSize: 13, color: 'var(--text-muted)' }}>
            Step {step} of 2
          </span>
        </div>

        {/* Step 1: Create Journal */}
        {step === 1 && (
          <>
            <div style={{ marginBottom: 28 }}>
              <h2 style={{ fontSize: 22, fontWeight: 700, margin: '0 0 6px', color: 'var(--text-primary)' }}>Create your first journal</h2>
              <p style={{ fontSize: 14, color: 'var(--text-muted)', margin: 0 }}>Give it a name and pick your market. You can create more journals later.</p>
            </div>

            <div className="form-group">
              <label className="form-label">Journal name</label>
              <input
                className="form-input"
                value={journalName}
                onChange={e => setJournalName(e.target.value)}
                placeholder="e.g. NSE Options, Crypto, Forex"
                onKeyDown={e => e.key === 'Enter' && handleStep1Next()}
                autoFocus
              />
            </div>

            <div className="form-group" style={{ marginTop: 20 }}>
              <label className="form-label">Market type</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginTop: 8 }}>
                {MARKET_TYPES.map(mt => (
                  <button
                    key={mt.value}
                    type="button"
                    onClick={() => setMarketType(mt.value)}
                    style={{
                      padding: '12px 8px',
                      borderRadius: 10,
                      border: marketType === mt.value ? `2px solid var(--green)` : '1px solid var(--border)',
                      background: marketType === mt.value ? 'rgba(29,158,117,0.08)' : 'var(--surface-raised)',
                      cursor: 'pointer',
                      textAlign: 'center',
                      transition: 'all 0.15s',
                    }}
                  >
                    <div style={{ fontSize: 22, marginBottom: 4 }}>{mt.icon}</div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{mt.label}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{mt.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group" style={{ marginTop: 20 }}>
              <label className="form-label">Accent color</label>
              <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
                {COLORS.map(c => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    style={{
                      width: 32, height: 32, borderRadius: '50%', background: c,
                      border: color === c ? '3px solid var(--text-primary)' : '3px solid transparent',
                      cursor: 'pointer', outline: 'none', boxSizing: 'border-box',
                      boxShadow: color === c ? `0 0 0 2px var(--surface), 0 0 0 4px ${c}` : 'none',
                      transition: 'all 0.15s',
                    }}
                  />
                ))}
              </div>
            </div>

            {error && <div style={{ color: 'var(--red)', fontSize: 13, marginTop: 12 }}>{error}</div>}

            <div style={{ display: 'flex', gap: 10, marginTop: 28 }}>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={handleStep1Next}>
                Next: Add strategies →
              </button>
              <button className="btn btn-secondary" onClick={handleSkip}>
                Skip
              </button>
            </div>
          </>
        )}

        {/* Step 2: Strategies */}
        {step === 2 && (
          <>
            <div style={{ marginBottom: 28 }}>
              <h2 style={{ fontSize: 22, fontWeight: 700, margin: '0 0 6px', color: 'var(--text-primary)' }}>Add your strategies</h2>
              <p style={{ fontSize: 14, color: 'var(--text-muted)', margin: 0 }}>Pick your go-to setups. These will appear as quick chips when logging trades.</p>
            </div>

            <div style={{ marginBottom: 16 }}>
              <label className="form-label" style={{ marginBottom: 10, display: 'block' }}>Common strategies</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {STARTER_STRATEGIES.map(name => {
                  const selected = selectedStrategies.includes(name)
                  return (
                    <button
                      key={name}
                      type="button"
                      onClick={() => toggleStrategy(name)}
                      style={{
                        padding: '6px 14px', borderRadius: 20, fontSize: 13, fontWeight: 500,
                        border: selected ? '1px solid var(--green)' : '1px solid var(--border)',
                        background: selected ? 'rgba(29,158,117,0.12)' : 'var(--surface-raised)',
                        color: selected ? 'var(--green)' : 'var(--text-secondary)',
                        cursor: 'pointer', transition: 'all 0.15s',
                      }}
                    >
                      {selected && '✓ '}{name}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="form-group" style={{ marginTop: 20 }}>
              <label className="form-label">Add a custom strategy</label>
              <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                <input
                  className="form-input"
                  value={customStrategy}
                  onChange={e => setCustomStrategy(e.target.value)}
                  placeholder="e.g. PDH Reclaim, VWAP Fade…"
                  onKeyDown={e => e.key === 'Enter' && addCustomStrategy()}
                  style={{ flex: 1 }}
                />
                <button className="btn btn-secondary" type="button" onClick={addCustomStrategy}>
                  Add
                </button>
              </div>
            </div>

            {selectedStrategies.length > 0 && (
              <div style={{ marginTop: 16, padding: '10px 14px', background: 'var(--surface-raised)', borderRadius: 8, border: '1px solid var(--border)' }}>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>Selected ({selectedStrategies.length})</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {selectedStrategies.map(name => (
                    <span
                      key={name}
                      style={{
                        padding: '3px 10px', borderRadius: 12, fontSize: 12,
                        background: 'rgba(29,158,117,0.12)', color: 'var(--green)',
                        border: '1px solid rgba(29,158,117,0.3)',
                        display: 'flex', alignItems: 'center', gap: 4,
                      }}
                    >
                      {name}
                      <button
                        type="button"
                        onClick={() => toggleStrategy(name)}
                        style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0, fontSize: 11, lineHeight: 1 }}
                      >
                        ✕
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {error && <div style={{ color: 'var(--red)', fontSize: 13, marginTop: 12 }}>{error}</div>}

            <div style={{ display: 'flex', gap: 10, marginTop: 28 }}>
              <button className="btn btn-secondary" onClick={() => setStep(1)}>
                ← Back
              </button>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={handleFinish} disabled={saving}>
                {saving ? 'Setting up…' : 'Finish setup →'}
              </button>
              <button className="btn btn-secondary" onClick={handleSkip}>
                Skip
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
