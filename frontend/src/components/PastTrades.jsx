import { useState, useEffect, useMemo, useRef, useCallback } from 'react'

/* Responsive card width — 540 on desktop, viewport-fit on mobile */
function useCardWidth() {
  const [w, setW] = useState(() => Math.min(540, window.innerWidth - 32))
  useEffect(() => {
    const fn = () => setW(Math.min(540, window.innerWidth - 32))
    window.addEventListener('resize', fn)
    return () => window.removeEventListener('resize', fn)
  }, [])
  return w
}
import api from '../api.js'
import { useJournal } from '../context/JournalContext.jsx'
import { useSidebar } from '../context/SidebarContext.jsx'
import TradeLogger from './TradeLogger.jsx'

/* ─── css injected once ─── */
const STYLE = `
@keyframes gn-slideIn { from { transform: translateX(100%); } to { transform: translateX(0); } }
@keyframes gn-fadeIn  { from { opacity: 0; } to { opacity: 1; } }
@keyframes gn-barIn   { from { opacity:0; transform:translateY(-4px);} to {opacity:1;transform:translateY(0);} }
.gn-panel-overlay { position:fixed;inset:0;background:rgba(0,0,0,0.45);z-index:50;animation:gn-fadeIn 0.2s ease-out; }
.gn-panel { position:fixed;top:0;right:0;bottom:0;width:480px;z-index:51;
  background:var(--ds-surface);border-left:1px solid var(--ds-border);
  box-shadow:-24px 0 60px rgba(0,0,0,0.5);display:flex;flex-direction:column;overflow:hidden;
  animation:gn-slideIn 0.3s cubic-bezier(.2,.7,.2,1); }
.gn-tbl-wrap { background:var(--ds-surface);border:1px solid var(--ds-border);border-radius:8px;overflow:hidden; }
.pt-tbl-mobile { display:none; }
table.gn-trades { width:100%;border-collapse:separate;border-spacing:0;font-variant-numeric:tabular-nums; }
table.gn-trades thead th {
  position:sticky;top:0;z-index:2;background:var(--ds-surface);
  font-size:10.5px;font-weight:600;color:var(--ds-text-sec);
  text-transform:uppercase;letter-spacing:0.08em;text-align:left;
  padding:11px 14px;border-bottom:1px solid var(--ds-border);white-space:nowrap;user-select:none; }
table.gn-trades thead th.sortable { cursor:pointer; }
table.gn-trades thead th.sortable:hover { color:var(--ds-text); }
table.gn-trades thead th .sort-i { display:inline-block;margin-left:4px;opacity:0.4;font-size:9px;vertical-align:1px; }
table.gn-trades thead th.sorted .sort-i { opacity:1;color:var(--ds-green); }
table.gn-trades thead th.r { text-align:right; }
table.gn-trades tbody td { padding:11px 14px;font-size:13px;border-bottom:1px solid var(--ds-border);color:var(--ds-text);white-space:nowrap; }
table.gn-trades tbody td.r { text-align:right; }
table.gn-trades tbody tr.gn-row { transition:background 0.1s;cursor:pointer; }
table.gn-trades tbody tr.gn-row:hover { background:var(--ds-surface-2); }
table.gn-trades tbody tr.gn-row.sel { background:rgba(29,158,117,0.06); }
table.gn-trades tbody tr.gn-row.sel td:first-child { box-shadow:inset 2px 0 0 var(--ds-green); }
table.gn-trades tbody tr:last-child td { border-bottom:none; }
.gn-row-chev { color:var(--ds-border);transition:color 0.12s,transform 0.12s; }
tr.gn-row:hover .gn-row-chev { color:var(--ds-green);transform:translateX(2px); }
.gn-cb { width:14px;height:14px;border-radius:3px;border:1px solid var(--ds-border);background:var(--ds-surface);
  display:inline-flex;align-items:center;justify-content:center;flex:none;cursor:pointer;
  transition:background 0.12s,border-color 0.12s; }
.gn-cb:hover { border-color:var(--ds-text-sec); }
.gn-cb.on { background:var(--ds-green);border-color:var(--ds-green); }
.gn-cb svg { opacity:0; }
.gn-cb.on svg { opacity:1; }
.gn-chip { display:inline-flex;align-items:center;gap:5px;padding:4px 9px;
  border:1px solid var(--ds-border);background:var(--ds-surface);color:var(--ds-text-sec);
  border-radius:5px;font-size:11.5px;font-weight:500;cursor:pointer;white-space:nowrap;
  transition:border-color 0.12s,color 0.12s,background 0.12s; }
.gn-chip:hover { border-color:var(--ds-border-strong,var(--ds-border));color:var(--ds-text); }
.gn-chip.on { background:var(--ds-surface-2);color:var(--ds-text);border-color:var(--ds-border-strong,var(--ds-border)); }
.gn-chip.on .gn-chip-dot { background:var(--ds-green); }
.gn-chip-dot { width:5px;height:5px;border-radius:50%;background:var(--ds-text-muted); }
.gn-seg { display:inline-flex;padding:2px;background:var(--ds-surface-2);border:1px solid var(--ds-border);border-radius:6px;gap:2px; }
.gn-seg button { border:none;background:transparent;color:var(--ds-text-sec);font-size:11px;font-weight:500;
  padding:4px 10px;border-radius:4px;cursor:pointer;letter-spacing:0.02em;transition:background 0.12s,color 0.12s; }
.gn-seg button:hover { color:var(--ds-text); }
.gn-seg button.on { background:var(--ds-surface);color:var(--ds-text);box-shadow:0 1px 2px rgba(0,0,0,0.2); }
.gn-pnl-bar { width:60px;height:3px;background:var(--ds-border);border-radius:2px;position:relative;overflow:hidden; }
.gn-pnl-bar .fill { position:absolute;top:0;bottom:0; }
.gn-bulkbar { animation:gn-barIn 0.2s cubic-bezier(.2,.7,.2,1) both; }
.gn-kpi { display:grid;grid-template-columns:repeat(6,1fr);gap:1px;
  background:var(--ds-border);border:1px solid var(--ds-border);border-radius:8px;overflow:hidden;margin-bottom:18px; }
.gn-kpi-cell { background:var(--ds-surface);padding:14px 18px;display:flex;flex-direction:column;gap:4px; }
@media(max-width:1100px){ .gn-kpi{grid-template-columns:repeat(2,1fr);} }

/* ── Mobile deck nav strip (hidden on desktop) ── */
.pt-mob-nav { display:none; }
.pt-mob-nav-btn { width:44px;height:44px;border-radius:50%;background:var(--ds-surface);border:1px solid var(--ds-border);color:var(--ds-text);display:grid;place-items:center;cursor:pointer;flex:none;transition:background 0.12s,border-color 0.12s;box-shadow:0 2px 8px rgba(0,0,0,0.2); }
.pt-mob-nav-btn:disabled { opacity:0.3;cursor:default;box-shadow:none; }
.pt-mob-nav-btn:not(:disabled):active { background:var(--ds-surface-2);transform:scale(0.95); }
.pt-mob-nav-count { font-size:13px;font-weight:600;color:var(--ds-text);font-family:monospace;font-variant-numeric:tabular-nums;min-width:70px;text-align:center; }

/* ── TradeCard mobile-first ── */
.tc-hero { padding:18px 16px 14px; border-bottom:1px solid var(--ds-border); }
.tc-hero.tc-win  { background:linear-gradient(150deg,rgba(29,158,117,0.1) 0%,transparent 65%); }
.tc-hero.tc-loss { background:linear-gradient(150deg,rgba(224,84,84,0.08) 0%,transparent 65%); }
.tc-hero-row { display:flex;align-items:center;gap:8px;margin-bottom:10px; }
.tc-dir-badge { width:30px;height:30px;border-radius:7px;display:grid;place-items:center;font-weight:700;font-size:15px;flex:none; }
.tc-dir-badge.tc-win  { background:var(--ds-green-soft);color:var(--ds-green);border:1px solid rgba(29,158,117,0.4); }
.tc-dir-badge.tc-loss { background:var(--ds-red-soft);color:var(--ds-red);border:1px solid rgba(224,84,84,0.4); }
.tc-instrument { font-size:18px;font-weight:700;letter-spacing:-0.02em;color:var(--ds-text);flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap; }
.tc-type-pill { font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:0.06em;color:var(--ds-text-sec);background:var(--ds-surface-2);border:1px solid var(--ds-border);border-radius:4px;padding:2px 6px;white-space:nowrap; }
.tc-outcome-badge { padding:3px 9px;border-radius:999px;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;white-space:nowrap; }
.tc-outcome-badge.tc-win  { color:var(--ds-green);border:1px solid rgba(29,158,117,0.4); }
.tc-outcome-badge.tc-loss { color:var(--ds-red);border:1px solid rgba(224,84,84,0.4); }
.tc-pnl-num { font-size:34px;font-weight:700;letter-spacing:-0.03em;font-family:monospace;font-variant-numeric:tabular-nums;line-height:1;margin-bottom:4px; }
.tc-pnl-num.tc-win  { color:var(--ds-green); }
.tc-pnl-num.tc-loss { color:var(--ds-red); }
.tc-hero-date { font-size:11.5px;color:var(--ds-text-sec); }

/* Stats strip */
.tc-stats-strip { display:flex;border-bottom:1px solid var(--ds-border);overflow:hidden; }
.tc-stat-item { flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;padding:9px 6px;border-right:1px solid var(--ds-border); }
.tc-stat-item:last-child { border-right:none; }
.tc-stat-lbl { font-size:9px;font-weight:600;text-transform:uppercase;letter-spacing:0.07em;color:var(--ds-text-sec);font-family:monospace;white-space:nowrap; }
.tc-stat-val { font-size:16px;font-weight:700;color:var(--ds-text);font-family:monospace;white-space:nowrap; }
.tc-stat-val.tc-win  { color:var(--ds-green); }
.tc-stat-val.tc-loss { color:var(--ds-red); }

/* Body */
.tc-body { flex:1;overflow-y:auto;padding:0; }

/* Price row */
.tc-price-row { display:flex;align-items:center;gap:0;padding:10px 14px;border-bottom:1px solid var(--ds-border);background:var(--ds-surface-2); }
.tc-price-node { display:flex;flex-direction:column;gap:2px;flex:1;align-items:center; }
.tc-price-node-label { font-size:9px;font-weight:600;text-transform:uppercase;letter-spacing:0.07em;color:var(--ds-text-sec);font-family:monospace; }
.tc-price-node-val { font-size:13px;font-weight:600;color:var(--ds-text);font-family:monospace;font-variant-numeric:tabular-nums;white-space:nowrap; }
.tc-price-node-val.tc-win  { color:var(--ds-green); }
.tc-price-node-val.tc-loss { color:var(--ds-red); }
.tc-price-node-val.tc-sl   { color:var(--ds-red);opacity:0.75; }
.tc-price-divider { color:var(--ds-text-muted);font-size:14px;padding:0 4px;align-self:flex-end;padding-bottom:2px; }

/* Tags row */
.tc-tags-row { display:flex;flex-wrap:wrap;gap:5px;padding:10px 14px;border-bottom:1px solid var(--ds-border); }
.tc-tag { display:inline-flex;align-items:center;gap:3px;padding:4px 9px;border-radius:5px;font-size:11px;font-weight:500;border:1px solid var(--ds-border); }
.tc-tag-setup { background:var(--ds-surface-2);color:var(--ds-text);border-color:var(--ds-border);font-weight:600; }
.tc-tag-pos { background:var(--ds-green-soft);color:var(--ds-green);border-color:rgba(29,158,117,0.3); }
.tc-tag-neg { background:var(--ds-red-soft);color:var(--ds-red);border-color:rgba(224,84,84,0.3); }

/* Rules */
.tc-rules-row { display:flex;align-items:center;gap:8px;padding:9px 14px;border-bottom:1px solid var(--ds-border); }
.tc-rules-bars { display:flex;gap:3px;flex:1; }
.tc-rule-seg { flex:1;height:5px;border-radius:2px;background:var(--ds-border); }
.tc-rule-seg.on { background:var(--ds-green); }
.tc-rules-txt { font-size:10.5px;color:var(--ds-text-sec);font-family:monospace;white-space:nowrap; }

/* Notes */
.tc-notes-block { margin:10px 14px 6px;padding:9px 11px 9px 13px;font-size:12.5px;line-height:1.55;color:var(--ds-text);border-left:2px solid var(--ds-green);border-radius:0 5px 5px 0;background:var(--ds-surface-2); }

/* Footer */
.tc-footer { display:flex;align-items:center;gap:8px;padding:10px 14px;border-top:1px solid var(--ds-border);background:var(--ds-surface-2); }
.tc-trade-id { font-size:10.5px;color:var(--ds-text-muted);font-family:monospace; }
.tc-btn { display:inline-flex;align-items:center;gap:5px;padding:9px 14px;border-radius:8px;font-size:12.5px;font-weight:500;border:1px solid var(--ds-border);cursor:pointer;min-height:40px;transition:background 0.12s,color 0.12s,border-color 0.12s; }
.tc-btn-del  { background:var(--ds-surface);color:var(--ds-text-sec); }
.tc-btn-del:hover  { background:var(--ds-red-soft);color:var(--ds-red);border-color:rgba(224,84,84,0.4); }
.tc-btn-note { background:var(--ds-green);color:#fff;border-color:var(--ds-green); }
.tc-btn-note:hover { opacity:0.88; }
`
let styleInjected = false
function injectStyle() {
  if (styleInjected) return
  styleInjected = true
  const el = document.createElement('style')
  el.textContent = STYLE
  document.head.appendChild(el)
}

/* ─── helpers ─── */
const fmtINR = (n) => {
  const neg = n < 0
  const abs = Math.abs(n)
  return (neg ? '−' : '+') + '₹' + abs.toLocaleString('en-IN', { maximumFractionDigits: 0 })
}
const compactINR = (n) => {
  if (n === 0) return '₹0'
  const sign = n > 0 ? '+' : '−'
  const abs = Math.abs(n)
  if (abs >= 100000) return `${sign}₹${(abs / 100000).toFixed(2)}L`
  if (abs >= 1000)   return `${sign}₹${(abs / 1000).toFixed(abs >= 10000 ? 0 : 1)}k`
  return `${sign}₹${abs}`
}
const fmtDateShort = (d) => new Date(d).toLocaleDateString('en-US', { day: '2-digit', month: 'short' })
const fmtDateFull  = (d) => new Date(d).toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
const isWin = (t) => (t.outcome || '').toLowerCase() === 'win'
const getEmotions = (t) => t.emotion ? t.emotion.split(',').map(e => e.trim()).filter(Boolean) : []
const getRulesScore = (t) => (!t.rule_violation || t.rule_violation.trim() === '') ? 5 : 2
const POSITIVE_EMO = ['Calm', 'Patient', 'Confident', 'Disciplined', 'Focused', 'Clear']

/* ─── icons ─── */
const Ic = {
  Search:  p => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>,
  Close:   p => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" {...p}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  Check:   p => <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><polyline points="1.5 5.5 4 8 8.5 2"/></svg>,
  Dash:    p => <svg width="10" height="10" viewBox="0 0 10 10" {...p}><line x1="2" y1="5" x2="8" y2="5" stroke="#fff" strokeWidth="2" strokeLinecap="round"/></svg>,
  Export:  p => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>,
  Trash:   p => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>,
  Tag:     p => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>,
  Note:    p => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>,
  Image:   p => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>,
  Filter:  p => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>,
  ChevL:   p => <svg width="11" height="11" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" {...p}><polyline points="6 2 3 5 6 8"/></svg>,
  ChevR:   p => <svg width="11" height="11" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" {...p}><polyline points="4 2 7 5 4 8"/></svg>,
  Cards:   p => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M16 2l3 3-3 3M8 2L5 5l3 3"/></svg>,
  Table:   p => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>,
  NavChev: p => <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...p}><polyline points="5 3 10 7 5 11"/></svg>,
  NavChevL:p => <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...p}><polyline points="9 3 4 7 9 11"/></svg>,
  Star:    p => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>,
}

/* ─── KPI Strip ─── */
function KpiStrip({ trades }) {
  const totalPnl  = trades.reduce((s, t) => s + (t.pnl || 0), 0)
  const wins      = trades.filter(isWin)
  const losses    = trades.filter(t => !isWin(t))
  const winRate   = trades.length ? Math.round(wins.length / trades.length * 100) : 0
  const grossWin  = wins.reduce((s, t) => s + (t.pnl || 0), 0)
  const grossLoss = Math.abs(losses.reduce((s, t) => s + (t.pnl || 0), 0))
  const pf        = grossLoss > 0 ? grossWin / grossLoss : 0
  const pnls      = trades.map(t => t.pnl || 0)
  const best      = pnls.length ? Math.max(...pnls) : 0
  const worst     = pnls.length ? Math.min(...pnls) : 0
  const avgPnl    = trades.length ? totalPnl / trades.length : 0

  return (
    <div className="gn-kpi">
      <KpiCell label="Net P&L" value={fmtINR(totalPnl)} sub={`${trades.length} trade${trades.length !== 1 ? 's' : ''}`}
        valueColor={totalPnl >= 0 ? 'var(--ds-green)' : 'var(--ds-red)'} />
      <KpiCell label="Win Rate" value={`${winRate}%`}
        sub={<><span style={{color:'var(--ds-green)'}}>{wins.length}</span>W · <span style={{color:'var(--ds-red)'}}>{losses.length}</span>L</>} />
      <KpiCell label="Avg P&L" value={compactINR(avgPnl)}
        valueColor={avgPnl >= 0 ? 'var(--ds-green)' : 'var(--ds-red)'} sub="per trade" />
      <KpiCell label="Profit Factor" value={pf.toFixed(2)}
        valueColor={pf >= 1 ? 'var(--ds-green)' : 'var(--ds-red)'} sub="gross win / loss" />
      <KpiCell label="Best Trade"  value={compactINR(best)}  valueColor={best  >= 0 ? 'var(--ds-green)' : 'var(--ds-red)'} sub="single trade" />
      <KpiCell label="Worst Trade" value={compactINR(worst)} valueColor={worst >= 0 ? 'var(--ds-green)' : 'var(--ds-red)'} sub="single trade" />
    </div>
  )
}

function KpiCell({ label, value, sub, valueColor }) {
  return (
    <div className="gn-kpi-cell">
      <span style={{ fontSize: 10.5, fontWeight: 500, color: 'var(--ds-text-sec)', textTransform: 'uppercase', letterSpacing: '0.08em', fontFamily: 'monospace' }}>{label}</span>
      <span style={{ fontSize: 20, fontWeight: 600, letterSpacing: '-0.02em', color: valueColor || 'var(--ds-text)', fontVariantNumeric: 'tabular-nums' }}>{value}</span>
      <span style={{ fontSize: 11, color: 'var(--ds-text-sec)', fontFamily: 'monospace', fontVariantNumeric: 'tabular-nums' }}>{sub}</span>
    </div>
  )
}

/* ─── Dropdown ─── */
function Dropdown({ value, options, onChange, placeholder }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    const fn = (e) => { if (!ref.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', fn)
    return () => document.removeEventListener('mousedown', fn)
  }, [])
  const active = value !== 'All'
  const display = active ? value : (placeholder || value)
  return (
    <div ref={ref} style={{ position: 'relative', flexShrink: 0 }}>
      <button onClick={() => setOpen(o => !o)} style={{
        display: 'inline-flex', alignItems: 'center', gap: 5, padding: '4px 10px',
        border: `1px solid ${active ? 'var(--ds-green)' : 'var(--ds-border)'}`,
        background: active ? 'var(--ds-green-soft)' : 'var(--ds-surface)',
        borderRadius: 5, color: active ? 'var(--ds-green)' : 'var(--ds-text-sec)',
        fontSize: 12, fontWeight: 500, cursor: 'pointer', whiteSpace: 'nowrap',
      }}>
        {display}
        <svg width="9" height="9" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><polyline points="2 4 5 7 8 4"/></svg>
      </button>
      {open && (
        <div style={{
          position: 'absolute', top: '100%', left: 0, marginTop: 4, zIndex: 30,
          background: 'var(--ds-surface)', border: '1px solid var(--ds-border)',
          borderRadius: 6, padding: 4, minWidth: 130,
          boxShadow: '0 12px 28px rgba(0,0,0,0.4)',
        }}>
          {options.map(o => (
            <button key={o} onClick={() => { onChange(o); setOpen(false) }} style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              width: '100%', padding: '6px 10px', border: 'none', borderRadius: 4,
              background: o === value ? 'var(--ds-green-soft)' : 'transparent',
              color: o === value ? 'var(--ds-green)' : 'var(--ds-text-sec)',
              fontSize: 12, cursor: 'pointer', textAlign: 'left',
            }}>
              <span>{o}</span>
              {o === value && <Ic.Check />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/* ─── Filter Bar ─── */
const SETUPS_LIST = ['EMA + S/R', 'Breakout', 'Trendline', 'Pullback', 'Range reversal', 'Opening drive', 'Gap fade', 'News']
const SAVED_VIEWS = ['All trades', 'This week', 'Wins', 'Losses', 'Rule breaks', 'Best 10']

function FilterBar({ filters, setFilters, savedView, setSavedView }) {
  const set = (k, v) => setFilters(f => ({ ...f, [k]: v }))
  const clear = () => setFilters({ range: 'All', asset: 'All', direction: 'All', outcome: 'All', setups: [], rules: 'All' })
  const toggleSetup = (s) => set('setups', filters.setups.includes(s) ? filters.setups.filter(x => x !== s) : [...filters.setups, s])
  const activeCount = (filters.range !== 'All' ? 1 : 0) + (filters.asset !== 'All' ? 1 : 0)
    + (filters.direction !== 'All' ? 1 : 0) + (filters.outcome !== 'All' ? 1 : 0)
    + filters.setups.length + (filters.rules !== 'All' ? 1 : 0)

  const sep = <span style={{ width: 1, height: 16, background: 'var(--ds-border)', flexShrink: 0 }} />

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 0, marginBottom: 16,
      background: 'var(--ds-surface)', border: '1px solid var(--ds-border)', borderRadius: 8, overflow: 'hidden' }}>

      {/* ── Row 1: Saved view tabs ── */}
      <div className="pt-saved-tabs" style={{
        display: 'flex', alignItems: 'center',
        borderBottom: '1px solid var(--ds-border)',
        overflowX: 'auto', scrollbarWidth: 'none',
      }}>
        {SAVED_VIEWS.map(v => (
          <button key={v} onClick={() => setSavedView(v)} style={{
            padding: '9px 14px', fontSize: 12.5, fontWeight: 500, whiteSpace: 'nowrap',
            background: 'transparent', border: 'none', cursor: 'pointer',
            color: savedView === v ? 'var(--ds-text)' : 'var(--ds-text-sec)',
            borderBottom: savedView === v ? '2px solid var(--ds-green)' : '2px solid transparent',
            marginBottom: -1, transition: 'color 0.12s', flexShrink: 0,
          }}>{v}</button>
        ))}
      </div>

      {/* ── Row 2: Filter chips — horizontally scrollable ── */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 8,
        padding: '8px 12px',
        overflowX: 'auto', scrollbarWidth: 'none', WebkitOverflowScrolling: 'touch',
        flexWrap: 'nowrap',
      }}>
        {/* Period */}
        <div className="gn-seg" style={{ flexShrink: 0 }}>
          {['7D','1M','3M','All'].map(r => (
            <button key={r} className={filters.range === r ? 'on' : ''} onClick={() => set('range', r)}>{r}</button>
          ))}
        </div>

        {sep}

        {/* Direction toggle chips */}
        {['Long','Short'].map(d => (
          <button key={d}
            onClick={() => set('direction', filters.direction === d ? 'All' : d)}
            className={'gn-chip' + (filters.direction === d ? ' on' : '')}
            style={{ flexShrink: 0 }}
          >
            <span className="gn-chip-dot" />{d}
          </button>
        ))}

        {sep}

        {/* Outcome toggle chips */}
        {['Win','Loss'].map(o => (
          <button key={o}
            onClick={() => set('outcome', filters.outcome === o ? 'All' : o)}
            className={'gn-chip' + (filters.outcome === o ? ' on' : '')}
            style={{ flexShrink: 0 }}
          >
            <span className="gn-chip-dot" />{o}
          </button>
        ))}

        {sep}

        {/* Asset + Rules dropdowns (compact, no label) */}
        <Dropdown value={filters.asset}  options={['All','Equity','Options','Crypto','Futures']} onChange={v => set('asset', v)}  placeholder="Asset" />
        <Dropdown value={filters.rules}  options={['All','Followed','Broken']}                  onChange={v => set('rules', v)}  placeholder="Rules" />
        <SetupDropdown selected={filters.setups} toggle={toggleSetup} />

        {/* Clear */}
        {activeCount > 0 && (
          <>
            {sep}
            <button onClick={clear} style={{
              flexShrink: 0, display: 'inline-flex', alignItems: 'center', gap: 5,
              padding: '4px 10px', fontSize: 11.5, background: 'transparent',
              border: '1px solid var(--ds-border)', color: 'var(--ds-text-sec)',
              borderRadius: 5, cursor: 'pointer', whiteSpace: 'nowrap',
            }}>
              Clear
              <span style={{ padding: '0 5px', background: 'var(--ds-green-soft)', color: 'var(--ds-green)', borderRadius: 3, fontSize: 10, fontFamily: 'monospace', fontWeight: 600 }}>{activeCount}</span>
            </button>
          </>
        )}
      </div>
    </div>
  )
}

/* Compact setup multi-select dropdown */
function SetupDropdown({ selected, toggle }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    const fn = e => { if (!ref.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', fn)
    return () => document.removeEventListener('mousedown', fn)
  }, [])
  const label = selected.length === 0 ? 'Setup' : selected.length === 1 ? selected[0] : `Setup · ${selected.length}`
  return (
    <div ref={ref} style={{ position: 'relative', flexShrink: 0 }}>
      <button onClick={() => setOpen(o => !o)} style={{
        display: 'inline-flex', alignItems: 'center', gap: 5,
        padding: '4px 10px', border: `1px solid ${selected.length ? 'var(--ds-green)' : 'var(--ds-border)'}`,
        background: selected.length ? 'var(--ds-green-soft)' : 'var(--ds-surface)',
        borderRadius: 5, color: selected.length ? 'var(--ds-green)' : 'var(--ds-text-sec)',
        fontSize: 12, fontWeight: 500, cursor: 'pointer', whiteSpace: 'nowrap',
      }}>
        {label}
        <svg width="9" height="9" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <polyline points="2 4 5 7 8 4"/>
        </svg>
      </button>
      {open && (
        <div style={{
          position: 'absolute', top: '100%', left: 0, marginTop: 4, zIndex: 30,
          background: 'var(--ds-surface)', border: '1px solid var(--ds-border)',
          borderRadius: 6, padding: 4, minWidth: 160,
          boxShadow: '0 12px 28px rgba(0,0,0,0.4)',
        }}>
          {SETUPS_LIST.map(s => (
            <button key={s} onClick={() => toggle(s)} style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              width: '100%', padding: '6px 10px', border: 'none', borderRadius: 4,
              background: selected.includes(s) ? 'var(--ds-green-soft)' : 'transparent',
              color: selected.includes(s) ? 'var(--ds-green)' : 'var(--ds-text-sec)',
              fontSize: 12, cursor: 'pointer', textAlign: 'left',
            }}>
              {s}
              {selected.includes(s) && <Ic.Check />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/* ─── Bulk Bar ─── */
function BulkBar({ count, onClear, onDelete }) {
  return (
    <div className="gn-bulkbar" style={{
      display: 'flex', alignItems: 'center', gap: 12,
      padding: '10px 14px', background: 'var(--ds-surface)',
      border: '1px solid var(--ds-border)', borderRadius: 8, marginBottom: 12,
    }}>
      <span style={{ fontSize: 12, color: 'var(--ds-text)', fontWeight: 500 }}>
        <span style={{ color: 'var(--ds-green)', fontFamily: 'monospace', fontWeight: 600 }}>{count}</span> selected
      </span>
      <span style={{ width: 1, height: 16, background: 'var(--ds-border)' }} />
      <button style={btnSec}><Ic.Tag /> Add tag</button>
      <button style={btnSec}><Ic.Export /> Export</button>
      <button onClick={onDelete} style={{ ...btnSec, color: 'var(--ds-red)' }}><Ic.Trash /> Delete</button>
      <div style={{ flex: 1 }} />
      <button onClick={onClear} style={{ background: 'none', border: 'none', color: 'var(--ds-text-sec)', fontSize: 11.5, cursor: 'pointer', padding: '4px 8px' }}>Clear</button>
    </div>
  )
}
const btnSec = { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 10px', border: '1px solid var(--ds-border)', background: 'transparent', borderRadius: 5, color: 'var(--ds-text-sec)', fontSize: 11.5, fontWeight: 500, cursor: 'pointer' }

/* ─── Checkbox ─── */
function CB({ on, onClick, indeterminate }) {
  return (
    <span className={'gn-cb' + (on || indeterminate ? ' on' : '')} onClick={e => { e.stopPropagation(); onClick() }}>
      {indeterminate ? <Ic.Dash /> : <Ic.Check />}
    </span>
  )
}

/* ─── Direction / Outcome badges ─── */
function DirBadge({ dir }) {
  const long = dir?.toLowerCase() === 'long'
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4,
      padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 500,
      border: `1px solid ${long ? '#1a3a5c' : '#5c2a1a'}`,
      color: long ? '#5aabdd' : '#dd8a5a',
    }}>{long ? '↑' : '↓'} {long ? 'Long' : 'Short'}</span>
  )
}
function OutBadge({ win }) {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center',
      padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 500,
      color: win ? 'var(--ds-green)' : 'var(--ds-red)',
      border: `1px solid ${win ? 'rgba(29,158,117,0.4)' : 'rgba(224,84,84,0.4)'}`,
    }}>{win ? 'Win' : 'Loss'}</span>
  )
}

/* ─── Trades Table ─── */
const COLUMNS = [
  { key: 'date',       label: 'Date',       sortable: true,  align: 'left'  },
  { key: 'instrument', label: 'Instrument', sortable: true,  align: 'left'  },
  { key: 'direction',  label: 'Side',       sortable: false, align: 'left'  },
  { key: 'setup',      label: 'Setup',      sortable: true,  align: 'left'  },
  { key: 'entry',      label: 'Entry',      sortable: true,  align: 'right' },
  { key: 'exit',       label: 'Exit',       sortable: true,  align: 'right' },
  { key: 'qty',        label: 'Qty',        sortable: true,  align: 'right' },
  { key: 'pnl',        label: 'P&L',        sortable: true,  align: 'right' },
  { key: 'outcome',    label: 'Outcome',    sortable: false, align: 'left'  },
  { key: 'tags',       label: 'Tags',       sortable: false, align: 'left'  },
]

function TradesTable({ trades, selected, setSelected, onOpen, sort, setSort, maxPnl, onDelete }) {
  const allOn  = trades.length > 0 && trades.every(t => selected.has(t.id))
  const someOn = trades.some(t => selected.has(t.id)) && !allOn
  const toggleAll = () => allOn ? setSelected(new Set()) : setSelected(new Set(trades.map(t => t.id)))
  const toggle = (id) => { const n = new Set(selected); n.has(id) ? n.delete(id) : n.add(id); setSelected(n) }
  const onSort = (key) => {
    setSort(s => s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'desc' })
  }

  const empty = (
    <div style={{ padding: '60px 20px', textAlign: 'center', color: 'var(--ds-text-sec)', fontSize: 13 }}>
      <div style={{ marginBottom: 8 }}><Ic.Filter width="20" height="20" /></div>
      No trades match your filters.
    </div>
  )

  return (
    <>
      {/* ── Desktop table ── */}
      <div className="gn-tbl-wrap pt-tbl-desktop">
        <table className="gn-trades">
          <thead>
            <tr>
              <th style={{ width: 36, paddingRight: 0 }}><CB on={allOn} indeterminate={someOn} onClick={toggleAll} /></th>
              {COLUMNS.map(c => {
                const sorted = sort.key === c.key
                return (
                  <th key={c.key}
                    className={(c.sortable ? 'sortable ' : '') + (sorted ? 'sorted ' : '') + (c.align === 'right' ? 'r' : '')}
                    onClick={c.sortable ? () => onSort(c.key) : undefined}
                  >
                    {c.label === 'P&L' ? <>P&amp;L{c.sortable && <span className="sort-i">{sorted ? (sort.dir === 'asc' ? '↑' : '↓') : '↕'}</span>}</>
                      : <>{c.label}{c.sortable && <span className="sort-i">{sorted ? (sort.dir === 'asc' ? '↑' : '↓') : '↕'}</span>}</>}
                  </th>
                )
              })}
              <th style={{ width: 32 }} />
            </tr>
          </thead>
          <tbody>
            {trades.map(t => (
              <TradeRow key={t.id} t={t}
                sel={selected.has(t.id)}
                onToggle={() => toggle(t.id)}
                onOpen={() => onOpen(t)}
                maxPnl={maxPnl}
                onDelete={onDelete}
              />
            ))}
          </tbody>
        </table>
        {trades.length === 0 && empty}
      </div>

      {/* ── Mobile cards ── */}
      <div className="pt-tbl-mobile gn-tbl-wrap">
        {trades.length === 0 ? empty : trades.map((t, i) => {
          const pnl = t.pnl || 0
          const win = isWin(t)
          const pnlColor = win ? 'var(--ds-green)' : 'var(--ds-red)'
          const accentColor = t.outcome === 'win' ? 'var(--ds-green)' : t.outcome === 'loss' ? 'var(--ds-red)' : 'var(--ds-border-strong)'
          const sel = selected.has(t.id)
          return (
            <div key={t.id}
              onClick={() => onOpen(t)}
              style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '12px 14px',
                borderBottom: i < trades.length - 1 ? '1px solid var(--ds-border)' : 'none',
                borderLeft: `3px solid ${accentColor}`,
                background: sel ? 'rgba(29,158,117,0.06)' : 'transparent',
                cursor: 'pointer',
              }}
            >
              {/* Checkbox */}
              <CB on={sel} onClick={e => { e.stopPropagation(); toggle(t.id) }} />

              {/* Main content */}
              <div style={{ flex: 1, minWidth: 0 }}>
                {/* Row 1: instrument + direction + outcome */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4, flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 600, fontSize: 13, color: 'var(--ds-text)' }}>{t.instrument}</span>
                  <DirBadge dir={t.direction} />
                  <OutBadge win={win} />
                  {t.strategy && (
                    <span style={{ fontSize: 10, padding: '1px 6px', borderRadius: 4, border: '1px solid var(--ds-border)', color: 'var(--ds-text-sec)' }}>{t.strategy}</span>
                  )}
                </div>
                {/* Row 2: date · entry → exit · qty */}
                <div style={{ fontSize: 11, color: 'var(--ds-text-muted)', display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <span>{fmtDateShort(t.date)}</span>
                  {t.entry_price && <><span>·</span><span>₹{t.entry_price.toLocaleString('en-IN')}</span></>}
                  {t.exit_price  && <><span>→</span><span>₹{t.exit_price.toLocaleString('en-IN')}</span></>}
                  {t.quantity    && <><span>·</span><span>×{t.quantity}</span></>}
                </div>
              </div>

              {/* P&L */}
              <span style={{ fontSize: 14, fontWeight: 700, color: pnlColor, fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>
                {fmtINR(pnl)}
              </span>

              {/* Chevron */}
              <span style={{ color: 'var(--ds-border)', flexShrink: 0 }}>
                <svg width="12" height="12" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><polyline points="4 2 7 5 4 8"/></svg>
              </span>
            </div>
          )
        })}
      </div>
    </>
  )
}

function TradeRow({ t, sel, onToggle, onOpen, maxPnl, onDelete }) {
  const pnl  = t.pnl || 0
  const win  = isWin(t)
  const emo  = getEmotions(t)
  const rs   = getRulesScore(t)
  const pct  = Math.min(1, Math.abs(pnl) / maxPnl) * 50
  const badEmotions = emo.filter(e => !POSITIVE_EMO.some(p => e.toLowerCase().includes(p.toLowerCase())))

  return (
    <tr className={'gn-row' + (sel ? ' sel' : '')} onClick={onOpen}>
      <td style={{ paddingRight: 0 }}><CB on={sel} onClick={onToggle} /></td>

      {/* Date */}
      <td>
        <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.25 }}>
          <span style={{ fontWeight: 500 }}>{fmtDateShort(t.date)}</span>
          <span style={{ fontSize: 11, color: 'var(--ds-text-sec)', fontFamily: 'monospace' }}>{new Date(t.date).getFullYear()}</span>
        </div>
      </td>

      {/* Instrument */}
      <td>
        <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.25 }}>
          <span style={{ fontWeight: 600 }}>{t.instrument}</span>
          {t.trade_type && <span style={{ fontSize: 10.5, color: 'var(--ds-text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{t.trade_type}</span>}
        </div>
      </td>

      {/* Side */}
      <td><DirBadge dir={t.direction} /></td>

      {/* Setup */}
      <td>
        {t.strategy ? (
          <span style={{ display: 'inline-flex', padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 500, color: 'var(--ds-text-sec)', border: '1px solid var(--ds-border)' }}>{t.strategy}</span>
        ) : <span style={{ color: 'var(--ds-text-muted)' }}>—</span>}
      </td>

      {/* Entry */}
      <td className="r" style={{ color: 'var(--ds-text-sec)', fontFamily: 'monospace' }}>₹{t.entry_price?.toLocaleString('en-IN') || '—'}</td>

      {/* Exit */}
      <td className="r" style={{ color: 'var(--ds-text-sec)', fontFamily: 'monospace' }}>₹{t.exit_price?.toLocaleString('en-IN') || '—'}</td>

      {/* Qty */}
      <td className="r" style={{ color: 'var(--ds-text-sec)', fontFamily: 'monospace' }}>{t.quantity || '—'}</td>

      {/* P&L with bar */}
      <td className="r">
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <div className="gn-pnl-bar">
            <div className="fill" style={{
              background: pnl >= 0 ? 'var(--ds-green)' : 'var(--ds-red)',
              ...(pnl >= 0 ? { right: '50%', left: `${50 - pct}%` } : { left: '50%', right: `${50 - pct}%` }),
            }} />
          </div>
          <span style={{ color: pnl >= 0 ? 'var(--ds-green)' : 'var(--ds-red)', fontWeight: 600, fontFamily: 'monospace', minWidth: 76, display: 'inline-block' }}>
            {fmtINR(pnl)}
          </span>
        </div>
      </td>

      {/* Outcome */}
      <td><OutBadge win={win} /></td>

      {/* Tags */}
      <td>
        <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
          {badEmotions.slice(0, 2).map(e => (
            <span key={e} style={{ display: 'inline-flex', padding: '2px 7px', borderRadius: 4, fontSize: 11, fontWeight: 500, color: 'var(--ds-red)', border: '1px solid rgba(224,84,84,0.3)', background: 'var(--ds-red-soft)' }}>{e}</span>
          ))}
          {rs < 4 && (
            <span style={{ display: 'inline-flex', padding: '2px 7px', borderRadius: 4, fontSize: 11, fontWeight: 500, color: 'var(--ds-red)', border: '1px solid rgba(224,84,84,0.3)', background: 'var(--ds-red-soft)' }}>⚠ Rule</span>
          )}
          {t.notes && (
            <span style={{ color: 'var(--ds-text-muted)', display: 'inline-flex', alignItems: 'center', gap: 3 }} title="Has notes">
              <Ic.Note />
            </span>
          )}
        </div>
      </td>

      {/* Chevron */}
      <td className="r" style={{ paddingRight: 14 }}>
        <span className="gn-row-chev">
          <svg width="12" height="12" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><polyline points="4 2 7 5 4 8"/></svg>
        </span>
      </td>
    </tr>
  )
}

/* ─── Detail Panel ─── */
function DetailPanel({ trade, onClose, onDelete }) {
  useEffect(() => {
    if (!trade) return
    const fn = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', fn)
    return () => window.removeEventListener('keydown', fn)
  }, [trade, onClose])

  if (!trade) return null
  const pnl = trade.pnl || 0
  const win = isWin(trade)
  const emo = getEmotions(trade)
  const rs  = getRulesScore(trade)
  const invested = (trade.entry_price || 0) * (trade.quantity || 0)
  const pctMove = trade.entry_price && trade.exit_price
    ? ((trade.direction?.toLowerCase() === 'long'
        ? (trade.exit_price - trade.entry_price) / trade.entry_price
        : (trade.entry_price - trade.exit_price) / trade.entry_price) * 100).toFixed(2)
    : null

  return (
    <>
      <div className="gn-panel-overlay" onClick={onClose} />
      <aside className="gn-panel">
        {/* Header */}
        <header style={{ padding: '16px 20px', borderBottom: '1px solid var(--ds-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <h2 style={{ margin: 0, fontSize: 17, fontWeight: 600, letterSpacing: '-0.01em', color: 'var(--ds-text)' }}>{trade.instrument}</h2>
              <DirBadge dir={trade.direction} />
              <OutBadge win={win} />
            </div>
            <div style={{ fontSize: 12, color: 'var(--ds-text-sec)', marginTop: 4 }}>
              {fmtDateFull(trade.date)}{trade.trade_type ? ` · ${trade.trade_type}` : ''}
            </div>
          </div>
          <button onClick={onClose} style={{ background: 'var(--ds-surface-2)', border: '1px solid var(--ds-border)', color: 'var(--ds-text-sec)', width: 30, height: 30, borderRadius: 6, cursor: 'pointer', display: 'grid', placeItems: 'center' }}>
            <Ic.Close />
          </button>
        </header>

        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '18px 20px 32px' }}>

          {/* P&L card */}
          <div style={{ background: 'var(--ds-surface-2)', border: '1px solid var(--ds-border)', borderRadius: 8, padding: '16px 18px', marginBottom: 18, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div>
              <div style={{ fontSize: 10.5, color: 'var(--ds-text-sec)', textTransform: 'uppercase', letterSpacing: '0.08em', fontFamily: 'monospace' }}>P&L</div>
              <div style={{ fontSize: 26, fontWeight: 600, letterSpacing: '-0.02em', color: pnl >= 0 ? 'var(--ds-green)' : 'var(--ds-red)', fontFamily: 'monospace', marginTop: 4 }}>{fmtINR(pnl)}</div>
              <div style={{ fontSize: 11.5, color: 'var(--ds-text-sec)', marginTop: 2 }}>on ₹{invested.toLocaleString('en-IN')} invested</div>
            </div>
            {pctMove !== null && (
              <div>
                <div style={{ fontSize: 10.5, color: 'var(--ds-text-sec)', textTransform: 'uppercase', letterSpacing: '0.08em', fontFamily: 'monospace' }}>% Move</div>
                <div style={{ fontSize: 26, fontWeight: 600, letterSpacing: '-0.02em', color: win ? 'var(--ds-green)' : 'var(--ds-red)', fontFamily: 'monospace', marginTop: 4 }}>{pctMove}%</div>
                <div style={{ fontSize: 11.5, color: 'var(--ds-text-sec)', marginTop: 2 }}>qty: {trade.quantity}</div>
              </div>
            )}
          </div>

          {/* Levels */}
          <PanelSection label="Levels">
            <div style={{ background: 'var(--ds-surface-2)', border: '1px solid var(--ds-border)', borderRadius: 6, padding: '12px 14px', display: 'grid', gridTemplateColumns: 'auto 1fr auto', gap: '8px 12px', alignItems: 'center' }}>
              {[
                { k: 'Exit',  v: trade.exit_price,  color: win ? 'var(--ds-green)' : 'var(--ds-red)' },
                { k: 'Entry', v: trade.entry_price, color: 'var(--ds-text)' },
              ].filter(i => i.v != null)
               .sort((a, b) => b.v - a.v)
               .map(L => {
                const items = [trade.entry_price, trade.exit_price].filter(Boolean)
                const mn = Math.min(...items), mx = Math.max(...items)
                const frac = (L.v - mn) / ((mx - mn) || 1)
                return [
                  <span key={L.k+'-l'} style={{ fontSize: 11, fontWeight: 500, color: L.color, fontFamily: 'monospace', textTransform: 'uppercase', letterSpacing: '0.04em', minWidth: 48 }}>{L.k}</span>,
                  <div key={L.k+'-b'} style={{ height: 4, background: 'var(--ds-border)', borderRadius: 2, position: 'relative' }}>
                    <div style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: `${frac * 100}%`, background: L.color, borderRadius: 2, opacity: 0.6 }} />
                    <div style={{ position: 'absolute', top: -3, width: 10, height: 10, left: `calc(${frac * 100}% - 5px)`, background: L.color, borderRadius: '50%', border: '2px solid var(--ds-surface-2)' }} />
                  </div>,
                  <span key={L.k+'-v'} style={{ fontSize: 13, fontWeight: 500, color: L.color, minWidth: 100, textAlign: 'right', fontFamily: 'monospace' }}>₹{L.v.toLocaleString('en-IN')}</span>,
                ]
              })}
            </div>
          </PanelSection>

          {/* Setup */}
          <PanelSection label="Setup">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {trade.strategy && <span style={{ padding: '4px 10px', borderRadius: 4, fontSize: 12, fontWeight: 500, color: 'var(--ds-text-sec)', border: '1px solid var(--ds-border)' }}>{trade.strategy}</span>}
              {trade.trade_type && <span style={{ padding: '4px 10px', borderRadius: 4, fontSize: 12, fontWeight: 500, color: 'var(--ds-text-sec)', border: '1px solid var(--ds-border)' }}>{trade.trade_type}</span>}
              {!trade.strategy && !trade.trade_type && <span style={{ color: 'var(--ds-text-muted)', fontSize: 13 }}>No setup recorded</span>}
            </div>
          </PanelSection>

          {/* Mindset */}
          {getEmotions(trade).length > 0 && (
            <PanelSection label="Mindset">
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {getEmotions(trade).map((e, i) => {
                  const pos = POSITIVE_EMO.some(p => e.toLowerCase().includes(p.toLowerCase()))
                  return (
                    <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 9px', borderRadius: 4, fontSize: 11.5, fontWeight: 500, background: pos ? 'var(--ds-green-soft)' : 'var(--ds-red-soft)', color: pos ? 'var(--ds-green)' : 'var(--ds-red)', border: `1px solid ${pos ? 'rgba(29,158,117,0.3)' : 'rgba(224,84,84,0.3)'}` }}>
                      {pos ? '↑' : '↓'} {e}
                    </span>
                  )
                })}
              </div>
            </PanelSection>
          )}

          {/* Rules */}
          <PanelSection label={`Rules followed — ${rs}/5`}>
            <div style={{ display: 'flex', gap: 4, marginBottom: trade.rule_violation ? 8 : 0 }}>
              {[1,2,3,4,5].map(n => (
                <div key={n} style={{ flex: 1, height: 5, borderRadius: 2, background: n <= rs ? 'var(--ds-green)' : 'var(--ds-border)' }} />
              ))}
            </div>
            {trade.rule_violation ? (
              <div style={{ fontSize: 12, color: 'var(--ds-red)', padding: '8px 10px', background: 'var(--ds-red-soft)', border: '1px solid rgba(224,84,84,0.25)', borderRadius: 5 }}>⚠ {trade.rule_violation}</div>
            ) : (
              <div style={{ fontSize: 12, color: 'var(--ds-text-sec)' }}>
                {rs >= 4 ? 'Trade followed the plan.' : rs === 3 ? 'Partial adherence — review notes.' : 'Rule breaks logged. Mark for review.'}
              </div>
            )}
          </PanelSection>

          {/* Notes */}
          {trade.notes && (
            <PanelSection label="Notes">
              <div style={{ background: 'var(--ds-surface-2)', border: '1px solid var(--ds-border)', borderLeft: '3px solid var(--ds-green)', borderRadius: 6, padding: '12px 14px', fontSize: 13, lineHeight: 1.55, color: 'var(--ds-text)' }}>
                {trade.notes}
              </div>
            </PanelSection>
          )}

          {/* Chart sketch */}
          <PanelSection label="Chart">
            <div style={{ background: 'var(--ds-surface-2)', border: '1px solid var(--ds-border)', borderRadius: 6, height: 180, position: 'relative', overflow: 'hidden' }}>
              <ChartSketch win={win} />
              <div style={{ position: 'absolute', bottom: 8, right: 10, fontSize: 10, color: 'var(--ds-text-muted)', fontFamily: 'monospace' }}>{trade.instrument} · sketch</div>
            </div>
          </PanelSection>

        </div>

        {/* Footer */}
        <footer style={{ padding: '12px 20px', borderTop: '1px solid var(--ds-border)', display: 'flex', gap: 8, background: 'var(--ds-surface)' }}>
          <button style={btnSec}><Ic.Note /> Add note</button>
          <button style={{ ...btnSec, color: 'var(--ds-red)' }} onClick={() => onDelete(trade.id)}><Ic.Trash /> Delete</button>
          <div style={{ flex: 1 }} />
          <button style={{ padding: '5px 12px', background: 'var(--ds-green)', color: '#fff', borderRadius: 5, fontSize: 12, fontWeight: 500, border: 'none', cursor: 'pointer' }}>
            Open in Journal →
          </button>
        </footer>
      </aside>
    </>
  )
}

function PanelSection({ label, children }) {
  return (
    <div style={{ marginBottom: 20 }}>
      <div style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--ds-text-sec)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8, fontFamily: 'monospace' }}>{label}</div>
      {children}
    </div>
  )
}

/* ─── Pagination ─── */
function Pagination({ page, setPage, pageSize, setPageSize, total }) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1
  const end   = Math.min(page * pageSize, total)
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 6px 0', fontSize: 12, color: 'var(--ds-text-sec)' }}>
      <span style={{ fontFamily: 'monospace' }}>Showing {start}–{end} of {total}</span>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span>Rows per page</span>
        <select value={pageSize} onChange={e => { setPageSize(+e.target.value); setPage(1) }}
          style={{ background: 'var(--ds-surface)', border: '1px solid var(--ds-border)', color: 'var(--ds-text)', padding: '4px 8px', borderRadius: 4, fontSize: 12, cursor: 'pointer' }}>
          {[10, 25, 50, 100].map(n => <option key={n} value={n}>{n}</option>)}
        </select>
        <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
          <button disabled={page === 1} onClick={() => setPage(p => p - 1)} style={pgBtn(page === 1)}><Ic.ChevL /></button>
          <span style={{ fontFamily: 'monospace', padding: '4px 10px', minWidth: 60, textAlign: 'center' }}>{page} / {pages}</span>
          <button disabled={page === pages} onClick={() => setPage(p => p + 1)} style={pgBtn(page === pages)}><Ic.ChevR /></button>
        </div>
      </div>
    </div>
  )
}
const pgBtn = (dis) => ({ width: 26, height: 26, display: 'grid', placeItems: 'center', background: 'var(--ds-surface)', border: '1px solid var(--ds-border)', borderRadius: 4, cursor: dis ? 'default' : 'pointer', opacity: dis ? 0.4 : 1, color: 'var(--ds-text-sec)' })

/* ─── Card Deck components ─── */
const CARD_GAP = 28   // gap between cards in the deck; CARD_W and CARD_STEP are now dynamic via useCardWidth()

function Deck({ trades, index, setIndex }) {
  const [drag, setDrag] = useState(0)
  const dragRef = useRef({ active: false, startX: 0, lastX: 0, vx: 0, lastT: 0 })
  const wrapRef = useRef(null)
  const [animating, setAnimating] = useState(false)
  const total = trades.length
  const clamp = i => Math.max(0, Math.min(total - 1, i))
  const cardW = useCardWidth()
  const cardStep = cardW + CARD_GAP

  const onPointerDown = e => {
    if (e.button !== 0) return
    if (e.target.closest('button')) return   // let nav buttons handle their own clicks
    e.currentTarget.setPointerCapture?.(e.pointerId)
    dragRef.current = { active: true, startX: e.clientX, lastX: e.clientX, vx: 0, lastT: performance.now() }
    setAnimating(false)
  }
  const onPointerMove = e => {
    if (!dragRef.current.active) return
    const now = performance.now()
    const dt = Math.max(1, now - dragRef.current.lastT)
    dragRef.current.vx = (e.clientX - dragRef.current.lastX) / dt
    dragRef.current.lastX = e.clientX
    dragRef.current.lastT = now
    setDrag(e.clientX - dragRef.current.startX)
  }
  const onPointerUp = useCallback(() => {
    if (!dragRef.current.active) return
    dragRef.current.active = false
    let step = 0
    if (Math.abs(dragRef.current.vx) > 0.5) step = dragRef.current.vx > 0 ? -1 : 1
    else if (Math.abs(drag) > cardStep * 0.25) step = drag > 0 ? -1 : 1
    setAnimating(true); setDrag(0); setIndex(i => clamp(i + step))
  }, [drag, total])

  useEffect(() => {
    const fn = e => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { setAnimating(true); setIndex(i => clamp(i + 1)) }
      if (e.key === 'ArrowLeft'  || e.key === 'ArrowUp')   { setAnimating(true); setIndex(i => clamp(i - 1)) }
      if (e.key === 'Home') { setAnimating(true); setIndex(0) }
      if (e.key === 'End')  { setAnimating(true); setIndex(total - 1) }
    }
    window.addEventListener('keydown', fn); return () => window.removeEventListener('keydown', fn)
  }, [total])

  useEffect(() => {
    const el = wrapRef.current; if (!el) return
    let last = 0
    const fn = e => {
      const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : 0
      if (Math.abs(dx) < 8) return
      const now = performance.now()
      if (now - last < 300) return; last = now
      setAnimating(true); setIndex(i => clamp(i + (dx > 0 ? 1 : -1)))
    }
    el.addEventListener('wheel', fn, { passive: true }); return () => el.removeEventListener('wheel', fn)
  }, [total])

  if (total === 0) return (
    <div style={{ flex: 1, display: 'grid', placeItems: 'center', color: 'var(--ds-text-sec)', fontSize: 14 }}>
      No trades match your filters.
    </div>
  )

  const baseX = -index * cardStep + drag

  return (
    <>
      <div ref={wrapRef} style={{ flex: 1, position: 'relative', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', userSelect: 'none', touchAction: 'pan-y' }}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
        <div className="pt-deck-fade" style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 80, zIndex: 5, background: 'linear-gradient(to right, var(--ds-bg), transparent)', pointerEvents: 'none' }} />
        <div className="pt-deck-fade" style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: 80, zIndex: 5, background: 'linear-gradient(to left, var(--ds-bg), transparent)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', left: '50%', top: '50%', transform: `translate(-${cardW / 2}px, -50%) translateX(${baseX}px)`, transition: animating ? 'transform 0.42s cubic-bezier(.2,.7,.2,1)' : 'none', display: 'flex', alignItems: 'center', gap: CARD_GAP }}
          onTransitionEnd={() => setAnimating(false)}>
          {trades.map((t, i) => {
            const dist = i - index - drag / cardStep, abs = Math.abs(dist)
            if (abs > 2.5) return <div key={t.id} style={{ width: cardW, flex: 'none' }} />
            return (
              <div key={t.id} style={{ width: cardW, flex: 'none', transform: `scale(${1 - Math.min(0.18, abs * 0.09)}) translateY(${abs * 8}px)`, opacity: 1 - Math.min(0.7, abs * 0.35), zIndex: 100 - Math.round(abs * 10), transition: animating ? 'transform 0.42s cubic-bezier(.2,.7,.2,1), opacity 0.42s' : 'none', filter: abs > 0.05 ? `blur(${Math.min(2, abs * 1.4)}px)` : 'none' }}>
                <TradeCard t={t} active={i === index} />
              </div>
            )
          })}
        </div>
        <DeckNavBtn side="left"  disabled={index === 0}         onClick={() => { setAnimating(true); setIndex(i => clamp(i - 1)) }}><Ic.NavChevL /></DeckNavBtn>
        <DeckNavBtn side="right" disabled={index === total - 1} onClick={() => { setAnimating(true); setIndex(i => clamp(i + 1)) }}><Ic.NavChev /></DeckNavBtn>
      </div>

      {/* Mobile-only: arrow nav strip below the card */}
      <div className="pt-mob-nav">
        <button
          className="pt-mob-nav-btn"
          disabled={index === 0}
          onClick={() => { setAnimating(true); setIndex(i => clamp(i - 1)) }}
          aria-label="Previous trade"
        >
          <Ic.NavChevL />
        </button>
        <span className="pt-mob-nav-count">{index + 1} / {total}</span>
        <button
          className="pt-mob-nav-btn"
          disabled={index === total - 1}
          onClick={() => { setAnimating(true); setIndex(i => clamp(i + 1)) }}
          aria-label="Next trade"
        >
          <Ic.NavChev />
        </button>
      </div>
    </>
  )
}

function DeckNavBtn({ side, disabled, onClick, children }) {
  return (
    <button className="pt-deck-nav" onClick={onClick} disabled={disabled} aria-label={side} style={{ position: 'absolute', top: '50%', transform: 'translateY(-50%)', [side]: 24, zIndex: 20, width: 44, height: 44, borderRadius: '50%', background: 'var(--ds-surface)', border: '1px solid var(--ds-border)', color: 'var(--ds-text)', cursor: disabled ? 'default' : 'pointer', display: 'grid', placeItems: 'center', opacity: disabled ? 0.3 : 1, boxShadow: '0 4px 12px rgba(0,0,0,0.25)' }}>
      {children}
    </button>
  )
}

function TradeCard({ t, active }) {
  const win = isWin(t)
  const pnl = t.pnl || 0
  const emo = getEmotions(t)
  const rs  = getRulesScore(t)
  const dir = (t.direction || '').toLowerCase()
  const pctMove = t.entry_price && t.exit_price
    ? ((dir === 'long'
        ? (t.exit_price - t.entry_price) / t.entry_price
        : (t.entry_price - t.exit_price) / t.entry_price) * 100).toFixed(2)
    : null

  const winCls = win ? 'tc-win' : 'tc-loss'
  const hasPrices = t.entry_price || t.exit_price || t.stop_loss
  const hasTags   = t.strategy || emo.length > 0

  return (
    <article style={{
      background: 'var(--ds-surface)',
      border: `1px solid ${active ? 'rgba(29,158,117,0.35)' : 'var(--ds-border)'}`,
      borderRadius: 14,
      overflow: 'hidden',
      boxShadow: active
        ? '0 0 0 1px rgba(29,158,117,0.18), 0 30px 80px rgba(0,0,0,0.45)'
        : '0 20px 50px rgba(0,0,0,0.3)',
      display: 'flex',
      flexDirection: 'column',
      maxHeight: 'calc(100vh - 280px)',
    }}>

      {/* ── Hero ── */}
      <div className={`tc-hero ${winCls}`}>
        <div className="tc-hero-row">
          <div className={`tc-dir-badge ${winCls}`}>
            {dir === 'long' ? '↑' : '↓'}
          </div>
          <span className="tc-instrument">{t.instrument}</span>
          {t.trade_type && <span className="tc-type-pill">{t.trade_type}</span>}
          <span className={`tc-outcome-badge ${winCls}`}>{win ? 'Win' : 'Loss'}</span>
        </div>
        <div className={`tc-pnl-num ${winCls}`}>{fmtINR(pnl)}</div>
        <div className="tc-hero-date">{fmtDateFull(t.date)}</div>
      </div>

      {/* ── Stats strip ── */}
      <div className="tc-stats-strip">
        <div className="tc-stat-item">
          <span className="tc-stat-lbl">Qty</span>
          <span className="tc-stat-val">{t.quantity || '—'}</span>
        </div>
        {pctMove !== null && (
          <div className="tc-stat-item">
            <span className="tc-stat-lbl">% Move</span>
            <span className={`tc-stat-val ${winCls}`}>{pctMove}%</span>
          </div>
        )}
        <div className="tc-stat-item">
          <span className="tc-stat-lbl">Rules</span>
          <span className="tc-stat-val">{rs}/5</span>
        </div>
      </div>

      {/* ── Scrollable body ── */}
      <div className="tc-body">

        {/* Entry → Exit → SL price row */}
        {hasPrices && (
          <div className="tc-price-row">
            {t.stop_loss && (
              <>
                <div className="tc-price-node">
                  <span className="tc-price-node-label">SL</span>
                  <span className="tc-price-node-val tc-sl">₹{t.stop_loss.toLocaleString('en-IN')}</span>
                </div>
                <span className="tc-price-divider">·</span>
              </>
            )}
            {t.entry_price && (
              <div className="tc-price-node">
                <span className="tc-price-node-label">Entry</span>
                <span className="tc-price-node-val">₹{t.entry_price.toLocaleString('en-IN')}</span>
              </div>
            )}
            {t.entry_price && t.exit_price && (
              <span className="tc-price-divider">→</span>
            )}
            {t.exit_price && (
              <div className="tc-price-node">
                <span className="tc-price-node-label">Exit</span>
                <span className={`tc-price-node-val ${winCls}`}>₹{t.exit_price.toLocaleString('en-IN')}</span>
              </div>
            )}
          </div>
        )}

        {/* Strategy + emotion tags */}
        {hasTags && (
          <div className="tc-tags-row">
            {t.strategy && (
              <span className="tc-tag tc-tag-setup">{t.strategy}</span>
            )}
            {emo.map((e, i) => {
              const pos = POSITIVE_EMO.some(p => e.toLowerCase().includes(p.toLowerCase()))
              return (
                <span key={i} className={`tc-tag ${pos ? 'tc-tag-pos' : 'tc-tag-neg'}`}>
                  {pos ? '↑' : '↓'} {e}
                </span>
              )
            })}
          </div>
        )}

        {/* Rules bar */}
        <div className="tc-rules-row">
          <div className="tc-rules-bars">
            {[1,2,3,4,5].map(n => (
              <div key={n} className={`tc-rule-seg${n <= rs ? ' on' : ''}`} />
            ))}
          </div>
          <span className="tc-rules-txt">{rs}/5 rules</span>
        </div>

        {/* Notes */}
        {t.notes && (
          <div className="tc-notes-block">{t.notes}</div>
        )}

      </div>

      {/* ── Footer ── */}
      <footer className="tc-footer">
        <span className="tc-trade-id">#{String(t.id).slice(-6)}</span>
        <div style={{ flex: 1 }} />
        <button className="tc-btn tc-btn-del" onClick={() => window.dispatchEvent(new CustomEvent('gn-delete-trade', { detail: t.id }))}>
          <Ic.Trash /> Delete
        </button>
        <button className="tc-btn tc-btn-note">
          <Ic.Note /> Note
        </button>
      </footer>

    </article>
  )
}

function CardSection({ label, children }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--ds-text-sec)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8, fontFamily: 'monospace' }}>{label}</div>
      {children}
    </div>
  )
}

function ChartSketch({ win }) {
  const pts = win
    ? [[15,130],[35,120],[55,125],[75,110],[95,100],[115,105],[135,90],[155,85],[175,75],[195,80],[215,65],[235,55],[255,60],[275,40],[295,35]]
    : [[15,40],[35,50],[55,45],[75,60],[95,70],[115,65],[135,80],[155,85],[175,95],[195,90],[215,105],[235,115],[255,110],[275,130],[295,135]]
  const color = win ? 'var(--ds-green)' : 'var(--ds-red)'
  const area = `M ${pts.map(p => p.join(',')).join(' L ')} L ${pts[pts.length-1][0]} 170 L ${pts[0][0]} 170 Z`
  const line = `M ${pts.map(p => p.join(',')).join(' L ')}`
  return (
    <svg viewBox="0 0 320 170" style={{ width: '100%', height: '100%', display: 'block' }}>
      <defs>
        <linearGradient id={'gn-af-' + (win ? 'w' : 'l')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.18" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#gn-af-${win ? 'w' : 'l'})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
      <line x1={pts[1][0]} y1="0" x2={pts[1][0]} y2="170" stroke="var(--ds-text-muted)" strokeWidth="0.5" strokeDasharray="3 3" opacity="0.35" />
      <line x1={pts[pts.length-2][0]} y1="0" x2={pts[pts.length-2][0]} y2="170" stroke="var(--ds-text-muted)" strokeWidth="0.5" strokeDasharray="3 3" opacity="0.35" />
      <text x={pts[1][0]+4} y="13" fill="var(--ds-text-sec)" fontSize="9" fontFamily="monospace">Entry</text>
      <text x={pts[pts.length-2][0]+4} y="13" fill="var(--ds-text-sec)" fontSize="9" fontFamily="monospace">Exit</text>
    </svg>
  )
}


/* ─── Main Component ─── */
export default function PastTrades() {
  useEffect(() => { injectStyle() }, [])
  const { activeJournal, loadingJournals } = useJournal()
  const { setMobileOpen } = useSidebar()
  const [trades, setTrades]     = useState([])
  const [loading, setLoading]   = useState(true)
  const [view, setView]         = useState('cards')   // 'table' | 'cards'
  const [search, setSearch]     = useState('')
  const [filters, setFilters]   = useState({ range: 'All', asset: 'All', direction: 'All', outcome: 'All', setups: [], rules: 'All' })
  const [savedView, setSavedView] = useState('All trades')
  const [sort, setSort]         = useState({ key: 'date', dir: 'desc' })
  const [selected, setSelected] = useState(new Set())
  const [activePanel, setActivePanel] = useState(null)
  const [page, setPage]         = useState(1)
  const [pageSize, setPageSize] = useState(25)
  const [deckIndex, setDeckIndex] = useState(0)
  const [logOpen, setLogOpen]     = useState(false)

  const fetchTrades = useCallback(async () => {
    setLoading(true)
    try {
      const q = activeJournal ? `?journal_id=${activeJournal.id}&limit=1000` : '?limit=1000'
      const { data } = await api.get(`/trades${q}`)
      setTrades(data)
    } catch { setTrades([]) }
    finally { setLoading(false) }
  }, [activeJournal?.id])

  useEffect(() => { if (!loadingJournals) fetchTrades() }, [fetchTrades, loadingJournals])

  useEffect(() => {
    const fn = async (e) => {
      const id = e.detail
      if (!confirm('Delete this trade?')) return
      await api.delete(`/trades/${id}`)
      setTrades(ts => ts.filter(t => t.id !== id))
      setActivePanel(null)
    }
    window.addEventListener('gn-delete-trade', fn)
    return () => window.removeEventListener('gn-delete-trade', fn)
  }, [])

  const handleDelete = async (id) => {
    if (!confirm('Delete this trade?')) return
    await api.delete(`/trades/${id}`)
    setTrades(ts => ts.filter(t => t.id !== id))
    setActivePanel(null)
  }

  // Saved view → filter presets
  useEffect(() => {
    if (savedView === 'All trades') setFilters({ range: 'All', asset: 'All', direction: 'All', outcome: 'All', setups: [], rules: 'All' })
    else if (savedView === 'This week') setFilters(f => ({ ...f, range: '7D', outcome: 'All' }))
    else if (savedView === 'Wins')      setFilters(f => ({ ...f, outcome: 'Win' }))
    else if (savedView === 'Losses')    setFilters(f => ({ ...f, outcome: 'Loss' }))
  }, [savedView])

  const filtered = useMemo(() => {
    const days = filters.range === '7D' ? 7 : filters.range === '1M' ? 30 : filters.range === '3M' ? 90 : filters.range === 'YTD' ? 365 : Infinity
    const cutoff = days === Infinity ? -Infinity : Date.now() - days * 86400000
    const q = search.trim().toLowerCase()
    return trades.filter(t => {
      if (new Date(t.date) < cutoff) return false
      if (filters.asset !== 'All' && t.trade_type !== filters.asset) return false
      if (filters.direction !== 'All' && t.direction?.toLowerCase() !== filters.direction.toLowerCase()) return false
      if (filters.outcome === 'Win'  && !isWin(t)) return false
      if (filters.outcome === 'Loss' && isWin(t))  return false
      if (filters.setups.length > 0 && !filters.setups.includes(t.strategy)) return false
      if (filters.rules === 'Followed' && getRulesScore(t) < 4) return false
      if (filters.rules === 'Broken'   && getRulesScore(t) >= 4) return false
      if (savedView === 'Rule breaks'  && getRulesScore(t) >= 4) return false
      if (q) {
        const hay = [t.instrument, t.strategy, t.trade_type, t.emotion].filter(Boolean).join(' ').toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [trades, filters, search, savedView])

  const sorted = useMemo(() => {
    if (savedView === 'Best 10') return [...filtered].sort((a, b) => (b.pnl || 0) - (a.pnl || 0)).slice(0, 10)
    return [...filtered].sort((a, b) => {
      let d = 0
      if (sort.key === 'date')       d = new Date(a.date) - new Date(b.date)
      else if (sort.key === 'instrument') d = (a.instrument || '').localeCompare(b.instrument || '')
      else if (sort.key === 'setup') d = (a.strategy || '').localeCompare(b.strategy || '')
      else if (sort.key === 'entry') d = (a.entry_price || 0) - (b.entry_price || 0)
      else if (sort.key === 'exit')  d = (a.exit_price  || 0) - (b.exit_price  || 0)
      else if (sort.key === 'qty')   d = (a.quantity    || 0) - (b.quantity    || 0)
      else if (sort.key === 'pnl')   d = (a.pnl || 0) - (b.pnl || 0)
      return sort.dir === 'desc' ? -d : d
    })
  }, [filtered, sort, savedView])

  const maxPnl = Math.max(1, ...sorted.map(t => Math.abs(t.pnl || 0)))

  const paged = useMemo(() => {
    const s = (page - 1) * pageSize
    return sorted.slice(s, s + pageSize)
  }, [sorted, page, pageSize])

  useEffect(() => { setPage(1) }, [filters, savedView, search, sort])
  useEffect(() => { if (deckIndex >= sorted.length) setDeckIndex(Math.max(0, sorted.length - 1)) }, [sorted.length])

  // deck filters (simpler - range/direction/outcome only)
  const [deckFilters, setDeckFilters] = useState({ range: 'All', direction: 'All', outcome: 'All' })
  const deckTrades = useMemo(() => {
    const days = deckFilters.range === '7D' ? 7 : deckFilters.range === '1M' ? 30 : deckFilters.range === '3M' ? 90 : Infinity
    const cutoff = days === Infinity ? -Infinity : Date.now() - days * 86400000
    return trades
      .filter(t => {
        if (new Date(t.date) < cutoff) return false
        if (deckFilters.direction !== 'All' && t.direction?.toLowerCase() !== deckFilters.direction.toLowerCase()) return false
        if (deckFilters.outcome === 'Win'  && !isWin(t)) return false
        if (deckFilters.outcome === 'Loss' && isWin(t))  return false
        return true
      })
      .sort((a, b) => new Date(b.date) - new Date(a.date))
  }, [trades, deckFilters])

  const safeDeckIndex = Math.min(deckIndex, Math.max(0, deckTrades.length - 1))

  return (
    <div style={{ minHeight: '100vh', background: 'var(--ds-bg)', transition: 'background 0.15s', display: 'flex', flexDirection: 'column' }}>
      {/* Topbar */}
      <div className="pt-topbar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 60, padding: '0 28px', borderBottom: '1px solid var(--ds-border)', background: 'var(--ds-bg)', position: 'sticky', top: 0, zIndex: 10 }}>
        {/* Hamburger — inline, mobile only */}
        <button className="gn-mob-inline-ham" onClick={() => setMobileOpen(true)} aria-label="Open navigation">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            <line x1="3" y1="5" x2="17" y2="5" />
            <line x1="3" y1="10" x2="17" y2="10" />
            <line x1="3" y1="15" x2="17" y2="15" />
          </svg>
        </button>
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600, color: 'var(--ds-text)', letterSpacing: '-0.3px' }}>Trades</h1>
          <div className="pt-topbar-sub" style={{ fontSize: 12, color: 'var(--ds-text-sec)' }}>
            {!loading && (filtered.length === trades.length
              ? <>All <span style={{ fontFamily: 'monospace' }}>{trades.length}</span> closed trades</>
              : <><span style={{ fontFamily: 'monospace' }}>{filtered.length}</span> of {trades.length} trades</>)}
          </div>
        </div>

        <div className="pt-topbar-right" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {/* Search (table only) */}
          {view === 'table' && (
            <div className="pt-search-box" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 12px', border: '1px solid var(--ds-border)', background: 'var(--ds-surface)', borderRadius: 6, width: 260, color: 'var(--ds-text-sec)' }}>
              <Ic.Search />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search instrument, setup…"
                style={{ border: 'none', outline: 'none', background: 'transparent', fontSize: 12.5, width: '100%', color: 'var(--ds-text)' }} />
              {search && <button onClick={() => setSearch('')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ds-text-muted)', display: 'flex', padding: 0 }}><Ic.Close width="12" height="12" /></button>}
            </div>
          )}

          {/* View toggle */}
          <div style={{ display: 'inline-flex', padding: 3, background: 'var(--ds-surface-2)', border: '1px solid var(--ds-border)', borderRadius: 8, gap: 3 }}>
            {[
              { key: 'table', label: 'Table', Icon: Ic.Table },
              { key: 'cards', label: 'Cards', Icon: Ic.Cards },
            ].map(({ key, label, Icon }) => {
              const active = view === key
              return (
                <button key={key} onClick={() => setView(key)} style={{
                  display: 'inline-flex', alignItems: 'center', gap: 7,
                  padding: '7px 14px', borderRadius: 6, border: 'none',
                  cursor: 'pointer', fontSize: 13, fontWeight: 600,
                  transition: 'background 0.15s, color 0.15s, box-shadow 0.15s',
                  background: active ? 'var(--ds-green)' : 'transparent',
                  color: active ? '#fff' : 'var(--ds-text-sec)',
                  boxShadow: active ? '0 2px 8px rgba(29,158,117,0.35)' : 'none',
                }}>
                  <Icon width="14" height="14" />
                  <span className="pt-view-label">{label}</span>
                </button>
              )
            })}
          </div>

          <button className="pt-export-btn" style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 12px', border: '1px solid var(--ds-border)', background: 'var(--ds-surface)', borderRadius: 6, color: 'var(--ds-text-sec)', fontSize: 12.5, fontWeight: 500, cursor: 'pointer' }}>
            <Ic.Export /> Export
          </button>
          <button onClick={() => setLogOpen(true)} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 12px', background: 'var(--ds-green)', color: '#fff', borderRadius: 6, fontSize: 12.5, fontWeight: 500, border: 'none', cursor: 'pointer' }}>
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M8 3v10M3 8h10"/></svg>
            Log Trade
          </button>
        </div>
      </div>

      {/* TABLE VIEW */}
      {view === 'table' && (
        <main className="pt-main" style={{ flex: 1, padding: '24px 28px 48px' }}>
          {loading ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 200, color: 'var(--ds-text-muted)', fontSize: 13 }}>Loading…</div>
          ) : (
            <>
              <KpiStrip trades={filtered} />
              <FilterBar filters={filters} setFilters={setFilters} savedView={savedView} setSavedView={setSavedView} />
              {selected.size > 0 && (
                <BulkBar count={selected.size} onClear={() => setSelected(new Set())} onDelete={() => setSelected(new Set())} />
              )}
              <TradesTable trades={paged} selected={selected} setSelected={setSelected}
                onOpen={setActivePanel} sort={sort} setSort={setSort} maxPnl={maxPnl} onDelete={handleDelete} />
              <Pagination page={page} setPage={setPage} pageSize={pageSize} setPageSize={setPageSize} total={sorted.length} />
            </>
          )}
        </main>
      )}

      {/* CARDS VIEW */}
      {view === 'cards' && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

          {/* Summary strip */}
          {deckTrades.length > 0 && (() => {
            const wins   = deckTrades.filter(t => (t.pnl ?? 0) >= 0).length
            const total  = deckTrades.length
            const netPnl = deckTrades.reduce((s, t) => s + (t.pnl ?? 0), 0)
            const wr     = total ? Math.round(wins / total * 100) : 0
            const fmtPnl = (n) => { const s = n >= 0 ? '+₹' : '−₹'; const a = Math.abs(n); return s + (a >= 1000 ? (a/1000).toFixed(1)+'k' : a.toFixed(0)) }
            return (
              <div style={{ display: 'flex', gap: 0, borderBottom: '1px solid var(--ds-border)', background: 'var(--ds-surface)' }}>
                {[
                  { l: 'Trades',   v: total,          c: 'var(--ds-text)' },
                  { l: 'Win Rate', v: wr + '%',        c: wr >= 50 ? 'var(--ds-green)' : 'var(--ds-red,#e05454)' },
                  { l: 'Net P&L',  v: fmtPnl(netPnl), c: netPnl >= 0 ? 'var(--ds-green)' : 'var(--ds-red,#e05454)' },
                ].map((s, i) => (
                  <div key={s.l} style={{
                    flex: 1, padding: '10px 16px', display: 'flex', flexDirection: 'column', gap: 2,
                    borderRight: i < 2 ? '1px solid var(--ds-border)' : 'none',
                  }}>
                    <span style={{ fontSize: 9.5, fontFamily: 'var(--ds-mono)', fontWeight: 600, color: 'var(--ds-text-muted)', textTransform: 'uppercase', letterSpacing: '.08em' }}>{s.l}</span>
                    <span style={{ fontSize: 16, fontWeight: 700, color: s.c, fontVariantNumeric: 'tabular-nums' }}>{s.v}</span>
                  </div>
                ))}
              </div>
            )
          })()}

          {/* Deck filter strip */}
          <div className="pt-deck-strip" style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', padding: '14px 28px', borderBottom: '1px solid var(--ds-border)', background: 'var(--ds-bg)' }}>
            <div className="gn-seg">
              {['7D','1M','3M','All'].map(r => (
                <button key={r} className={deckFilters.range === r ? 'on' : ''} onClick={() => setDeckFilters(f => ({ ...f, range: r }))}>{r}</button>
              ))}
            </div>
            <span style={{ width: 1, height: 16, background: 'var(--ds-border)' }} />
            {['All','Long','Short'].map(d => (
              <button key={d} className={'gn-chip' + (deckFilters.direction === d ? ' on' : '')} onClick={() => setDeckFilters(f => ({ ...f, direction: d }))}>
                <span className="gn-chip-dot" />{d}
              </button>
            ))}
            <span style={{ width: 1, height: 16, background: 'var(--ds-border)' }} />
            {['All','Win','Loss'].map(o => (
              <button key={o} className={'gn-chip' + (deckFilters.outcome === o ? ' on' : '')} onClick={() => setDeckFilters(f => ({ ...f, outcome: o }))}>
                <span className="gn-chip-dot" />{o}
              </button>
            ))}
            <div style={{ flex: 1 }} />
            <span style={{ fontSize: 11.5, color: 'var(--ds-text-sec)', fontFamily: 'var(--ds-mono)', whiteSpace: 'nowrap' }}>
              Trade <span style={{ color: 'var(--ds-text)', fontWeight: 600 }}>{deckTrades.length > 0 ? safeDeckIndex + 1 : 0}</span> of {deckTrades.length}
            </span>
            <span className="pt-swipe-hint" style={{ display: 'none', fontSize: 11, color: 'var(--ds-text-muted)' }}>swipe ← →</span>
          </div>

          {loading ? (
            <div style={{ flex: 1, display: 'grid', placeItems: 'center', color: 'var(--ds-text-muted)', fontSize: 14 }}>Loading…</div>
          ) : (
            <>
              <Deck trades={deckTrades} index={safeDeckIndex} setIndex={setDeckIndex} />
            </>
          )}
        </div>
      )}

      {/* Detail panel (table view) */}
      {view === 'table' && (
        <DetailPanel trade={activePanel} onClose={() => setActivePanel(null)} onDelete={handleDelete} />
      )}

      {/* Log Trade modal */}
      {logOpen && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 1500, background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}
          onClick={() => setLogOpen(false)}
        >
          <div style={{ width: '100%', maxWidth: 620, padding: '0 0 0 0' }} onClick={e => e.stopPropagation()}>
            <TradeLogger onClose={() => { setLogOpen(false); fetchTrades() }} />
          </div>
        </div>
      )}
    </div>
  )
}
