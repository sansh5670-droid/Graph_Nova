import { useState, useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import api from '../api.js'

/** Lazily injects the Razorpay checkout script (runs once). */
function loadRazorpayScript() {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve()
    const s = document.createElement('script')
    s.src = 'https://checkout.razorpay.com/v1/checkout.js'
    s.onload  = resolve
    s.onerror = () => reject(new Error('Failed to load Razorpay checkout script'))
    document.head.appendChild(s)
  })
}

const FEATURES = [
  { icon: '📊', label: 'Unlimited trade entries' },
  { icon: '🤖', label: 'AI coaching & debrief' },
  { icon: '🌅', label: 'Unlimited morning briefs' },
  { icon: '📈', label: 'Advanced analytics & drawdown' },
  { icon: '🎯', label: 'Strategy performance tracking' },
  { icon: '📅', label: 'Calendar view' },
  { icon: '📥', label: 'CSV & broker import' },
  { icon: '✅', label: 'Pre/during/post trade checklist' },
]

export default function PricingPage() {
  const navigate  = useNavigate()
  const [searchParams] = useSearchParams()
  const isNew     = searchParams.get('new') === '1'
  const refParam  = searchParams.get('ref') || ''

  const [code,        setCode]        = useState(refParam.toUpperCase())
  const [codeState,   setCodeState]   = useState('idle') // idle | checking | valid | invalid
  const [showCode,    setShowCode]    = useState(!!refParam)
  const [activating,  setActivating]  = useState(false)
  const debounce     = useRef(null)

  const FULL_PRICE      = 399
  const DISCOUNTED      = 299
  const isDiscounted    = codeState === 'valid'
  const displayPrice    = isDiscounted ? DISCOUNTED : FULL_PRICE
  const saving          = FULL_PRICE - DISCOUNTED

  // Auto-validate pre-filled ref code
  useEffect(() => {
    if (!refParam) return
    setCodeState('checking')
    api.get(`/referral/validate/${refParam.toUpperCase()}`)
      .then(res => setCodeState(res.data.valid ? 'valid' : 'invalid'))
      .catch(() => setCodeState('invalid'))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Animate reveal
  useEffect(() => {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } })
    }, { threshold: 0.04 })
    document.querySelectorAll('.gn-reveal').forEach(el => io.observe(el))
    return () => io.disconnect()
  }, [])

  const handleCodeChange = (val) => {
    setCode(val)
    setCodeState('idle')
    clearTimeout(debounce.current)
    if (!val.trim()) return
    setCodeState('checking')
    debounce.current = setTimeout(async () => {
      try {
        const res = await api.get(`/referral/validate/${val.trim()}`)
        setCodeState(res.data.valid ? 'valid' : 'invalid')
      } catch {
        setCodeState('invalid')
      }
    }, 500)
  }

  const handleSignOut = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    navigate('/login')
  }

  return (
    <div style={{ padding: '40px 28px', maxWidth: 560, width: '100%', margin: '0 auto' }}>

      {/* ── Top bar ──────────────────────────────────────────── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 32 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <svg width="22" height="22" viewBox="0 0 32 32" fill="none">
            <rect width="32" height="32" rx="8" fill="#1D9E75"/>
            <polyline points="6,22 13,13 19,18 26,9" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
          </svg>
          <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--ds-text)', letterSpacing: '-0.2px' }}>
            Graph<span style={{ color: 'var(--ds-green)' }}>Nova</span>
          </span>
        </div>
        <button
          onClick={handleSignOut}
          style={{
            background: 'none', border: '1px solid var(--ds-border)',
            borderRadius: 7, padding: '6px 12px',
            fontSize: 12, fontWeight: 500, color: 'var(--ds-text-sec)',
            cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5,
            transition: 'border-color 0.15s, color 0.15s',
          }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--ds-border-strong)'; e.currentTarget.style.color = 'var(--ds-text)' }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--ds-border)'; e.currentTarget.style.color = 'var(--ds-text-sec)' }}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
          </svg>
          Sign out
        </button>
      </div>

      {/* ── Welcome note ─────────────────────────────────────── */}
      {isNew && (
        <div className="gn-reveal" style={{
          background: 'color-mix(in oklab, var(--ds-green) 8%, var(--ds-surface))',
          border: '1px solid rgba(29,158,117,0.25)',
          borderRadius: 10, padding: '13px 16px', marginBottom: 28,
          display: 'flex', alignItems: 'center', gap: 10,
        }}>
          <span style={{ fontSize: 18 }}>👋</span>
          <div>
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--ds-text)' }}>Account created! </span>
            <span style={{ fontSize: 13, color: 'var(--ds-text-sec)' }}>Complete payment to access GraphNova.</span>
          </div>
        </div>
      )}

      {/* ── Header ────────────────────────────────────────────── */}
      <div className="gn-reveal" style={{ marginBottom: 32 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--ds-green)', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 10 }}>
          GraphNova Pro
        </div>
        <h1 style={{ fontSize: 30, fontWeight: 800, color: 'var(--ds-text)', margin: '0 0 10px', letterSpacing: '-0.6px', lineHeight: 1.2 }}>
          Everything you need<br />to trade better.
        </h1>
        <p style={{ fontSize: 14, color: 'var(--ds-text-sec)', margin: 0, lineHeight: 1.7 }}>
          One plan. Full access. No limits.
        </p>
      </div>

      {/* ── Pricing card ─────────────────────────────────────── */}
      <div className="gn-reveal gn-glass" style={{
        border: '1.5px solid rgba(255,255,255,0.08)',
        borderRadius: 16, padding: '28px 28px 24px',
        marginBottom: 20,
      }}>
        {/* Price display */}
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, marginBottom: 6 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
            {isDiscounted && (
              <span style={{
                fontSize: 20, fontWeight: 700, color: 'var(--ds-text-sec)',
                textDecoration: 'line-through', letterSpacing: '-0.5px',
                opacity: 0.5,
              }}>₹{FULL_PRICE}</span>
            )}
            <span style={{
              fontSize: 48, fontWeight: 800, color: 'var(--ds-text)',
              letterSpacing: '-2px', lineHeight: 1, fontVariantNumeric: 'tabular-nums',
              transition: 'color 0.2s',
            }}>₹{displayPrice}</span>
          </div>
          <span style={{ fontSize: 14, color: 'var(--ds-text-sec)', paddingBottom: 8 }}>/month</span>
        </div>

        {/* Discount badge */}
        {isDiscounted && (
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 5,
            background: 'rgba(29,158,117,0.12)', border: '1px solid rgba(29,158,117,0.3)',
            borderRadius: 999, padding: '3px 10px', marginBottom: 14,
          }}>
            <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
              <polyline points="2 6 5 9 10 3" stroke="#1D9E75" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--ds-green)' }}>₹100 discount applied</span>
          </div>
        )}

        {/* Divider */}
        <div style={{ height: 1, background: 'rgba(29,158,117,0.15)', margin: '18px 0' }} />

        {/* Features grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 16px', marginBottom: 22 }}>
          {FEATURES.map(({ icon, label }) => (
            <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--ds-text)' }}>
              <span style={{ fontSize: 14, flexShrink: 0 }}>{icon}</span>
              {label}
            </div>
          ))}
        </div>

        {/* Discount code field */}
        <div style={{ marginBottom: 18 }}>
          <button
            onClick={() => setShowCode(v => !v)}
            style={{
              background: 'none', border: 'none', padding: 0, cursor: 'pointer',
              fontSize: 12, color: 'var(--ds-text-sec)', display: 'flex', alignItems: 'center', gap: 5,
              transition: 'color 0.1s',
            }}
            onMouseEnter={e => e.currentTarget.style.color = 'var(--ds-text)'}
            onMouseLeave={e => e.currentTarget.style.color = 'var(--ds-text-sec)'}
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.7"
              style={{ transform: showCode ? 'rotate(90deg)' : 'none', transition: 'transform 0.2s' }}>
              <polyline points="4 2 8 6 4 10" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Have a discount code?
          </button>

          {showCode && (
            <div style={{ marginTop: 10, position: 'relative' }}>
              <input
                value={code}
                onChange={e => handleCodeChange(e.target.value.toUpperCase())}
                placeholder="Enter discount code"
                maxLength={12}
                style={{
                  width: '100%', boxSizing: 'border-box',
                  padding: '10px 40px 10px 13px',
                  background: 'var(--ds-surface-2)', border: `1.5px solid ${
                    codeState === 'valid'   ? 'rgba(29,158,117,0.6)'  :
                    codeState === 'invalid' ? 'rgba(220,60,60,0.5)'   :
                    'var(--ds-border-strong)'}`,
                  borderRadius: 8, color: 'var(--ds-text)',
                  fontFamily: 'var(--ds-mono)', fontSize: 14, fontWeight: 600,
                  letterSpacing: '0.08em', outline: 'none',
                  transition: 'border-color 0.2s',
                }}
              />
              {/* Status icon */}
              <span style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)' }}>
                {codeState === 'checking' && (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--ds-text-sec)" strokeWidth="2.5"
                    style={{ animation: 'spin 0.8s linear infinite' }}>
                    <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" strokeLinecap="round"/>
                  </svg>
                )}
                {codeState === 'valid' && (
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                    <polyline points="2.5 7 5.5 10.5 11.5 3.5" stroke="#1D9E75" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                )}
                {codeState === 'invalid' && (
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                    <line x1="3" y1="3" x2="11" y2="11" stroke="#dc3c3c" strokeWidth="2" strokeLinecap="round"/>
                    <line x1="11" y1="3" x2="3" y2="11" stroke="#dc3c3c" strokeWidth="2" strokeLinecap="round"/>
                  </svg>
                )}
              </span>
              {codeState === 'invalid' && (
                <div style={{ fontSize: 11, color: '#dc3c3c', marginTop: 5 }}>Invalid code — check and try again.</div>
              )}
            </div>
          )}
        </div>

        {/* CTA */}
        <button
          disabled={activating}
          onClick={async () => {
            setActivating(true)
            try {
              // 1. Create a Razorpay subscription on our server
              const { data } = await api.post('/payment/create-subscription', {
                referral_code: codeState === 'valid' ? code : '',
              })
              const { subscription_id, key_id } = data

              // 2. Inject the Razorpay checkout script (cached after first load)
              await loadRazorpayScript()

              // 3. Open the Razorpay checkout popup
              const storedUser = JSON.parse(localStorage.getItem('user') || '{}')
              const rzp = new window.Razorpay({
                key:             key_id,
                subscription_id, // subscriptions use subscription_id, not order_id
                name:            'GraphNova',
                description:     'Pro Plan — Monthly subscription',
                image:           '/logo.png',
                prefill: {
                  email: storedUser.email || '',
                  name:  storedUser.name  || '',
                },
                theme: { color: '#1D9E75' },

                // 4. After first payment, verify the signature server-side
                //    Subsequent monthly charges are handled automatically by the webhook.
                handler: async (response) => {
                  try {
                    await api.post('/payment/verify-subscription', {
                      razorpay_payment_id:      response.razorpay_payment_id,
                      razorpay_subscription_id: response.razorpay_subscription_id,
                      razorpay_signature:       response.razorpay_signature,
                      referral_code:            codeState === 'valid' ? code : '',
                    })
                    localStorage.setItem('user', JSON.stringify({ ...storedUser, plan: 'pro' }))
                    navigate('/app/')
                  } catch (verifyErr) {
                    console.error('Payment verification failed:', verifyErr)
                    alert('Payment received but verification failed. Please contact support with your payment ID: ' + response.razorpay_payment_id)
                  } finally {
                    setActivating(false)
                  }
                },

                modal: {
                  ondismiss: () => setActivating(false),
                },
              })
              rzp.open()
            } catch (e) {
              console.error(e)
              setActivating(false)
            }
          }}
          style={{
            width: '100%', padding: '13px',
            background: 'var(--ds-green)', border: 'none',
            borderRadius: 10, color: '#fff', fontWeight: 700, fontSize: 15,
            cursor: activating ? 'default' : 'pointer',
            opacity: activating ? 0.7 : 1,
            transition: 'filter 0.12s',
            letterSpacing: '0.01em',
          }}
          onMouseEnter={e => { if (!activating) e.currentTarget.style.filter = 'brightness(1.1)' }}
          onMouseLeave={e => e.currentTarget.style.filter = 'none'}
        >
          {activating ? 'Processing…' : 'Get started — ₹' + displayPrice + '/mo'}
        </button>
        <div style={{ textAlign: 'center', fontSize: 11, color: 'var(--ds-text-sec)', marginTop: 9 }}>
          Cancel any time
        </div>
      </div>

      {/* ── FAQ ──────────────────────────────────────────────── */}
      <div className="gn-reveal" style={{
        background: 'var(--ds-surface)', border: '1px solid var(--ds-border)',
        borderRadius: 12, overflow: 'hidden', marginBottom: 20,
      }}>
        {[
          { q: 'Can I cancel at any time?', a: 'Yes. Cancel from your account settings at any time. Your access continues until the end of the billing period.' },
          { q: 'What payment methods do you accept?', a: 'UPI, all major debit/credit cards (Visa, Mastercard, RuPay), and net banking via Razorpay.' },
          { q: 'Is my trading data private?', a: 'Completely. Your trades are private to your account and never shared or used for any purpose other than powering your own analytics.' },
        ].map(({ q, a }, i, arr) => (
          <FAQItem key={q} q={q} a={a} isLast={i === arr.length - 1} />
        ))}
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
    </div>
  )
}

function FAQItem({ q, a, isLast }) {
  const [open, setOpen] = useState(false)
  return (
    <div style={{ borderBottom: isLast ? 'none' : '1px solid var(--ds-border)' }}>
      <button
        onClick={() => setOpen(v => !v)}
        style={{
          width: '100%', padding: '13px 18px', background: 'none', border: 'none',
          cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          gap: 12, textAlign: 'left', transition: 'background 0.1s',
        }}
        onMouseEnter={e => e.currentTarget.style.background = 'var(--ds-hover)'}
        onMouseLeave={e => e.currentTarget.style.background = 'none'}
      >
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--ds-text)' }}>{q}</span>
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
          strokeLinecap="round" strokeLinejoin="round"
          style={{ flexShrink: 0, transition: 'transform 0.2s', transform: open ? 'rotate(180deg)' : 'none', color: 'var(--ds-text-sec)' }}>
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>
      {open && (
        <div style={{ padding: '0 18px 13px', fontSize: 13, color: 'var(--ds-text-sec)', lineHeight: 1.75 }}>
          {a}
        </div>
      )}
    </div>
  )
}
