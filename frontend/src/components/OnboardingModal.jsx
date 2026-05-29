import { useState } from 'react'
import { useJournal } from '../context/JournalContext.jsx'
import api from '../api.js'

/* ─── Data ─── */
const MARKET_TYPES = [
  { id: 'options', label: 'Options', icon: '⚡', desc: 'Index & stock options' },
  { id: 'futures', label: 'Futures', icon: '🔮', desc: 'F&O futures' },
  { id: 'stocks',  label: 'Stocks',  icon: '📈', desc: 'Equity cash segment' },
  { id: 'crypto',  label: 'Crypto',  icon: '₿',  desc: 'Digital assets' },
]

const COLORS = ['#1D9E75', '#3B82F6', '#A855F7', '#F59E0B', '#EF4444', '#EC4899']

const STEP_LABELS = ['Welcome', 'Portfolio', 'Capital', 'Done']

/* ─── Shared button styles ─── */
const btnPrimary = {
  background: 'var(--ds-green)', color: '#fff', border: 'none',
  borderRadius: 9, padding: '11px 24px', fontSize: 14, fontWeight: 600,
  cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6,
  transition: 'filter 0.12s',
}
const btnGhost = {
  background: 'none', border: '1px solid var(--ds-border)',
  borderRadius: 9, padding: '11px 20px', fontSize: 13,
  color: 'var(--ds-text-sec)', cursor: 'pointer',
  transition: 'background 0.12s, color 0.12s',
}

/* ─── Step 0: Welcome ─── */
function WelcomeStep({ username, onNext }) {
  return (
    <div style={{ textAlign: 'center', padding: '8px 0 4px' }}>
      {/* Logo pulse */}
      <div style={{ marginBottom: 20 }}>
        <svg width="52" height="52" viewBox="50 50 160 195" style={{ display: 'block', margin: '0 auto' }}>
          <rect x="61" y="196" width="14" height="22" rx="2" fill="#9FE1CB" opacity="0.45"/>
          <rect x="89" y="178" width="14" height="40" rx="2" fill="#9FE1CB" opacity="0.6"/>
          <rect x="117" y="156" width="14" height="62" rx="2" fill="#5DCAA5" opacity="0.78"/>
          <rect x="145" y="130" width="14" height="88" rx="2" fill="#1D9E75"/>
          <rect x="173" y="98" width="14" height="120" rx="2" fill="#0F6E56"/>
          <circle cx="180" cy="76" r="8" fill="#0F6E56"/>
          <circle cx="180" cy="76" r="4" fill="#E1F5EE"/>
        </svg>
      </div>

      <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--ds-text)', letterSpacing: '-0.4px', marginBottom: 10 }}>
        Welcome to GraphNova{username ? `, ${username}` : ''}!
      </div>
      <div style={{ fontSize: 14, color: 'var(--ds-text-sec)', lineHeight: 1.6, maxWidth: 360, margin: '0 auto 28px' }}>
        The AI-powered trading journal built for the Indian markets.
        Let's set up your workspace in under 2 minutes.
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, marginBottom: 28 }}>
        {[
          { icon: '📋', label: 'Log trades', desc: 'in 30 seconds' },
          { icon: '🧠', label: 'AI debrief', desc: 'every session' },
          { icon: '📊', label: 'Analytics', desc: 'by setup & mood' },
        ].map(f => (
          <div key={f.label} style={{
            background: 'var(--ds-surface-2)', border: '1px solid var(--ds-border)',
            borderRadius: 10, padding: '14px 10px', textAlign: 'center',
          }}>
            <div style={{ fontSize: 20, marginBottom: 6 }}>{f.icon}</div>
            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--ds-text)' }}>{f.label}</div>
            <div style={{ fontSize: 11, color: 'var(--ds-text-muted)' }}>{f.desc}</div>
          </div>
        ))}
      </div>

      <button style={{ ...btnPrimary, width: '100%', justifyContent: 'center', padding: '13px 24px', fontSize: 14 }}
        onClick={onNext}
        onMouseEnter={e => e.currentTarget.style.filter = 'brightness(1.1)'}
        onMouseLeave={e => e.currentTarget.style.filter = 'none'}
      >
        Get started →
      </button>
    </div>
  )
}

/* ─── Step 1: Portfolio ─── */
function PortfolioStep({ portName, setPortName, marketType, setMarketType, color, setColor, creating, error, onCreate }) {
  return (
    <div>
      <div style={{ marginBottom: 22 }}>
        <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--ds-text)', letterSpacing: '-0.3px', marginBottom: 6 }}>
          Create your first portfolio
        </div>
        <div style={{ fontSize: 13, color: 'var(--ds-text-sec)' }}>
          A portfolio groups your trades. You can create more later.
        </div>
      </div>

      {/* Name */}
      <div style={{ marginBottom: 16 }}>
        <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--ds-text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', display: 'block', marginBottom: 6 }}>
          Portfolio name
        </label>
        <input
          autoFocus
          value={portName}
          onChange={e => setPortName(e.target.value)}
          placeholder="e.g. NIFTY Options"
          style={{
            width: '100%', boxSizing: 'border-box',
            background: 'var(--ds-surface-2)', border: '1px solid var(--ds-border-strong)',
            borderRadius: 8, padding: '10px 13px', fontSize: 14, color: 'var(--ds-text)', outline: 'none',
          }}
          onFocus={e => { e.target.style.borderColor = 'rgba(29,158,117,0.6)'; e.target.style.boxShadow = '0 0 0 3px rgba(29,158,117,0.1)' }}
          onBlur={e => { e.target.style.borderColor = 'var(--ds-border-strong)'; e.target.style.boxShadow = 'none' }}
          onKeyDown={e => e.key === 'Enter' && portName.trim() && onCreate()}
        />
      </div>

      {/* Market type */}
      <div style={{ marginBottom: 16 }}>
        <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--ds-text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', display: 'block', marginBottom: 8 }}>
          What do you trade?
        </label>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          {MARKET_TYPES.map(m => (
            <button key={m.id}
              onClick={() => setMarketType(m.id)}
              style={{
                background: marketType === m.id ? 'color-mix(in oklab, var(--ds-green) 12%, var(--ds-surface-2))' : 'var(--ds-surface-2)',
                border: `1px solid ${marketType === m.id ? 'rgba(29,158,117,0.5)' : 'var(--ds-border)'}`,
                borderRadius: 8, padding: '10px 12px', cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: 8, transition: 'all 0.15s',
              }}
            >
              <span style={{ fontSize: 18 }}>{m.icon}</span>
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: marketType === m.id ? 'var(--ds-green)' : 'var(--ds-text)' }}>{m.label}</div>
                <div style={{ fontSize: 11, color: 'var(--ds-text-muted)' }}>{m.desc}</div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Color */}
      <div style={{ marginBottom: 22 }}>
        <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--ds-text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', display: 'block', marginBottom: 8 }}>
          Portfolio colour
        </label>
        <div style={{ display: 'flex', gap: 8 }}>
          {COLORS.map(c => (
            <button key={c} onClick={() => setColor(c)} style={{
              width: 28, height: 28, borderRadius: '50%', background: c, border: 'none', cursor: 'pointer', flexShrink: 0,
              outline: color === c ? `3px solid ${c}` : 'none',
              outlineOffset: 2,
              transform: color === c ? 'scale(1.15)' : 'scale(1)',
              transition: 'transform 0.15s, outline 0.15s',
            }} />
          ))}
        </div>
      </div>

      {error && <div style={{ fontSize: 12, color: 'var(--ds-red)', marginBottom: 12 }}>{error}</div>}

      <button style={{ ...btnPrimary, width: '100%', justifyContent: 'center', padding: '12px', opacity: (!portName.trim() || creating) ? 0.6 : 1 }}
        onClick={onCreate}
        disabled={!portName.trim() || creating}
        onMouseEnter={e => { if (!creating && portName.trim()) e.currentTarget.style.filter = 'brightness(1.1)' }}
        onMouseLeave={e => e.currentTarget.style.filter = 'none'}
      >
        {creating ? 'Creating…' : 'Create portfolio →'}
      </button>
    </div>
  )
}

/* ─── Step 2: Starting capital ─── */
function CapitalStep({ capital, setCapital, saving, onSave, onSkip }) {
  return (
    <div>
      <div style={{ marginBottom: 22 }}>
        <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--ds-text)', letterSpacing: '-0.3px', marginBottom: 6 }}>
          What's your starting capital?
        </div>
        <div style={{ fontSize: 13, color: 'var(--ds-text-sec)', lineHeight: 1.6 }}>
          Used to calculate your return on equity curve. You can change this any time in Settings.
        </div>
      </div>

      <div style={{ marginBottom: 24 }}>
        <div style={{ position: 'relative' }}>
          <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', fontSize: 16, color: 'var(--ds-text-sec)', fontWeight: 500 }}>₹</span>
          <input
            autoFocus
            type="number"
            value={capital}
            onChange={e => setCapital(e.target.value)}
            placeholder="100000"
            style={{
              width: '100%', boxSizing: 'border-box',
              background: 'var(--ds-surface-2)', border: '1px solid var(--ds-border-strong)',
              borderRadius: 8, padding: '12px 14px 12px 30px', fontSize: 16, color: 'var(--ds-text)', outline: 'none',
              fontFamily: 'var(--ds-mono)',
            }}
            onFocus={e => { e.target.style.borderColor = 'rgba(29,158,117,0.6)'; e.target.style.boxShadow = '0 0 0 3px rgba(29,158,117,0.1)' }}
            onBlur={e => { e.target.style.borderColor = 'var(--ds-border-strong)'; e.target.style.boxShadow = 'none' }}
            onKeyDown={e => e.key === 'Enter' && capital && onSave()}
          />
        </div>
        {/* Quick pick */}
        <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
          {['50000','100000','200000','500000'].map(v => (
            <button key={v} onClick={() => setCapital(v)} style={{
              background: capital === v ? 'color-mix(in oklab, var(--ds-green) 12%, var(--ds-surface-2))' : 'var(--ds-surface-2)',
              border: `1px solid ${capital === v ? 'rgba(29,158,117,0.4)' : 'var(--ds-border)'}`,
              borderRadius: 6, padding: '5px 10px', fontSize: 11.5, color: capital === v ? 'var(--ds-green)' : 'var(--ds-text-sec)',
              cursor: 'pointer', fontFamily: 'var(--ds-mono)', fontWeight: 500,
              transition: 'all 0.12s',
            }}>
              ₹{parseInt(v).toLocaleString('en-IN')}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10 }}>
        <button style={{ ...btnGhost, flex: 1 }} onClick={onSkip}
          onMouseEnter={e => { e.currentTarget.style.background = 'var(--ds-hover)'; e.currentTarget.style.color = 'var(--ds-text)' }}
          onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = 'var(--ds-text-sec)' }}
        >Skip for now</button>
        <button style={{ ...btnPrimary, flex: 2, justifyContent: 'center', opacity: (!capital || saving) ? 0.6 : 1 }}
          onClick={onSave} disabled={!capital || saving}
          onMouseEnter={e => { if (!saving && capital) e.currentTarget.style.filter = 'brightness(1.1)' }}
          onMouseLeave={e => e.currentTarget.style.filter = 'none'}
        >
          {saving ? 'Saving…' : 'Set capital →'}
        </button>
      </div>
    </div>
  )
}

/* ─── Step 3: Done ─── */
function DoneStep({ onFinish, onLogTrade }) {
  return (
    <div style={{ textAlign: 'center', padding: '8px 0 4px' }}>
      <div style={{ fontSize: 52, marginBottom: 16 }}>🎯</div>
      <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--ds-text)', letterSpacing: '-0.4px', marginBottom: 10 }}>
        You're all set!
      </div>
      <div style={{ fontSize: 13, color: 'var(--ds-text-sec)', lineHeight: 1.6, maxWidth: 340, margin: '0 auto 28px' }}>
        Your workspace is ready. Log your first trade to start building your edge — every session adds to your playbook.
      </div>

      <div style={{ display: 'flex', gap: 10 }}>
        <button style={{ ...btnGhost, flex: 1 }} onClick={onFinish}
          onMouseEnter={e => { e.currentTarget.style.background = 'var(--ds-hover)'; e.currentTarget.style.color = 'var(--ds-text)' }}
          onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = 'var(--ds-text-sec)' }}
        >Explore first</button>
        <button style={{ ...btnPrimary, flex: 2, justifyContent: 'center' }}
          onClick={onLogTrade}
          onMouseEnter={e => e.currentTarget.style.filter = 'brightness(1.1)'}
          onMouseLeave={e => e.currentTarget.style.filter = 'none'}
        >
          + Log first trade
        </button>
      </div>
    </div>
  )
}

/* ─── Main export ─── */
export default function OnboardingModal({ onClose, onOpenLogTrade }) {
  const { addJournal } = useJournal()
  const user = JSON.parse(localStorage.getItem('user') || '{}')

  const [step, setStep] = useState(0)

  // Portfolio state
  const [portName, setPortName]     = useState('My Options Portfolio')
  const [marketType, setMarketType] = useState('options')
  const [color, setColor]           = useState('#1D9E75')
  const [creating, setCreating]     = useState(false)
  const [portError, setPortError]   = useState('')

  // Capital state
  const [capital, setCapital]     = useState('')
  const [savingCap, setSavingCap] = useState(false)

  const createPortfolio = async () => {
    if (!portName.trim()) return
    setCreating(true)
    setPortError('')
    try {
      const { data } = await api.post('/journals', {
        name: portName.trim(),
        market_type: marketType,
        color,
      })
      addJournal(data)
      setStep(2)
    } catch (e) {
      setPortError(e.response?.data?.detail || 'Could not create portfolio. Try again.')
    } finally {
      setCreating(false)
    }
  }

  const saveCapital = async () => {
    setSavingCap(true)
    try {
      await api.put('/settings', { initial_capital: parseFloat(capital) || 0 })
      // Also update local storage user object
      const stored = JSON.parse(localStorage.getItem('user') || '{}')
      localStorage.setItem('user', JSON.stringify({ ...stored, initial_capital: parseFloat(capital) }))
    } catch {}
    finally { setSavingCap(false) }
    setStep(3)
  }

  const finish = () => {
    localStorage.setItem('gn_onboarded', '1')
    onClose()
  }

  const handleLogTrade = () => {
    localStorage.setItem('gn_onboarded', '1')
    onClose()
    onOpenLogTrade?.()
  }

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 2000,
      background: 'rgba(0,0,0,0.75)',
      backdropFilter: 'blur(10px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 24,
    }}>
      <div style={{
        width: '100%', maxWidth: 460,
        background: 'var(--ds-surface)',
        border: '1px solid var(--ds-border)',
        borderRadius: 16,
        boxShadow: '0 32px 80px rgba(0,0,0,0.55)',
        overflow: 'hidden',
      }}>
        {/* Progress bar */}
        <div style={{ padding: '18px 24px 0', display: 'flex', gap: 5 }}>
          {STEP_LABELS.map((_, i) => (
            <div key={i} style={{
              height: 3, flex: i === step ? 3 : 1, borderRadius: 999,
              background: i < step ? 'var(--ds-green)' : i === step ? 'var(--ds-green)' : 'var(--ds-border-strong)',
              opacity: i < step ? 0.5 : 1,
              transition: 'flex 0.35s ease, background 0.2s',
            }} />
          ))}
        </div>

        {/* Step label */}
        <div style={{ padding: '10px 24px 0', fontSize: 11, color: 'var(--ds-text-muted)', fontFamily: 'var(--ds-mono)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
          Step {step + 1} of {STEP_LABELS.length} · {STEP_LABELS[step]}
        </div>

        {/* Content */}
        <div style={{ padding: '20px 24px 24px' }}>
          {step === 0 && (
            <WelcomeStep username={user.username} onNext={() => setStep(1)} />
          )}
          {step === 1 && (
            <PortfolioStep
              portName={portName} setPortName={setPortName}
              marketType={marketType} setMarketType={setMarketType}
              color={color} setColor={setColor}
              creating={creating} error={portError}
              onCreate={createPortfolio}
            />
          )}
          {step === 2 && (
            <CapitalStep
              capital={capital} setCapital={setCapital}
              saving={savingCap}
              onSave={saveCapital}
              onSkip={() => setStep(3)}
            />
          )}
          {step === 3 && (
            <DoneStep onFinish={finish} onLogTrade={handleLogTrade} />
          )}
        </div>
      </div>
    </div>
  )
}
