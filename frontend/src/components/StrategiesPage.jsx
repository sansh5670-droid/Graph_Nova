import { useState, useEffect, useMemo, useCallback } from 'react'
import api from '../api.js'
import { useJournal } from '../context/JournalContext.jsx'

/* ─── CSS ─── */
let _injected = false
function injectCss() {
  if (_injected) return; _injected = true
  const el = document.createElement('style')
  el.textContent = `
@keyframes sp-popIn { from { opacity:0; transform:translateY(10px) scale(0.98); } to { opacity:1; transform:none; } }
@keyframes sp-fadeIn { from { opacity:0; } to { opacity:1; } }

/* ── KPI strip ── */
.sp-kpi { display:grid; grid-template-columns:repeat(4,1fr); gap:1px;
  background:var(--ds-border); border:1px solid var(--ds-border); border-radius:10px;
  overflow:hidden; margin-bottom:20px; }
.sp-kpi-cell { background:var(--ds-surface); padding:15px 18px; display:flex; flex-direction:column; gap:5px; }
.sp-kpi-l { font-size:10px; font-weight:600; color:var(--ds-text-sec); text-transform:uppercase; letter-spacing:0.1em; font-family:var(--ds-mono); }
.sp-kpi-v { font-size:22px; font-weight:600; letter-spacing:-0.02em; font-variant-numeric:tabular-nums; color:var(--ds-text); line-height:1.05; }
.sp-kpi-v em { font-style:normal; font-size:13px; color:var(--ds-text-sec); font-weight:400; margin-left:2px; }
.sp-kpi-s { font-size:11px; color:var(--ds-text-sec); font-family:var(--ds-mono); }

/* ── Filter bar ── */
.sp-fbar { display:flex; align-items:center; gap:18px; flex-wrap:wrap; padding:12px 16px;
  margin-bottom:22px; background:var(--ds-surface); border:1px solid var(--ds-border); border-radius:10px; }
.sp-fl { font-size:10px; font-weight:600; color:var(--ds-text-sec); text-transform:uppercase;
  letter-spacing:0.1em; font-family:var(--ds-mono); white-space:nowrap; }
.sp-seg { display:inline-flex; padding:2px; background:var(--ds-surface-2); border:1px solid var(--ds-border);
  border-radius:6px; gap:2px; }
.sp-chip { border:1px solid transparent; background:transparent; color:var(--ds-text-sec); border-radius:5px;
  font-size:11.5px; font-weight:500; padding:5px 10px; cursor:pointer; white-space:nowrap;
  font-family:var(--ds-mono); letter-spacing:0.02em; transition:color 0.12s; }
.sp-chip:hover { color:var(--ds-text); }
.sp-chip.on { background:var(--ds-surface); color:var(--ds-text); box-shadow:0 1px 2px rgba(0,0,0,0.25); }
.sp-chip-n { color:var(--ds-text-muted); }
.sp-chip.on .sp-chip-n { color:var(--ds-green); }
.sp-fcount { margin-left:auto; font-family:var(--ds-mono); font-size:11px; color:var(--ds-text-sec); }

/* ── Status badge ── */
.sp-badge { font-family:var(--ds-mono); font-size:9.5px; font-weight:600; text-transform:uppercase;
  letter-spacing:0.08em; padding:2px 8px; border-radius:999px; border:1px solid; white-space:nowrap; }
.sp-badge.active  { color:var(--ds-green); border-color:rgba(29,158,117,0.4); background:rgba(29,158,117,0.1); }
.sp-badge.testing { color:#d29922; border-color:rgba(210,153,34,0.4); background:rgba(210,153,34,0.1); }
.sp-badge.retired { color:var(--ds-text-muted); border-color:var(--ds-border); background:var(--ds-surface-2); }

/* ── Strategy grid + card ── */
.sp-grid { display:grid; grid-template-columns:repeat(2,1fr); gap:16px; }
@media(max-width:1080px) { .sp-grid { grid-template-columns:1fr; } }
@media(max-width:768px)  { .sp-kpi { grid-template-columns:repeat(2,1fr); } }

.sp-card { background:var(--ds-surface); border:1px solid var(--ds-border); border-radius:12px;
  padding:16px 18px 14px; cursor:pointer; display:flex; flex-direction:column; gap:13px;
  position:relative; overflow:hidden; transition:border-color 0.14s, transform 0.14s, box-shadow 0.14s;
  animation:sp-popIn 0.4s cubic-bezier(.2,.7,.2,1) both; }
.sp-card::before { content:""; position:absolute; left:0; top:0; bottom:0; width:3px; background:var(--ds-border); }
.sp-card.active::before  { background:var(--ds-green); }
.sp-card.testing::before { background:#d29922; }
.sp-card.retired::before { background:var(--ds-text-muted); opacity:0.4; }
.sp-card.retired { opacity:0.82; }
.sp-card:hover { transform:translateY(-2px); border-color:var(--ds-border); box-shadow:0 10px 32px rgba(0,0,0,0.36); }
.sp-card.active:hover { border-color:rgba(29,158,117,0.35); }

.sp-card-hd { display:flex; align-items:center; gap:9px; }
.sp-card-hdl { display:flex; align-items:center; gap:9px; min-width:0; flex:1; }
.sp-ico { display:inline-flex; flex:none; width:26px; height:26px; border-radius:7px;
  align-items:center; justify-content:center; background:var(--ds-surface-2); border:1px solid var(--ds-border); color:var(--ds-green); }
.sp-name { font-size:15px; font-weight:600; letter-spacing:-0.01em; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.sp-star { flex:none; width:28px; height:28px; border-radius:7px; border:1px solid var(--ds-border);
  background:var(--ds-surface-2); color:var(--ds-text-muted); display:grid; place-items:center;
  cursor:pointer; transition:all 0.12s; }
.sp-star:hover { color:#d29922; border-color:rgba(210,153,34,0.4); }
.sp-star.on { color:#d29922; border-color:rgba(210,153,34,0.4); background:rgba(210,153,34,0.1); }
.sp-star.on svg { fill:#d29922; }

.sp-thesis { margin:0; font-style:italic; font-size:13px; line-height:1.5;
  color:var(--ds-text-sec); display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical;
  overflow:hidden; min-height:38px; }

.sp-spark { position:relative; display:flex; align-items:center; }
.sp-spark-net { position:absolute; right:0; top:0; font-family:var(--ds-mono); font-size:12.5px;
  font-weight:600; background:rgba(17,17,17,0.8); padding:1px 5px; border-radius:4px; }

.sp-stats { display:grid; grid-template-columns:repeat(4,1fr); gap:1px;
  background:var(--ds-border); border:1px solid var(--ds-border); border-radius:9px; overflow:hidden; }
.sp-stat { background:var(--ds-surface-2); padding:9px 11px; display:flex; flex-direction:column; gap:4px; }
.sp-stat-l { font-family:var(--ds-mono); font-size:9px; font-weight:600; color:var(--ds-text-sec);
  text-transform:uppercase; letter-spacing:0.06em; }
.sp-stat-v { font-family:var(--ds-mono); font-size:14px; font-weight:600; font-variant-numeric:tabular-nums;
  color:var(--ds-text); line-height:1; }
.sp-stat-v em { font-style:normal; font-size:10px; color:var(--ds-text-sec); margin-left:1px; }
.sp-wr { height:4px; border-radius:999px; background:rgba(224,84,84,0.35); overflow:hidden; margin-top:2px; }
.sp-wr-fill { height:100%; background:var(--ds-green); border-radius:999px; }

.sp-card-ft { display:flex; align-items:center; justify-content:space-between; gap:10px; padding-top:2px; }
.sp-pills { display:flex; gap:6px; flex-wrap:wrap; }
.sp-pill { font-family:var(--ds-mono); font-size:10px; font-weight:500; color:var(--ds-text-sec);
  background:var(--ds-surface-2); border:1px solid var(--ds-border); border-radius:5px; padding:3px 8px; }
.sp-open { display:inline-flex; align-items:center; gap:5px; font-size:11.5px; font-weight:600;
  color:var(--ds-text-sec); font-family:var(--ds-mono); transition:color 0.12s, gap 0.12s; }
.sp-card:hover .sp-open { color:var(--ds-green); gap:7px; }

/* ── Empty state ── */
.sp-empty { padding:56px 20px; text-align:center; color:var(--ds-text-sec);
  border:1px dashed var(--ds-border); border-radius:10px; }
.sp-empty p { margin:0 0 14px; font-size:13px; }

/* ── Detail modal ── */
.sp-shade { position:fixed; inset:0; z-index:200; padding:40px 20px;
  background:rgba(0,0,0,0.65); backdrop-filter:blur(4px);
  display:flex; align-items:flex-start; justify-content:center; overflow-y:auto;
  animation:sp-fadeIn 0.18s ease-out; }
.sp-modal { width:100%; max-width:680px; background:var(--ds-surface); border:1px solid var(--ds-border);
  border-radius:14px; overflow:hidden; box-shadow:0 30px 80px rgba(0,0,0,0.6);
  animation:sp-popIn 0.26s cubic-bezier(.2,.7,.2,1); }
.sp-mhd { display:flex; align-items:center; gap:10px; padding:16px 20px; border-bottom:1px solid var(--ds-border); }
.sp-mhdl { display:flex; align-items:center; gap:10px; flex:1; min-width:0; }
.sp-mname { font-size:17px; font-weight:600; letter-spacing:-0.01em; }
.sp-mx { flex:none; width:30px; height:30px; border-radius:6px; border:1px solid var(--ds-border);
  background:var(--ds-surface-2); color:var(--ds-text-sec); display:grid; place-items:center; cursor:pointer; }
.sp-mx:hover { color:var(--ds-text); border-color:var(--ds-border); }
.sp-mbody { padding:18px 20px; display:flex; flex-direction:column; gap:20px; }
.sp-mthesis { margin:0; font-style:italic; font-size:14.5px; line-height:1.55; color:var(--ds-text); }

.sp-m6 { display:grid; grid-template-columns:repeat(6,1fr); gap:1px;
  background:var(--ds-border); border:1px solid var(--ds-border); border-radius:8px; overflow:hidden; }
.sp-mstat { background:var(--ds-surface-2); padding:11px 13px; display:flex; flex-direction:column; gap:3px; }
.sp-mstat-l { font-family:var(--ds-mono); font-size:9.5px; font-weight:600; color:var(--ds-text-sec); text-transform:uppercase; letter-spacing:0.08em; }
.sp-mstat-v { font-family:var(--ds-mono); font-size:15px; font-weight:600; font-variant-numeric:tabular-nums; }
.sp-mstat-v.good { color:var(--ds-green); }
.sp-mstat-v.bad  { color:var(--ds-red,#e05454); }

.sp-msect { display:flex; flex-direction:column; gap:10px; }
.sp-mh { margin:0; font-size:10.5px; font-weight:600; color:var(--ds-text-sec); text-transform:uppercase;
  letter-spacing:0.1em; font-family:var(--ds-mono); display:flex; align-items:center; gap:8px; }
.sp-mh em { font-style:normal; color:var(--ds-green); font-size:11px; }

.sp-mcurve { background:var(--ds-surface-2); border:1px solid var(--ds-border); border-radius:9px; padding:10px 12px; }
.sp-m2col { display:grid; grid-template-columns:1fr 1fr; gap:18px; }
@media(max-width:600px) { .sp-m2col { grid-template-columns:1fr; } .sp-m6 { grid-template-columns:repeat(3,1fr); } }

.sp-mrules { display:flex; flex-direction:column; gap:2px; }
.sp-mrule { display:flex; align-items:flex-start; gap:10px; padding:8px 0;
  font-size:12.5px; line-height:1.4; color:var(--ds-text); }
.sp-mrule+.sp-mrule { border-top:1px solid var(--ds-border); }
.sp-mrule-box { flex:none; width:19px; height:19px; border-radius:5px; border:1px solid;
  margin-top:1px; display:grid; place-items:center; }
.sp-mrule.entry .sp-mrule-box { background:rgba(29,158,117,0.1); border-color:rgba(29,158,117,0.4); color:var(--ds-green); }
.sp-mrule.exit  .sp-mrule-box { background:var(--ds-surface-2); border-color:var(--ds-border); color:#5aabdd; }

.sp-mlevels { display:grid; grid-template-columns:repeat(3,1fr); gap:8px; }
.sp-mlvl { background:var(--ds-surface-2); border:1px solid var(--ds-border); border-radius:7px; padding:9px 11px; display:flex; flex-direction:column; gap:4px; }
.sp-mlvl-k { font-family:var(--ds-mono); font-size:9.5px; font-weight:600; text-transform:uppercase; letter-spacing:0.06em; color:var(--ds-text-sec); }
.sp-mlvl-v { font-family:var(--ds-mono); font-size:13px; font-weight:600; font-variant-numeric:tabular-nums; color:var(--ds-text); }

.sp-mtags { display:flex; flex-wrap:wrap; gap:7px; }
.sp-mtag { font-family:var(--ds-mono); font-size:10px; font-weight:500; padding:3px 10px; border-radius:4px;
  border:1px solid var(--ds-border); color:var(--ds-text-sec); background:var(--ds-surface-2); }
.sp-mtag.good { color:var(--ds-green); border-color:rgba(29,158,117,0.35); background:rgba(29,158,117,0.08); }
.sp-mavoid { margin:4px 0 0; font-size:12.5px; line-height:1.55; color:var(--ds-text-sec); }
.sp-mavoid strong { color:#dd8a5a; font-weight:600; }

.sp-mtrades { display:flex; flex-direction:column; border:1px solid var(--ds-border); border-radius:9px; overflow:hidden; }
.sp-mtrade { display:flex; align-items:center; gap:12px; padding:10px 13px;
  background:var(--ds-surface-2); font-family:var(--ds-mono); font-size:11.5px; transition:background 0.12s; }
.sp-mtrade+.sp-mtrade { border-top:1px solid var(--ds-border); }
.sp-mtrade:hover { background:var(--ds-surface); }
.sp-mt-dir { font-weight:700; }
.sp-mt-dir.long  { color:#5aabdd; }
.sp-mt-dir.short { color:#dd8a5a; }
.sp-mt-ins  { font-weight:600; color:var(--ds-text); min-width:80px; }
.sp-mt-date { color:var(--ds-text-sec); }
.sp-mt-r    { margin-left:auto; font-weight:600; }
.sp-mt-r.good { color:#5DCAA5; } .sp-mt-r.bad { color:var(--ds-red,#e05454); }
.sp-mt-pnl  { font-weight:600; min-width:74px; text-align:right; }
.sp-mt-pnl.good { color:var(--ds-green); } .sp-mt-pnl.bad { color:var(--ds-red,#e05454); }

.sp-mft { display:flex; align-items:center; gap:8px; flex-wrap:wrap; padding:14px 20px;
  border-top:1px solid var(--ds-border); background:var(--ds-surface-2); }
.sp-mbtn { display:inline-flex; align-items:center; gap:7px; border:1px solid var(--ds-border);
  background:var(--ds-surface); color:var(--ds-text); border-radius:7px; padding:7px 12px;
  font-size:12px; font-weight:500; cursor:pointer; transition:all 0.12s; font-family:inherit; }
.sp-mbtn:hover { background:var(--ds-surface-2); }
.sp-mbtn.on { color:#d29922; border-color:rgba(210,153,34,0.4); background:rgba(210,153,34,0.1); }
.sp-mbtn.on svg { fill:#d29922; }
.sp-mbtn-primary { background:var(--ds-green); border-color:var(--ds-green); color:#fff; }
.sp-mbtn-primary:hover { filter:brightness(1.1); }
.sp-spacer { flex:1; }

/* ── Edit modal ── */
.sp-editmodal { width:100%; max-width:580px; background:var(--ds-surface); border:1px solid var(--ds-border);
  border-radius:14px; overflow:hidden; box-shadow:0 30px 80px rgba(0,0,0,0.6);
  animation:sp-popIn 0.26s cubic-bezier(.2,.7,.2,1); }
.sp-em-hd { display:flex; align-items:center; justify-content:space-between; padding:18px 20px 16px;
  border-bottom:1px solid var(--ds-border); }
.sp-em-title { font-size:16px; font-weight:700; letter-spacing:-0.015em; }
.sp-em-body { padding:0; max-height:74vh; overflow-y:auto; }
.sp-em-body::-webkit-scrollbar { width:4px; }
.sp-em-body::-webkit-scrollbar-track { background:transparent; }
.sp-em-body::-webkit-scrollbar-thumb { background:var(--ds-border); border-radius:2px; }
.sp-em-section { padding:18px 20px; display:flex; flex-direction:column; gap:14px; }
.sp-em-section + .sp-em-section { border-top:1px solid var(--ds-border); }
.sp-em-section-label { font-size:10px; font-weight:700; color:var(--ds-text-muted); text-transform:uppercase;
  letter-spacing:0.14em; font-family:var(--ds-mono); margin-bottom:2px; }

.sp-fld { display:flex; flex-direction:column; gap:6px; }
.sp-fld-l { font-size:11px; font-weight:600; color:var(--ds-text-sec); text-transform:uppercase; letter-spacing:0.06em; }
.sp-inp { width:100%; background:var(--ds-surface-2); border:1px solid var(--ds-border-strong);
  border-radius:8px; padding:9px 12px; font-size:13.5px; color:var(--ds-text); outline:none;
  transition:border-color 0.15s, box-shadow 0.15s; box-sizing:border-box; font-family:inherit; }
.sp-inp:focus { border-color:var(--ds-green); box-shadow:0 0 0 3px rgba(29,158,117,0.1); }
.sp-inp.error { border-color:var(--ds-red,#e05454); box-shadow:0 0 0 3px rgba(224,84,84,0.1); }
.sp-inp::placeholder { color:var(--ds-text-muted); }
.sp-ta { resize:vertical; min-height:88px; line-height:1.6; }
.sp-statusrow { display:grid; grid-template-columns:repeat(3,1fr); gap:8px; }
.sp-statusbtn { padding:9px 8px; border-radius:8px; border:1px solid var(--ds-border);
  background:var(--ds-surface-2); color:var(--ds-text-muted); font-size:13px; font-weight:600;
  cursor:pointer; transition:all 0.14s; font-family:inherit; position:relative; }
.sp-statusbtn:hover { color:var(--ds-text); border-color:var(--ds-border-strong); }
.sp-statusbtn.active  { border-color:rgba(29,158,117,0.6); background:rgba(29,158,117,0.1); color:var(--ds-green); box-shadow:0 0 0 1px rgba(29,158,117,0.25); }
.sp-statusbtn.testing { border-color:rgba(210,153,34,0.6); background:rgba(210,153,34,0.1); color:#d29922; box-shadow:0 0 0 1px rgba(210,153,34,0.25); }
.sp-statusbtn.retired { border-color:var(--ds-border-strong); background:var(--ds-surface); color:var(--ds-text-sec); }
.sp-tarow { display:flex; gap:8px; }
.sp-ta-add { padding:9px 14px; background:var(--ds-green); border:none;
  border-radius:8px; color:#fff; font-size:13px; font-weight:600; cursor:pointer; white-space:nowrap; font-family:inherit; transition:filter 0.12s; }
.sp-ta-add:hover { filter:brightness(1.1); }
.sp-list-item { display:flex; align-items:center; gap:10px; padding:8px 12px;
  background:var(--ds-surface-2); border:1px solid var(--ds-border); border-radius:8px; font-size:13px; }
.sp-list-dot { width:6px; height:6px; border-radius:50%; background:var(--ds-green); flex:none; }
.sp-list-dot.exit { background:#5aabdd; }
.sp-list-rm { margin-left:auto; width:22px; height:22px; border:none; background:transparent;
  color:var(--ds-text-muted); cursor:pointer; border-radius:5px; display:grid; place-items:center;
  font-size:15px; transition:all 0.12s; }
.sp-list-rm:hover { background:rgba(224,84,84,0.1); color:var(--ds-red,#e05454); }
.sp-err-msg { font-size:12px; color:var(--ds-red,#e05454); padding:0 20px 14px; }
`
  document.head.appendChild(el)
}

/* ─── utils ─── */
const isLong  = (t) => (t.direction || '').toLowerCase() === 'long'
const pnlOf   = (t) => (isLong(t) ? (t.exit_price - t.entry_price) : (t.entry_price - t.exit_price)) * t.quantity
const rOf     = (t) => {
  const risk = Math.abs(t.entry_price - (t.stop_loss || t.entry_price))
  return risk > 0 ? ((isLong(t) ? (t.exit_price - t.entry_price) : (t.entry_price - t.exit_price)) / risk) : 0
}
const isWin   = (t) => pnlOf(t) >= 0
// API returns strategy field (not setup); match case-insensitively
const tradeSetup = (t) => (t.strategy || t.setup || '').toLowerCase()

const fmtInr = (n) => {
  const sign = n > 0 ? '+' : n < 0 ? '−' : ''
  return sign + '₹' + Math.abs(n).toLocaleString('en-IN', { maximumFractionDigits: 0 })
}
const compactInr = (n) => {
  if (n === 0) return '₹0'
  const sign = n > 0 ? '+' : '−'
  const abs = Math.abs(n)
  if (abs >= 100000) return `${sign}₹${(abs / 100000).toFixed(1)}L`
  if (abs >= 1000)   return `${sign}₹${(abs / 1000).toFixed(abs >= 10000 ? 0 : 1)}k`
  return `${sign}₹${abs}`
}
const fmtDay = (iso) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

function statsFor(name, trades) {
  const ts = trades.filter(t => tradeSetup(t) === name.toLowerCase()).sort((a, b) => new Date(a.date) - new Date(b.date))
  const n = ts.length
  const wins = ts.filter(isWin).length
  const net = ts.reduce((s, t) => s + pnlOf(t), 0)
  const avgR = n ? ts.reduce((s, t) => s + rOf(t), 0) / n : 0
  const expectancy = n ? net / n : 0
  const gp = ts.filter(t => pnlOf(t) > 0).reduce((s, t) => s + pnlOf(t), 0)
  const gl = Math.abs(ts.filter(t => pnlOf(t) < 0).reduce((s, t) => s + pnlOf(t), 0))
  const pf = gl > 0 ? gp / gl : (gp > 0 ? Infinity : 0)
  let cum = 0; const eq = [0]
  ts.forEach(t => { cum += pnlOf(t); eq.push(cum) })
  return { n, wins, losses: n - wins, winRate: n ? Math.round(wins / n * 100) : 0, net, avgR, expectancy, pf, eq, ts }
}

const STATUS_ORDER = { Active: 0, Testing: 1, Retired: 2 }

/* ─── Icons ─── */
const IcTarget  = (p) => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" {...p}><circle cx="8" cy="8" r="6"/><circle cx="8" cy="8" r="2.4"/></svg>
const IcStar    = (p) => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
const IcArrow   = (p) => <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
const IcClose   = (p) => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" {...p}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
const IcEdit    = (p) => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
const IcCheck   = (p) => <svg width="11" height="11" viewBox="0 0 12 12" {...p}><path d="M2 6 L5 9 L10 3" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"/></svg>
const IcPlus    = (p) => <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" {...p}><path d="M8 3v10M3 8h10"/></svg>
const IcSearch  = (p) => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>

/* ─── Sparkline ─── */
function Sparkline({ values, positive, w = 240, h = 44 }) {
  if (!values || values.length < 2) values = [0, 0]
  const min = Math.min(...values, 0)
  const max = Math.max(...values, 0)
  const span = max - min || 1
  const px = (i) => (i / (values.length - 1)) * w
  const py = (v) => h - 4 - ((v - min) / span) * (h - 8)
  const line = values.map((v, i) => `${i === 0 ? 'M' : 'L'}${px(i).toFixed(1)} ${py(v).toFixed(1)}`).join(' ')
  const area = `${line} L${w} ${h} L0 ${h} Z`
  const zeroY = py(0)
  const col = positive ? 'var(--ds-green)' : '#e05454'
  const gid = 'sg' + values.length + Math.abs(Math.round(values[values.length - 1] || 0))
  return (
    <svg style={{ width: '100%', height: h, display: 'block' }} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={col} stopOpacity="0.22"/>
          <stop offset="100%" stopColor={col} stopOpacity="0"/>
        </linearGradient>
      </defs>
      <line x1="0" y1={zeroY} x2={w} y2={zeroY} stroke="var(--ds-border)" strokeWidth="0.6" strokeDasharray="2 3"/>
      <path d={area} fill={`url(#${gid})`}/>
      <path d={line} fill="none" stroke={col} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round"/>
      <circle cx={px(values.length - 1)} cy={py(values[values.length - 1])} r="2.4" fill={col}/>
    </svg>
  )
}

/* ─── Win-rate bar ─── */
function WinBar({ wins, losses }) {
  const total = wins + losses || 1
  return (
    <div className="sp-wr">
      <div className="sp-wr-fill" style={{ width: (wins / total * 100) + '%' }}/>
    </div>
  )
}

/* ─── KPI strip ─── */
function KpiStrip({ rows }) {
  const active = rows.filter(r => r.s.status === 'Active')
  const top = [...rows].sort((a, b) => b.stats.net - a.stats.net)[0]
  const mostTraded = [...rows].sort((a, b) => b.stats.n - a.stats.n)[0]
  const totalNet = rows.reduce((s, r) => s + r.stats.net, 0)
  const totalN   = rows.reduce((s, r) => s + r.stats.n, 0)
  const exp = totalN ? totalNet / totalN : 0
  return (
    <div className="sp-kpi">
      <div className="sp-kpi-cell">
        <span className="sp-kpi-l">Active setups</span>
        <span className="sp-kpi-v">{active.length}<em>/{rows.length}</em></span>
        <span className="sp-kpi-s">{rows.filter(r => r.s.status === 'Testing').length} testing · {rows.filter(r => r.s.status === 'Retired').length} retired</span>
      </div>
      <div className="sp-kpi-cell">
        <span className="sp-kpi-l">Top performer</span>
        <span className="sp-kpi-v" style={{ fontSize: 18, color: top?.stats.net >= 0 ? 'var(--ds-green)' : '#e05454' }}>{top ? compactInr(top.stats.net) : '—'}</span>
        <span className="sp-kpi-s">{top?.s.name || '—'}</span>
      </div>
      <div className="sp-kpi-cell">
        <span className="sp-kpi-l">Most traded</span>
        <span className="sp-kpi-v" style={{ fontSize: 17 }}>{mostTraded?.s.name || '—'}</span>
        <span className="sp-kpi-s">{mostTraded ? `${mostTraded.stats.n} trades · ${mostTraded.stats.winRate}% win` : '—'}</span>
      </div>
      <div className="sp-kpi-cell">
        <span className="sp-kpi-l">Expectancy</span>
        <span className="sp-kpi-v" style={{ color: exp >= 0 ? 'var(--ds-green)' : '#e05454' }}>{fmtInr(Math.round(exp))}</span>
        <span className="sp-kpi-s">avg per trade</span>
      </div>
    </div>
  )
}

/* ─── Strategy card ─── */
function StrategyCard({ s, stats, starred, onOpen, onStar }) {
  const pb = s.playbook || {}
  const pos = stats.net >= 0
  const statusCls = (s.status || 'Active').toLowerCase()
  return (
    <article className={`sp-card ${statusCls}`} onClick={() => onOpen(s.id)}>
      <header className="sp-card-hd">
        <div className="sp-card-hdl">
          <span className="sp-ico"><IcTarget /></span>
          <span className="sp-name">{s.name}</span>
          <span className={`sp-badge ${statusCls}`}>{s.status || 'Active'}</span>
        </div>
        <button className={`sp-star${starred ? ' on' : ''}`} onClick={e => { e.stopPropagation(); onStar(s.id) }}>
          <IcStar />
        </button>
      </header>

      <p className="sp-thesis">{pb.thesis || s.description || <span style={{ color: 'var(--ds-text-muted)', fontStyle: 'italic' }}>No thesis written yet.</span>}</p>

      <div className="sp-spark">
        <Sparkline values={stats.eq} positive={pos} />
        <span className="sp-spark-net" style={{ color: pos ? 'var(--ds-green)' : '#e05454' }}>{fmtInr(stats.net)}</span>
      </div>

      <div className="sp-stats">
        <div className="sp-stat">
          <span className="sp-stat-l">Win rate</span>
          <span className="sp-stat-v">{stats.winRate}<em>%</em></span>
          <WinBar wins={stats.wins} losses={stats.losses} />
        </div>
        <div className="sp-stat">
          <span className="sp-stat-l">Avg R</span>
          <span className="sp-stat-v" style={{ color: stats.avgR >= 0 ? '#5DCAA5' : '#e05454' }}>{stats.avgR >= 0 ? '+' : ''}{stats.avgR.toFixed(2)}</span>
        </div>
        <div className="sp-stat">
          <span className="sp-stat-l">Trades</span>
          <span className="sp-stat-v">{stats.n}</span>
        </div>
        <div className="sp-stat">
          <span className="sp-stat-l">Profit factor</span>
          <span className="sp-stat-v">{stats.pf === Infinity ? '∞' : stats.pf.toFixed(2)}</span>
        </div>
      </div>

      <footer className="sp-card-ft">
        <div className="sp-pills">
          {s.timeframe && <span className="sp-pill">{s.timeframe}</span>}
          {pb.market && <span className="sp-pill">{pb.market}</span>}
        </div>
        <span className="sp-open">Playbook <IcArrow /></span>
      </footer>
    </article>
  )
}

/* ─── Detail modal ─── */
function DetailModal({ entry, trades, onClose, starred, onStar, onEdit }) {
  useEffect(() => {
    if (!entry) return
    const fn = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', fn)
    return () => window.removeEventListener('keydown', fn)
  }, [entry, onClose])
  if (!entry) return null

  const { s, stats } = entry
  const pb = s.playbook || {}
  const pos = stats.net >= 0
  const statusCls = (s.status || 'Active').toLowerCase()

  return (
    <div className="sp-shade" onClick={onClose}>
      <div className="sp-modal" onClick={e => e.stopPropagation()}>
        <header className="sp-mhd">
          <div className="sp-mhdl">
            <span className="sp-ico" style={{ width: 30, height: 30 }}><IcTarget /></span>
            <span className="sp-mname">{s.name}</span>
            <span className={`sp-badge ${statusCls}`}>{s.status || 'Active'}</span>
          </div>
          <button className="sp-mx" onClick={onClose}><IcClose /></button>
        </header>

        <div className="sp-mbody">
          {pb.thesis || s.description ? (
            <p className="sp-mthesis">{pb.thesis || s.description}</p>
          ) : null}

          <div className="sp-m6">
            {[
              { l: 'Net P&L',       v: compactInr(stats.net),              cls: pos ? 'good' : 'bad' },
              { l: 'Win rate',      v: stats.winRate + '%',                 cls: '' },
              { l: 'Trades',        v: stats.n,                             cls: '' },
              { l: 'Avg R',         v: (stats.avgR >= 0 ? '+' : '') + stats.avgR.toFixed(2), cls: stats.avgR >= 0 ? 'good' : 'bad' },
              { l: 'Expectancy',    v: compactInr(Math.round(stats.expectancy)), cls: stats.expectancy >= 0 ? 'good' : 'bad' },
              { l: 'Profit factor', v: stats.pf === Infinity ? '∞' : stats.pf.toFixed(2), cls: '' },
            ].map(m => (
              <div className="sp-mstat" key={m.l}>
                <span className="sp-mstat-l">{m.l}</span>
                <span className={`sp-mstat-v ${m.cls}`}>{m.v}</span>
              </div>
            ))}
          </div>

          <section className="sp-msect">
            <h3 className="sp-mh">Equity curve <em>{stats.n} trades</em></h3>
            <div className="sp-mcurve"><Sparkline values={stats.eq} positive={pos} w={560} h={96} /></div>
          </section>

          {(pb.entry?.length > 0 || pb.exit?.length > 0) && (
            <div className="sp-m2col">
              {pb.entry?.length > 0 && (
                <section className="sp-msect">
                  <h3 className="sp-mh">Entry criteria</h3>
                  <div className="sp-mrules">
                    {pb.entry.map((c, i) => (
                      <div key={i} className="sp-mrule entry">
                        <span className="sp-mrule-box"><IcCheck /></span>
                        <span>{c}</span>
                      </div>
                    ))}
                  </div>
                </section>
              )}
              {pb.exit?.length > 0 && (
                <section className="sp-msect">
                  <h3 className="sp-mh">Exit &amp; management</h3>
                  <div className="sp-mrules">
                    {pb.exit.map((c, i) => (
                      <div key={i} className="sp-mrule exit">
                        <span className="sp-mrule-box"><IcArrow width="10" height="10"/></span>
                        <span>{c}</span>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {pb.risk && (
            <section className="sp-msect">
              <h3 className="sp-mh">Risk parameters</h3>
              <div className="sp-mlevels">
                <div className="sp-mlvl"><span className="sp-mlvl-k">Risk / trade</span><span className="sp-mlvl-v">{pb.risk.perTrade || '—'}</span></div>
                <div className="sp-mlvl"><span className="sp-mlvl-k">Min R:R</span><span className="sp-mlvl-v">{pb.risk.minRR || '—'}</span></div>
                <div className="sp-mlvl"><span className="sp-mlvl-k">Hold</span><span className="sp-mlvl-v">{pb.risk.hold || '—'}</span></div>
              </div>
            </section>
          )}

          {pb.conditions?.length > 0 && (
            <section className="sp-msect">
              <h3 className="sp-mh">Best conditions</h3>
              <div className="sp-mtags">
                {pb.conditions.map(c => <span key={c} className="sp-mtag good">{c}</span>)}
              </div>
              {pb.avoid && <p className="sp-mavoid"><strong>Avoid:</strong> {pb.avoid}</p>}
            </section>
          )}

          {stats.ts.length > 0 && (
            <section className="sp-msect">
              <h3 className="sp-mh">Trades using this setup <em>{stats.ts.length}</em></h3>
              <div className="sp-mtrades">
                {stats.ts.slice().reverse().slice(0, 8).map(t => {
                  const p = pnlOf(t), win = isWin(t)
                  return (
                    <div key={t.id} className="sp-mtrade">
                      <span className={`sp-mt-dir ${t.direction?.toLowerCase()}`}>{isLong(t) ? '↑' : '↓'}</span>
                      <span className="sp-mt-ins">{t.instrument}</span>
                      <span className="sp-mt-date">{fmtDay(t.date)}</span>
                      <span className={`sp-mt-r ${rOf(t) >= 0 ? 'good' : 'bad'}`}>{rOf(t) >= 0 ? '+' : ''}{rOf(t).toFixed(2)}R</span>
                      <span className={`sp-mt-pnl ${win ? 'good' : 'bad'}`}>{fmtInr(p)}</span>
                    </div>
                  )
                })}
              </div>
            </section>
          )}
        </div>

        <footer className="sp-mft">
          <button className="sp-mbtn" onClick={() => onEdit(s)}><IcEdit /> Edit playbook</button>
          <button className={`sp-mbtn${starred ? ' on' : ''}`} onClick={() => onStar(s.id)}>
            <IcStar /> {starred ? 'Favorited' : 'Favorite'}
          </button>
          <span className="sp-spacer" />
          <button className="sp-mbtn sp-mbtn-primary" onClick={() => onClose()}>Done</button>
        </footer>
      </div>
    </div>
  )
}

/* ─── Edit / New modal ─── */
function EditModal({ strategy, onClose, onSaved }) {
  const isEdit = !!strategy?.id
  const pb = strategy?.playbook || {}
  const [form, setForm] = useState({
    name: strategy?.name || '',
    description: strategy?.description || '',
    timeframe: strategy?.timeframe || '',
    market_type: strategy?.market_type || 'stocks',
    status: strategy?.status || 'Active',
    playbook: {
      thesis: pb.thesis || '',
      market: pb.market || '',
      entry: pb.entry || [],
      exit: pb.exit || [],
      risk: pb.risk || { perTrade: '1.0% equity', minRR: '1.5R', hold: 'Intraday' },
      conditions: pb.conditions || [],
      avoid: pb.avoid || '',
    },
  })
  const [saving,    setSaving]    = useState(false)
  const [saveErr,   setSaveErr]   = useState('')
  const [nameErr,   setNameErr]   = useState(false)
  const [newEntry,  setNewEntry]  = useState('')
  const [newExit,   setNewExit]   = useState('')
  const [newCond,   setNewCond]   = useState('')

  const set    = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const setPb  = (k, v) => setForm(f => ({ ...f, playbook: { ...f.playbook, [k]: v } }))
  const setRisk = (k, v) => setForm(f => ({ ...f, playbook: { ...f.playbook, risk: { ...f.playbook.risk, [k]: v } } }))

  const addItem    = (key, val, setVal) => { if (!val.trim()) return; setPb(key, [...(form.playbook[key] || []), val.trim()]); setVal('') }
  const removeItem = (key, i) => setPb(key, form.playbook[key].filter((_, idx) => idx !== i))

  const save = async () => {
    if (!form.name.trim()) { setNameErr(true); return }
    setSaving(true); setSaveErr('')
    try {
      isEdit
        ? await api.put(`/strategies/${strategy.id}`, form)
        : await api.post('/strategies', form)
      onSaved()
      onClose()
    } catch (e) {
      setSaveErr(e?.response?.data?.detail || 'Something went wrong — please try again.')
    } finally { setSaving(false) }
  }

  // Close on Escape
  useEffect(() => {
    const fn = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', fn)
    return () => window.removeEventListener('keydown', fn)
  }, [onClose])

  return (
    <div className="sp-shade" onClick={onClose}>
      <div className="sp-editmodal" onClick={e => e.stopPropagation()}>

        {/* Header */}
        <header className="sp-em-hd">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="sp-ico" style={{ width: 30, height: 30 }}><IcTarget /></span>
            <span className="sp-em-title">{isEdit ? `Edit: ${strategy.name}` : 'New Strategy'}</span>
          </div>
          <button className="sp-mx" onClick={onClose}><IcClose /></button>
        </header>

        <div className="sp-em-body">

          {/* ── Section 1: Basics ── */}
          <div className="sp-em-section">
            <div className="sp-em-section-label">Basics</div>

            <div className="sp-fld">
              <span className="sp-fld-l">Strategy name *</span>
              <input className={`sp-inp${nameErr ? ' error' : ''}`}
                value={form.name}
                onChange={e => { set('name', e.target.value); setNameErr(false) }}
                placeholder="e.g. EMA Pullback, Opening Drive…" />
              {nameErr && <span style={{ fontSize: 11.5, color: 'var(--ds-red,#e05454)' }}>Name is required</span>}
            </div>

            <div className="sp-fld">
              <span className="sp-fld-l">Status</span>
              <div className="sp-statusrow">
                {['Active', 'Testing', 'Retired'].map(s => (
                  <button key={s}
                    className={`sp-statusbtn${form.status === s ? ' ' + s.toLowerCase() : ''}`}
                    onClick={() => set('status', s)}>
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="sp-fld">
                <span className="sp-fld-l">Timeframe</span>
                <input className="sp-inp" value={form.timeframe} onChange={e => set('timeframe', e.target.value)} placeholder="5m · 15m" />
              </div>
              <div className="sp-fld">
                <span className="sp-fld-l">Market condition</span>
                <input className="sp-inp" value={form.playbook.market} onChange={e => setPb('market', e.target.value)} placeholder="Trend day" />
              </div>
            </div>
          </div>

          {/* ── Section 2: Playbook ── */}
          <div className="sp-em-section">
            <div className="sp-em-section-label">Playbook</div>

            <div className="sp-fld">
              <span className="sp-fld-l">Thesis</span>
              <textarea className="sp-inp sp-ta" value={form.playbook.thesis}
                onChange={e => setPb('thesis', e.target.value)}
                placeholder="What is the core idea? When does this setup work best?" />
            </div>

            <div className="sp-fld">
              <span className="sp-fld-l">Entry criteria</span>
              {form.playbook.entry.map((c, i) => (
                <div key={i} className="sp-list-item">
                  <span className="sp-list-dot" />
                  <span style={{ flex: 1, fontSize: 13 }}>{c}</span>
                  <button className="sp-list-rm" onClick={() => removeItem('entry', i)}>×</button>
                </div>
              ))}
              <div className="sp-tarow">
                <input className="sp-inp" style={{ flex: 1 }} value={newEntry}
                  onChange={e => setNewEntry(e.target.value)}
                  placeholder="Add entry rule…"
                  onKeyDown={e => e.key === 'Enter' && addItem('entry', newEntry, setNewEntry)} />
                <button className="sp-ta-add" onClick={() => addItem('entry', newEntry, setNewEntry)}>+ Add</button>
              </div>
            </div>

            <div className="sp-fld">
              <span className="sp-fld-l">Exit &amp; management</span>
              {form.playbook.exit.map((c, i) => (
                <div key={i} className="sp-list-item">
                  <span className="sp-list-dot exit" />
                  <span style={{ flex: 1, fontSize: 13 }}>{c}</span>
                  <button className="sp-list-rm" onClick={() => removeItem('exit', i)}>×</button>
                </div>
              ))}
              <div className="sp-tarow">
                <input className="sp-inp" style={{ flex: 1 }} value={newExit}
                  onChange={e => setNewExit(e.target.value)}
                  placeholder="Add exit rule…"
                  onKeyDown={e => e.key === 'Enter' && addItem('exit', newExit, setNewExit)} />
                <button className="sp-ta-add" onClick={() => addItem('exit', newExit, setNewExit)}>+ Add</button>
              </div>
            </div>
          </div>

          {/* ── Section 3: Risk & Conditions ── */}
          <div className="sp-em-section">
            <div className="sp-em-section-label">Risk &amp; conditions</div>

            <div className="sp-fld">
              <span className="sp-fld-l">Risk parameters</span>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                {[['perTrade','Risk / trade','1.0% equity'],['minRR','Min R:R','1.5R'],['hold','Hold','Intraday']].map(([k, l, ph]) => (
                  <div key={k} className="sp-fld">
                    <span className="sp-fld-l" style={{ fontSize: 10 }}>{l}</span>
                    <input className="sp-inp" value={form.playbook.risk[k]} onChange={e => setRisk(k, e.target.value)} placeholder={ph} />
                  </div>
                ))}
              </div>
            </div>

            <div className="sp-fld">
              <span className="sp-fld-l">Best conditions</span>
              {form.playbook.conditions.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {form.playbook.conditions.map((c, i) => (
                    <span key={i} className="sp-mtag" style={{ cursor: 'pointer', userSelect: 'none' }}
                      onClick={() => removeItem('conditions', i)}>{c} ×</span>
                  ))}
                </div>
              )}
              <div className="sp-tarow">
                <input className="sp-inp" style={{ flex: 1 }} value={newCond}
                  onChange={e => setNewCond(e.target.value)}
                  placeholder="e.g. Trend day, High volume…"
                  onKeyDown={e => e.key === 'Enter' && addItem('conditions', newCond, setNewCond)} />
                <button className="sp-ta-add" onClick={() => addItem('conditions', newCond, setNewCond)}>+ Add</button>
              </div>
            </div>

            <div className="sp-fld">
              <span className="sp-fld-l">Avoid when</span>
              <input className="sp-inp" value={form.playbook.avoid}
                onChange={e => setPb('avoid', e.target.value)}
                placeholder="When NOT to trade this setup…" />
            </div>
          </div>
        </div>

        {/* Error message */}
        {saveErr && <div className="sp-err-msg">{saveErr}</div>}

        {/* Footer */}
        <footer className="sp-mft">
          <button className="sp-mbtn" onClick={onClose}>Cancel</button>
          <span className="sp-spacer" />
          <button className="sp-mbtn sp-mbtn-primary" onClick={save} disabled={saving || !form.name.trim()}>
            {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create strategy'}
          </button>
        </footer>
      </div>
    </div>
  )
}

/* ─── Main page ─── */
export default function StrategiesPage() {
  useEffect(() => { injectCss() }, [])
  const { activeJournal } = useJournal()

  const [strategies, setStrategies] = useState([])
  const [trades,     setTrades]     = useState([])
  const [loading,    setLoading]    = useState(true)
  const [status,     setStatus]     = useState('All')
  const [sort,       setSort]       = useState('net')
  const [search,     setSearch]     = useState('')
  const [activeId,   setActiveId]   = useState(null)
  const [editTarget, setEditTarget] = useState(null)  // null | {} (new) | strategy obj (edit)
  const [starred,    setStarred]    = useState(new Set())

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [sr, tr] = await Promise.all([
        api.get('/strategies'),
        api.get(`/trades${activeJournal ? `?journal_id=${activeJournal.id}&limit=1000` : '?limit=1000'}`),
      ])
      setStrategies(sr.data)
      setTrades(tr.data)
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }, [activeJournal?.id])

  useEffect(() => { load() }, [load])

  const rows = useMemo(() =>
    strategies.map(s => ({ s, stats: statsFor(s.name, trades) }))
  , [strategies, trades])

  const counts = useMemo(() => {
    const c = {}
    rows.forEach(r => { c[r.s.status || 'Active'] = (c[r.s.status || 'Active'] || 0) + 1 })
    return c
  }, [rows])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    let list = rows.filter(r => {
      if (status !== 'All' && (r.s.status || 'Active') !== status) return false
      if (q) {
        const hay = [r.s.name, r.s.description, r.s.playbook?.thesis, r.s.playbook?.market].filter(Boolean).join(' ').toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
    list.sort((a, b) => {
      const sd = STATUS_ORDER[a.s.status || 'Active'] - STATUS_ORDER[b.s.status || 'Active']
      const val = (r) => sort === 'net' ? r.stats.net : sort === 'winRate' ? r.stats.winRate : sort === 'n' ? r.stats.n : r.stats.avgR
      if (sd !== 0 && status === 'All') return sd
      return val(b) - val(a)
    })
    return list
  }, [rows, status, sort, search])

  const toggleStar = (id) => setStarred(prev => {
    const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n
  })

  const activeEntry = activeId ? rows.find(r => r.s.id === activeId) : null

  return (
    <div style={{ padding: '24px 28px 64px', maxWidth: 1320, width: '100%' }}>

      {/* Topbar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, marginBottom: 22, flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: 'var(--ds-text)', letterSpacing: '-0.02em' }}>Strategies</h1>
          <div style={{ fontSize: 12, color: 'var(--ds-text-sec)', fontFamily: 'var(--ds-mono)', marginTop: 3 }}>
            {strategies.length} setups · performance across {trades.length} trades
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--ds-surface)', border: '1px solid var(--ds-border)', borderRadius: 7, padding: '7px 11px' }}>
            <IcSearch style={{ color: 'var(--ds-text-sec)' }} />
            <input type="text" placeholder="Search setups…" value={search} onChange={e => setSearch(e.target.value)}
              style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: 12.5, color: 'var(--ds-text)', width: 180 }} />
          </div>
          <button onClick={() => setEditTarget({})}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 7, background: 'var(--ds-green)', color: '#fff', border: 'none', borderRadius: 7, padding: '8px 13px', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
            <IcPlus /> New strategy
          </button>
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 200, color: 'var(--ds-text-muted)', fontSize: 13 }}>Loading…</div>
      ) : (
        <>
          {rows.length > 0 && <KpiStrip rows={rows} />}

          {/* Filter bar */}
          <div className="sp-fbar">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="sp-fl">Status</span>
              <div className="sp-seg">
                {['All','Active','Testing','Retired'].map(v => (
                  <button key={v} className={`sp-chip${v === status ? ' on' : ''}`} onClick={() => setStatus(v)}>
                    {v}{v !== 'All' && <span className="sp-chip-n"> {counts[v] || 0}</span>}
                  </button>
                ))}
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="sp-fl">Sort</span>
              <div className="sp-seg">
                {[['net','P&L'],['winRate','Win %'],['n','Volume'],['avgR','Avg R']].map(([k, lbl]) => (
                  <button key={k} className={`sp-chip${k === sort ? ' on' : ''}`} onClick={() => setSort(k)}>{lbl}</button>
                ))}
              </div>
            </div>
            <span className="sp-fcount">{filtered.length} setup{filtered.length !== 1 ? 's' : ''}</span>
          </div>

          {filtered.length === 0 ? (
            <div className="sp-empty">
              <p>{strategies.length === 0 ? 'No strategies yet. Add your first trading setup.' : 'No strategies match your filters.'}</p>
              {strategies.length === 0
                ? <button className="sp-mbtn" onClick={() => setEditTarget({})}><IcPlus /> New strategy</button>
                : <button className="sp-mbtn" onClick={() => { setStatus('All'); setSearch('') }}>Clear filters</button>
              }
            </div>
          ) : (
            <div className="sp-grid">
              {filtered.map(({ s, stats }) => (
                <StrategyCard key={s.id} s={s} stats={stats}
                  starred={starred.has(s.id)}
                  onOpen={setActiveId} onStar={toggleStar} />
              ))}
            </div>
          )}
        </>
      )}

      {/* Detail modal */}
      {activeEntry && (
        <DetailModal entry={activeEntry} trades={trades}
          onClose={() => setActiveId(null)}
          starred={starred.has(activeEntry.s.id)}
          onStar={toggleStar}
          onEdit={(s) => { setActiveId(null); setEditTarget(s) }}
        />
      )}

      {/* Edit / new modal */}
      {editTarget !== null && (
        <EditModal
          strategy={editTarget?.id ? editTarget : null}
          onClose={() => setEditTarget(null)}
          onSaved={load}
        />
      )}
    </div>
  )
}
