import { useState, useEffect, useRef } from 'react'
import api from '../api.js'

/* ── Stat card ──────────────────────────────────────────────── */
function StatCard({ value, label, sub, color = 'var(--ds-text)', delay = 0 }) {
  return (
    <div className="gn-reveal gn-hover-glow" style={{
      animationDelay: `${delay}ms`,
      background: 'var(--ds-surface)', border: '1px solid var(--ds-border)',
      borderRadius: 12, padding: '20px 24px', flex: 1, textAlign: 'center',
    }}>
      <div style={{ fontSize: 36, fontWeight: 800, color, fontVariantNumeric: 'tabular-nums', letterSpacing: '-1px' }}>{value}</div>
      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--ds-text)', marginTop: 4 }}>{label}</div>
      {sub && <div style={{ fontSize: 11, color: 'var(--ds-text-sec)', marginTop: 3 }}>{sub}</div>}
    </div>
  )
}

/* ── Step card ──────────────────────────────────────────────── */
function Step({ n, icon, title, desc, delay }) {
  return (
    <div className="gn-reveal" style={{ animationDelay: `${delay}ms`, flex: 1, textAlign: 'center', padding: '0 12px' }}>
      <div style={{
        width: 52, height: 52, borderRadius: '50%', margin: '0 auto 14px',
        background: 'var(--ds-green-soft)', border: '1px solid rgba(29,158,117,0.3)',
        display: 'grid', placeItems: 'center', fontSize: 22,
      }}>{icon}</div>
      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--ds-green)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 6 }}>Step {n}</div>
      <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--ds-text)', marginBottom: 6 }}>{title}</div>
      <div style={{ fontSize: 12, color: 'var(--ds-text-sec)', lineHeight: 1.6 }}>{desc}</div>
    </div>
  )
}

/* ── Share button ───────────────────────────────────────────── */
function ShareBtn({ href, bg, icon, label }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" style={{
      display: 'flex', alignItems: 'center', gap: 8,
      padding: '9px 16px', borderRadius: 8, background: bg,
      color: '#fff', fontSize: 13, fontWeight: 600,
      textDecoration: 'none', transition: 'filter 0.12s',
    }}
      onMouseEnter={e => e.currentTarget.style.filter = 'brightness(1.1)'}
      onMouseLeave={e => e.currentTarget.style.filter = 'none'}
    >
      <span style={{ fontSize: 16 }}>{icon}</span> {label}
    </a>
  )
}

/* ── Code editor ─────────────────────────────────────────────── */
function CodeEditor({ currentCode, onSaved }) {
  const [editing, setEditing]   = useState(!currentCode)
  const [value,   setValue]     = useState(currentCode || '')
  const [status,  setStatus]    = useState('idle') // idle | checking | available | taken | invalid | saving | saved
  const [errMsg,  setErrMsg]    = useState('')
  const debounce = useRef(null)

  const statusColor = {
    available: '#1D9E75',
    taken:     '#dc3c3c',
    invalid:   '#dc3c3c',
    saved:     '#1D9E75',
  }[status] || 'var(--ds-text-sec)'

  const statusText = {
    checking:  'Checking…',
    available: 'Available ✓',
    taken:     'Already taken',
    invalid:   errMsg || 'Letters, numbers & underscores only (3–20 chars)',
    saved:     'Saved!',
  }[status] || ''

  const handleChange = (val) => {
    const upper = val.toUpperCase().replace(/[^A-Z0-9_]/g, '')
    setValue(upper)
    setStatus('idle')
    clearTimeout(debounce.current)
    if (!upper || upper === currentCode) return
    if (upper.length < 3) { setStatus('idle'); return }
    setStatus('checking')
    debounce.current = setTimeout(async () => {
      try {
        const res = await api.get(`/referral/check/${upper}`)
        if (res.data.available) {
          setStatus('available')
        } else {
          setStatus(res.data.reason === 'invalid_format' ? 'invalid' : 'taken')
          setErrMsg('')
        }
      } catch {
        setStatus('idle')
      }
    }, 450)
  }

  const save = async () => {
    if (status !== 'available' && value !== currentCode) return
    setStatus('saving')
    try {
      const res = await api.put('/referral/code', { code: value })
      setStatus('saved')
      setEditing(false)
      onSaved(res.data.code)
      setTimeout(() => setStatus('idle'), 2000)
    } catch (err) {
      const detail = err.response?.data?.detail || ''
      if (detail.includes('taken')) {
        setStatus('taken')
      } else {
        setStatus('invalid')
        setErrMsg(detail)
      }
    }
  }

  const canSave = status === 'available' || (value === currentCode && value.length >= 3)

  if (!editing && currentCode) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 16 }}>
        <span style={{ fontSize: 12, color: 'var(--ds-text-sec)' }}>Your code:</span>
        <span style={{
          fontFamily: 'var(--ds-mono)', fontSize: 15, fontWeight: 700,
          color: 'var(--ds-green)', letterSpacing: '0.12em',
          background: 'var(--ds-green-soft)', padding: '3px 12px', borderRadius: 6,
          border: '1px solid rgba(29,158,117,0.3)',
        }}>{currentCode}</span>
        <button
          onClick={() => { setEditing(true); setValue(currentCode); setStatus('idle') }}
          style={{
            background: 'none', border: '1px solid var(--ds-border)',
            borderRadius: 6, padding: '3px 10px', cursor: 'pointer',
            fontSize: 11, fontWeight: 600, color: 'var(--ds-text-sec)',
            transition: 'border-color 0.15s, color 0.15s',
          }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--ds-green)'; e.currentTarget.style.color = 'var(--ds-green)' }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--ds-border)'; e.currentTarget.style.color = 'var(--ds-text-sec)' }}
        >
          Change
        </button>
      </div>
    )
  }

  return (
    <div style={{ marginTop: 16 }}>
      <div style={{ fontSize: 12, color: 'var(--ds-text-sec)', marginBottom: 8 }}>
        {currentCode ? 'Change your code:' : 'Set a code word for your students:'}
      </div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', maxWidth: 380 }}>
        <div style={{ flex: 1, position: 'relative' }}>
          <input
            value={value}
            onChange={e => handleChange(e.target.value)}
            placeholder="e.g. FINPRO or NIFTY2024"
            maxLength={20}
            autoFocus
            style={{
              width: '100%', boxSizing: 'border-box',
              padding: '9px 36px 9px 12px',
              background: 'var(--ds-surface-2)',
              border: `1.5px solid ${
                status === 'available' || status === 'saved' ? 'rgba(29,158,117,0.6)' :
                status === 'taken' || status === 'invalid'   ? 'rgba(220,60,60,0.5)'  :
                'var(--ds-border-strong)'
              }`,
              borderRadius: 8, color: 'var(--ds-text)',
              fontFamily: 'var(--ds-mono)', fontSize: 14, fontWeight: 700,
              letterSpacing: '0.1em', outline: 'none', transition: 'border-color 0.2s',
            }}
          />
          {/* Status icon */}
          <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)' }}>
            {status === 'checking' && (
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--ds-text-sec)" strokeWidth="2.5"
                style={{ animation: 'spin 0.8s linear infinite' }}>
                <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" strokeLinecap="round"/>
              </svg>
            )}
            {(status === 'available' || status === 'saved') && (
              <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
                <polyline points="2.5 7 5.5 10.5 11.5 3.5" stroke="#1D9E75" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            )}
            {(status === 'taken' || status === 'invalid') && (
              <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
                <line x1="3" y1="3" x2="11" y2="11" stroke="#dc3c3c" strokeWidth="2" strokeLinecap="round"/>
                <line x1="11" y1="3" x2="3" y2="11" stroke="#dc3c3c" strokeWidth="2" strokeLinecap="round"/>
              </svg>
            )}
          </span>
        </div>
        <button
          onClick={save}
          disabled={!canSave || status === 'saving'}
          style={{
            padding: '9px 18px', background: canSave ? 'var(--ds-green)' : 'var(--ds-surface-2)',
            border: `1px solid ${canSave ? 'transparent' : 'var(--ds-border)'}`,
            borderRadius: 8, color: canSave ? '#fff' : 'var(--ds-text-sec)',
            fontSize: 13, fontWeight: 700, cursor: canSave ? 'pointer' : 'default',
            transition: 'background 0.15s, color 0.15s', whiteSpace: 'nowrap',
          }}
        >
          {status === 'saving' ? 'Saving…' : 'Save'}
        </button>
        {currentCode && (
          <button
            onClick={() => { setEditing(false); setValue(currentCode); setStatus('idle') }}
            style={{
              padding: '9px 14px', background: 'none',
              border: '1px solid var(--ds-border)',
              borderRadius: 8, color: 'var(--ds-text-sec)',
              fontSize: 13, cursor: 'pointer',
            }}
          >
            Cancel
          </button>
        )}
      </div>
      {statusText && (
        <div style={{ fontSize: 11, color: statusColor, marginTop: 6 }}>{statusText}</div>
      )}
      <div style={{ fontSize: 11, color: 'var(--ds-text-sec)', marginTop: 6, opacity: 0.7 }}>
        Letters, numbers & underscores only · 3–20 characters · uppercase
      </div>
    </div>
  )
}

/* ── Main ────────────────────────────────────────────────────── */
export default function ReferralPage() {
  const [info,    setInfo]    = useState(null)
  const [loading, setLoading] = useState(true)
  const [copied,  setCopied]  = useState(false)

  useEffect(() => {
    api.get('/referral').then(r => setInfo(r.data)).finally(() => setLoading(false))
  }, [])

  const handleCodeSaved = (newCode) => {
    setInfo(prev => ({ ...prev, code: newCode }))
  }

  const referralLink = info?.code
    ? `${window.location.origin}/pricing?ref=${info.code}`
    : null

  const copyLink = () => {
    if (!referralLink) return
    navigator.clipboard.writeText(referralLink).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  const shareText = referralLink
    ? encodeURIComponent(`I've been using GraphNova to track and improve my trading. It's got AI coaching, equity curves, strategy tracking and more. Join using my link! ${referralLink}`)
    : ''

  if (loading) return <div className="loading">Loading…</div>

  return (
    <div style={{ padding: 28, maxWidth: 860, width: '100%' }}>

      {/* ── Hero ─────────────────────────────────────────── */}
      <div className="gn-reveal" style={{
        background: 'linear-gradient(135deg, color-mix(in oklab, var(--ds-green) 10%, var(--ds-surface)), var(--ds-surface))',
        border: '1px solid var(--ds-border)',
        borderRadius: 16, padding: '36px 40px', marginBottom: 24,
        position: 'relative', overflow: 'hidden',
      }}>
        <div style={{
          position: 'absolute', top: -60, right: -60,
          width: 200, height: 200, borderRadius: '50%',
          background: 'radial-gradient(circle, color-mix(in oklab, var(--ds-green) 18%, transparent), transparent 70%)',
          pointerEvents: 'none',
        }} />

        <div style={{ position: 'relative' }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--ds-green)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8 }}>
            Referral Programme
          </div>
          <h1 style={{ fontSize: 28, fontWeight: 800, color: 'var(--ds-text)', margin: '0 0 10px', letterSpacing: '-0.5px' }}>
            Set your code, invite traders
          </h1>
          <p style={{ fontSize: 14, color: 'var(--ds-text-sec)', margin: '0 0 24px', lineHeight: 1.6, maxWidth: 500 }}>
            Choose a memorable code word — share it with your students or community. When they sign up and enter your code, they unlock a discounted rate.
          </p>

          {/* Code editor */}
          <CodeEditor currentCode={info?.code || null} onSaved={handleCodeSaved} />

          {/* Link box — only shown once a code is set */}
          {referralLink && (
            <div style={{ marginTop: 24 }}>
              <div style={{ fontSize: 12, color: 'var(--ds-text-sec)', marginBottom: 8 }}>Shareable link:</div>
              <div style={{
                display: 'flex', gap: 0, background: 'var(--ds-surface-2)',
                border: '1px solid var(--ds-border-strong)', borderRadius: 10,
                overflow: 'hidden', maxWidth: 520,
              }}>
                <div style={{
                  flex: 1, padding: '11px 14px', fontSize: 13,
                  color: 'var(--ds-text-sec)', fontFamily: 'var(--ds-mono)',
                  whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                }}>
                  {referralLink}
                </div>
                <button onClick={copyLink} style={{
                  padding: '11px 20px',
                  background: copied ? 'var(--ds-green)' : 'var(--ds-surface-3)',
                  border: 'none', borderLeft: '1px solid var(--ds-border-strong)',
                  color: copied ? '#fff' : 'var(--ds-text)', fontSize: 13, fontWeight: 600,
                  cursor: 'pointer', whiteSpace: 'nowrap', transition: 'background 0.2s, color 0.2s',
                  display: 'flex', alignItems: 'center', gap: 6,
                }}>
                  {copied
                    ? <><svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><polyline points="2 7 5.5 10.5 12 3.5" /></svg> Copied!</>
                    : <><svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="4" y="4" width="8" height="8" rx="1.5"/><path d="M2 10V2h8" strokeLinecap="round"/></svg> Copy</>
                  }
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Stats ────────────────────────────────────────── */}
      <div style={{ display: 'flex', gap: 16, marginBottom: 24 }}>
        <StatCard value={info?.total_referred ?? 0} label="Traders Invited" sub="used your code to sign up" color="var(--ds-text)" delay={0} />
        <StatCard value={info?.active_count ?? 0} label="Active Traders" sub="have logged at least 1 trade" color="var(--ds-green)" delay={60} />
        <StatCard
          value={info?.total_referred ? Math.round((info.active_count / info.total_referred) * 100) + '%' : '—'}
          label="Activation Rate" sub="of referrals are actively trading" color="var(--ds-text)" delay={120}
        />
      </div>

      {/* ── Share buttons — only if code is set ──────────── */}
      {referralLink && (
        <div className="gn-reveal" style={{
          background: 'var(--ds-surface)', border: '1px solid var(--ds-border)',
          borderRadius: 12, padding: '20px 24px', marginBottom: 24,
        }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--ds-text-sec)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 14 }}>
            Share via
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <ShareBtn href={`https://wa.me/?text=${shareText}`} bg="#25D366" icon="💬" label="WhatsApp" />
            <ShareBtn href={`https://t.me/share/url?url=${encodeURIComponent(referralLink)}&text=${encodeURIComponent('Join me on GraphNova — an AI-powered trading journal')}`} bg="#229ED9" icon="✈️" label="Telegram" />
            <ShareBtn href={`https://twitter.com/intent/tweet?text=${shareText}`} bg="#000000" icon="𝕏" label="Post on X" />
            <ShareBtn href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(referralLink)}`} bg="#0077B5" icon="🔗" label="LinkedIn" />
          </div>
        </div>
      )}

      {/* ── How it works ─────────────────────────────────── */}
      <div className="gn-reveal" style={{
        background: 'var(--ds-surface)', border: '1px solid var(--ds-border)',
        borderRadius: 12, padding: '24px 28px', marginBottom: 24,
      }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--ds-text-sec)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 24 }}>
          How it works
        </div>
        <div style={{ display: 'flex', gap: 0, position: 'relative' }}>
          <div style={{
            position: 'absolute', top: 26, left: '16.66%', right: '16.66%', height: 1,
            background: 'linear-gradient(to right, transparent, var(--ds-border), var(--ds-border), transparent)',
          }} />
          <Step n={1} icon="✏️" delay={0} title="Set your code" desc="Choose a memorable word — your institute name, batch name, or anything your students will recognise" />
          <Step n={2} icon="📢" delay={80} title="Share with students" desc="Students enter your code on the payment page to unlock their discounted membership rate" />
          <Step n={3} icon="📈" delay={160} title="Track who's active" desc="See who joined through your code and which traders are actively logging trades" />
        </div>
      </div>

      {/* ── Referred users list ──────────────────────────── */}
      {info?.referrals?.length > 0 && (
        <div className="gn-reveal" style={{
          background: 'var(--ds-surface)', border: '1px solid var(--ds-border)',
          borderRadius: 12, overflow: 'hidden',
        }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--ds-border)' }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--ds-text-sec)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              People who joined with your code
            </div>
          </div>
          {info.referrals.map((r, i) => (
            <div key={r.username} style={{
              display: 'flex', alignItems: 'center', gap: 12,
              padding: '12px 20px',
              borderBottom: i < info.referrals.length - 1 ? '1px solid var(--ds-border)' : 'none',
            }}
              onMouseEnter={e => e.currentTarget.style.background = 'var(--ds-hover)'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
            >
              <div style={{
                width: 32, height: 32, borderRadius: '50%',
                background: 'var(--ds-surface-2)', border: '1px solid var(--ds-border)',
                display: 'grid', placeItems: 'center',
                fontSize: 13, fontWeight: 700, color: 'var(--ds-text)', flexShrink: 0,
              }}>
                {r.username[0].toUpperCase()}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--ds-text)' }}>@{r.username}</div>
                <div style={{ fontSize: 11, color: 'var(--ds-text-sec)', marginTop: 1 }}>Joined {r.joined_at}</div>
              </div>
              <span style={{
                fontSize: 11, fontWeight: 600, padding: '3px 10px', borderRadius: 999,
                background: r.is_active ? 'rgba(29,158,117,0.12)' : 'var(--ds-surface-2)',
                border: `1px solid ${r.is_active ? 'rgba(29,158,117,0.3)' : 'var(--ds-border)'}`,
                color: r.is_active ? 'var(--ds-green)' : 'var(--ds-text-sec)',
              }}>
                {r.is_active ? '● Active' : '○ Signed up'}
              </span>
            </div>
          ))}
        </div>
      )}

      {info?.total_referred === 0 && info?.code && (
        <div className="gn-reveal" style={{
          background: 'var(--ds-surface)', border: '1px solid var(--ds-border)',
          borderRadius: 12, padding: '40px 28px', textAlign: 'center',
        }}>
          <div style={{ fontSize: 32, marginBottom: 12 }}>🤝</div>
          <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--ds-text)', marginBottom: 6 }}>No one has used your code yet</div>
          <div style={{ fontSize: 13, color: 'var(--ds-text-sec)' }}>Share your link above to invite your first trader</div>
        </div>
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
    </div>
  )
}
