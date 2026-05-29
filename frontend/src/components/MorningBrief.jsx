import { useState, useEffect, useMemo } from 'react'
import api from '../api.js'
import { useJournal } from '../context/JournalContext.jsx'

/* ─────────────────────── Style injection ─────────────────────── */
const STYLE = `
  @keyframes mb-fadeUp { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:translateY(0); } }
  .mb-reveal { animation: mb-fadeUp 0.35s cubic-bezier(.2,.8,.2,1) both; }

  /* Card */
  .mb-card { background:var(--ds-surface); border:1px solid var(--ds-border); border-radius:12px; overflow:hidden; }
  .mb-card-h { padding:22px 24px 18px; border-bottom:1px solid var(--ds-border); }
  .mb-card-body { padding:20px 24px; }

  /* Progress bar */
  .mb-prog-wrap { margin-bottom:20px; }
  .mb-prog-meta { display:flex; justify-content:space-between; align-items:baseline; margin-bottom:8px; }
  .mb-prog-label { font-size:14px; font-weight:600; color:var(--ds-text); }
  .mb-prog-count { font-size:12px; color:var(--ds-text-muted); font-family:var(--ds-mono); }
  .mb-prog-bar { height:4px; background:var(--ds-surface-2); border-radius:2px; overflow:hidden; border:1px solid var(--ds-border); }
  .mb-prog-fill { height:100%; background:var(--ds-green); border-radius:2px; transition:width .4s cubic-bezier(.4,0,.2,1); }

  /* Step title inside card */
  .mb-step-title { font-size:20px; font-weight:600; color:var(--ds-text); letter-spacing:-.02em; line-height:1.3; }
  .mb-step-desc { font-size:13.5px; color:var(--ds-text-sec); margin-top:6px; line-height:1.55; }

  /* Bias buttons — bigger for non-tech users */
  .mb-bias-btn { border:1px solid var(--ds-border); background:var(--ds-surface-2); border-radius:10px; padding:20px 16px; display:flex; flex-direction:column; align-items:center; gap:10px; cursor:pointer; color:var(--ds-text-sec); transition:all .15s; position:relative; overflow:hidden; width:100%; }
  .mb-bias-btn:hover { border-color:var(--ds-border-strong); background:var(--ds-surface); transform:translateY(-1px); }
  .mb-bias-btn.on-bull { border-color:var(--ds-green); color:var(--ds-green); background:rgba(29,158,117,.1); }
  .mb-bias-btn.on-bear { border-color:var(--ds-red); color:var(--ds-red); background:rgba(248,81,73,.09); }
  .mb-bias-btn.on-neut { border-color:var(--ds-text-sec); color:var(--ds-text); background:var(--ds-surface); }
  .mb-bias-label { font-size:14px; font-weight:600; letter-spacing:.01em; }
  .mb-bias-sub { font-size:11.5px; color:inherit; opacity:.75; text-align:center; line-height:1.4; }

  /* Levels table */
  .mb-lv-grid { display:grid; grid-template-columns:1.3fr 1fr 1fr 1fr 36px; gap:1px; background:var(--ds-border); }
  .mb-lv-head { background:var(--ds-surface); padding:8px 10px; font-size:10.5px; font-weight:600; color:var(--ds-text-sec); text-transform:uppercase; letter-spacing:.08em; font-family:var(--ds-mono); }
  .mb-lv-cell { background:var(--ds-surface); padding:3px; }
  .mb-field { width:100%; border:none; background:transparent; color:var(--ds-text); font-size:13px; font-family:inherit; padding:6px 8px; outline:none; box-sizing:border-box; }
  .mb-field:focus { background:var(--ds-surface-2); }
  .mb-field::placeholder { color:var(--ds-text-muted); }
  .mb-field.red { color:var(--ds-red); }
  .mb-field.grn { color:var(--ds-green); }
  .mb-lv-rm { background:var(--ds-surface); display:grid; place-items:center; }
  .mb-rm-btn { background:transparent; border:none; color:var(--ds-text-muted); cursor:pointer; padding:6px; display:grid; place-items:center; }
  .mb-rm-btn:hover { color:var(--ds-red); }
  .mb-add-btn { width:100%; display:flex; align-items:center; justify-content:center; gap:6px; padding:10px; background:var(--ds-surface); border:none; border-top:1px solid var(--ds-border); color:var(--ds-text-sec); font-size:12px; font-weight:500; cursor:pointer; }
  .mb-add-btn:hover { color:var(--ds-text); background:var(--ds-surface-2); }

  /* Setup chips */
  .mb-chip { display:inline-flex; align-items:center; gap:6px; padding:8px 14px; border:1px solid var(--ds-border); background:var(--ds-surface-2); color:var(--ds-text-sec); border-radius:8px; font-size:13px; font-weight:500; cursor:pointer; transition:all .12s; white-space:nowrap; }
  .mb-chip:hover { border-color:var(--ds-border-strong); color:var(--ds-text); }
  .mb-chip.on { border-color:var(--ds-green); color:var(--ds-text); background:var(--ds-green-soft, rgba(29,158,117,.1)); }
  .mb-chip.avoid.on { border-color:var(--ds-red); color:var(--ds-red); background:rgba(248,81,73,.08); }
  .mb-chip-pnl { font-size:11px; font-family:var(--ds-mono); opacity:.7; }
  .mb-chip.on .mb-chip-pnl { opacity:1; }

  /* Risk sliders */
  .mb-rs { -webkit-appearance:none; width:100%; height:4px; border-radius:2px; background:var(--ds-border); outline:none; }
  .mb-rs::-webkit-slider-thumb { -webkit-appearance:none; width:18px; height:18px; border-radius:50%; background:var(--ds-green); cursor:pointer; border:2px solid var(--ds-bg); box-shadow:0 0 0 1px var(--ds-green); }
  .mb-rs::-moz-range-thumb { width:18px; height:18px; border-radius:50%; background:var(--ds-green); cursor:pointer; border:2px solid var(--ds-bg); }
  .mb-rs:disabled { opacity:.4; cursor:default; }

  /* Mantra */
  .mb-mantra { width:100%; border:1px solid var(--ds-border); background:var(--ds-surface-2); border-radius:8px; color:var(--ds-text); font-size:16px; font-style:italic; font-family:Georgia,serif; line-height:1.65; padding:16px; resize:vertical; min-height:96px; outline:none; box-sizing:border-box; transition:border-color .15s; }
  .mb-mantra:focus { border-color:var(--ds-green); }
  .mb-mantra:disabled { opacity:.6; cursor:default; }

  /* Nav buttons — big and clear */
  .mb-nav-row { display:flex; align-items:center; justify-content:space-between; padding:18px 24px; border-top:1px solid var(--ds-border); margin-top:4px; gap:12px; }
  .mb-back-btn { display:inline-flex; align-items:center; gap:6px; padding:11px 20px; border-radius:8px; font-size:14px; font-weight:500; cursor:pointer; transition:all .12s; font-family:inherit; border:1px solid var(--ds-border); background:transparent; color:var(--ds-text-sec); }
  .mb-back-btn:hover { background:var(--ds-surface-2); color:var(--ds-text); }
  .mb-back-btn:disabled { opacity:.3; cursor:default; }
  .mb-continue-btn { display:inline-flex; align-items:center; gap:8px; padding:12px 28px; border-radius:8px; font-size:14px; font-weight:600; cursor:pointer; transition:all .15s; font-family:inherit; border:none; background:var(--ds-green); color:#fff; }
  .mb-continue-btn:hover { filter:brightness(1.08); transform:translateY(-1px); }
  .mb-continue-btn:disabled { opacity:.5; cursor:not-allowed; transform:none; filter:none; }

  /* Coach lines */
  .mb-cl { display:flex; gap:10px; padding:10px 0; border-bottom:1px solid var(--ds-border); }
  .mb-cl:last-child { border-bottom:none; }
  .mb-cl-ico { flex:none; width:20px; height:20px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:11px; font-weight:700; margin-top:1px; }
  .mb-cl-ico.good { background:var(--ds-green); color:#fff; }
  .mb-cl-ico.warn { background:#d29922; color:#fff; }
  .mb-cl-ico.bad { background:var(--ds-red); color:#fff; }
  .mb-cl-txt { flex:1; font-size:13px; color:var(--ds-text-sec); line-height:1.55; }
  .mb-cl-txt strong { color:var(--ds-text); }
  .mb-cl-txt .bad { color:var(--ds-red); }

  /* Checklist */
  .mb-chk { display:flex; gap:14px; align-items:flex-start; padding:11px 0; border-bottom:1px solid var(--ds-border); cursor:pointer; }
  .mb-chk:last-child { border-bottom:none; }
  .mb-chk:hover .mb-chk-label { color:var(--ds-text); }
  .mb-cb { flex:none; width:20px; height:20px; border-radius:5px; border:1.5px solid var(--ds-border-strong); background:var(--ds-surface); display:flex; align-items:center; justify-content:center; margin-top:1px; transition:all .12s; }
  .mb-cb.on { background:var(--ds-green); border-color:var(--ds-green); }
  .mb-chk-label { font-size:13.5px; color:var(--ds-text); line-height:1.35; transition:color .12s; }
  .mb-chk.done .mb-chk-label { color:var(--ds-text-muted); text-decoration:line-through; }
  .mb-chk-meta { font-size:11.5px; color:var(--ds-text-muted); margin-top:3px; }
  .mb-prog { height:4px; background:var(--ds-surface-2); border-radius:2px; overflow:hidden; margin-bottom:12px; }
  .mb-prog-fill2 { height:100%; background:var(--ds-green); border-radius:2px; transition:width .35s; }

  /* Collapsible AI panel */
  .mb-ai-toggle { width:100%; display:flex; align-items:center; justify-content:space-between; padding:14px 18px; background:var(--ds-surface); border:1px solid var(--ds-border); border-radius:10px; cursor:pointer; font-family:inherit; transition:background .12s; }
  .mb-ai-toggle:hover { background:var(--ds-surface-2); }
  .mb-ai-open { border-radius:10px 10px 0 0; border-bottom-color:transparent; }
  .mb-ai-body { background:var(--ds-surface); border:1px solid var(--ds-border); border-top:none; border-radius:0 0 10px 10px; padding:4px 18px 14px; }

  /* Market banner */
  .mb-mkt { display:flex; gap:0; border:1px solid var(--ds-border); border-radius:10px; overflow:hidden; background:var(--ds-border); margin-bottom:18px; }
  .mb-mkt-cell { flex:1; background:var(--ds-surface); padding:12px 16px; display:flex; flex-direction:column; gap:3px; }
  .mb-mkt-sym { font-size:10px; font-family:var(--ds-mono); font-weight:600; color:var(--ds-text-muted); text-transform:uppercase; letter-spacing:.08em; }
  .mb-mkt-val { font-size:16px; font-weight:600; font-family:var(--ds-mono); color:var(--ds-text); font-variant-numeric:tabular-nums; }
  .mb-mkt-chg { font-size:11px; font-family:var(--ds-mono); font-weight:500; }
  .mb-up { color:var(--ds-green); }
  .mb-dn { color:var(--ds-red); }

  @keyframes mb-pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.35;transform:scale(.8)} }
  .mb-green-live { width:7px; height:7px; border-radius:50%; background:var(--ds-green); animation:mb-pulse 1.6s ease-in-out infinite; flex:none; display:inline-block; margin-right:4px; }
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
const isWin = (t) => (t.outcome || '').toLowerCase() === 'win'
const fmtINR = (n) => {
  const a = Math.abs(n)
  if (a >= 1e5) return '₹' + (a / 1e5).toFixed(1) + 'L'
  if (a >= 1000) return '₹' + (a >= 10000 ? (a / 1000).toFixed(0) : (a / 1000).toFixed(1)) + 'k'
  return '₹' + a.toLocaleString('en-IN', { maximumFractionDigits: 0 })
}
const signed = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + fmtINR(Math.abs(n))
const fmtNum = (n, d = 2) => n.toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d })
const fmtPct = (a, b) => { const p = ((a - b) / b) * 100; return (p >= 0 ? '+' : '') + p.toFixed(2) + '%' }

/* ─────────────────────── Icons ───────────────────────────── */
const IcLock  = (p) => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
const IcCheck = (p) => <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" {...p}><polyline points="1.5 5.5 4 8 8.5 2"/></svg>
const IcPlus  = (p) => <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" {...p}><path d="M8 3v10M3 8h10"/></svg>
const IcX     = (p) => <svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" {...p}><path d="M3 3l10 10M13 3L3 13"/></svg>
const IcChev  = (p) => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" {...p}><polyline points="5 7 8 10 11 7"/></svg>

/* ─────────────────────── Countdown ───────────────────────── */
function useCountdown() {
  const [secs, setSecs] = useState(() => {
    const now = new Date()
    const open = new Date(now); open.setHours(9, 15, 0, 0)
    const diff = Math.floor((open - now) / 1000)
    return diff > 0 ? diff : 0
  })
  useEffect(() => {
    if (secs <= 0) return
    const t = setInterval(() => setSecs(s => Math.max(0, s - 1)), 1000)
    return () => clearInterval(t)
  }, [secs > 0])
  if (secs <= 0) return 'Open'
  const m = Math.floor(secs / 60), s = secs % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

/* ─────────────────────── Market data (indicative) ─────────── */
const MARKET = [
  { sym: 'NIFTY 50',   prev: 24136.10, pre: 24318.50 },
  { sym: 'BANKNIFTY',  prev: 50792.70, pre: 51204.80 },
  { sym: 'FINNIFTY',   prev: 23065.45, pre: 23108.05 },
  { sym: 'GIFT NIFTY', prev: 24190.00, pre: 24356.00 },
]

/* ─────────────────────── Routine checklist ───────────────── */
const ROUTINE = [
  { id: 'news',   label: 'Skim overnight news & sectoral movers',  meta: '5 min' },
  { id: 'gap',    label: 'Confirm pre-open gap vs IV range',        meta: 'GIFT NIFTY + India VIX' },
  { id: 'levels', label: 'Mark today\'s levels on charts',         meta: '1H / 15m / 5m' },
  { id: 'yday',   label: 'Re-read yesterday\'s debrief',           meta: 'What did I get wrong?' },
  { id: 'body',   label: 'Sleep, hydration, screen-distance OK',   meta: 'Body before book' },
  { id: 'plan',   label: 'Plan typed, risk set, setups chosen',    meta: 'This page ☝' },
]

/* ─────────────────────── Step definitions ─────────────────── */
const STEPS = [
  { label: 'Market direction',    desc: 'Which way do you think the market will move today?' },
  { label: 'Price levels',        desc: 'Note the key price levels you\'ll be watching.' },
  { label: 'Your setups',         desc: 'Choose which trading setups you\'ll use today.' },
  { label: 'Risk limits',         desc: 'Set hard limits so one bad trade can\'t ruin the day.' },
  { label: 'Today\'s focus',      desc: 'Write one sentence to keep you grounded under pressure.' },
]

/* ─────────────────────── Derive history from real data ────── */
function computeHistory(trades, stratStats, dowStats, emoStats) {
  const sorted = [...trades].sort((a, b) => new Date(b.date) - new Date(a.date))
  let streak = 0
  for (const t of sorted) {
    const w = isWin(t)
    if (streak === 0) { streak = w ? 1 : -1; continue }
    if ((streak > 0 && w) || (streak < 0 && !w)) streak += streak > 0 ? 1 : -1
    else break
  }
  const now = new Date()
  const monthPnl = trades.filter(t => {
    const d = new Date(t.date + 'T00:00:00')
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  }).reduce((s, t) => s + (t.pnl || 0), 0)
  const rulesScoreAvg = trades.length
    ? trades.reduce((s, t) => s + ((!t.rule_violation || t.rule_violation.trim() === '') ? 5 : 2), 0) / trades.length
    : 4.5
  const recOf = (s) => {
    if (!s) return 'neutral'
    if (s.win_rate >= 70 && s.total_pnl > 0) return 'best'
    if (s.win_rate >= 55 && s.total_pnl > 0) return 'ok'
    if (s.win_rate < 40 || s.total_pnl < -5000) return 'avoid'
    if (s.total_pnl < 0) return 'watch'
    return 'neutral'
  }
  const setups = (stratStats || [])
    .filter(s => s.strategy)
    .map(s => ({ name: s.strategy, pnl: s.total_pnl || 0, win: s.win_rate || 0, n: s.total_trades || 0, rec: recOf(s) }))
    .sort((a, b) => b.pnl - a.pnl)
  const dowMap = {}
  const fullDow = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  ;(dowStats || []).forEach(d => {
    const idx = fullDow.findIndex(n => n.toLowerCase() === (d.day || '').toLowerCase())
    if (idx >= 0) dowMap[idx] = { name: fullDow[idx], pnl: d.total_pnl || 0 }
  })
  const fomoCandidates = trades.filter(t => (t.emotion || '').toLowerCase().includes('fomo'))
  const fomoPnl = fomoCandidates.reduce((s, t) => s + (t.pnl || 0), 0)
  const fomoCount = fomoCandidates.length
  return { streak, monthPnl, rulesScoreAvg, setups, dowMap, fomoPnl, fomoCount }
}

/* ─────────────────────── Market banner ───────────────────── */
function MarketBanner({ tilToBell }) {
  const isOpen = tilToBell === 'Open'
  return (
    <div className="mb-mkt">
      {/* Status cell */}
      <div className="mb-mkt-cell" style={{ flex: '0 0 auto', minWidth: 130 }}>
        <span className="mb-mkt-sym">NSE Status</span>
        {isOpen
          ? <span style={{ display:'flex', alignItems:'center', fontSize:15, fontWeight:600, color:'var(--ds-green)' }}>
              <span className="mb-green-live"/>Live
            </span>
          : <span style={{ fontSize:15, fontWeight:600, color:'var(--ds-text)', fontFamily:'var(--ds-mono)' }}>
              {tilToBell}
            </span>
        }
        <span className="mb-mkt-chg" style={{ color:'var(--ds-text-muted)' }}>
          {isOpen ? 'Market open' : 'Opens at 09:15'}
        </span>
      </div>
      {/* Market cells */}
      {MARKET.map(m => {
        const up = m.pre >= m.prev
        return (
          <div key={m.sym} className="mb-mkt-cell">
            <span className="mb-mkt-sym">{m.sym}</span>
            <span className="mb-mkt-val">{fmtNum(m.pre, m.pre > 1000 ? 0 : 2)}</span>
            <span className={`mb-mkt-chg ${up ? 'mb-up' : 'mb-dn'}`}>
              {up ? '▲' : '▼'} {fmtPct(m.pre, m.prev)}
            </span>
          </div>
        )
      })}
    </div>
  )
}

/* ─────────────────────── Bias Picker ─────────────────────── */
function BiasPicker({ value, onChange }) {
  const opts = [
    { v: 'bullish', cls: 'on-bull', color: 'var(--ds-green)',    path: 'M2 17 L10 11 L18 13 L26 6 L34 3', label: 'Bullish', sub: 'Expecting the market to rise' },
    { v: 'neutral', cls: 'on-neut', color: 'var(--ds-text-sec)', path: 'M2 10 L34 10',                   label: 'Neutral',  sub: 'No strong view either way' },
    { v: 'bearish', cls: 'on-bear', color: 'var(--ds-red)',      path: 'M2 3 L10 9 L18 7 L26 14 L34 17', label: 'Bearish',  sub: 'Expecting the market to fall' },
  ]
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12 }}>
      {opts.map(o => {
        const on = value === o.v
        return (
          <button key={o.v} className={`mb-bias-btn ${on ? o.cls : ''}`} onClick={() => onChange(o.v)}>
            {on && <span style={{ position:'absolute', left:0, right:0, top:0, height:3, background:o.color }}/>}
            <svg width="40" height="22" viewBox="0 0 36 20" fill="none">
              <path d={o.path} stroke={on ? o.color : 'var(--ds-text-muted)'} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <span className="mb-bias-label">{o.label}</span>
            <span className="mb-bias-sub">{o.sub}</span>
          </button>
        )
      })}
    </div>
  )
}

/* ─────────────────────── Levels Table ────────────────────── */
function LevelsTable({ rows, setRows, locked }) {
  const upd = (i, k, v) => { const n = [...rows]; n[i] = { ...n[i], [k]: v }; setRows(n) }
  const rem = (i) => setRows(rows.filter((_, j) => j !== i))
  const add = () => setRows([...rows, { instrument: '', support: '', resistance: '', target: '' }])
  return (
    <div className="mb-lv-scroll" style={{ border: '1px solid var(--ds-border)', borderRadius: 8, overflow: 'hidden' }}>
      <div className="mb-lv-grid">
        {['Instrument', 'Support', 'Resistance', 'Target', ''].map((h, i) => (
          <div key={i} className="mb-lv-head" style={i === 4 ? { padding: '8px 4px' } : {}}>{h}</div>
        ))}
      </div>
      {rows.map((r, i) => (
        <div key={i} className="mb-lv-grid" style={{ borderTop: '1px solid var(--ds-border)' }}>
          <div className="mb-lv-cell"><input className="mb-field"     disabled={locked} value={r.instrument} onChange={e => upd(i,'instrument',e.target.value)} placeholder="NIFTY 50"/></div>
          <div className="mb-lv-cell"><input className="mb-field red" disabled={locked} value={r.support}    onChange={e => upd(i,'support',   e.target.value)} placeholder="24,160"/></div>
          <div className="mb-lv-cell"><input className="mb-field grn" disabled={locked} value={r.resistance} onChange={e => upd(i,'resistance',e.target.value)} placeholder="24,380"/></div>
          <div className="mb-lv-cell"><input className="mb-field"     disabled={locked} value={r.target}     onChange={e => upd(i,'target',    e.target.value)} placeholder="24,420"/></div>
          <div className="mb-lv-rm">{!locked && <button className="mb-rm-btn" onClick={() => rem(i)}><IcX/></button>}</div>
        </div>
      ))}
      {!locked && <button className="mb-add-btn" onClick={add}><IcPlus/> Add instrument</button>}
    </div>
  )
}

/* ─────────────────────── Setup Chips ─────────────────────── */
function SetupChips({ setups, selected, setSelected, locked }) {
  const toggle = (name) => {
    if (locked) return
    setSelected(selected.includes(name) ? selected.filter(x => x !== name) : [...selected, name])
  }
  if (!setups.length) return (
    <div style={{ fontSize: 13, color: 'var(--ds-text-muted)', padding: '8px 0', lineHeight: 1.6 }}>
      No strategies found yet. Tag your trades with a strategy name and they'll appear here.
    </div>
  )
  return (
    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
      {setups.map(s => {
        const on = selected.includes(s.name)
        return (
          <button key={s.name} className={`mb-chip ${on ? 'on' : ''} ${s.rec === 'avoid' && on ? 'avoid' : ''}`} onClick={() => toggle(s.name)}>
            {s.rec === 'best'  && <span style={{ fontSize: 11, color: on ? 'var(--ds-green)' : 'var(--ds-text-muted)' }}>★</span>}
            {s.rec === 'avoid' && <span style={{ fontSize: 12, color: 'var(--ds-red)' }}>⚠</span>}
            {s.name}
            <span className="mb-chip-pnl">{signed(Math.round(s.pnl))}</span>
          </button>
        )
      })}
    </div>
  )
}

/* ─────────────────────── Risk Sliders ────────────────────── */
function RiskSliders({ maxLoss, setMaxLoss, riskPerTrade, setRisk, maxTrades, setMaxTrades, locked }) {
  const [editingIdx, setEditingIdx] = useState(null)
  const [editValue, setEditValue]   = useState('')

  const sliders = [
    { label: 'Maximum loss for the day', value: maxLoss, set: setMaxLoss, min: 0, max: 20000, step: 500,
      fmt: v => '₹' + v.toLocaleString('en-IN'),
      hint: maxLoss > 12000 ? '⚠ Higher than your usual range' : 'Stop trading if you hit this',
      custom: true },
    { label: 'Risk per trade', value: riskPerTrade, set: setRisk, min: 0, max: 6000, step: 250,
      fmt: v => '₹' + v.toLocaleString('en-IN'),
      hint: `${maxLoss > 0 ? ((riskPerTrade / maxLoss) * 100).toFixed(0) : 0}% of your daily cap`,
      custom: true },
    { label: 'Maximum number of trades', value: maxTrades, set: setMaxTrades, min: 1, max: 8, step: 1,
      fmt: v => String(v) + (v === 1 ? ' trade' : ' trades'),
      hint: maxTrades > 4 ? '⚠ Win rate tends to fall after 4 trades' : 'Stop trading after this many',
      custom: false },
  ]

  function startEdit(idx) {
    if (locked) return
    setEditingIdx(idx)
    setEditValue(String(sliders[idx].value))
  }

  function commitEdit(idx) {
    const c = sliders[idx]
    const raw = parseInt(editValue.replace(/[^0-9]/g, ''), 10)
    if (!isNaN(raw)) c.set(Math.max(c.min, raw))
    setEditingIdx(null)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      {sliders.map((c, idx) => {
        const sliderMax = Math.max(c.max, c.value)
        return (
          <div key={c.label}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 }}>
              <span style={{ fontSize: 13.5, color: 'var(--ds-text)', fontWeight: 500 }}>{c.label}</span>

              {c.custom && !locked ? (
                editingIdx === idx ? (
                  <input
                    type="text" inputMode="numeric" autoFocus
                    value={editValue}
                    onChange={e => setEditValue(e.target.value)}
                    onBlur={() => commitEdit(idx)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') commitEdit(idx)
                      if (e.key === 'Escape') setEditingIdx(null)
                    }}
                    style={{
                      fontSize: 20, fontWeight: 700, color: 'var(--ds-text)',
                      fontFamily: 'var(--ds-mono)', letterSpacing: '-.01em',
                      background: 'transparent', border: 'none',
                      borderBottom: '1.5px solid var(--ds-green)',
                      outline: 'none', width: 110, textAlign: 'right', padding: '0 2px'
                    }}
                  />
                ) : (
                  <span
                    onClick={() => startEdit(idx)}
                    title="Click to enter a custom amount"
                    style={{
                      fontSize: 20, fontWeight: 700, color: 'var(--ds-text)',
                      fontFamily: 'var(--ds-mono)', letterSpacing: '-.01em',
                      cursor: 'text',
                      borderBottom: '1px dashed var(--ds-border)',
                      paddingBottom: 1
                    }}
                  >
                    {c.fmt(c.value)}
                  </span>
                )
              ) : (
                <span style={{ fontSize: 20, fontWeight: 700, color: 'var(--ds-text)', fontFamily: 'var(--ds-mono)', letterSpacing: '-.01em' }}>
                  {c.fmt(c.value)}
                </span>
              )}
            </div>

            <input type="range" className="mb-rs" disabled={locked}
              min={c.min} max={sliderMax} step={c.step} value={c.value}
              onChange={e => c.set(+e.target.value)} />
            <span style={{ fontSize: 12, color: c.hint.startsWith('⚠') ? '#d29922' : 'var(--ds-text-muted)', display: 'block', marginTop: 6 }}>{c.hint}</span>
          </div>
        )
      })}
    </div>
  )
}

/* ─────────────────────── AI Insights (collapsible) ───────── */
function AIInsights({ bias, selectedSetups, riskPerTrade, maxTrades, history, aiSummary }) {
  const [open, setOpen] = useState(false)
  const { streak, rulesScoreAvg, setups: allSetups, dowMap, fomoPnl, fomoCount } = history
  const todayDow = new Date().getDay()
  const dowToday = dowMap[todayDow]

  const lines = useMemo(() => {
    const out = []
    if (streak >= 3) {
      out.push({ k:'warn', t: <>{streak} wins in a row — don't let the streak make you take bigger risks. <strong>Protect the win.</strong></> })
    } else if (streak <= -2) {
      out.push({ k:'bad', t: <><strong>{Math.abs(streak)} losses in a row.</strong> Consider trading half size today, or sitting out.</> })
    } else {
      out.push({ k:'good', t: <>Discipline score <strong>{rulesScoreAvg.toFixed(1)}/5</strong> — you're following your system.</> })
    }
    if (dowToday && bias && bias !== 'neutral') {
      if (dowToday.pnl > 0) {
        out.push({ k:'good', t: <><strong>{dowToday.name}</strong> has been a good day for you historically ({signed(Math.round(dowToday.pnl))}). Your {bias} view aligns well.</> })
      } else {
        out.push({ k:'warn', t: <><strong>{dowToday.name}</strong> is historically a weaker day for you. If the market fights your {bias} view, exit quickly.</> })
      }
    }
    const avoidPicked = selectedSetups.filter(n => allSetups.find(s => s.name === n)?.rec === 'avoid')
    avoidPicked.forEach(name => {
      const s = allSetups.find(x => x.name === name)
      out.push({ k:'bad', t: <><strong>"{name}"</strong> has been a losing setup for you ({signed(Math.round(s?.pnl || 0))}, {s?.win||0}% win rate). Consider removing it today.</> })
    })
    const bestSetup = allSetups.find(x => x.rec === 'best')
    if (bestSetup && selectedSetups.includes(bestSetup.name)) {
      out.push({ k:'good', t: <><strong>{bestSetup.name}</strong> is your strongest setup ({signed(Math.round(bestSetup.pnl))}, {bestSetup.win}% win rate). Make it your focus today.</> })
    }
    if (selectedSetups.length === 0) {
      out.push({ k:'warn', t: <>No setups selected yet. Pick your setups before the market opens.</> })
    } else if (selectedSetups.length > 4) {
      out.push({ k:'warn', t: <>{selectedSetups.length} setups is too many. Your best days run on <strong>2–3 setups max</strong>. Trim the list.</> })
    }
    if (fomoCount > 0) {
      out.push({ k:'bad', t: <>FOMO trades have cost you <strong>{signed(Math.round(fomoPnl))}</strong>. If you feel the urge to chase a move today — step away from the desk.</> })
    }
    return out
  }, [bias, selectedSetups, riskPerTrade, maxTrades, history])

  const quote = bias === 'bearish'
    ? '"Wait for the tape to prove you right. Let the move come to you."'
    : bias === 'bullish'
    ? '"The market is with you today. Don\'t overtrade the plan."'
    : '"No strong view is honest. Let the price tell you which side to take."'

  return (
    <div style={{ marginTop: 14 }}>
      <button className={`mb-ai-toggle ${open ? 'mb-ai-open' : ''}`} onClick={() => setOpen(o => !o)}>
        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
          <div style={{ width:28, height:28, borderRadius:7, background:'rgba(29,158,117,.12)', border:'1px solid rgba(29,158,117,.28)', display:'grid', placeItems:'center', color:'var(--ds-green)', fontWeight:700, fontFamily:'var(--ds-mono)', fontSize:13 }}>N</div>
          <div style={{ textAlign:'left' }}>
            <div style={{ fontSize:13.5, fontWeight:600, color:'var(--ds-text)' }}>AI Insights for today</div>
            <div style={{ fontSize:12, color:'var(--ds-text-muted)' }}>Personalised based on your trade history</div>
          </div>
        </div>
        <IcChev style={{ color:'var(--ds-text-muted)', transform: open ? 'rotate(180deg)' : 'none', transition:'transform .2s' }}/>
      </button>
      {open && (
        <div className="mb-ai-body">
          <p style={{ margin:'12px 0 14px', fontSize:14, lineHeight:1.6, color:'var(--ds-text)', fontStyle:'italic', fontFamily:'Georgia,serif' }}>
            {quote}
          </p>
          {lines.map((l, i) => (
            <div key={i} className="mb-cl">
              <div className={`mb-cl-ico ${l.k}`}>{l.k === 'good' ? '✓' : l.k === 'warn' ? '!' : '×'}</div>
              <div className="mb-cl-txt">{l.t}</div>
            </div>
          ))}
          {aiSummary && (
            <div style={{ marginTop:14, padding:'12px 14px', background:'var(--ds-surface-2)', border:'1px solid var(--ds-border)', borderRadius:7 }}>
              <div style={{ fontSize:10.5, fontWeight:600, color:'var(--ds-text-muted)', textTransform:'uppercase', letterSpacing:'.08em', fontFamily:'var(--ds-mono)', marginBottom:8 }}>Groq AI Analysis</div>
              <div style={{ fontSize:13, color:'var(--ds-text-sec)', lineHeight:1.65, whiteSpace:'pre-wrap' }}>{aiSummary}</div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/* ─────────────────────── Checklist ───────────────────────── */
function Checklist({ done, setDone }) {
  const [open, setOpen] = useState(false)
  const toggle = (id) => {
    const next = new Set(done)
    next.has(id) ? next.delete(id) : next.add(id)
    setDone(next)
  }
  return (
    <div style={{ marginTop: 14 }}>
      <button className={`mb-ai-toggle ${open ? 'mb-ai-open' : ''}`} onClick={() => setOpen(o => !o)}>
        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
          <div style={{ width:28, height:28, borderRadius:7, background:'var(--ds-surface-2)', border:'1px solid var(--ds-border)', display:'grid', placeItems:'center', fontSize:14 }}>☑</div>
          <div style={{ textAlign:'left' }}>
            <div style={{ fontSize:13.5, fontWeight:600, color:'var(--ds-text)' }}>Pre-market checklist</div>
            <div style={{ fontSize:12, color:'var(--ds-text-muted)' }}>{done.size} of {ROUTINE.length} done</div>
          </div>
        </div>
        <IcChev style={{ color:'var(--ds-text-muted)', transform: open ? 'rotate(180deg)' : 'none', transition:'transform .2s' }}/>
      </button>
      {open && (
        <div className="mb-ai-body" style={{ paddingTop:8 }}>
          <div className="mb-prog">
            <div className="mb-prog-fill2" style={{ width: `${(done.size / ROUTINE.length) * 100}%` }}/>
          </div>
          {ROUTINE.map(r => (
            <div key={r.id} className={`mb-chk ${done.has(r.id) ? 'done' : ''}`} onClick={() => toggle(r.id)}>
              <div className={`mb-cb ${done.has(r.id) ? 'on' : ''}`}><IcCheck/></div>
              <div>
                <div className="mb-chk-label">{r.label}</div>
                <div className="mb-chk-meta">{r.meta}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/* ─────────────────────── Main ────────────────────────────── */
export default function MorningBrief() {
  const { activeJournal, loadingJournals } = useJournal()
  const tilToBell = useCountdown()

  const [step,         setStep]         = useState(0)
  const [locked,       setLocked]       = useState(false)
  const [saving,       setSaving]       = useState(false)
  const [saved,        setSaved]        = useState(false)
  const [saveErr,      setSaveErr]      = useState('')
  const [aiSummary,    setAiSummary]    = useState('')

  const [bias,           setBias]           = useState('bullish')
  const [levels,         setLevels]         = useState([
    { instrument: 'NIFTY 50',  support: '', resistance: '', target: '' },
    { instrument: 'BANKNIFTY', support: '', resistance: '', target: '' },
  ])
  const [selectedSetups, setSelectedSetups] = useState([])
  const [maxLoss,        setMaxLoss]        = useState(8000)
  const [riskPerTrade,   setRisk]           = useState(2500)
  const [maxTrades,      setMaxTrades]      = useState(3)
  const [mantra,         setMantra]         = useState('')
  const [routineDone,    setRoutineDone]    = useState(new Set())

  const [allTrades,  setAllTrades]  = useState([])
  const [stratStats, setStratStats] = useState([])
  const [dowStats,   setDowStats]   = useState([])
  const [emoStats,   setEmoStats]   = useState([])
  const [loading,    setLoading]    = useState(true)

  useEffect(() => { injectStyle() }, [])

  useEffect(() => {
    if (loadingJournals) return
    setLoading(true)
    const q  = activeJournal?.id ? `?journal_id=${activeJournal.id}` : ''
    const tq = activeJournal?.id ? `?journal_id=${activeJournal.id}&per_page=10000` : '?per_page=10000'
    Promise.all([
      api.get(`/trades${tq}`).catch(() => ({ data: [] })),
      api.get(`/stats/strategy${q}`).catch(() => ({ data: [] })),
      api.get(`/stats/dayofweek${q}`).catch(() => ({ data: [] })),
      api.get(`/stats/emotion${q}`).catch(() => ({ data: [] })),
      api.get('/ai/morning-brief').catch(() => ({ data: null })),
    ]).then(([tRes, stRes, dwRes, emRes, brRes]) => {
      const raw = tRes.data
      setAllTrades(Array.isArray(raw) ? raw : (raw?.items ?? []))
      setStratStats(stRes.data || [])
      setDowStats(dwRes.data || [])
      setEmoStats(emRes.data || [])
      if (brRes.data?.plan) {
        try {
          const parts = brRes.data.plan.split('\n\n---\n')
          const p = JSON.parse(parts[parts.length - 1])
          if (p.bias)           setBias(p.bias)
          if (p.levels)         setLevels(p.levels)
          if (p.selectedSetups) setSelectedSetups(p.selectedSetups)
          if (p.maxLoss)        setMaxLoss(p.maxLoss)
          if (p.riskPerTrade)   setRisk(p.riskPerTrade)
          if (p.maxTrades)      setMaxTrades(p.maxTrades)
          if (p.mantra != null) setMantra(p.mantra)
        } catch { /* old plain-text format */ }
        if (brRes.data.ai_summary) setAiSummary(brRes.data.ai_summary)
      }
    }).finally(() => setLoading(false))
  }, [activeJournal?.id, loadingJournals])

  const history = useMemo(
    () => computeHistory(allTrades, stratStats, dowStats, emoStats),
    [allTrades, stratStats, dowStats, emoStats]
  )

  const makePlanText = () => {
    const now  = new Date()
    const dStr = now.toLocaleDateString('en-IN', { weekday:'long', day:'numeric', month:'long', year:'numeric' })
    const lvls = levels.filter(r => r.instrument).map(r => `  ${r.instrument}: Support ${r.support||'—'} / Resistance ${r.resistance||'—'} / Target ${r.target||'—'}`).join('\n')
    return [
      `Trading Plan · ${dStr}`,
      `Bias: ${bias}`,
      lvls ? `Watchlist & Levels:\n${lvls}` : '',
      `Setups today: ${selectedSetups.join(', ') || 'none chosen'}`,
      `Risk: daily cap ₹${maxLoss.toLocaleString('en-IN')}, per-trade ₹${riskPerTrade.toLocaleString('en-IN')}, max ${maxTrades} trades`,
      mantra ? `Mantra: "${mantra}"` : '',
    ].filter(Boolean).join('\n\n')
  }

  const handleSave = async (andLock = false) => {
    setSaving(true); setSaveErr('')
    try {
      const planJson = JSON.stringify({ bias, levels, selectedSetups, maxLoss, riskPerTrade, maxTrades, mantra })
      const { data } = await api.post('/ai/morning-brief', { plan: `${makePlanText()}\n\n---\n${planJson}` })
      if (data.ai_summary) setAiSummary(data.ai_summary)
      setSaved(true)
      if (andLock) setLocked(true)
      setTimeout(() => setSaved(false), 2500)
    } catch (err) {
      setSaveErr(err.response?.data?.detail || 'Save failed')
    } finally { setSaving(false) }
  }

  if (loading) return <div className="loading">Loading morning brief…</div>

  const progressPct = ((step + 1) / STEPS.length) * 100

  return (
    <div style={{ maxWidth: 680, paddingBottom: 48 }}>

      {/* Header */}
      <div className="mb-reveal" style={{ marginBottom: 20 }}>
        <div style={{ fontFamily:'var(--ds-mono)', fontSize:10, fontWeight:700, color:'var(--ds-text-muted)', textTransform:'uppercase', letterSpacing:'.14em', marginBottom:6 }}>
          The edge
        </div>
        <div className="mb-header-row" style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', gap:16 }}>
          <div>
            <div style={{ fontSize:22, fontWeight:700, color:'var(--ds-text)', letterSpacing:'-.3px' }}>
              Morning Brief
              {activeJournal && (
                <span style={{ fontSize:13, fontWeight:400, color:'var(--ds-text-sec)', marginLeft:10 }}>{activeJournal.name}</span>
              )}
            </div>
            <div style={{ fontSize:13, color:'var(--ds-text-sec)', marginTop:4 }}>Write the plan. The bell honours it.</div>
          </div>
          <div style={{ display:'flex', alignItems:'center', gap:10, flexShrink:0, paddingTop:4 }}>
            {saveErr && <span style={{ fontSize:12, color:'var(--ds-red)' }}>{saveErr}</span>}
            {saved   && <span style={{ fontSize:12, color:'var(--ds-green)' }}>✓ Saved</span>}
            {locked && (
              <span style={{ display:'flex', alignItems:'center', gap:5, fontSize:12, color:'var(--ds-green)', background:'rgba(29,158,117,.1)', border:'1px solid rgba(29,158,117,.3)', padding:'4px 10px', borderRadius:6, fontWeight:500 }}>
                <IcLock/> Plan locked
              </span>
            )}
            <button onClick={() => handleSave(false)} disabled={saving || locked}
              style={{ padding:'7px 14px', border:'1px solid var(--ds-border)', background:'var(--ds-surface)', borderRadius:7, color:'var(--ds-text-sec)', fontSize:13, fontWeight:500, cursor: saving||locked ? 'not-allowed' : 'pointer', opacity: locked ? .4 : 1, fontFamily:'inherit' }}>
              {saving ? 'Saving…' : 'Save draft'}
            </button>
          </div>
        </div>
      </div>

      {/* Market banner */}
      <MarketBanner tilToBell={tilToBell}/>

      {/* Progress */}
      <div className="mb-prog-wrap">
        <div className="mb-prog-meta">
          <span className="mb-prog-label">{STEPS[step].label}</span>
          <span className="mb-prog-count">Step {step + 1} of {STEPS.length}</span>
        </div>
        <div className="mb-prog-bar">
          <div className="mb-prog-fill" style={{ width: `${progressPct}%` }}/>
        </div>
      </div>

      {/* Step card */}
      <div className="mb-card mb-reveal" key={step} style={{ animationDuration:'0.3s' }}>
        <div className="mb-card-h">
          <div className="mb-step-title">{STEPS[step].label}</div>
          <div className="mb-step-desc">{STEPS[step].desc}</div>
        </div>
        <div className="mb-card-body">

          {step === 0 && <BiasPicker value={bias} onChange={v => !locked && setBias(v)}/>}

          {step === 1 && <LevelsTable rows={levels} setRows={setLevels} locked={locked}/>}

          {step === 2 && (
            <>
              <div style={{ marginBottom:12, fontSize:12.5, color:'var(--ds-text-sec)' }}>
                Tap a setup to select it. Your historical P&L is shown beside each one.{' '}
                <span style={{ color:'var(--ds-green)' }}>★ = your best edge</span>
                <span style={{ color:'var(--ds-red)', marginLeft:8 }}>⚠ = net losing setup</span>
              </div>
              <SetupChips setups={history.setups} selected={selectedSetups} setSelected={setSelectedSetups} locked={locked}/>
            </>
          )}

          {step === 3 && <RiskSliders maxLoss={maxLoss} setMaxLoss={setMaxLoss} riskPerTrade={riskPerTrade} setRisk={setRisk} maxTrades={maxTrades} setMaxTrades={setMaxTrades} locked={locked}/>}

          {step === 4 && (
            <>
              <textarea className="mb-mantra" disabled={locked} value={mantra} onChange={e => setMantra(e.target.value)}
                placeholder="No trade is the best trade. Honour the stop. Wait for the second confirmation."/>
              {!locked && (
                <div style={{ fontSize:12, color:'var(--ds-text-muted)', marginTop:8 }}>
                  Keep it short — one or two sentences you can read in 5 seconds.
                </div>
              )}
            </>
          )}
        </div>

        {/* Navigation */}
        <div className="mb-nav-row">
          <button className="mb-back-btn" disabled={step === 0} onClick={() => setStep(s => s - 1)}>
            ← Back
          </button>

          {step < STEPS.length - 1 ? (
            <button className="mb-continue-btn" onClick={() => setStep(s => s + 1)}>
              Continue →
            </button>
          ) : locked ? (
            <button className="mb-continue-btn" style={{ background:'var(--ds-surface-2)', color:'var(--ds-text)', border:'1px solid var(--ds-border)' }} onClick={() => setLocked(false)}>
              ✏ Edit plan
            </button>
          ) : (
            <button className="mb-continue-btn" onClick={() => handleSave(true)} disabled={saving}>
              <IcLock/> {saving ? 'Saving…' : 'Save & lock plan'}
            </button>
          )}
        </div>
      </div>

      {/* AI Insights — collapsible */}
      <AIInsights
        bias={bias} selectedSetups={selectedSetups}
        riskPerTrade={riskPerTrade} maxTrades={maxTrades}
        history={history} aiSummary={aiSummary}
      />

      {/* Checklist — collapsible */}
      <Checklist done={routineDone} setDone={setRoutineDone}/>
    </div>
  )
}
