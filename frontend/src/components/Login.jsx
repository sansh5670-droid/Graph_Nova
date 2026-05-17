import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { GoogleLogin } from '@react-oauth/google'
import api from '../api.js'
import { useMarketData } from '../hooks/useMarketData.js'
import '../login.css'

function fmtPrice(price) {
  return price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function pad(n) { return String(n).padStart(2, '0') }

function BrandMark() {
  return (
    <svg viewBox="0 0 32 32" fill="none" width="100%" height="100%">
      <rect x="3" y="20" width="4" height="8" rx="1" fill="#9FE1CB" opacity=".55"/>
      <rect x="10" y="15" width="4" height="13" rx="1" fill="#5DCAA5" opacity=".8"/>
      <rect x="17" y="10" width="4" height="18" rx="1" fill="#1D9E75"/>
      <rect x="24" y="5" width="4" height="23" rx="1" fill="#0F6E56"/>
      <circle cx="26" cy="3" r="2" fill="#5DCAA5"/>
    </svg>
  )
}

export default function Login() {
  const navigate = useNavigate()
  const chartRef = useRef(null)
  const { quotes, find } = useMarketData(30000)

  const [mode, setMode] = useState('signin')
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPwd, setShowPwd] = useState(false)
  const [pwdStrength, setPwdStrength] = useState(0)
  const [remember, setRemember] = useState(true)

  const [clock, setClock] = useState('')
  const [marketLabel, setMarketLabel] = useState('')
  const [marketOpen, setMarketOpen] = useState(true)
  const [closeIn, setCloseIn] = useState('')

  const [livePx, setLivePx] = useState('24,318.50')
  const [liveCh, setLiveCh] = useState('+182.40 · +0.76%')
  const [liveChColor, setLiveChColor] = useState('#5DCAA5')

  // Derive index display from live market data
  const nifty   = find('NIFTY 50')
  const bnifty  = find('BANKNIFTY')
  const vix     = find('INDIA VIX')
  const i1 = nifty  ? { px: fmtPrice(nifty.price),  ch: `${nifty.up ? '+' : '−'}${nifty.change_pct.toFixed(2)}%`,  up: nifty.up  } : { px: '24,318.50', ch: '+0.76%', up: true  }
  const i2 = bnifty ? { px: fmtPrice(bnifty.price), ch: `${bnifty.up ? '+' : '−'}${bnifty.change_pct.toFixed(2)}%`, up: bnifty.up } : { px: '51,204.80', ch: '+0.81%', up: true  }
  const i3 = vix    ? { px: vix.price.toFixed(2),   ch: `${vix.up ? '+' : '−'}${vix.change_pct.toFixed(2)}%`,      up: vix.up    } : { px: '12.84',     ch: '−2.10%', up: false }

  // Reveal animations
  useEffect(() => {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } })
    }, { threshold: 0.05 })
    document.querySelectorAll('.login-page .li-reveal').forEach(el => io.observe(el))
    return () => io.disconnect()
  }, [mode])

  // Clock + market status
  useEffect(() => {
    function tick() {
      const now = new Date()
      const ist = new Date(now.getTime() + (now.getTimezoneOffset() + 330) * 60000)
      const hh = ist.getHours(), mm = ist.getMinutes(), ss = ist.getSeconds()
      setClock(`${pad(hh)}:${pad(mm)}:${pad(ss)} IST`)
      setMarketLabel(`NSE · LIVE · ${pad(hh)}:${pad(mm)} IST`)
      const open = 9 * 60 + 15, close = 15 * 60 + 30, nowM = hh * 60 + mm
      if (nowM >= open && nowM < close) {
        setMarketOpen(true)
        const rem = close - nowM
        setCloseIn(`closes in ${pad(Math.floor(rem / 60))}h ${pad(rem % 60)}m`)
      } else {
        setMarketOpen(false)
        let until = nowM < open ? open - nowM : (24 * 60 - nowM) + open
        setCloseIn(`opens in ${pad(Math.floor(until / 60))}h ${pad(until % 60)}m`)
      }
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])

  // Chart
  useEffect(() => {
    const svg = chartRef.current
    if (!svg) return
    const W = 800, H = 400, PADT = 14, PADB = 14, PADR = 42
    const innerH = H - PADT - PADB, innerW = W - PADR

    function gen(n, start) {
      let p = start; const out = []
      for (let i = 0; i < n; i++) {
        const vol = 10 + Math.random() * 9
        const open = p
        const move = (Math.random() - .5 + .028) * vol
        const close = open + move
        const hi = Math.max(open, close) + Math.random() * vol * .45
        const lo = Math.min(open, close) - Math.random() * vol * .45
        out.push({ o: open, h: hi, l: lo, c: close })
        p = close
      }
      return out
    }
    const candles = gen(72, 24050)
    for (let i = 8; i < candles.length; i++) {
      if (candles[i].c < candles[i - 8].c - 25) {
        const lift = (candles[i - 8].c - candles[i].c) + 18
        candles[i].o += lift; candles[i].c += lift; candles[i].h += lift; candles[i].l += lift
      }
    }
    const k = 2 / 21; let ema = candles[0].c
    const emaPts = candles.map(c => (ema = c.c * k + ema * (1 - k)))
    let min = Infinity, max = -Infinity
    candles.forEach(c => { if (c.l < min) min = c.l; if (c.h > max) max = c.h })
    const span = max - min; min -= span * .05; max += span * .05
    const y = v => PADT + (1 - (v - min) / (max - min)) * innerH
    const x = i => (i + .5) * (innerW / candles.length)
    const cw = (innerW / candles.length) * .62

    let parts = ''
    for (let g = 0; g < 5; g++) {
      const yy = PADT + (g / 4) * innerH
      const val = max - (g / 4) * (max - min)
      parts += `<line x1="0" x2="${W - PADR}" y1="${yy.toFixed(1)}" y2="${yy.toFixed(1)}" stroke="rgba(255,255,255,.04)" stroke-dasharray="2 3"/>`
      parts += `<text x="${(W - 3).toFixed(1)}" y="${(yy + 3).toFixed(1)}" text-anchor="end" font-family="JetBrains Mono,monospace" font-size="9.5" fill="#5E6878">${Math.round(val).toLocaleString()}</text>`
    }
    let d = ''
    emaPts.forEach((v, i) => { d += (i === 0 ? 'M' : 'L') + x(i).toFixed(1) + ',' + y(v).toFixed(1) + ' ' })
    parts += `<path d="${d}" stroke="#9FE1CB" stroke-width="1.2" fill="none" opacity=".5"/>`
    candles.forEach((c, i) => {
      const up = c.c >= c.o
      const col = up ? '#1D9E75' : '#F85149'
      const xc = x(i)
      const top = Math.min(y(c.o), y(c.c))
      const bodyH = Math.max(1, Math.abs(y(c.c) - y(c.o)))
      parts += `<line x1="${xc.toFixed(1)}" x2="${xc.toFixed(1)}" y1="${y(c.h).toFixed(1)}" y2="${y(c.l).toFixed(1)}" stroke="${col}" stroke-width="1"/>`
      parts += `<rect x="${(xc - cw / 2).toFixed(1)}" y="${top.toFixed(1)}" width="${cw.toFixed(1)}" height="${bodyH.toFixed(1)}" fill="${col}" opacity="${up ? .95 : .92}" rx="0.5"/>`
    })
    const last = candles[candles.length - 1].c
    const lastY = y(last)
    parts += `<line x1="0" x2="${W - PADR}" y1="${lastY.toFixed(1)}" y2="${lastY.toFixed(1)}" stroke="#5DCAA5" stroke-width=".8" stroke-dasharray="3 3" opacity=".55"/>`
    parts += `<rect x="${(W - PADR).toFixed(1)}" y="${(lastY - 9).toFixed(1)}" width="${PADR - 2}" height="18" rx="2" fill="#1D9E75"/>`
    parts += `<text x="${(W - 3).toFixed(1)}" y="${(lastY + 4).toFixed(1)}" text-anchor="end" font-family="JetBrains Mono,monospace" font-size="10" fill="#fff" font-weight="600">${last.toFixed(0)}</text>`
    svg.innerHTML = parts

    // Chart header price: start from real Nifty if available, else use last candle
    const niftyLive = find('NIFTY 50')
    let live = niftyLive ? niftyLive.price : last
    const base = live - (niftyLive ? niftyLive.change * (niftyLive.up ? 1 : -1) : 182.4)
    const priceInterval = setInterval(() => {
      live += (Math.random() - .48) * 4
      const diff = live - base, pct = (diff / base) * 100
      const sign = diff >= 0 ? '+' : ''
      setLivePx(live.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }))
      setLiveCh(`${sign}${diff.toFixed(2)} · ${sign}${pct.toFixed(2)}%`)
      setLiveChColor(diff >= 0 ? '#5DCAA5' : '#FF8A85')
    }, 1800)

    return () => clearInterval(priceInterval)
  }, [])

  const calcStrength = pwd => {
    if (!pwd) return 0
    let s = 0
    if (pwd.length >= 6) s++
    if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) s++
    if (/\d/.test(pwd)) s++
    if (/[^A-Za-z0-9]/.test(pwd) && pwd.length >= 10) s++
    return s
  }

  const strengthLabels = ['', 'Weak', 'Fair', 'Strong', 'Excellent']

  const switchMode = (m) => {
    setMode(m)
    setError('')
    setForm({ name: '', email: '', password: '' })
    setPwdStrength(0)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const endpoint = mode === 'signin' ? '/auth/login' : '/auth/signup'
      const payload = mode === 'signin'
        ? { email: form.email, password: form.password }
        : { email: form.email, username: form.name.replace(/\s+/g, '_').toLowerCase(), password: form.password }
      const { data } = await api.post(endpoint, payload)
      localStorage.setItem('token', data.access_token)
      localStorage.setItem('user', JSON.stringify(data.user))
      navigate(mode === 'signup' ? '/app/setup' : '/')
    } catch (err) {
      setError(err.response?.data?.detail || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  const handleGoogle = async (credentialResponse) => {
    setError('')
    setLoading(true)
    try {
      const { data } = await api.post('/auth/google', { credential: credentialResponse.credential })
      localStorage.setItem('token', data.access_token)
      localStorage.setItem('user', JSON.stringify(data.user))
      navigate('/')
    } catch (err) {
      setError(err.response?.data?.detail || 'Google sign-in failed')
    } finally {
      setLoading(false)
    }
  }

  const submitLabel = loading
    ? 'Please wait…'
    : mode === 'signin' ? 'Sign in' : 'Create my journal'

  return (
    <div className="login-page">
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap" />

      {/* Ticker */}
      <div className="li-ticker" aria-hidden="true">
        <div className="li-ticker-track">
          {[...quotes, ...quotes].map((q, i) => (
            <span key={i} className="li-ticker-item">
              <span className="sym">{q.name}</span>
              <span className="px">{fmtPrice(q.price)}</span>
              <span className={q.up ? 'up' : 'dn'}>
                <span className="arr">{q.up ? '▲' : '▼'}</span>{q.change.toFixed(2)}
              </span>
            </span>
          ))}
        </div>
      </div>

      <div className="li-stage">

        {/* LEFT — form */}
        <section className="li-left">
          <div className="li-left-grid" />

          <div className="li-top-bar">
            <a className="li-brand" href="/" onClick={e => { e.preventDefault(); navigate('/') }}>
              <span className="li-brand-mark"><BrandMark /></span>
              <span>Graph<span className="li-brand-nova">Nova</span></span>
            </a>
            <a className="li-back" href="/" onClick={e => { e.preventDefault(); navigate('/') }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>
              </svg>
              Back to home
            </a>
          </div>

          <div className="li-form-wrap">
            <span className={`li-eyebrow li-reveal${!marketOpen ? ' closed' : ''}`}>
              <span className="dot" />
              <span>{marketLabel}</span>
            </span>

            <h1 className="li-title li-reveal li-d1">
              {mode === 'signin' ? <>Welcome back, <em>trader.</em></> : <>Start your <em>journal.</em></>}
            </h1>
            <p className="li-lede li-reveal li-d2">
              {mode === 'signin'
                ? "Sign in to review yesterday's debrief and write your morning plan."
                : 'Free for your first 50 trades. No card. Five minutes to setup.'}
            </p>

            {/* Tabs */}
            <div className={`li-tabs li-reveal li-d2`} data-tab={mode}>
              <div className="li-tabs-pill" />
              <button className={`li-tab${mode === 'signin' ? ' active' : ''}`} onClick={() => switchMode('signin')}>Sign in</button>
              <button className={`li-tab${mode === 'signup' ? ' active' : ''}`} onClick={() => switchMode('signup')}>Create account</button>
            </div>

            {error && <div className="li-error li-reveal">{error}</div>}

            {/* Google */}
            <div className="li-social li-reveal li-d3">
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <GoogleLogin
                  onSuccess={handleGoogle}
                  onError={() => setError('Google sign-in failed')}
                  theme="filled_black"
                  shape="rectangular"
                  size="large"
                  width="380"
                  text={mode === 'signin' ? 'signin_with' : 'signup_with'}
                />
              </div>
            </div>

            <div className="li-divider li-reveal li-d3">or with email</div>

            <form onSubmit={handleSubmit}>
              {/* Name (signup only) */}
              {mode === 'signup' && (
                <div className="li-field li-reveal li-d3">
                  <label>Full name</label>
                  <div className="li-field-input">
                    <input
                      type="text"
                      placeholder="Priya Sharma"
                      value={form.name}
                      onChange={e => setForm({ ...form, name: e.target.value })}
                      required
                    />
                    <span className="li-field-ico">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
                      </svg>
                    </span>
                  </div>
                </div>
              )}

              <div className="li-field li-reveal li-d3">
                <label>Email</label>
                <div className="li-field-input">
                  <input
                    type="email"
                    placeholder="priya@trader.in"
                    value={form.email}
                    onChange={e => setForm({ ...form, email: e.target.value })}
                    required
                  />
                  <span className="li-field-ico">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>
                    </svg>
                  </span>
                </div>
              </div>

              <div className="li-field li-reveal li-d4">
                <label>Password</label>
                <div className="li-field-input">
                  <input
                    type={showPwd ? 'text' : 'password'}
                    placeholder="••••••••••"
                    value={form.password}
                    onChange={e => {
                      setForm({ ...form, password: e.target.value })
                      setPwdStrength(calcStrength(e.target.value))
                    }}
                    required
                  />
                  <span className="li-field-ico">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                    </svg>
                  </span>
                  <button type="button" className="li-field-eye" onClick={() => setShowPwd(v => !v)}>
                    {showPwd ? (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
                        <line x1="1" y1="1" x2="23" y2="23"/>
                      </svg>
                    ) : (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
                      </svg>
                    )}
                  </button>
                </div>
                {mode === 'signup' && (
                  <>
                    <div className="li-strength" data-s={pwdStrength}>
                      <div className="seg"/><div className="seg"/><div className="seg"/><div className="seg"/>
                    </div>
                    {pwdStrength > 0 && (
                      <div className="li-strength-label">{strengthLabels[pwdStrength]}</div>
                    )}
                  </>
                )}
              </div>

              <div className="li-row li-reveal li-d4">
                <label className="li-check">
                  <input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} />
                  {mode === 'signin' ? 'Keep me signed in' : "Email me the trader's handbook"}
                </label>
                {mode === 'signin' && <a href="#" className="li-forgot" onClick={e => e.preventDefault()}>Forgot password?</a>}
              </div>

              <button className="li-submit li-reveal li-d4" type="submit" disabled={loading}>
                <span>{submitLabel}</span>
                {!loading && (
                  <svg className="li-submit-arr" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
                  </svg>
                )}
              </button>

              <div className="li-switch-line li-reveal li-d4">
                {mode === 'signin'
                  ? <>New to GraphNova? <a href="#" onClick={e => { e.preventDefault(); switchMode('signup') }}>Start your journal — free.</a></>
                  : <>Already journaling? <a href="#" onClick={e => { e.preventDefault(); switchMode('signin') }}>Sign in.</a></>}
              </div>

              {mode === 'signup' && (
                <p className="li-legal li-reveal li-d4">
                  By creating an account you agree to our <a href="#">Terms</a> and <a href="#">Privacy Policy</a>.
                </p>
              )}
            </form>
          </div>

          <div className="li-footer-bar">
            <span>© GraphNova '26</span>
            <span className="clock"><span>NSE</span><span className="ist">{clock}</span></span>
          </div>
        </section>

        {/* RIGHT — live chart */}
        <aside className="li-right">
          <div className="li-right-grid" />

          <div className="li-market-strip">
            <span className={`li-session${!marketOpen ? ' closed' : ''}`}>
              <span className="d" />
              Markets {marketOpen ? 'open' : 'closed'} · <span style={{ color: '#E6EDF3', marginLeft: 2 }}>{closeIn}</span>
            </span>
            <div className="li-indices">
              <div className="li-idx">
                <span className="l">Nifty 50</span>
                <span className="v">{i1.px}</span>
                <span className={`c ${i1.up ? 'up' : 'dn'}`}>{i1.ch}</span>
              </div>
              <div className="li-idx">
                <span className="l">BankNifty</span>
                <span className="v">{i2.px}</span>
                <span className={`c ${i2.up ? 'up' : 'dn'}`}>{i2.ch}</span>
              </div>
              <div className="li-idx">
                <span className="l">India VIX</span>
                <span className="v">{i3.px}</span>
                <span className={`c ${i3.up ? 'up' : 'dn'}`}>{i3.ch}</span>
              </div>
            </div>
          </div>

          <div className="li-right-body">
            <div className="li-right-quote">
              <span className="li-kicker">A journal that thinks back</span>
              <h2>Your edge isn't in the chart.<br />It's in your <em>review of it.</em></h2>
              <p>Sign in to pick up where yesterday left off — your debrief, your levels, your plan for today.</p>
            </div>

            <div className="li-chart-panel">
              <div className="li-chart-head">
                <div className="li-chart-pair">
                  <span className="sym">NIFTY 50</span>
                  <span className="tf">5m</span>
                </div>
                <div className="li-chart-price">
                  <span className="px">{livePx}</span>
                  <span className="ch" style={{ color: liveChColor }}>{liveCh}</span>
                </div>
              </div>
              <div className="li-chart-body">
                <svg ref={chartRef} viewBox="0 0 800 400" preserveAspectRatio="none" />
              </div>
              <div className="li-chart-foot">
                <div className="legend">
                  <div className="l"><span className="sw g" />Up</div>
                  <div className="l"><span className="sw r" />Down</div>
                  <div className="l"><span className="sw e" />20 EMA</div>
                </div>
                <span className="tag">JOURNAL · ON</span>
              </div>
            </div>
          </div>
        </aside>

      </div>
    </div>
  )
}
