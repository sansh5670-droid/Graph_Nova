import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMarketData } from '../hooks/useMarketData.js'
import '../landing.css'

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

    function gen(n, start) {
      let p = start; const out = []
      for (let i = 0; i < n; i++) {
        const vol = 12 + Math.random() * 10
        const open = p
        const move = (Math.random() - .5 + .024) * vol
        const close = open + move
        const hi = Math.max(open, close) + Math.random() * vol * .45
        const lo = Math.min(open, close) - Math.random() * vol * .45
        out.push({ o: open, h: hi, l: lo, c: close })
        p = close
      }
      return out
    }
    const candles = gen(70, 24050)
    for (let i = 10; i < candles.length; i++) {
      if (candles[i].c < candles[i - 10].c - 30) {
        const lift = (candles[i - 10].c - candles[i].c) + 20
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

    // Live price tick
    let live = candles[candles.length - 1].c
    const base = live - 182.4
    const interval = setInterval(() => {
      live += (Math.random() - .48) * 4
      const diff = live - base
      const pct = (diff / base) * 100
      const sign = diff >= 0 ? '+' : ''
      setLivePx(live.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }))
      setLiveCh(`${sign}${diff.toFixed(2)} · ${sign}${pct.toFixed(2)}%`)
      setChColor(diff >= 0 ? 'var(--lg2)' : 'var(--lr2)')
    }, 1800)
    return () => clearInterval(interval)
  }, [])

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
            <span className="brand-mark"><BrandMark /></span>
            <span className="brand-name">Graph<span className="nova">Nova</span></span>
          </a>
          <div className="lnav-links">
            <a href="#features">Features</a>
            <a href="#workflow">Workflow</a>
            <a href="#analytics">Analytics</a>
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
              Every trade,<br />
              a lesson you can <em>actually</em> use.
            </h1>
            <p className="sub">
              GraphNova is the AI-powered trading journal built for the Indian markets.
              Log trades by chat, plan your morning, debrief your day — and watch your edge compound.
            </p>
            <div className="hero-cta">
              <button className="lbtn lbtn-primary lbtn-lg" onClick={goSignup}>Start your journal — free</button>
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
          <span className="strip-label">Imports from</span>
          <div className="strip-brokers">
            {['Zerodha','Upstox','Groww','Angel One','Dhan','5paisa','Fyers'].map(b => <span key={b}>{b}</span>)}
          </div>
        </div>
      </div>

      {/* ── Features ── */}
      <section id="features">
        <div className="container">
          <div className="section-head reveal">
            <span className="kicker">The four rituals</span>
            <h2 className="ltitle">A complete loop. <span className="muted">Plan, execute, log, learn.</span></h2>
            <p className="lead">Every product surface is built around one idea — a great trader is one who refuses to repeat a mistake. We make that ridiculously easy.</p>
          </div>
          <div className="pillars">
            <article className="pillar reveal">
              <div className="p-head">
                <div className="p-icon">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
                </div>
                <div className="p-text">
                  <h3>Conversational trade logger</h3>
                  <p>Nine questions, thirty seconds. AI fills the structured journal so you don't have to.</p>
                </div>
              </div>
              <div className="p-visual">
                <div className="chat-preview">
                  <div className="chat-row"><div className="chat-av">AI</div><div className="chat-bub">What did you trade?</div></div>
                  <div className="chat-row user"><div className="chat-av">YOU</div><div className="chat-bub">BANKNIFTY 51200 CE</div></div>
                  <div className="chat-row"><div className="chat-av">AI</div><div className="chat-bub">Long or short, and which setup?</div></div>
                  <div className="chat-row user"><div className="chat-av">YOU</div><div className="chat-bub">Long, VWAP reclaim after 10:15</div></div>
                </div>
              </div>
            </article>

            <article className="pillar reveal">
              <div className="p-head">
                <div className="p-icon">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>
                </div>
                <div className="p-text">
                  <h3>Morning brief</h3>
                  <p>Write your plan in plain English. The coach challenges your bias before the bell rings.</p>
                </div>
              </div>
              <div className="p-visual">
                <div className="brief-preview">
                  <span className="pl">// plan · 09:08 IST</span><br/>
                  Watching <span className="hl">NIFTY</span> above 24,300<br/>
                  Resistance: <span className="hl">24,380</span> · Support: <span className="rd">24,160</span><br/>
                  Setup: VWAP reclaim, 5m close<br/>
                  Risk/trade: <span className="hl">₹3,500</span> · Max DD: <span className="rd">₹8k</span><br/>
                  <span className="pl">// coach</span><br/>
                  You're 0/3 on counter-trend Fridays.<br/>
                  Stick to the plan today.<span className="cursor"></span>
                </div>
              </div>
            </article>

            <article className="pillar reveal">
              <div className="p-head">
                <div className="p-icon">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
                </div>
                <div className="p-text">
                  <h3>Analytics that hurt (in a good way)</h3>
                  <p>Equity curve, win-rate by setup, P&amp;L by emotion. The truth, broken down.</p>
                </div>
              </div>
              <div className="p-visual">
                <div className="equity-preview">
                  <div className="stat-row">
                    <div className="s"><span className="sl">Equity</span><span className="sv g">+₹1,84,320</span></div>
                    <div className="s"><span className="sl">Win rate</span><span className="sv">62%</span></div>
                    <div className="s"><span className="sl">Avg R</span><span className="sv g">1.74</span></div>
                  </div>
                  <svg viewBox="0 0 400 130" preserveAspectRatio="none" style={{ height: 'calc(100% - 44px)' }}>
                    <defs>
                      <linearGradient id="eqFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#1D9E75" stopOpacity=".35"/>
                        <stop offset="100%" stopColor="#1D9E75" stopOpacity="0"/>
                      </linearGradient>
                    </defs>
                    <path d="M0,110 L20,108 L40,100 L60,104 L80,92 L100,86 L120,90 L140,76 L160,70 L180,72 L200,58 L220,52 L240,60 L260,44 L280,38 L300,42 L320,30 L340,24 L360,28 L380,18 L400,12 L400,130 L0,130 Z" fill="url(#eqFill)"/>
                    <path d="M0,110 L20,108 L40,100 L60,104 L80,92 L100,86 L120,90 L140,76 L160,70 L180,72 L200,58 L220,52 L240,60 L260,44 L280,38 L300,42 L320,30 L340,24 L360,28 L380,18 L400,12" fill="none" stroke="#5DCAA5" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"/>
                    <circle cx="400" cy="12" r="3.5" fill="#5DCAA5"/>
                    <circle cx="400" cy="12" r="6" fill="#5DCAA5" opacity=".25"/>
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
                  <p>One click. The AI reads your day and tells you what to fix — kindly, with receipts.</p>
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
              { n:'02', time:'market hours', title:'Log on the fly', desc:'Closed a trade? Type one line in the chat. Nine questions later, it\'s in your journal — structured.',
                icon:<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg> },
              { n:'03', time:'15:45 IST', title:'Debrief', desc:'The AI reads every trade against your morning plan and tells you, gently, where you broke rules.',
                icon:<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/></svg> },
              { n:'04', time:'weekly', title:'Pattern analysis', desc:'Find the setups that pay you and the emotions that cost you. Decide what stays. Compound.',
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
            <h2 className="ltitle">Truth, broken down. <span className="muted">By instrument, setup, emotion, day.</span></h2>
            <p className="lead">Six dashboards, zero spreadsheets. The kind of analytics that quietly change behaviour — because the numbers leave nowhere to hide.</p>
          </div>
          <div className="ana-grid reveal">
            <div className="ana-card">
              <h4>P&amp;L by setup · last 30 sessions</h4>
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
                <span style={{ color: 'var(--lg2)' }}>Insight ·</span> You make 1.6× more on VWAP reclaims than every other setup combined.
              </div>
            </div>
            <div className="ana-card">
              <h4>Wins by day · last 8 weeks</h4>
              <div className="ana-pnl-grid">
                {['win-2','win-3','loss-1','win-1','win-2','','',
                  'win-1','win-3','win-4','loss-2','win-2','','',
                  'win-3','win-2','win-1','win-3','loss-1','','',
                  'win-2','win-4','win-3','win-2','win-1','','',
                  'loss-1','win-2','win-3','win-1','loss-2','','',
                  'win-3','win-2','win-3','win-4','win-2','','',
                  'win-2','win-3','win-1','win-3','win-3','','',
                  'win-4','win-3','win-2','win-2','win-3','','',
                ].map((cls, i) => <div key={i} className={`cell ${cls}`}></div>)}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontFamily: "'JetBrains Mono',monospace", fontSize: 10.5, color: 'var(--lt3)' }}>
                {['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d => <span key={d}>{d}</span>)}
              </div>
              <div style={{ marginTop: 20, display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                {[{l:'Best day',v:'Wednesday',c:'var(--lg2)'},{l:'Worst day',v:'Friday',c:'var(--lr2)'},{l:'Streak',v:'7 green',c:'var(--lt)'}].map(s => (
                  <div key={s.l}>
                    <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, color: 'var(--lt3)', textTransform: 'uppercase', letterSpacing: '.06em' }}>{s.l}</div>
                    <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 18, color: s.c, fontWeight: 600 }}>{s.v}</div>
                  </div>
                ))}
              </div>
            </div>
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
          <p>It comes from the brutal honesty of a well-kept journal. Start one in five minutes — free, forever, for your first 50 trades.</p>
          <div className="actions">
            <button className="lbtn lbtn-primary lbtn-lg" onClick={goSignup}>Create my journal →</button>
            <a href="#features" className="lbtn lbtn-ghost lbtn-lg">Take the tour</a>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer>
        <div className="foot">
          <div className="col">
            <a className="brand" href="#" onClick={e => e.preventDefault()}>
              <span className="brand-mark"><BrandMark /></span>
              <span className="brand-name">Graph<span className="nova">Nova</span></span>
            </a>
            <p className="brand-blurb">The AI-powered trading journal for Indian markets. Built by traders, in Bengaluru.</p>
          </div>
          <div className="col">
            <h5>Product</h5>
            <a href="#features">Logger</a>
            <a href="#features">Morning brief</a>
            <a href="#features">Debrief</a>
            <a href="#analytics">Analytics</a>
          </div>
          <div className="col">
            <h5>Resources</h5>
            <a href="#">Trader's handbook</a>
            <a href="#">Setups library</a>
            <a href="#">API docs</a>
            <a href="#">Changelog</a>
          </div>
          <div className="col">
            <h5>Company</h5>
            <a href="#">About</a>
            <a href="#">Pricing</a>
            <a href="#">Privacy</a>
            <a href="#">Contact</a>
          </div>
        </div>
        <div className="foot-bottom">
          <span>© 2026 GraphNova Technologies Pvt. Ltd.</span>
          <span className="disclaim">For educational and journaling purposes. Past performance does not indicate future results.</span>
        </div>
      </footer>
    </div>
  )
}
