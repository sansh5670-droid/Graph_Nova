import { useState, useEffect, useMemo } from 'react'
import api from '../api.js'
import { useJournal } from '../context/JournalContext.jsx'
import { useTheme } from '../hooks/useTheme.js'

/* ─────────────────────── Style injection ─────────────────────── */
const STYLE = `
  @keyframes an-fadeUp { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }
  @keyframes an-growW  { from { width:0!important; } to {} }
  @keyframes an-growH  { from { height:0!important; } to {} }

  .an-reveal  { animation: an-fadeUp 0.45s cubic-bezier(.2,.7,.2,1) both; }
  .an-grow-w  { animation: an-growW  0.55s cubic-bezier(.2,.8,.2,1) both; }
  .an-grow-h  { animation: an-growH  0.55s cubic-bezier(.2,.8,.2,1) both; }

  /* KPI strip */
  .an-kpi { display:grid; gap:1px; background:var(--ds-border); border:1px solid var(--ds-border); border-radius:8px; overflow:hidden; margin-bottom:24px; }
  .an-kpi-cell { background:var(--ds-surface); padding:15px 18px; display:flex; flex-direction:column; gap:4px; }
  .an-kpi-l { font-size:10.5px; color:var(--ds-text-sec); text-transform:uppercase; letter-spacing:.08em; font-family:var(--ds-mono); font-weight:500; }
  .an-kpi-v { font-size:22px; font-weight:600; letter-spacing:-.02em; font-variant-numeric:tabular-nums; font-family:var(--ds-mono); }
  .an-kpi-s { font-size:11px; color:var(--ds-text-sec); font-family:var(--ds-mono); }

  /* Card */
  .an-card { background:var(--ds-surface); border:1px solid var(--ds-border); border-radius:10px; overflow:hidden; margin-bottom:16px; }
  .an-card-h { display:flex; align-items:flex-start; justify-content:space-between; padding:14px 18px 12px; border-bottom:1px solid var(--ds-border); gap:12px; }
  .an-card-body { padding:16px 18px; }
  .an-eyebrow { display:block; font-size:10px; font-weight:600; text-transform:uppercase; letter-spacing:.1em; color:var(--ds-text-muted); font-family:var(--ds-mono); margin-bottom:3px; }
  .an-title { font-size:14px; font-weight:600; color:var(--ds-text); line-height:1.3; }
  .an-sub { display:block; font-size:11.5px; color:var(--ds-text-sec); margin-top:2px; }
  .an-insight { padding:10px 18px 14px; font-size:12.5px; color:var(--ds-text-sec); line-height:1.65; border-top:1px solid var(--ds-border); background:var(--ds-surface-2); }
  .an-insight strong { color:var(--ds-text); }
  .an-insight .bad { color:var(--ds-red); }

  /* Section head */
  .an-sec { display:flex; flex-direction:column; gap:3px; margin:28px 0 14px; }
  .an-sec-l { font-size:10.5px; font-weight:600; color:var(--ds-text-sec); text-transform:uppercase; letter-spacing:.12em; font-family:var(--ds-mono); }
  .an-sec-s { font-size:12.5px; color:var(--ds-text-sec); }

  /* Seg buttons (range picker) */
  .an-seg { display:inline-flex; padding:2px; background:var(--ds-surface-2); border:1px solid var(--ds-border); border-radius:6px; gap:2px; }
  .an-seg button { border:none; background:transparent; color:var(--ds-text-sec); font-size:11px; font-weight:500; padding:4px 10px; border-radius:4px; cursor:pointer; font-family:var(--ds-mono); letter-spacing:.02em; transition:background .12s,color .12s; }
  .an-seg button:hover { color:var(--ds-text); }
  .an-seg button.on { background:var(--ds-surface); color:var(--ds-text); box-shadow:0 1px 2px rgba(0,0,0,.2); }

  /* Category tabs */
  .an-tabs { display:flex; align-items:center; gap:2px; border-bottom:1px solid var(--ds-border); margin-bottom:24px; }
  .an-tab { display:flex; align-items:center; gap:6px; padding:10px 16px; border:none; background:transparent; color:var(--ds-text-sec); font-size:13px; font-weight:500; cursor:pointer; border-bottom:2px solid transparent; margin-bottom:-1px; transition:color .15s,border-color .15s; white-space:nowrap; font-family:inherit; }
  .an-tab:hover { color:var(--ds-text); }
  .an-tab.on { color:var(--ds-text); border-bottom-color:var(--ds-green); }
  .an-tab-icon { font-size:14px; line-height:1; }
  .an-tab-badge { font-size:10px; font-family:var(--ds-mono); background:var(--ds-surface-2); border:1px solid var(--ds-border); border-radius:10px; padding:1px 6px; color:var(--ds-text-muted); }

  /* Tooltip */
  .an-tt { position:fixed; z-index:9999; pointer-events:none; background:var(--ds-surface); border:1px solid var(--ds-border); border-radius:7px; padding:8px 11px; font-size:12px; color:var(--ds-text-sec); white-space:nowrap; box-shadow:0 4px 20px rgba(0,0,0,.35); transform:translate(-50%,calc(-100% - 10px)); }
  .an-tt-l { display:block; font-weight:600; color:var(--ds-text); margin-bottom:4px; }

  /* ── Mobile ───────────────────────────────────────────────── */
  @media(max-width:680px){
    .an-kpi { grid-template-columns: repeat(3,1fr) !important; }
    .an-kpi-v { font-size:18px; }
    .an-tabs { overflow-x:auto; scrollbar-width:none; -ms-overflow-style:none; flex-wrap:nowrap; }
    .an-tabs::-webkit-scrollbar { display:none; }
    .an-two-col { grid-template-columns:1fr !important; }
    .an-mob-stack { grid-template-columns:1fr !important; }
    .an-bar-wrap { max-width:100% !important; }
    .an-header-row { flex-direction:column; gap:12px; }
    .an-header-row > div:last-child { width:100%; overflow-x:auto; }
    .an-seg { width:100%; justify-content:flex-start; }
  }
  @media(max-width:420px){
    .an-kpi { grid-template-columns: repeat(2,1fr) !important; }
  }

  /* BarRows */
  .an-barrows { display:flex; flex-direction:column; gap:9px; }
  .an-bar-row { display:grid; grid-template-columns:108px 1fr 84px; gap:12px; align-items:center; }
  .an-bar-label { font-size:12px; color:var(--ds-text-sec); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  .an-bar-track { height:16px; background:var(--ds-surface-2); border-radius:3px; position:relative; }
  .an-bar-axis  { position:absolute; left:50%; top:0; bottom:0; width:1px; background:var(--ds-border); }
  .an-bar-fill  { position:absolute; top:2px; bottom:2px; border-radius:2px; }
  .an-bar-val   { text-align:right; font-size:12px; font-weight:600; font-family:var(--ds-mono); font-variant-numeric:tabular-nums; }
`
let _injected = false
function injectStyle() {
  if (_injected) return
  _injected = true
  const el = document.createElement('style')
  el.textContent = STYLE
  document.head.appendChild(el)
}

/* ─────────────────────── Helpers ─────────────────────────── */
const pnlOf  = (t) => t.pnl ?? 0
const isWin  = (t) => (t.outcome || '').toLowerCase() === 'win'
const dowOf  = (t) => new Date(t.date + 'T00:00:00').getDay()
const getEmo = (t) => t.emotion ? t.emotion.split(',').map(e => e.trim()).filter(Boolean) : []
const rulesScore = (t) => (!t.rule_violation || t.rule_violation.trim() === '') ? 5 : 2

const POSITIVE_EMO = ['Calm', 'Patient', 'Confident', 'Disciplined', 'Focused', 'Clear']

function fmtINR(n) {
  if (n == null) return '—'
  const abs = Math.abs(n)
  if (abs >= 1e7) return '₹' + (abs / 1e7).toFixed(2) + 'Cr'
  if (abs >= 1e5) return '₹' + (abs / 1e5).toFixed(1) + 'L'
  return '₹' + abs.toLocaleString('en-IN', { maximumFractionDigits: 0 })
}
function signedINR(n) {
  if (n == null) return '—'
  const sign = n > 0 ? '+' : n < 0 ? '−' : ''
  return sign + fmtINR(Math.abs(n))
}
function compactINR(n) {
  if (n == null || n === 0) return '₹0'
  const sign = n > 0 ? '+' : '−'
  const abs  = Math.abs(n)
  if (abs >= 100000) return `${sign}₹${(abs / 100000).toFixed(1)}L`
  if (abs >= 1000)   return `${sign}₹${abs >= 10000 ? (abs / 1000).toFixed(0) : (abs / 1000).toFixed(1)}k`
  return `${sign}₹${abs.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`
}

/* ─────────────────────── Aggregation ─────────────────────── */
function setupRows(trades) {
  const map = new Map()
  trades.forEach(t => {
    const k = t.strategy || 'Untagged'
    if (!map.has(k)) map.set(k, [])
    map.get(k).push(t)
  })
  return [...map.entries()].map(([label, arr]) => ({
    label,
    pnl: arr.reduce((s, t) => s + pnlOf(t), 0),
    wins: arr.filter(isWin).length,
    n: arr.length,
  })).sort((a, b) => b.pnl - a.pnl)
}

function dowRows(trades) {
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  return [1, 2, 3, 4, 5].map(d => {
    const sub = trades.filter(t => dowOf(t) === d)
    return { label: names[d], value: sub.reduce((s, t) => s + pnlOf(t), 0), meta: `${sub.length} trade${sub.length !== 1 ? 's' : ''}` }
  })
}

function emoRows(trades) {
  const map = new Map()
  trades.forEach(t => getEmo(t).forEach(e => {
    if (!map.has(e)) map.set(e, [])
    map.get(e).push(t)
  }))
  return [...map.entries()].map(([emo, arr]) => ({
    label: emo,
    value: arr.reduce((s, t) => s + pnlOf(t), 0),
    sub: `${arr.length} · ${Math.round(arr.filter(isWin).length / arr.length * 100)}% win`,
    positive: POSITIVE_EMO.includes(emo),
  })).sort((a, b) => b.value - a.value)
}

function equityPoints(trades) {
  const sorted = [...trades].sort((a, b) => new Date(a.date) - new Date(b.date))
  let cum = 0, runMax = 0
  return sorted.map(t => {
    cum += pnlOf(t)
    runMax = Math.max(runMax, cum)
    return { date: t.date, cum, dd: cum - runMax }
  })
}

/* ─────────────────────── Tooltip hook ────────────────────── */
function useTooltip() {
  const [tt, setTt] = useState(null)
  const show = (x, y, content) => setTt({ x, y, content })
  const hide = () => setTt(null)
  const node = tt && <div className="an-tt" style={{ left: tt.x, top: tt.y }}>{tt.content}</div>
  return { show, hide, node }
}

/* ─────────────────────── KPI Strip ───────────────────────── */
function KpiStrip({ trades }) {
  const totalPnl = trades.reduce((s, t) => s + pnlOf(t), 0)
  const wins = trades.filter(isWin).length
  const losses = trades.length - wins
  const winRate = trades.length ? Math.round((wins / trades.length) * 100) : 0
  const grossWin  = trades.filter(isWin).reduce((s, t) => s + pnlOf(t), 0)
  const grossLoss = Math.abs(trades.filter(t => !isWin(t)).reduce((s, t) => s + pnlOf(t), 0))
  const pf = grossLoss > 0 ? grossWin / grossLoss : null
  const avgWin  = wins   > 0 ? grossWin  / wins   : 0
  const avgLoss = losses > 0 ? grossLoss / losses  : 0
  const expectancy = trades.length > 0 ? (winRate / 100) * avgWin - (1 - winRate / 100) * avgLoss : 0

  let runMax = 0, cum = 0, maxDd = 0
  ;[...trades].sort((a, b) => new Date(a.date) - new Date(b.date)).forEach(t => {
    cum += pnlOf(t)
    if (cum > runMax) runMax = cum
    const dd = cum - runMax
    if (dd < maxDd) maxDd = dd
  })

  const cells = [
    { l: 'Net P&L',       v: signedINR(Math.round(totalPnl)),       sub: `${trades.length} trades`,  tone: totalPnl >= 0 ? 'green' : 'red' },
    { l: 'Win rate',      v: winRate + '%',                          sub: `${wins}W · ${losses}L` },
    { l: 'Expectancy',    v: compactINR(Math.round(expectancy)),     sub: 'per trade',                tone: expectancy >= 0 ? 'green' : 'red' },
    { l: 'Profit factor', v: pf != null ? pf.toFixed(2) + '×' : '—', sub: 'gross W ÷ L',            tone: pf != null ? (pf >= 1 ? 'green' : 'red') : null },
    { l: 'Best trade',    v: trades.length ? compactINR(Math.max(...trades.map(pnlOf))) : '—', sub: 'single trade', tone: 'green' },
    { l: 'Max drawdown',  v: compactINR(maxDd),                      sub: 'peak to trough',           tone: maxDd < 0 ? 'red' : null },
  ]

  return (
    <div className="an-kpi an-reveal" style={{ gridTemplateColumns: `repeat(${cells.length}, 1fr)` }}>
      {cells.map(c => (
        <div key={c.l} className="an-kpi-cell">
          <span className="an-kpi-l">{c.l}</span>
          <span className="an-kpi-v" style={{ color: c.tone === 'green' ? 'var(--ds-green)' : c.tone === 'red' ? 'var(--ds-red)' : 'var(--ds-text)' }}>
            {c.v}
          </span>
          <span className="an-kpi-s">{c.sub}</span>
        </div>
      ))}
    </div>
  )
}

/* ─────────────────────── Section / Card ──────────────────── */
function SectionHead({ label, sub }) {
  return (
    <div className="an-sec">
      <span className="an-sec-l">{label}</span>
      {sub && <span className="an-sec-s">{sub}</span>}
    </div>
  )
}

function Card({ eyebrow, title, sub, actions, insight, children }) {
  return (
    <div className="an-card an-reveal">
      <div className="an-card-h">
        <div style={{ minWidth: 0 }}>
          {eyebrow && <span className="an-eyebrow">{eyebrow}</span>}
          <span className="an-title">{title}</span>
          {sub && <span className="an-sub">{sub}</span>}
        </div>
        {actions && <div style={{ flexShrink: 0 }}>{actions}</div>}
      </div>
      <div className="an-card-body">{children}</div>
      {insight && <div className="an-insight" dangerouslySetInnerHTML={{ __html: insight }} />}
    </div>
  )
}

/* ─────────────────────── Equity Chart ────────────────────── */
function EquityChart({ trades }) {
  const points = useMemo(() => equityPoints(trades), [trades])
  const tt = useTooltip()
  const [hov, setHov] = useState(null)
  const HEIGHT = 260
  const padL = 54, padR = 12, padT = 16, padB = 28
  const W = 900

  const maxV  = Math.max(0, ...points.map(p => p.cum))
  const minDd = Math.min(0, ...points.map(p => p.dd))
  const yMax = (maxV  || 100) * 1.1
  const yMin = (minDd || -50) * 1.6
  const yRange = yMax - yMin || 1
  const innerW = W - padL - padR
  const innerH = HEIGHT - padT - padB

  const x = i  => padL + (i / Math.max(1, points.length - 1)) * innerW
  const y = v  => padT + (1 - (v - yMin) / yRange) * innerH
  const y0 = y(0)

  const grid = useMemo(() => {
    const step = (yMax - yMin) / 4
    return [0, 1, 2, 3, 4].map(i => Math.round(yMin + step * i))
  }, [yMin, yMax])

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${x(i).toFixed(1)} ${y(p.cum).toFixed(1)}`).join(' ')
  const areaPath = `${linePath} L ${x(points.length - 1)} ${y0} L ${x(0)} ${y0} Z`
  const ddPath   = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${x(i).toFixed(1)} ${y(p.dd).toFixed(1)}`).join(' ')
  const ddArea   = `${ddPath} L ${x(points.length - 1)} ${y0} L ${x(0)} ${y0} Z`

  const onMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const xPx = ((e.clientX - rect.left) / rect.width) * W
    if (xPx < padL || xPx > W - padR) { setHov(null); tt.hide(); return }
    const idx = Math.max(0, Math.min(points.length - 1, Math.round(((xPx - padL) / innerW) * (points.length - 1))))
    setHov(idx)
    const p = points[idx]
    tt.show(e.clientX, e.clientY, <>
      <span className="an-tt-l">{p.date}</span>
      <div style={{ color: p.cum >= 0 ? 'var(--ds-green)' : 'var(--ds-red)' }}>Equity {signedINR(Math.round(p.cum))}</div>
      {p.dd < 0 && <div style={{ color: 'var(--ds-red)' }}>Drawdown {signedINR(Math.round(p.dd))}</div>}
    </>)
  }

  if (!points.length) return (
    <div style={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--ds-text-sec)', fontSize: 13 }}>
      No trade data
    </div>
  )

  return (
    <>
      <svg viewBox={`0 0 ${W} ${HEIGHT}`} preserveAspectRatio="none"
        style={{ width: '100%', height: HEIGHT, display: 'block' }}
        onMouseMove={onMove}
        onMouseLeave={() => { setHov(null); tt.hide() }}>
        <defs>
          <linearGradient id="an-eq-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%"   stopColor="var(--ds-green)" stopOpacity=".28" />
            <stop offset="100%" stopColor="var(--ds-green)" stopOpacity="0"  />
          </linearGradient>
          <linearGradient id="an-dd-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%"   stopColor="var(--ds-red)" stopOpacity="0"  />
            <stop offset="100%" stopColor="var(--ds-red)" stopOpacity=".18"/>
          </linearGradient>
        </defs>

        {/* grid */}
        {grid.map((g, i) => (
          <g key={i}>
            <line x1={padL} x2={W - padR} y1={y(g)} y2={y(g)}
              stroke="var(--ds-border)" strokeWidth=".6" strokeDasharray={g === 0 ? '' : '2 4'} />
            <text x={padL - 7} y={y(g) + 3} textAnchor="end"
              fill="var(--ds-text-sec)" fontSize="10" fontFamily="monospace">
              {compactINR(g)}
            </text>
          </g>
        ))}

        {/* zero */}
        <line x1={padL} x2={W - padR} y1={y0} y2={y0} stroke="var(--ds-text-muted)" strokeWidth=".8" />

        {/* drawdown */}
        <path d={ddArea} fill="url(#an-dd-fill)" />
        <path d={ddPath} fill="none" stroke="var(--ds-red)" strokeWidth="1" opacity=".4" strokeDasharray="2 3" />

        {/* equity */}
        <path d={areaPath} fill="url(#an-eq-fill)" />
        <path d={linePath} fill="none" stroke="var(--ds-green)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />

        {/* hover */}
        {hov != null && (
          <g>
            <line x1={x(hov)} x2={x(hov)} y1={padT} y2={HEIGHT - padB}
              stroke="var(--ds-text-muted)" strokeWidth=".6" strokeDasharray="2 3" />
            <circle cx={x(hov)} cy={y(points[hov].cum)} r="4" fill="var(--ds-green)" stroke="var(--ds-bg)" strokeWidth="2" />
            {points[hov].dd < 0 && (
              <circle cx={x(hov)} cy={y(points[hov].dd)} r="3" fill="var(--ds-red)" stroke="var(--ds-bg)" strokeWidth="1.5" />
            )}
          </g>
        )}

        {/* x axis */}
        {[0, Math.floor(points.length / 2), points.length - 1].map((i, k) => points[i] && (
          <text key={k} x={x(i)} y={HEIGHT - padB + 15} textAnchor="middle"
            fill="var(--ds-text-sec)" fontSize="10" fontFamily="monospace">
            {points[i].date.slice(5)}
          </text>
        ))}
      </svg>
      {tt.node}
    </>
  )
}

/* ─────────────────────── BarRows ─────────────────────────── */
function BarRows({ rows }) {
  const max = Math.max(1, ...rows.map(r => Math.abs(r.value)))
  return (
    <div className="an-barrows">
      {rows.map((r, i) => {
        const isNeg = r.value < 0
        const pct   = (Math.abs(r.value) / max) * 100
        const color = isNeg ? 'var(--ds-red)' : 'var(--ds-green)'
        return (
          <div key={r.label} className="an-bar-row">
            <span className="an-bar-label" title={r.label}>{r.label}</span>
            <div className="an-bar-track">
              <div className="an-bar-axis" />
              <div className="an-bar-fill an-grow-w" style={{
                [isNeg ? 'right' : 'left']: '50%',
                width: `${pct / 2}%`,
                background: color,
                animationDelay: `${i * 50}ms`,
              }} />
            </div>
            <span className="an-bar-val" style={{ color }}>{compactINR(r.value)}</span>
          </div>
        )
      })}
    </div>
  )
}

/* ─────────────────────── ColumnChart ─────────────────────── */
function ColumnChart({ data }) {
  const tt      = useTooltip()
  const max     = Math.max(1, ...data.map(d => Math.abs(d.value)))
  const hasNeg  = data.some(d => d.value < 0)
  const bestVal = Math.max(...data.map(d => d.value))

  const VAL_H    = 22   // top zone: value label above positive bars
  const LABEL_H  = 32   // bottom zone: day name + trade count
  const barAreaH = 180
  const totalH   = VAL_H + barAreaH + LABEL_H

  // Baseline (top px from start of bar area)
  const baselineTop = hasNeg ? barAreaH / 2 : barAreaH
  // Max a bar can grow in one direction
  const maxBarH = hasNeg ? barAreaH / 2 : barAreaH

  return (
    <>
      <div className="an-bar-wrap" style={{ display: 'flex', gap: 6, maxWidth: 520, margin: '0 auto' }}>
        {data.map((d, i) => {
          const isNeg  = d.value < 0
          const isBest = !isNeg && d.value === bestVal && d.value > 0
          const bH     = d.value === 0 ? 2 : Math.max(4, (Math.abs(d.value) / max) * maxBarH)
          const color  = d.value === 0 ? 'var(--ds-border)' : isNeg ? 'var(--ds-red)' : 'var(--ds-green)'
          const bg     = isNeg
            ? 'linear-gradient(180deg, rgba(220,60,60,0.85) 0%, rgba(220,60,60,0.35) 100%)'
            : 'linear-gradient(0deg,   rgba(29,158,117,0.95) 0%, rgba(29,158,117,0.55) 100%)'

          return (
            <div key={d.label} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>

              {/* Value label — positive bars only */}
              <div style={{ height: VAL_H, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', paddingBottom: 4 }}>
                {!isNeg && d.value !== 0 && (
                  <span style={{
                    fontSize: 10, fontWeight: 700, fontFamily: 'var(--ds-mono)',
                    color: isBest ? color : 'var(--ds-text-sec)',
                    whiteSpace: 'nowrap', letterSpacing: '-.01em',
                  }}>
                    {compactINR(d.value)}
                  </span>
                )}
              </div>

              {/* Bar area */}
              <div style={{ height: barAreaH, width: '100%', position: 'relative' }}>

                {/* Baseline */}
                <div style={{
                  position: 'absolute', left: 0, right: 0,
                  top: baselineTop, height: 1,
                  background: 'var(--ds-border)', zIndex: 0,
                }} />

                {/* Bar */}
                <div
                  className="an-grow-h"
                  style={{
                    position: 'absolute',
                    left: '25%', right: '25%',
                    ...(isNeg
                      ? { top: baselineTop, height: bH, borderRadius: '0 0 6px 6px' }
                      : { bottom: barAreaH - baselineTop, height: bH, borderRadius: '6px 6px 0 0' }
                    ),
                    background: bg,
                    boxShadow: isBest ? '0 0 12px rgba(29,158,117,0.35)' : 'none',
                    animationDelay: `${i * 45}ms`,
                    cursor: 'pointer',
                    zIndex: 1,
                    transition: 'filter .12s',
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.filter = 'brightness(1.2)'
                    tt.show(e.clientX, e.clientY, <>
                      <span className="an-tt-l">{d.label}</span>
                      <div style={{ color }}>{signedINR(Math.round(d.value))}</div>
                      {d.meta && <div style={{ color: 'var(--ds-text-sec)' }}>{d.meta}</div>}
                    </>)
                  }}
                  onMouseMove={e => tt.show(e.clientX, e.clientY, <>
                    <span className="an-tt-l">{d.label}</span>
                    <div style={{ color }}>{signedINR(Math.round(d.value))}</div>
                    {d.meta && <div style={{ color: 'var(--ds-text-sec)' }}>{d.meta}</div>}
                  </>)}
                  onMouseLeave={e => { e.currentTarget.style.filter = 'none'; tt.hide() }}
                />

                {/* Negative value label — shown below the bar */}
                {isNeg && d.value !== 0 && (
                  <div style={{
                    position: 'absolute', top: baselineTop + bH + 4,
                    left: 0, right: 0, display: 'flex', justifyContent: 'center',
                  }}>
                    <span style={{ fontSize: 10, fontWeight: 700, fontFamily: 'var(--ds-mono)', color, whiteSpace: 'nowrap' }}>
                      {compactINR(d.value)}
                    </span>
                  </div>
                )}
              </div>

              {/* Day label + trade count */}
              <div style={{ height: LABEL_H, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, paddingTop: 6 }}>
                <span style={{
                  fontSize: 12, fontWeight: isBest ? 600 : 500,
                  color: isBest ? 'var(--ds-text)' : 'var(--ds-text-sec)',
                  fontFamily: 'var(--ds-mono)',
                }}>{d.label}</span>
                {d.meta && (
                  <span style={{ fontSize: 9.5, color: 'var(--ds-text-muted)', fontFamily: 'var(--ds-mono)' }}>{d.meta}</span>
                )}
              </div>

            </div>
          )
        })}
      </div>
      {tt.node}
    </>
  )
}

/* ──────────────── Setup Scatter (win rate × avg P&L) ─────── */
function SetupScatter({ setups }) {
  const W = 480, H = 280
  const padL = 48, padR = 16, padT = 16, padB = 36
  const iW = W - padL - padR, iH = H - padT - padB

  const maxAvgPnl = Math.max(1, ...setups.map(s => Math.abs(s.pnl / s.n)))
  const yPad = maxAvgPnl * 0.25

  const xScale = (v) => padL + (v / 100) * iW
  const yScale = (v) => padT + (1 - (v + yPad) / (maxAvgPnl + yPad + yPad)) * iH

  const y0 = yScale(0)
  const tt = useTooltip()

  return (
    <>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: H, display: 'block' }}>
        {/* quadrant fills */}
        <rect x={xScale(50)} y={padT} width={xScale(100) - xScale(50)} height={y0 - padT}
          fill="var(--ds-green)" opacity=".04" />
        <rect x={padL} y={y0} width={xScale(50) - padL} height={(H - padB) - y0}
          fill="var(--ds-red)" opacity=".04" />

        {/* grid */}
        {[0, 25, 50, 75, 100].map(g => (
          <g key={g}>
            <line x1={padL} x2={W - padR} y1={yScale(0)} y2={yScale(0)}
              stroke="var(--ds-text-muted)" strokeWidth=".8" />
            <line x1={xScale(g)} x2={xScale(g)} y1={padT} y2={H - padB}
              stroke="var(--ds-border)" strokeWidth=".5" strokeDasharray={g === 50 ? '' : '2 3'} />
            <text x={xScale(g)} y={H - padB + 14} textAnchor="middle"
              fill="var(--ds-text-sec)" fontSize="9.5" fontFamily="monospace">{g}%</text>
          </g>
        ))}
        <line x1={padL} x2={W - padR} y1={y0} y2={y0} stroke="var(--ds-text-muted)" strokeWidth=".8" />

        {/* axis labels */}
        <text x={W / 2} y={H - 4} textAnchor="middle"
          fill="var(--ds-text-sec)" fontSize="10" fontFamily="monospace"
          style={{ textTransform: 'uppercase', letterSpacing: '.08em' }}>Win rate %</text>
        <text transform={`translate(12 ${H / 2}) rotate(-90)`} textAnchor="middle"
          fill="var(--ds-text-sec)" fontSize="10" fontFamily="monospace"
          style={{ textTransform: 'uppercase', letterSpacing: '.08em' }}>Avg P&amp;L / trade</text>

        {/* bubbles */}
        {setups.map(s => {
          const wr  = s.n > 0 ? Math.round((s.wins / s.n) * 100) : 0
          const avg = s.n > 0 ? s.pnl / s.n : 0
          const r   = Math.max(8, Math.min(26, Math.sqrt(s.n) * 3.2))
          const cx  = xScale(wr)
          const cy  = yScale(avg)
          const pos = avg >= 0
          return (
            <g key={s.label} style={{ cursor: 'pointer' }}
              onMouseEnter={(e) => {
                const rect = e.currentTarget.ownerSVGElement.getBoundingClientRect()
                const px = rect.left + (cx / W) * rect.width
                const py = rect.top  + (cy / H) * rect.height
                tt.show(px, py, <>
                  <span className="an-tt-l">{s.label}</span>
                  <div>Win rate <span style={{ color: 'var(--ds-text)' }}>{wr}%</span></div>
                  <div>Avg P&L <span style={{ color: pos ? 'var(--ds-green)' : 'var(--ds-red)' }}>{signedINR(Math.round(avg))}</span></div>
                  <div>Trades <span style={{ color: 'var(--ds-text)' }}>{s.n}</span></div>
                </>)
              }}
              onMouseLeave={tt.hide}>
              <circle cx={cx} cy={cy} r={r}
                fill={pos ? 'var(--ds-green)' : 'var(--ds-red)'} opacity=".18" />
              <circle cx={cx} cy={cy} r={r - 2}
                fill={pos ? 'var(--ds-green)' : 'var(--ds-red)'} opacity=".4" />
              <circle cx={cx} cy={cy} r="3"
                fill={pos ? 'var(--ds-green)' : 'var(--ds-red)'} />
              <text x={cx} y={cy - r - 5} textAnchor="middle"
                fill="var(--ds-text)" fontSize="11" fontFamily="Inter,sans-serif" fontWeight="500">
                {s.label}
              </text>
            </g>
          )
        })}
      </svg>
      {tt.node}
    </>
  )
}

/* ──────────────────── Rules Scatter ──────────────────────── */
function RulesScatter({ trades }) {
  const W = 480, H = 260
  const padL = 46, padR = 16, padT = 14, padB = 40
  const iW = W - padL - padR, iH = H - padT - padB

  const pnls = trades.map(pnlOf)
  const yMax = Math.max(1, ...pnls.map(Math.abs))
  const xScale = (n) => padL + ((n - 0.5) / 5) * iW
  const yScale = (v) => padT + (1 - (v + yMax) / (2 * yMax)) * iH
  const y0 = yScale(0)

  const jitter = (id) => (((id || 0) * 7) % 20) - 10

  const avgByScore = [2, 5].map(n => {
    const sub = trades.filter(t => rulesScore(t) === n)
    if (!sub.length) return null
    return { n, avg: sub.reduce((s, t) => s + pnlOf(t), 0) / sub.length, count: sub.length }
  })

  const tt = useTooltip()

  return (
    <>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: H, display: 'block' }}>
        {/* gridlines */}
        {[-yMax, -yMax / 2, 0, yMax / 2, yMax].map((g, i) => (
          <g key={i}>
            <line x1={padL} x2={W - padR} y1={yScale(g)} y2={yScale(g)}
              stroke={g === 0 ? 'var(--ds-text-muted)' : 'var(--ds-border)'}
              strokeWidth={g === 0 ? '.8' : '.5'}
              strokeDasharray={g === 0 ? '' : '2 3'} />
            <text x={padL - 6} y={yScale(g) + 3} textAnchor="end"
              fill="var(--ds-text-sec)" fontSize="9.5" fontFamily="monospace">{compactINR(g)}</text>
          </g>
        ))}

        {/* column labels */}
        {[
          { n: 2, label: 'Broke rules' },
          { n: 5, label: 'Followed rules' },
        ].map(c => (
          <text key={c.n} x={xScale(c.n)} y={H - padB + 15} textAnchor="middle"
            fill="var(--ds-text-sec)" fontSize="11" fontFamily="Inter,sans-serif">{c.label}</text>
        ))}
        <text x={W / 2} y={H - 6} textAnchor="middle"
          fill="var(--ds-text-sec)" fontSize="10" fontFamily="monospace"
          style={{ textTransform: 'uppercase', letterSpacing: '.08em' }}>Rule adherence</text>

        {/* dots */}
        {trades.map((t, idx) => {
          const xs = xScale(rulesScore(t)) + jitter(idx)
          const p  = pnlOf(t)
          const ys = yScale(p)
          const win = p >= 0
          return (
            <circle key={t.id ?? idx} cx={xs} cy={ys} r="4.5"
              fill={win ? 'var(--ds-green)' : 'var(--ds-red)'}
              fillOpacity=".5"
              stroke={win ? 'var(--ds-green)' : 'var(--ds-red)'}
              strokeWidth=".8"
              style={{ cursor: 'pointer' }}
              onMouseEnter={(e) => {
                const rect = e.currentTarget.ownerSVGElement.getBoundingClientRect()
                const px = rect.left + (xs / W) * rect.width
                const py = rect.top  + (ys / H) * rect.height
                tt.show(px, py, <>
                  <span className="an-tt-l">{t.instrument}{t.strategy ? ` · ${t.strategy}` : ''}</span>
                  <div>Rules <span style={{ color: 'var(--ds-text)' }}>{rulesScore(t) === 5 ? 'Followed' : 'Broke'}</span></div>
                  <div style={{ color: win ? 'var(--ds-green)' : 'var(--ds-red)' }}>{signedINR(Math.round(p))}</div>
                </>)
              }}
              onMouseLeave={tt.hide}
            />
          )
        })}

        {/* avg dashes */}
        {avgByScore.filter(Boolean).map(a => {
          const cx = xScale(a.n)
          const cy = yScale(a.avg)
          const pos = a.avg >= 0
          return (
            <g key={a.n}>
              <line x1={cx - 18} x2={cx + 18} y1={cy} y2={cy}
                stroke="var(--ds-text)" strokeWidth="2.5" strokeLinecap="round" />
              <text x={cx + 22} y={cy + 3.5} fontSize="9.5" fontFamily="monospace"
                fill={pos ? 'var(--ds-green)' : 'var(--ds-red)'}>avg {compactINR(Math.round(a.avg))}</text>
            </g>
          )
        })}
      </svg>
      {tt.node}
    </>
  )
}

/* ─────────────────────── Category Tabs ───────────────────── */
const TABS = [
  { id: 'performance', label: 'Performance', icon: '📈' },
  { id: 'setups',      label: 'Setups',      icon: '🎯' },
  { id: 'timing',      label: 'Timing',      icon: '🕐' },
  { id: 'mindset',     label: 'Mindset',     icon: '🧠' },
]

/* ─────────────────────── Main ────────────────────────────── */
export default function Analytics() {
  const { activeJournal, loadingJournals } = useJournal()
  const { theme } = useTheme()

  const [allTrades, setAllTrades] = useState([])
  const [loading,   setLoading]   = useState(true)
  const [range,     setRange]     = useState('All')
  const [showInsights, setShowInsights] = useState(true)
  const [tab,       setTab]       = useState('performance')

  useEffect(() => { injectStyle() }, [])

  useEffect(() => {
    if (loadingJournals) return
    setLoading(true)
    const q = activeJournal?.id
      ? `?journal_id=${activeJournal.id}&per_page=10000`
      : '?per_page=10000'
    api.get(`/trades${q}`)
      .then(res => {
        const raw = res.data
        setAllTrades(Array.isArray(raw) ? raw : (raw?.items ?? []))
      })
      .catch(() => setAllTrades([]))
      .finally(() => setLoading(false))
  }, [activeJournal?.id, loadingJournals])

  const filtered = useMemo(() => {
    if (!allTrades.length) return []
    const now = new Date()
    const cutoff =
      range === '7D'  ? new Date(now - 7   * 86400000) :
      range === '1M'  ? new Date(now - 30  * 86400000) :
      range === '3M'  ? new Date(now - 90  * 86400000) :
      range === 'YTD' ? new Date(now.getFullYear(), 0, 1) :
      null
    return cutoff
      ? allTrades.filter(t => new Date(t.date + 'T00:00:00') >= cutoff)
      : allTrades
  }, [allTrades, range])

  const setups = useMemo(() => setupRows(filtered), [filtered])
  const dows   = useMemo(() => dowRows(filtered),   [filtered])
  const emos   = useMemo(() => emoRows(filtered),   [filtered])

  const topSetup    = setups[0]
  const bottomSetup = setups[setups.length - 1]
  const bestDow     = [...dows].sort((a, b) => b.value - a.value)[0]
  const worstDow    = [...dows].sort((a, b) => a.value - b.value)[0]
  const worstEmo    = emos[emos.length - 1]
  const goodTrades  = filtered.filter(t => rulesScore(t) >= 4)
  const badTrades   = filtered.filter(t => rulesScore(t) <  4)
  const avgPnlGood  = goodTrades.length ? goodTrades.reduce((s, t) => s + pnlOf(t), 0) / goodTrades.length : 0
  const avgPnlBad   = badTrades.length  ? badTrades.reduce( (s, t) => s + pnlOf(t), 0) / badTrades.length  : 0

  if (loading) return <div className="loading">Loading analytics…</div>

  if (!allTrades.length) return (
    <div style={{ paddingBottom: 48 }}>
      <div style={{ marginBottom: 28, fontSize: 20, fontWeight: 700, color: 'var(--ds-text)', letterSpacing: '-0.3px' }}>
        Analytics
        {activeJournal && <span style={{ fontSize: 13, fontWeight: 400, color: 'var(--ds-text-sec)', marginLeft: 10 }}>{activeJournal.name}</span>}
      </div>

      {/* Empty state — on-brand */}
      <div style={{ maxWidth: 600, margin: '0 auto', padding: '48px 24px', textAlign: 'center' }}>
        {/* Mini sparkline graphic */}
        <svg width="120" height="48" viewBox="0 0 120 48" fill="none" style={{ marginBottom: 24, opacity: 0.25 }}>
          <polyline points="0,40 20,30 40,34 60,18 80,22 100,10 120,14"
            stroke="var(--ds-green)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" fill="none"/>
          <polyline points="0,40 20,30 40,34 60,18 80,22 100,10 120,14 120,48 0,48"
            fill="var(--ds-green)" opacity="0.15"/>
          <circle cx="100" cy="10" r="3.5" fill="var(--ds-green)" opacity="0.6"/>
        </svg>

        <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--ds-text)', letterSpacing: '-.02em', marginBottom: 10 }}>
          Your patterns will show up here.
        </div>
        <div style={{ fontSize: 14, color: 'var(--ds-text-sec)', lineHeight: 1.65, maxWidth: 380, margin: '0 auto 32px' }}>
          Once you add trades, this page will show your win rate by setup, best and worst days, emotion patterns, and more.
        </div>

      </div>
    </div>
  )

  return (
    <div style={{ paddingBottom: 48 }}>

      {/* ── Header ─────────────────────────────────────────── */}
      <div className="an-reveal an-header-row" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 20 }}>
        <div>
          <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--ds-text)', letterSpacing: '-0.3px' }}>
            Analytics
            {activeJournal && (
              <span style={{ fontSize: 13, fontWeight: 400, color: 'var(--ds-text-sec)', marginLeft: 10 }}>
                {activeJournal.name}
              </span>
            )}
          </div>
          <div style={{ fontSize: 12.5, color: 'var(--ds-text-sec)', marginTop: 4 }}>
            Find the patterns. Keep what pays. Drop what doesn't.
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
          <div className="an-seg">
            {['7D', '1M', '3M', 'YTD', 'All'].map(r => (
              <button key={r} className={r === range ? 'on' : ''} onClick={() => setRange(r)}>{r}</button>
            ))}
          </div>
          <button onClick={() => setShowInsights(v => !v)} style={{
            padding: '5px 11px',
            border: `1px solid ${showInsights ? 'var(--ds-green)' : 'var(--ds-border)'}`,
            background: showInsights ? 'var(--ds-green-soft)' : 'var(--ds-surface)',
            color: showInsights ? 'var(--ds-green)' : 'var(--ds-text-sec)',
            borderRadius: 6, fontSize: 12, fontWeight: 500, cursor: 'pointer',
            transition: 'all .15s',
          }}>
            Insights {showInsights ? 'on' : 'off'}
          </button>
        </div>
      </div>

      {/* ── KPI Strip (always visible) ─────────────────────── */}
      {filtered.length > 0 && <KpiStrip trades={filtered} />}

      {/* ── Category Tabs ──────────────────────────────────── */}
      <div className="an-tabs an-reveal">
        {TABS.map(t => (
          <button
            key={t.id}
            className={`an-tab${tab === t.id ? ' on' : ''}`}
            onClick={() => setTab(t.id)}
          >
            <span className="an-tab-icon">{t.icon}</span>
            {t.label}
            {t.id === 'setups'  && <span className="an-tab-badge">{setups.length}</span>}
            {t.id === 'timing'  && <span className="an-tab-badge">{filtered.length}t</span>}
            {t.id === 'mindset' && <span className="an-tab-badge">{goodTrades.length}✓</span>}
          </button>
        ))}
      </div>

      {/* ── Performance tab ────────────────────────────────── */}
      {tab === 'performance' && (
        <div className="an-reveal">
          <Card
            eyebrow="Equity"
            title="Cumulative P&L and drawdown"
            sub={`${filtered.length} trades · ${range === 'All' ? 'all time' : `last ${range}`}`}
            insight={showInsights && topSetup ? (
              `Equity line shows your running P&L; the red shaded zone below zero is open drawdown. ` +
              `<strong>${topSetup.label}</strong> is your top setup — focus your edge there.`
            ) : null}
          >
            <EquityChart trades={filtered} />
          </Card>
        </div>
      )}

      {/* ── Setups tab ─────────────────────────────────────── */}
      {tab === 'setups' && (
        <div className="an-reveal">
          {setups.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '48px 24px', color: 'var(--ds-text-sec)', fontSize: 13 }}>
              Tag your trades with a setup to see this analysis.
            </div>
          ) : (
            <div className="an-two-col" style={{ display: 'grid', gridTemplateColumns: setups.length > 1 ? '1.3fr 1fr' : '1fr', gap: 16 }}>
              <Card
                eyebrow="P&L by setup"
                title="Which setups earn their seat"
                sub="Net profit · selected period"
                insight={showInsights && topSetup && bottomSetup && topSetup !== bottomSetup ? (
                  `<strong>${topSetup.label}</strong> leads at <strong>${signedINR(Math.round(topSetup.pnl))}</strong> across ${topSetup.n} trades. ` +
                  `<span class="bad"><strong>${bottomSetup.label}</strong> is a net drag at ${signedINR(Math.round(bottomSetup.pnl))}</span> — note what's different.`
                ) : null}
              >
                <BarRows rows={setups.map(s => ({
                  label: s.label,
                  value: s.pnl,
                  sub: `${s.n} · ${Math.round(s.wins / s.n * 100)}% win`,
                }))} />
              </Card>

              {setups.length > 1 && (
                <Card
                  eyebrow="Setup quality"
                  title="Win rate × Avg P&L"
                  sub="Bubble size = trade count · top-right is best"
                  insight={showInsights ? (
                    `Top-right means <strong>high win rate and positive average P&L</strong> — both together. ` +
                    `That's your edge. Anything bottom-left is costing you money.`
                  ) : null}
                >
                  <SetupScatter setups={setups} />
                </Card>
              )}
            </div>
          )}
        </div>
      )}

      {/* ── Timing tab ─────────────────────────────────────── */}
      {tab === 'timing' && (
        <div className="an-reveal">
          <Card
            eyebrow="Day of week"
            title="P&L by day of week"
            sub="NSE trading days"
            insight={showInsights && bestDow && worstDow ? (
              `<strong>${bestDow.label}</strong> is your best day (${signedINR(Math.round(bestDow.value))}). ` +
              `<span class="bad"><strong>${worstDow.label}</strong> is a recurring drag at ${signedINR(Math.round(worstDow.value))}</span>.`
            ) : null}
          >
            <ColumnChart data={dows} />
          </Card>
        </div>
      )}

      {/* ── Mindset tab ────────────────────────────────────── */}
      {tab === 'mindset' && (
        <div className="an-reveal">
          <div className="an-mob-stack" style={{ display: 'grid', gridTemplateColumns: emos.length > 0 ? '1fr 1fr' : '1fr', gap: 16 }}>
            <Card
              eyebrow="Rule adherence"
              title="Rule adherence vs P&L"
              sub="Each dot is a closed trade · bar shows group average"
              insight={showInsights ? (
                goodTrades.length && badTrades.length ? (
                  `Trades with rules followed average <strong>${signedINR(Math.round(avgPnlGood))}</strong>. ` +
                  `Breaking rules averages <span class="bad"><strong>${signedINR(Math.round(avgPnlBad))}</strong></span>. ` +
                  `The system works when you actually run it.`
                ) : (
                  `Log whether you followed your rules when tracking trades to see this analysis fill in.`
                )
              ) : null}
            >
              <RulesScatter trades={filtered} />
            </Card>

            {emos.length > 0 && (
              <Card
                eyebrow="Emotion"
                title="P&L by self-reported emotion"
                sub="Logged at trade entry"
                insight={showInsights && worstEmo ? (
                  `Patient and disciplined states pay. ` +
                  `<span class="bad"><strong>${worstEmo.label}</strong> trades cost ${signedINR(Math.round(worstEmo.value))}</span> — that's your first rule: no trades when you log ${worstEmo.label}.`
                ) : null}
              >
                <BarRows rows={emos.map(e => ({ label: e.label, value: e.value, sub: e.sub }))} />
              </Card>
            )}
          </div>
        </div>
      )}

    </div>
  )
}
