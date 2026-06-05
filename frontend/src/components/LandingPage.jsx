import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMarketData } from '../hooks/useMarketData.js'
import LogoMark from './LogoMark.jsx'
import '../landing.css'

function fmtPrice(price) {
  return price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export default function LandingPage() {
  const navigate = useNavigate()
  const chartRef = useRef(null)
  const { quotes } = useMarketData(30000)
  const annotRef = useRef(null)
  const [livePx, setLivePx] = useState('24,318.50')
  const [liveCh, setLiveCh] = useState('+182.40 · +0.76%')
  const [chColor, setChColor] = useState('var(--lg2)')

  // Candlestick chart
  useEffect(() => {
    const svg = chartRef.current
    if (!svg) return
    const W = 800, H = 380
    const PADT = 14, PADB = 14, PADR = 36
    const innerH = H - PADT - PADB
    const innerW = W - PADR

    // Seeded deterministic RNG — same chart every render, no random choppiness
    let _s = 0xA3F1B2C4
    const rng = () => {
      _s ^= _s << 13; _s ^= _s >> 17; _s ^= _s << 5
      return (_s >>> 0) / 0xFFFFFFFF
    }

    function gen(n, start) {
      let p = start; const out = []
      for (let i = 0; i < n; i++) {
        const vol = 8 + rng() * 7                        // tighter volatility → smoother
        const drift = i < 20 ? 0.01 : i < 45 ? -0.008 : 0.035  // consolidate → dip → breakout
        const move = (rng() - 0.5 + drift) * vol
        const open = p
        const close = open + move
        const hi = Math.max(open, close) + rng() * vol * 0.4
        const lo = Math.min(open, close) - rng() * vol * 0.4
        out.push({ o: open, h: hi, l: lo, c: close })
        p = close
      }
      return out
    }
    const candles = gen(70, 24090)
    // Clamp any runaway drops — keep chart in a readable band
    for (let i = 8; i < candles.length; i++) {
      if (candles[i].c < candles[i - 8].c - 25) {
        const lift = (candles[i - 8].c - candles[i].c) + 15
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

    const NS = 'http://www.w3.org/2000/svg'
    svg.innerHTML = ''

    // EMA line
    const emaPath = document.createElementNS(NS, 'path')
    let d = emaPts.map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')
    emaPath.setAttribute('d', d)
    emaPath.setAttribute('stroke', '#9FE1CB')
    emaPath.setAttribute('stroke-width', '1.2')
    emaPath.setAttribute('fill', 'none')
    emaPath.setAttribute('opacity', '.55')
    svg.appendChild(emaPath)

    // Candles
    candles.forEach((c, i) => {
      const up = c.c >= c.o
      const col = up ? '#1D9E75' : '#F85149'
      const xc = x(i)
      const wick = document.createElementNS(NS, 'line')
      wick.setAttribute('x1', xc.toFixed(1)); wick.setAttribute('x2', xc.toFixed(1))
      wick.setAttribute('y1', y(c.h).toFixed(1)); wick.setAttribute('y2', y(c.l).toFixed(1))
      wick.setAttribute('stroke', col); wick.setAttribute('stroke-width', '1')
      svg.appendChild(wick)
      const body = document.createElementNS(NS, 'rect')
      const top = Math.min(y(c.o), y(c.c))
      const bodyH = Math.max(1, Math.abs(y(c.c) - y(c.o)))
      body.setAttribute('x', (xc - cw / 2).toFixed(1)); body.setAttribute('y', top.toFixed(1))
      body.setAttribute('width', cw.toFixed(1)); body.setAttribute('height', bodyH.toFixed(1))
      body.setAttribute('fill', col); body.setAttribute('opacity', up ? '.95' : '.92')
      body.setAttribute('rx', '0.5')
      svg.appendChild(body)
    })

    // Entry marker
    const entryIdx = 44; const ec = candles[entryIdx]
    const ex = x(entryIdx), ey = y(ec.l) + 8
    const dashLine = document.createElementNS(NS, 'line')
    dashLine.setAttribute('x1', ex.toFixed(1)); dashLine.setAttribute('x2', ex.toFixed(1))
    dashLine.setAttribute('y1', (ey + 4).toFixed(1)); dashLine.setAttribute('y2', (ey + 18).toFixed(1))
    dashLine.setAttribute('stroke', '#5DCAA5'); dashLine.setAttribute('stroke-width', '1')
    dashLine.setAttribute('stroke-dasharray', '2 2')
    svg.appendChild(dashLine)
    const arrow = document.createElementNS(NS, 'polygon')
    arrow.setAttribute('points', `${ex - 4},${(ey + 4).toFixed(1)} ${ex + 4},${(ey + 4).toFixed(1)} ${ex},${ey.toFixed(1)}`)
    arrow.setAttribute('fill', '#5DCAA5')
    svg.appendChild(arrow)

    // Last price line + label
    const lastY = y(candles[candles.length - 1].c)
    const lastLine = document.createElementNS(NS, 'line')
    lastLine.setAttribute('x1', '0'); lastLine.setAttribute('x2', (W - PADR).toFixed(1))
    lastLine.setAttribute('y1', lastY.toFixed(1)); lastLine.setAttribute('y2', lastY.toFixed(1))
    lastLine.setAttribute('stroke', '#5DCAA5'); lastLine.setAttribute('stroke-width', '.8')
    lastLine.setAttribute('stroke-dasharray', '3 3'); lastLine.setAttribute('opacity', '.5')
    svg.appendChild(lastLine)
    const labelBg = document.createElementNS(NS, 'rect')
    labelBg.setAttribute('x', (W - PADR).toFixed(1)); labelBg.setAttribute('y', (lastY - 9).toFixed(1))
    labelBg.setAttribute('width', PADR - 2); labelBg.setAttribute('height', '18')
    labelBg.setAttribute('rx', '2'); labelBg.setAttribute('fill', '#1D9E75')
    svg.appendChild(labelBg)
    const labelText = document.createElementNS(NS, 'text')
    labelText.setAttribute('x', (W - 3).toFixed(1)); labelText.setAttribute('y', (lastY + 4).toFixed(1))
    labelText.setAttribute('text-anchor', 'end')
    labelText.setAttribute('font-family', 'JetBrains Mono, monospace')
    labelText.setAttribute('font-size', '10'); labelText.setAttribute('fill', '#fff')
    labelText.setAttribute('font-weight', '600')
    labelText.textContent = candles[candles.length - 1].c.toFixed(0)
    svg.appendChild(labelText)

    // Annotation position
    if (annotRef.current) {
      annotRef.current.style.left = ((ex / W) * 100).toFixed(1) + '%'
      annotRef.current.style.top = ((y(ec.l) - 20) / H * 100).toFixed(1) + '%'
    }

    // No fake ticker — real price handled by the quotes effect below
  }, [])

  // Sync live price display from real NIFTY 50 market data
  useEffect(() => {
    const nifty = quotes.find(q => q.name === 'NIFTY 50')
    if (!nifty) return
    setLivePx(nifty.price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }))
    setLiveCh(
      `${nifty.up ? '+' : ''}${nifty.change.toFixed(2)} · ${nifty.up ? '+' : ''}${nifty.change_pct.toFixed(2)}%`
    )
    setChColor(nifty.up ? 'var(--lg2)' : 'var(--lr2)')
  }, [quotes])

  // Scroll reveal
  useEffect(() => {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } })
    }, { threshold: 0.12 })
    document.querySelectorAll('.lp .reveal').forEach(el => io.observe(el))
    return () => io.disconnect()
  }, [])

  const goLogin = () => navigate('/login')
  const goSignup = () => navigate('/login')

  return (
    <div className="lp">
      {/* Fonts */}
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap" />

      {/* ── Ticker ── */}
      <div className="ticker" aria-hidden="true">
        <div className="ticker-track">
          {[...quotes, ...quotes].map((q, i) => (
            <span key={i} className="ticker-item">
              <span className="sym">{q.name}</span>
              <span className="px">{fmtPrice(q.price)}</span>
              <span className={`ch ${q.up ? 'up' : 'down'}`}>
                <span className="arr">{q.up ? '▲' : '▼'}</span>{q.change.toFixed(2)}
              </span>
            </span>
          ))}
        </div>
      </div>

      {/* ── Nav ── */}
      <nav className="lnav">
        <div className="lnav-inner">
          <a className="brand" href="#" onClick={e => e.preventDefault()}>
            <span className="brand-mark"><LogoMark size={32} /></span>
            <span className="brand-name">Graph<span className="nova">Nova</span></span>
          </a>
          <div className="lnav-links">
            <a href="#features">Features</a>
            <a href="#workflow">Workflow</a>
            <a href="#analytics">Analytics</a>
            <a href="#pricing">Pricing</a>
          </div>
          <div className="lnav-right">
            <span className="pill-status"><span className="dot"></span>NSE · LIVE</span>
            <button className="lbtn lbtn-ghost" onClick={goLogin}>Sign in</button>
            <button className="lbtn lbtn-primary" onClick={goSignup}>Start free →</button>
          </div>
        </div>
      </nav>

      {/* ── Hero ── */}
      <header className="hero">
        <div className="hero-grid-bg" />
        <div className="hero-inner">
          <div>
            <span className="eyebrow">
              <span className="tag">New</span>
              AI Debrief now reads your charts
            </span>
            <h1 className="headline">
              Your trades already know<br />
              why you're losing.<br />
              <em>Do you?</em>
            </h1>
            <p className="sub">
              Connect your broker. Trade normally. Graph Nova shows you what's really going on.
            </p>
            <div className="hero-cta">
              <button className="lbtn lbtn-primary lbtn-lg" onClick={goSignup}>Get started — free</button>
              <a href="#features" className="lbtn lbtn-ghost lbtn-lg">See it in action</a>
              <span className="meta">no card · 5 min setup</span>
            </div>
          </div>

          {/* Hero chart panel */}
          <div className="hero-panel">
            <div className="panel-head">
              <div className="pair">
                <span className="sym">NIFTY 50</span>
                <span className="tf">5m</span>
              </div>
              <div className="price">
                <span className="ppx">{livePx}</span>
                <span className="pch" style={{ color: chColor }}>{liveCh}</span>
              </div>
            </div>
            <div className="panel-body">
              <div className="panel-axis" aria-hidden="true">
                <div className="gridline"><span>24,400</span></div>
                <div className="gridline"><span>24,300</span></div>
                <div className="gridline"><span>24,200</span></div>
                <div className="gridline"><span>24,100</span></div>
                <div className="gridline"><span>24,000</span></div>
              </div>
              <svg ref={chartRef} viewBox="0 0 800 380" preserveAspectRatio="none" />
              <div className="chart-annot" ref={annotRef} style={{ left: '64%', top: '34%' }}>
                <div className="a-head"><span className="d"></span>Entry · EMA breakout</div>
                <div className="a-body">Logged at 10:42 · +₹2,340 on 50 lots</div>
              </div>
            </div>
            <div className="panel-foot">
              <div className="legend">
                <div className="l"><span className="sw g"></span>Up</div>
                <div className="l"><span className="sw r"></span>Down</div>
                <div className="l"><span className="sw e"></span>20 EMA</div>
              </div>
              <span className="ptag">JOURNAL · ON</span>
            </div>
          </div>
        </div>
      </header>

      {/* ── Broker strip ── */}
      <div className="strip">
        <div className="strip-inner">
          <span className="strip-label">Works with all major Indian brokers</span>
          <div className="strip-brokers">
            {['Delta Exchange','Upstox','Dhan','Angel One','Zerodha (CSV)'].map(b => <span key={b}>{b}</span>)}
          </div>
        </div>
      </div>

      {/* ── Features ── */}
      <section id="features">
        <div className="container">
          <div className="section-head reveal">
            <span className="kicker">The four rituals</span>
            <h2 className="ltitle">A complete loop. <span className="muted">Plan, trade, review, improve.</span></h2>
            <p className="lead">Every feature is built around one idea — a great trader is one who refuses to repeat a mistake. GraphNova makes that ridiculously easy.</p>
          </div>
          <div className="pillars">
            <article className="pillar reveal">
              <div className="p-head">
                <div className="p-icon">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>
                </div>
                <div className="p-text">
                  <h3>Morning brief</h3>
                  <p>Five quick questions before the bell. Set your bias, key levels, and max loss — the AI challenges anything it spots.</p>
                </div>
              </div>
              <div className="p-visual">
                <div className="brief-preview" style={{ padding: 0, background: 'transparent', fontFamily: 'inherit' }}>
                  {/* Market data strip */}
                  <div style={{ display: 'flex', gap: 12, marginBottom: 14, padding: '8px 12px', background: 'rgba(255,255,255,0.04)', borderRadius: 8, border: '1px solid rgba(255,255,255,0.07)' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <span style={{ fontSize: 9, color: '#5b606a', textTransform: 'uppercase', letterSpacing: '0.1em', fontFamily: "'JetBrains Mono',monospace" }}>NIFTY 50</span>
                      <span style={{ fontSize: 14, fontWeight: 700, color: '#f0f1f2', fontFamily: "'JetBrains Mono',monospace" }}>24,319</span>
                      <span style={{ fontSize: 10, color: '#1D9E75', fontFamily: "'JetBrains Mono',monospace" }}>▲ +0.76%</span>
                    </div>
                    <div style={{ width: 1, background: 'rgba(255,255,255,0.08)' }} />
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <span style={{ fontSize: 9, color: '#5b606a', textTransform: 'uppercase', letterSpacing: '0.1em', fontFamily: "'JetBrains Mono',monospace" }}>BANKNIFTY</span>
                      <span style={{ fontSize: 14, fontWeight: 700, color: '#f0f1f2', fontFamily: "'JetBrains Mono',monospace" }}>51,205</span>
                      <span style={{ fontSize: 10, color: '#1D9E75', fontFamily: "'JetBrains Mono',monospace" }}>▲ +0.81%</span>
                    </div>
                    <div style={{ marginLeft: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 2 }}>
                      <span style={{ fontSize: 9, color: '#5b606a', fontFamily: "'JetBrains Mono',monospace" }}>NSE · LIVE</span>
                      <span style={{ fontSize: 11, color: '#f0f1f2', fontFamily: "'JetBrains Mono',monospace" }}>09:08 IST</span>
                    </div>
                  </div>
                  {/* Step indicator */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: '#f0f1f2' }}>Market direction</span>
                    <span style={{ fontSize: 10, color: '#5b606a', fontFamily: "'JetBrains Mono',monospace" }}>Step 1 of 5</span>
                  </div>
                  <div style={{ height: 2, background: 'rgba(255,255,255,0.08)', borderRadius: 2, marginBottom: 14, overflow: 'hidden' }}>
                    <div style={{ width: '20%', height: '100%', background: '#1D9E75', borderRadius: 2 }} />
                  </div>
                  <p style={{ fontSize: 12, color: '#8a8f97', marginBottom: 12 }}>Which way do you think the market will move today?</p>
                  {/* Option cards */}
                  <div style={{ display: 'flex', gap: 8 }}>
                    {[
                      { label: 'Bullish', icon: '↗', active: true },
                      { label: 'Neutral', icon: '→', active: false },
                      { label: 'Bearish', icon: '↘', active: false },
                    ].map(opt => (
                      <div key={opt.label} style={{
                        flex: 1, padding: '10px 8px', borderRadius: 8, textAlign: 'center',
                        border: `1px solid ${opt.active ? 'rgba(29,158,117,0.6)' : 'rgba(255,255,255,0.08)'}`,
                        background: opt.active ? 'rgba(29,158,117,0.12)' : 'rgba(255,255,255,0.03)',
                        cursor: 'default',
                      }}>
                        <div style={{ fontSize: 16, marginBottom: 4, color: opt.active ? '#1D9E75' : '#5b606a' }}>{opt.icon}</div>
                        <div style={{ fontSize: 11, fontWeight: 600, color: opt.active ? '#1D9E75' : '#8a8f97' }}>{opt.label}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </article>

            <article className="pillar reveal">
              <div className="p-head">
                <div className="p-icon">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
                </div>
                <div className="p-text">
                  <h3>Analytics made simple</h3>
                  <p>See your total earnings over time, which setups make money, and your best days. No spreadsheets, no jargon.</p>
                </div>
              </div>
              <div className="p-visual">
                <div className="equity-preview">
                  <div className="stat-row">
                    <div className="s"><span className="sl">Total earned</span><span className="sv g">+₹21,400</span></div>
                    <div className="s"><span className="sl">Win rate</span><span className="sv">69%</span></div>
                    <div className="s"><span className="sl">Best trade</span><span className="sv g">+₹14k</span></div>
                  </div>
                  <svg viewBox="0 0 400 130" preserveAspectRatio="none" style={{ height: 'calc(100% - 44px)' }}>
                    <defs>
                      <linearGradient id="eqFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#1D9E75" stopOpacity=".35"/>
                        <stop offset="65%" stopColor="#1D9E75" stopOpacity=".04"/>
                        <stop offset="65%" stopColor="#e05454" stopOpacity=".04"/>
                        <stop offset="100%" stopColor="#e05454" stopOpacity=".22"/>
                      </linearGradient>
                    </defs>
                    {/* zero line */}
                    <line x1="0" y1="85" x2="400" y2="85" stroke="rgba(255,255,255,0.12)" strokeWidth="0.8"/>
                    {/* dip below zero then recovery */}
                    <path d="M0,120 L30,115 L55,100 L80,108 L110,90 L140,84 L160,88 L185,95 L200,85 L220,72 L245,58 L265,50 L285,55 L310,38 L335,28 L360,32 L385,18 L400,12 L400,130 L0,130 Z" fill="url(#eqFill)"/>
                    <path d="M0,120 L30,115 L55,100 L80,108 L110,90 L140,84 L160,88 L185,95 L200,85 L220,72 L245,58 L265,50 L285,55 L310,38 L335,28 L360,32 L385,18 L400,12" fill="none" stroke="#5DCAA5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <circle cx="400" cy="12" r="4" fill="#5DCAA5"/>
                    <circle cx="400" cy="12" r="7" fill="#5DCAA5" opacity=".2"/>
                  </svg>
                </div>
              </div>
            </article>

            <article className="pillar reveal">
              <div className="p-head">
                <div className="p-icon">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="9" y1="13" x2="15" y2="13"/><line x1="9" y1="17" x2="13" y2="17"/></svg>
                </div>
                <div className="p-text">
                  <h3>End-of-day debrief</h3>
                  <p>One click. The AI reads your trades against your morning plan and tells you what to fix — with receipts.</p>
                </div>
              </div>
              <div className="p-visual">
                <div className="debrief-preview">
                  <div className="dtitle">AI Coach · 15:45 IST</div>
                  <div className="dbody">
                    Solid day. Your <span className="hi">VWAP reclaim setup</span> hit 4/5, that's your bread and butter — protect it.
                    The <span className="lo">two over-trades after lunch</span> cost ₹4,200 and broke your daily rule.
                    Tomorrow: hard stop after the third trade.
                  </div>
                  <div className="dtags">
                    <span className="tg">+₹12,840</span>
                    <span className="tg">6 trades</span>
                    <span className="tg">Rule break: 1</span>
                    <span className="tg">Mood: Focused</span>
                  </div>
                </div>
              </div>
            </article>

            <article className="pillar reveal">
              <div className="p-head">
                <div className="p-icon">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
                </div>
                <div className="p-text">
                  <h3>Pre-trade checklist</h3>
                  <p>Four routines: pre-market, mid-session, post-market, end of week. Check them off. Build consistency over months, not luck over days.</p>
                </div>
              </div>
              <div className="p-visual">
                <div className="debrief-preview" style={{ gap: 10 }}>
                  <div className="dtitle">Pre-market routine · 09:08 IST</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 }}>
                    {[
                      { done: true,  text: 'Reviewed yesterday\'s key trades' },
                      { done: true,  text: 'Identified today\'s key levels' },
                      { done: true,  text: 'Set max loss for the session' },
                      { done: false, text: 'Written morning plan' },
                      { done: false, text: 'Checked news & events' },
                    ].map((item, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12.5 }}>
                        <span style={{
                          width: 16, height: 16, borderRadius: 4, flexShrink: 0,
                          background: item.done ? 'rgba(29,158,117,0.15)' : 'rgba(255,255,255,0.05)',
                          border: `1px solid ${item.done ? 'rgba(29,158,117,0.5)' : 'rgba(255,255,255,0.15)'}`,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          color: '#1D9E75', fontSize: 10,
                        }}>{item.done ? '✓' : ''}</span>
                        <span style={{ color: item.done ? 'var(--lt)' : 'var(--lt3)', textDecoration: item.done ? 'none' : 'none' }}>{item.text}</span>
                      </div>
                    ))}
                  </div>
                  <div style={{ marginTop: 8, fontFamily: "'JetBrains Mono',monospace", fontSize: 11, color: '#1D9E75' }}>3 / 5 · 60% complete</div>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* ── Workflow ── */}
      <section id="workflow" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="section-head reveal">
            <span className="kicker">A day on GraphNova</span>
            <h2 className="ltitle">The trading day, <span className="muted">structured.</span></h2>
          </div>
          <div className="workflow reveal">
            {[
              { n:'01', time:'09:08 IST', title:'Pre-market brief', desc:"Sketch the day. Levels, setups, max loss. The AI flags the bias you didn't notice you had.",
                icon:<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><circle cx="12" cy="12" r="4"/></svg> },
              { n:'02', time:'market hours', title:'Log each trade', desc:'Closed a trade? Log it in seconds — instrument, direction, setup, emotion. It connects automatically to your morning plan.',
                icon:<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg> },
              { n:'03', time:'15:45 IST', title:'Debrief', desc:'The AI reads every trade against your morning plan and tells you, gently, where you broke rules.',
                icon:<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/></svg> },
              { n:'04', time:'weekly', title:'Understand your trades', desc:'See which setups made you money and which days cost you. Keep what works. Drop what doesn\'t. Plain language, no jargon.',
                icon:<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg> },
            ].map(s => (
              <div key={s.n} className="workflow-step">
                <span className="n">{s.n}</span>
                <div className="ico">{s.icon}</div>
                <div className="time">{s.time}</div>
                <h4>{s.title}</h4>
                <p>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Analytics proof ── */}
      <section id="analytics" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="section-head reveal">
            <span className="kicker">Analytics</span>
            <h2 className="ltitle">Find the patterns. <span className="muted">Keep what pays. Drop what doesn't.</span></h2>
            <p className="lead">Four simple views, zero spreadsheets. Plain-English charts that show exactly where you're making money and where you're giving it back — without needing a finance degree to read them.</p>
          </div>
          <div className="ana-grid reveal">
            <div className="ana-card">
              <h4>Which setups make you money</h4>
              {[
                { name: 'VWAP reclaim', w: 92, v: '+₹64,200', g: true },
                { name: 'EMA bo',       w: 74, v: '+₹41,800', g: true },
                { name: 'ORB 15m',      w: 58, v: '+₹28,400', g: true },
                { name: 'S/R bounce',   w: 32, v: '+₹12,100', g: true },
                { name: 'Counter-trend',w: 48, v: '−₹18,600', g: false },
                { name: 'Revenge',      w: 24, v: '−₹9,200',  g: false },
              ].map(r => (
                <div key={r.name} className="ana-bar-row">
                  <span className="bname">{r.name}</span>
                  <div className="bar"><div className={`fill${r.g ? '' : ' neg'}`} style={{ width: `${r.w}%` }}></div></div>
                  <span className={`bv ${r.g ? 'g' : 'r'}`}>{r.v}</span>
                </div>
              ))}
              <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px dashed var(--lline2)', fontSize: 12.5, color: 'var(--lt3)', fontFamily: "'JetBrains Mono',monospace" }}>
                <span style={{ color: 'var(--lg2)' }}>Insight ·</span> VWAP reclaim made you 1.6× more than all other setups combined. Do more of that.
              </div>
            </div>
            <div className="ana-card">
              <h4>Best &amp; worst days</h4>
              {(() => {
                const bars = [
                  { d: 'Mon', v: 0     },
                  { d: 'Tue', v: 7835  },
                  { d: 'Wed', v: 7500  },
                  { d: 'Thu', v: 2600  },
                  { d: 'Fri', v: -4329 },
                ]
                const POS_H = 90   // px for tallest positive bar
                const NEG_H = 48   // px for deepest negative bar
                const maxPos = 7835
                const maxNeg = 4329
                return (
                  <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
                    {bars.map((b, i) => {
                      const isPos = b.v > 0
                      const isNeg = b.v < 0
                      const ph = isPos ? Math.round((b.v / maxPos) * POS_H) : 0
                      const nh = isNeg ? Math.round((Math.abs(b.v) / maxNeg) * NEG_H) : 0
                      const isBest = i === 1
                      return (
                        <div key={b.d} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                          {/* positive zone — bars grow up, labels sit above */}
                          <div style={{ height: POS_H, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end' }}>
                            {isPos && (
                              <>
                                <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 9.5, fontWeight: 600, color: '#5DCAA5', marginBottom: 4 }}>
                                  +₹{(b.v/1000).toFixed(1)}k
                                </span>
                                <div style={{
                                  width: '58%', height: ph,
                                  background: 'linear-gradient(0deg, rgba(29,158,117,0.95) 0%, rgba(93,202,165,0.55) 100%)',
                                  borderRadius: '5px 5px 0 0',
                                  boxShadow: isBest ? '0 0 14px rgba(29,158,117,0.4)' : 'none',
                                }} />
                              </>
                            )}
                          </div>

                          {/* baseline */}
                          <div style={{ width: '100%', height: 1, background: 'rgba(255,255,255,0.15)' }} />

                          {/* negative zone — bars grow down */}
                          <div style={{ height: NEG_H, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-start' }}>
                            {isNeg && (
                              <>
                                <div style={{
                                  width: '58%', height: nh,
                                  background: 'linear-gradient(180deg, rgba(248,81,73,0.9) 0%, rgba(248,81,73,0.3) 100%)',
                                  borderRadius: '0 0 5px 5px',
                                }} />
                                <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 9.5, fontWeight: 600, color: '#F85149', marginTop: 4 }}>
                                  -₹{(Math.abs(b.v)/1000).toFixed(1)}k
                                </span>
                              </>
                            )}
                          </div>

                          {/* day label */}
                          <span style={{
                            fontFamily: "'JetBrains Mono',monospace", fontSize: 10.5, marginTop: 6,
                            color: isBest ? '#f0f1f2' : '#5b606a', fontWeight: isBest ? 600 : 400,
                          }}>{b.d}</span>
                        </div>
                      )
                    })}
                  </div>
                )
              })()}
              <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px dashed var(--lline2)', display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                {[
                  { l: 'Best day',   v: 'Tuesday',   c: 'var(--lg2)' },
                  { l: 'Avoid',      v: 'Friday',    c: 'var(--lr2)' },
                  { l: 'Win streak', v: '3 in a row', c: 'var(--lt)' },
                ].map(s => (
                  <div key={s.l}>
                    <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, color: 'var(--lt3)', textTransform: 'uppercase', letterSpacing: '.06em' }}>{s.l}</div>
                    <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 16, color: s.c, fontWeight: 600, marginTop: 2 }}>{s.v}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>


      {/* ── Pricing ── */}
      <section id="pricing" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="section-head reveal">
            <span className="kicker">Pricing</span>
            <h2 className="ltitle">Simple pricing. <span className="muted">No surprises.</span></h2>
            <p className="lead">Start free. Upgrade when you're ready. One flat price, everything included.</p>
          </div>

          <div className="reveal pricing-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, maxWidth: 780, margin: '0 auto' }}>

            {/* Free */}
            <div style={{
              background: 'linear-gradient(180deg, #0D1117, #0A0E14)',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: 16, padding: '32px 28px',
              display: 'flex', flexDirection: 'column', gap: 24,
            }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#5b606a', textTransform: 'uppercase', letterSpacing: '.1em', fontFamily: "'JetBrains Mono',monospace", marginBottom: 10 }}>Free</div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
                  <span style={{ fontSize: 40, fontWeight: 800, color: '#f0f1f2', letterSpacing: '-0.03em' }}>₹0</span>
                  <span style={{ fontSize: 14, color: '#5b606a' }}>/month</span>
                </div>
                <div style={{ fontSize: 13, color: '#5b606a', marginTop: 6 }}>Up to 10 trades · forever free</div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
                {[
                  'Trade journal (up to 10 trades)',
                  'Dashboard & basic stats',
                  'Morning brief',
                  'Calendar view',
                  'Pre-trade checklist',
                ].map(f => (
                  <div key={f} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13.5, color: '#8a8f97' }}>
                    <span style={{ width: 16, height: 16, borderRadius: '50%', border: '1px solid rgba(255,255,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: 9, color: '#5b606a' }}>✓</span>
                    {f}
                  </div>
                ))}
              </div>

              <button onClick={goSignup} style={{
                marginTop: 'auto', width: '100%', padding: '13px',
                borderRadius: 10, border: '1px solid rgba(255,255,255,0.12)',
                background: 'transparent', color: '#f0f1f2', fontSize: 14, fontWeight: 600,
                cursor: 'pointer', fontFamily: 'inherit', transition: 'all .15s',
              }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)' }}
                onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.12)' }}
              >
                Get started free
              </button>
            </div>

            {/* Pro */}
            <div style={{
              background: 'linear-gradient(145deg, rgba(29,158,117,0.08), #0D1117 60%)',
              border: '1px solid rgba(29,158,117,0.35)',
              borderRadius: 16, padding: '32px 28px',
              display: 'flex', flexDirection: 'column', gap: 24,
              position: 'relative', overflow: 'hidden',
              boxShadow: '0 0 40px rgba(29,158,117,0.08)',
            }}>
              {/* Glow */}
              <div style={{ position: 'absolute', top: -60, right: -60, width: 200, height: 200, borderRadius: '50%', background: 'radial-gradient(circle, rgba(29,158,117,0.12), transparent 70%)', pointerEvents: 'none' }} />
              {/* Badge */}
              <div style={{ position: 'absolute', top: 20, right: 20, background: 'rgba(29,158,117,0.15)', border: '1px solid rgba(29,158,117,0.4)', borderRadius: 999, padding: '3px 10px', fontSize: 11, fontWeight: 700, color: '#1D9E75', fontFamily: "'JetBrains Mono',monospace", letterSpacing: '.06em' }}>
                MOST POPULAR
              </div>

              <div>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#1D9E75', textTransform: 'uppercase', letterSpacing: '.1em', fontFamily: "'JetBrains Mono',monospace", marginBottom: 10 }}>Pro</div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
                  <span style={{ fontSize: 40, fontWeight: 800, color: '#f0f1f2', letterSpacing: '-0.03em' }}>₹399</span>
                  <span style={{ fontSize: 14, color: '#5b606a' }}>/month</span>
                </div>
                <div style={{ fontSize: 13, color: '#5b606a', marginTop: 6 }}>Cancel any time · no annual lock-in</div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
                {[
                  'Unlimited trade entries',
                  'AI coaching & debrief',
                  'Unlimited morning briefs',
                  'Full analytics & strategies',
                  'CSV & broker import',
                  'Pre/during/post checklist',
                  'Strategy performance tracking',
                  'Priority support',
                ].map(f => (
                  <div key={f} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13.5, color: '#c8cdd4' }}>
                    <span style={{ width: 16, height: 16, borderRadius: '50%', background: 'rgba(29,158,117,0.15)', border: '1px solid rgba(29,158,117,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: 9, color: '#1D9E75' }}>✓</span>
                    {f}
                  </div>
                ))}
              </div>

              <button onClick={goSignup} style={{
                marginTop: 'auto', width: '100%', padding: '14px',
                borderRadius: 10, border: 'none',
                background: '#1D9E75', color: '#fff', fontSize: 14.5, fontWeight: 700,
                cursor: 'pointer', fontFamily: 'inherit',
                boxShadow: '0 8px 24px rgba(29,158,117,0.35)', transition: 'filter .15s',
              }}
                onMouseEnter={e => { e.currentTarget.style.filter = 'brightness(1.1)' }}
                onMouseLeave={e => { e.currentTarget.style.filter = 'none' }}
              >
                Get started — ₹399/mo →
              </button>

              <div style={{ textAlign: 'center', fontSize: 12, color: '#5b606a', marginTop: -12 }}>
                Have a discount code? Apply at checkout.
              </div>
            </div>

          </div>

          {/* Trust line */}
          <div className="reveal" style={{ textAlign: 'center', marginTop: 32, fontSize: 13, color: '#5b606a', fontFamily: "'JetBrains Mono',monospace" }}>
            Payments secured by Razorpay · Indian company · No card required for Free plan
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="cta" id="cta">
        <svg className="cta-spark" viewBox="0 0 1200 400" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="sparkG" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0%" stopColor="#1D9E75" stopOpacity="0"/>
              <stop offset="50%" stopColor="#5DCAA5"/>
              <stop offset="100%" stopColor="#1D9E75" stopOpacity="0"/>
            </linearGradient>
          </defs>
          <path d="M0,300 C200,260 350,180 500,170 C650,160 750,220 900,150 C1050,80 1150,40 1200,30" fill="none" stroke="url(#sparkG)" strokeWidth="1.5" opacity=".5"/>
        </svg>
        <div className="cta-inner">
          <h2>Your edge doesn't<br/>come from charts.</h2>
          <p>It comes from understanding what you actually do — not what you think you do. Takes five minutes to set up, free for your first 50 trades.</p>
          <div className="actions">
            <button className="lbtn lbtn-primary lbtn-lg" onClick={goSignup}>Get started →</button>
            <a href="#features" className="lbtn lbtn-ghost lbtn-lg">Take the tour</a>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer>
        <div className="foot">
          <div className="col">
            <a className="brand" href="#" onClick={e => e.preventDefault()}>
              <span className="brand-mark"><LogoMark size={32} /></span>
              <span className="brand-name">Graph<span className="nova">Nova</span></span>
            </a>
            <p className="brand-blurb">Graph Nova helps you trade better. Built for Indian markets, in Bengaluru.</p>
          </div>
          <div className="col">
            <h5>Product</h5>
            <a href="#features">Morning Brief</a>
            <a href="#features">Checklist</a>
            <a href="#features">Debrief</a>
            <a href="#analytics">Analytics</a>
            <a href="#features">Strategies</a>
          </div>
          <div className="col">
            <h5>Resources</h5>
            <a href="#">Trader's handbook</a>
            <a href="#">Setups library</a>
            <a href="#">API docs</a>
            <a href="#">Changelog</a>
          </div>
          <div className="col">
            <h5>Legal</h5>
            <a href="/privacy">Privacy Policy</a>
            <a href="/terms">Terms of Service</a>
            <a href="/refund">Refund Policy</a>
            <a href="mailto:support@graphnova.co.in">Contact us</a>
          </div>
        </div>
        <div className="foot-bottom" style={{ flexDirection: 'column', gap: 8, alignItems: 'flex-start' }}>
          <span>© 2026 GraphNova Technologies Pvt. Ltd.</span>
          <span className="disclaim">
            GraphNova is <strong>not a SEBI-registered investment advisor</strong> and does not provide investment advice or recommendations.
            All content is for educational and journaling purposes only. Trading involves substantial risk of loss.
            Past performance does not guarantee future results. Please consult a qualified financial advisor before making investment decisions.
          </span>
        </div>
      </footer>
    </div>
  )
}
