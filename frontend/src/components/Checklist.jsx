import React, { useState, useEffect, useMemo } from 'react'
import api from '../api.js'

/* ─── CSS injection ─── */
let _clInjected = false
const CL_STYLE = `
.cl-reveal { animation: cl-fade 0.4s ease both; }
@keyframes cl-fade { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }

.cl-kpi { display: flex; gap: 12px; margin-bottom: 28px; }
.cl-kpi-cell { flex: 1; background: var(--ds-surface); border: 1px solid var(--ds-border);
  border-radius: 10px; padding: 16px 20px;
  display: flex; flex-direction: column; gap: 4px; transition: border-color 0.15s; }
.cl-kpi-cell:hover { border-color: var(--ds-border-strong); }

.cl-rcard { background: var(--ds-surface); border: 1px solid var(--ds-border);
  border-radius: 10px; overflow: hidden; display: flex; flex-direction: column;
  transition: border-color 0.15s; }
.cl-rcard:hover { border-color: var(--ds-border-strong); }
.cl-rcard-head { padding: 13px 16px; display: flex; align-items: center;
  gap: 12px; width: 100%; text-align: left; background: none; border: none; cursor: pointer; }
.cl-rcard-ico { width: 32px; height: 32px; border-radius: 7px;
  background: var(--ds-surface-2); display: flex; align-items: center;
  justify-content: center; color: var(--ds-green); flex-shrink: 0; }

.cl-pill { display: inline-flex; align-items: center; padding: 2px 8px;
  border-radius: 999px; font-size: 10.5px; font-weight: 600; letter-spacing: 0.03em; }
.cl-pill-live     { background: color-mix(in oklab, var(--ds-green) 15%, transparent); color: var(--ds-green); }
.cl-pill-complete { background: color-mix(in oklab, var(--ds-green) 10%, transparent); color: var(--ds-text-sec); }
.cl-pill-template { background: color-mix(in oklab, #3b82f6 12%, transparent); color: #3b82f6; }
.cl-pill-standby  { background: color-mix(in oklab, #f59e0b 12%, transparent); color: #f59e0b; }
.cl-pill-locked   { background: var(--ds-surface-2); color: var(--ds-text-muted); }

.cl-pbar { height: 4px; background: var(--ds-border-strong); border-radius: 999px; overflow: hidden; }
.cl-pbar-fill { height: 100%; border-radius: 999px; background: var(--ds-green); transition: width 0.3s ease; }

.cl-check { display: flex; align-items: flex-start; gap: 10px; padding: 9px 0;
  cursor: pointer; border-radius: 6px; position: relative; }
.cl-check:not(.cl-disabled):hover .cl-box { border-color: var(--ds-green); }
.cl-check.cl-on .cl-label { color: var(--ds-text-sec); text-decoration: line-through; }
.cl-check.cl-disabled { cursor: default; opacity: 0.6; }
.cl-box { width: 18px; height: 18px; border-radius: 4px;
  border: 1.5px solid var(--ds-border-strong); background: var(--ds-bg);
  display: grid; place-items: center; flex-shrink: 0; margin-top: 1px;
  transition: all 0.15s; }
.cl-check.cl-on .cl-box { background: var(--ds-green); border-color: var(--ds-green); }
.cl-label { font-size: 13px; color: var(--ds-text); line-height: 1.35; transition: color 0.15s; }
.cl-meta  { font-size: 11px; color: var(--ds-text-muted); margin-top: 2px; }
div:hover > .cl-del { opacity: 1 !important; }

.cl-rule { display: flex; align-items: center; justify-content: space-between;
  gap: 14px; padding: 9px 16px; border-bottom: 1px solid var(--ds-border); }
.cl-rule:last-child { border-bottom: none; }
.cl-rule-name { font-size: 12.5px; color: var(--ds-text); font-weight: 500; }
.cl-rule-meta { font-size: 10.5px; color: var(--ds-text-muted); margin-top: 2px; }
.cl-rule-stat { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }

.cl-hm-cell { width: 100%; aspect-ratio: 1; border-radius: 3px; transition: opacity 0.15s; }
.cl-hm-cell:hover { opacity: 0.75; }

.cl-page-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 28px; }
.cl-eyebrow { display: flex; align-items: center; gap: 9px; margin-bottom: 8px; }
.cl-eyebrow-label { font-size: 10.5px; font-weight: 600; color: var(--ds-text-muted);
  text-transform: uppercase; letter-spacing: 0.12em; font-family: var(--ds-mono); }
.cl-date-badge { display: inline-flex; align-items: center; gap: 5px;
  background: color-mix(in oklab, var(--ds-green) 10%, transparent);
  color: var(--ds-green); padding: 2px 10px; border-radius: 999px;
  font-size: 10.5px; font-weight: 600; letter-spacing: 0.02em; }
.cl-date-dot { width: 5px; height: 5px; border-radius: 50%; background: var(--ds-green); flex-shrink: 0; animation: cl-pulse 2s ease-in-out infinite; }
@keyframes cl-pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.4; } }

.cl-section-head { display: flex; align-items: flex-start; gap: 12px; margin: 32px 0 16px; }
.cl-section-bar { width: 3px; height: 34px; background: var(--ds-green); border-radius: 2px; flex-shrink: 0; margin-top: 1px; }
.cl-section-text { display: flex; flex-direction: column; gap: 3px; }
`
function injectClStyle() {
  if (_clInjected) return
  _clInjected = true
  const el = document.createElement('style')
  el.textContent = CL_STYLE
  document.head.appendChild(el)
}

/* ─── SVG Icons ─── */
const SunIcon = (p) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" {...p}>
    <circle cx="12" cy="12" r="4"/>
    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>
  </svg>
)
const BoltIcon = (p) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" {...p}>
    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
  </svg>
)
const CoffeeIcon = (p) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" {...p}>
    <path d="M18 8h1a4 4 0 0 1 0 8h-1"/>
    <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/>
    <line x1="6" y1="2" x2="6" y2="5"/><line x1="10" y1="2" x2="10" y2="5"/><line x1="14" y1="2" x2="14" y2="5"/>
  </svg>
)
const MoonIcon = (p) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" {...p}>
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
  </svg>
)
const PlusIcon = () => (
  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
    <path d="M8 3v10M3 8h10"/>
  </svg>
)

const ROUTINE_ICONS = { pre: SunIcon, pretrade: BoltIcon, during: CoffeeIcon, post: MoonIcon }

/* ─── Static data ─── */
const ROUTINE_META = {
  pre:      { name: 'Pre-market routine',   sub: 'Wake the brain before the bell.',              window: 'before 09:15', streak: 12, avg: 88, runsBefore: 9 * 60 + 15 },
  pretrade: { name: 'Pre-trade checklist',  sub: 'Run this on every entry, no exceptions.',      window: 'every entry',  streak: 21, avg: 76, template: true },
  during:   { name: 'Mid-day reset',        sub: "When the chart's screaming and you're not.",   window: 'after a loss', streak: 5,  avg: 62, standby: true },
  post:     { name: 'Post-market debrief',  sub: "Don't end the day until you've read it.",      window: 'after 15:30',  streak: 9,  avg: 81, runsAfter: 15 * 60 + 30 },
}

// Template items for the pre-trade card (not stored in DB — reference only)
const PRETRADE_ITEMS = [
  { id: 'setup',  text: 'Setup matches my honoured list',              meta: 'EMA + S/R · Breakout · Pullback today' },
  { id: 'candle', text: 'Entry candle has closed',                     meta: 'No anticipating · 1m wicks lie' },
  { id: 'stop',   text: 'Stop is below structure, not a round number', meta: 'Min 0.5× ATR room' },
  { id: 'rr',     text: 'Reward:risk at least 1.5',                   meta: "Or it's a passing thought, not a trade" },
  { id: 'size',   text: 'Position size within risk cap',               meta: 'Risk/trade ₹2,500 · 31% of daily' },
  { id: 'cool',   text: 'Not in cooldown after a loss',                meta: '5-min minimum between trades' },
]

// Hard rules — adherence bars use static data; overall rule % comes from trades
const HARD_RULES = [
  { id: 'stops', text: 'Never widen a stop.',                           adherence: 100, violations: 0, last: null,                  since: '10 weeks' },
  { id: 'avg',   text: 'Never average down on a losing trade.',         adherence: 97,  violations: 1, last: 'Apr 28 · TATAMOTORS', since: '1 week'  },
  { id: 'cap',   text: 'Hard cap at −₹8,000 daily loss.',               adherence: 100, violations: 0, last: null,                  since: '12 weeks' },
  { id: 'max',   text: 'Maximum 3 trades per session.',                 adherence: 88,  violations: 3, last: 'May 6 · 4 trades',   since: '1 week'  },
  { id: 'late',  text: 'No new entries after 14:30 IST.',               adherence: 92,  violations: 2, last: 'Apr 22 · 14:48',      since: '3 weeks' },
  { id: 'news',  text: 'No trades on news without an approved setup.',  adherence: 81,  violations: 5, last: 'Apr 28 · TATAMOTORS', since: '1 week'  },
  { id: 'sleep', text: 'Skip trading if I slept < 6h.',                 adherence: 100, violations: 0, last: null,                  since: 'active'  },
  { id: 'vix',   text: 'Half size if India VIX > 18.',                  adherence: 100, violations: 0, last: null,                  since: 'active'  },
]

/* ─── Helpers ─── */
function statusOf(catId, done, total) {
  const now  = new Date()
  const mins = now.getHours() * 60 + now.getMinutes()
  const meta = ROUTINE_META[catId]
  if (!meta) return ['locked', 'Closed']
  if (meta.template) return ['template', 'Template']
  if (meta.standby)  return ['standby',  'Stand-by']
  if (catId === 'post' && mins < (meta.runsAfter ?? Infinity)) return ['locked', 'After 15:30']
  if (done >= total && total > 0) return ['complete', 'Complete ✓']
  if (meta.runsBefore && mins < meta.runsBefore) return ['active', 'Live now']
  return ['locked', 'Window closed']
}

/* ─── KPI Strip ─── */
function KpiStrip({ items, checked, trades }) {
  const active = items.filter(it => ['pre', 'during', 'post'].includes(it.category))
  const total  = active.length
  const done   = active.filter(it => checked[it.id]).length
  const pct    = total === 0 ? 0 : Math.round((done / total) * 100)

  const recent  = trades.slice(-30)
  const followed = recent.filter(t => !t.rule_violation || t.rule_violation.trim() === '').length
  const adherePct = recent.length === 0 ? 94 : Math.round((followed / recent.length) * 100)

  const cells = [
    { l: "Today's progress", v: pct + '%',       sub: `${done} of ${total} items`,  tone: pct >= 80 ? 'green' : 'amber' },
    { l: 'Current streak',   v: '12',            sub: 'days, morning items done',   tone: 'green' },
    { l: 'Rules adherence',  v: adherePct + '%', sub: 'last 30 sessions',           tone: adherePct >= 90 ? 'green' : adherePct >= 75 ? 'amber' : 'red' },
    { l: 'Most skipped',     v: 'Mid-day reset', sub: 'missed 11/30 days',          tone: 'red' },
  ]

  const toneColor = t => t === 'green' ? 'var(--ds-green)' : t === 'red' ? 'var(--ds-red)' : '#f59e0b'
  return (
    <div className="cl-kpi cl-reveal">
      {cells.map((c, i) => (
        <div key={c.l} className="cl-kpi-cell" style={{
          animationDelay: `${i * 40}ms`,
          borderTop: `2px solid ${toneColor(c.tone)}`,
        }}>
          <span style={{ fontSize: 10.5, color: 'var(--ds-text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', fontFamily: 'var(--ds-mono)' }}>{c.l}</span>
          <span style={{
            fontSize: 24, fontWeight: 700, letterSpacing: '-0.03em', fontFamily: 'var(--ds-mono)',
            color: toneColor(c.tone),
          }}>{c.v}</span>
          <span style={{ fontSize: 11.5, color: 'var(--ds-text-sec)' }}>{c.sub}</span>
        </div>
      ))}
    </div>
  )
}

/* ─── Routine Card ─── */
function RoutineCard({ catId, items, checked, onToggle, onAdd, onDelete }) {
  const meta         = ROUTINE_META[catId]
  const isTemplate   = catId === 'pretrade'
  const dbItems      = items.filter(it => it.category === catId)
  const displayItems = isTemplate ? PRETRADE_ITEMS : dbItems
  const done         = displayItems.filter(it => !!checked[it.id]).length
  const total        = displayItems.length
  const pct          = total ? Math.round((done / total) * 100) : 0
  const [status, statusLabel] = statusOf(catId, done, total)
  const locked  = status === 'locked' || status === 'standby' || status === 'template'
  const RIcon   = ROUTINE_ICONS[catId] || SunIcon

  // Auto-open the card that is active right now; everything else collapsed
  const [open,   setOpen]   = useState(status === 'active')
  const [adding, setAdding] = useState(false)
  const [input,  setInput]  = useState('')

  const pillCls = { active: 'cl-pill-live', complete: 'cl-pill-complete', template: 'cl-pill-template', standby: 'cl-pill-standby', locked: 'cl-pill-locked' }[status] || 'cl-pill-locked'

  const iconTint = status === 'active'   ? 'color-mix(in oklab, var(--ds-green) 15%, var(--ds-surface-2))'
    : status === 'complete' ? 'color-mix(in oklab, var(--ds-green) 9%, var(--ds-surface-2))'
    : status === 'template' ? 'color-mix(in oklab, #3b82f6 13%, var(--ds-surface-2))'
    : status === 'standby'  ? 'color-mix(in oklab, #f59e0b 13%, var(--ds-surface-2))'
    : 'var(--ds-surface-2)'

  const submitAdd = async () => {
    const text = input.trim()
    if (!text || isTemplate) return
    await onAdd(text, catId)
    setInput('')
    setAdding(false)
  }

  return (
    <div className="cl-rcard cl-reveal">

      {/* ── Accordion header — always visible ── */}
      <button className="cl-rcard-head" onClick={() => setOpen(v => !v)}>
        <div className="cl-rcard-ico" style={{ background: iconTint }}><RIcon /></div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 5 }}>
            <span style={{ fontSize: 13.5, fontWeight: 600, letterSpacing: '-0.01em', color: 'var(--ds-text)' }}>{meta.name}</span>
            <span className={`cl-pill ${pillCls}`}>{statusLabel}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div className="cl-pbar" style={{ flex: 1 }}>
              <div className="cl-pbar-fill" style={{ width: pct + '%' }} />
            </div>
            <span style={{ fontSize: 11, color: 'var(--ds-text-sec)', fontFamily: 'var(--ds-mono)', flexShrink: 0 }}>
              <span style={{ fontWeight: 600, color: done > 0 && done >= total ? 'var(--ds-green)' : 'var(--ds-text)' }}>{done}</span>
              <span style={{ color: 'var(--ds-text-muted)' }}>/{total}</span>
            </span>
          </div>
        </div>
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
          style={{ color: 'var(--ds-text-muted)', flexShrink: 0, marginLeft: 6,
            transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}
        >
          <polyline points="6 9 12 15 18 9"/>
        </svg>
      </button>

      {/* ── Expandable body ── */}
      {open && (
        <>
          <div style={{ padding: '4px 16px 8px', borderTop: '1px solid var(--ds-border)' }}>
            {displayItems.length === 0 && (
              <div style={{ padding: '14px 0', fontSize: 12, color: 'var(--ds-text-muted)', textAlign: 'center', fontStyle: 'italic' }}>
                No items yet — add your first below
              </div>
            )}
            {displayItems.map(it => {
              const on = !!checked[it.id]
              return (
                <div
                  key={it.id}
                  className={`cl-check${on ? ' cl-on' : ''}${locked ? ' cl-disabled' : ''}`}
                  onClick={locked ? undefined : () => onToggle(it.id)}
                >
                  <div className="cl-box">
                    {on && (
                      <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="2 6.5 5 9.5 10 3"/>
                      </svg>
                    )}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="cl-label">{it.text}</div>
                    {it.meta && <div className="cl-meta">{it.meta}</div>}
                  </div>
                  {!isTemplate && (
                    <button
                      className="cl-del"
                      style={{ background: 'none', border: 'none', cursor: 'pointer', opacity: 0, color: 'var(--ds-text-muted)', fontSize: 13, padding: '0 2px', borderRadius: 3, transition: 'opacity 0.15s, color 0.15s', flexShrink: 0 }}
                      onClick={e => { e.stopPropagation(); onDelete(it.id) }}
                      onMouseEnter={e => e.currentTarget.style.color = 'var(--ds-red)'}
                      onMouseLeave={e => e.currentTarget.style.color = 'var(--ds-text-muted)'}
                    >✕</button>
                  )}
                </div>
              )
            })}
          </div>

          {!isTemplate && (
            <div style={{ padding: '8px 16px 12px', borderTop: '1px solid var(--ds-border)' }}>
              {adding ? (
                <div style={{ display: 'flex', gap: 6 }}>
                  <input
                    autoFocus
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') submitAdd(); if (e.key === 'Escape') { setAdding(false); setInput('') } }}
                    placeholder="Add item…"
                    style={{ flex: 1, background: 'var(--ds-surface-2)', border: '1px solid var(--ds-border-strong)', borderRadius: 6, padding: '6px 10px', fontSize: 12, color: 'var(--ds-text)', outline: 'none' }}
                  />
                  <button onClick={submitAdd} style={{ background: 'var(--ds-green)', color: '#fff', border: 'none', borderRadius: 6, padding: '6px 12px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>Add</button>
                  <button onClick={() => { setAdding(false); setInput('') }} style={{ background: 'none', border: '1px solid var(--ds-border)', color: 'var(--ds-text-sec)', borderRadius: 6, padding: '6px 9px', fontSize: 12, cursor: 'pointer' }}>✕</button>
                </div>
              ) : (
                <button
                  onClick={() => setAdding(true)}
                  style={{ background: 'none', border: '1px dashed var(--ds-border-strong)', borderRadius: 6, padding: '6px 14px', fontSize: 11.5, color: 'var(--ds-text-sec)', cursor: 'pointer', width: '100%', display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'center' }}
                >
                  <PlusIcon /> Add item
                </button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}

/* ─── Hard Rules Card ─── */
function RulesCard() {
  return (
    <div className="cl-reveal" style={{ background: 'var(--ds-surface)', border: '1px solid var(--ds-border)', borderRadius: 10, overflow: 'hidden', animationDelay: '80ms' }}>
      {/* Compact toolbar */}
      <div style={{ padding: '10px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--ds-border)' }}>
        <span style={{ fontSize: 12, color: 'var(--ds-text-sec)' }}>
          <span style={{ fontFamily: 'var(--ds-mono)', fontWeight: 600, color: 'var(--ds-text)' }}>{HARD_RULES.length}</span> rules · adherence tracked from trade log
        </span>
        <button style={{ background: 'transparent', border: '1px dashed var(--ds-border-strong)', color: 'var(--ds-text-sec)', padding: '4px 10px', borderRadius: 5, fontSize: 11.5, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <PlusIcon /> Add rule
        </button>
      </div>

      {/* Rule rows */}
      <div>
        {HARD_RULES.map(r => {
          const tone = r.adherence >= 90 ? 'green' : r.adherence >= 80 ? 'amber' : 'red'
          const toneColor = tone === 'green' ? 'var(--ds-green)' : tone === 'amber' ? '#f59e0b' : 'var(--ds-red)'
          return (
            <div key={r.id} className="cl-rule">
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="cl-rule-name">{r.text}</div>
                <div className="cl-rule-meta">
                  {r.violations === 0
                    ? <span style={{ color: 'var(--ds-green)' }}>Unbroken · <span style={{ color: 'var(--ds-text-sec)' }}>{r.since}</span></span>
                    : <><span style={{ color: 'var(--ds-red)' }}>{r.violations} break{r.violations > 1 ? 's' : ''}</span>{r.last && <> · <span style={{ color: 'var(--ds-text-sec)' }}>{r.last}</span></>}</>
                  }
                </div>
              </div>
              <div className="cl-rule-stat">
                <div style={{ width: 100, height: 3, background: 'var(--ds-surface-2)', borderRadius: 2, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: r.adherence + '%', background: toneColor, borderRadius: 2, transition: 'width 0.4s ease' }}/>
                </div>
                <span style={{ fontSize: 12.5, fontWeight: 700, minWidth: 38, textAlign: 'right', color: toneColor, fontFamily: 'var(--ds-mono)' }}>{r.adherence}%</span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/* ─── Main export ─── */
export default function Checklist() {
  injectClStyle()

  const [items,   setItems]   = useState([])
  const [checked, setChecked] = useState({})   // session-only
  const [trades,  setTrades]  = useState([])
  const [loading, setLoading] = useState(true)
  const [seeded,  setSeeded]  = useState(false)

  const loadItems = () => api.get('/checklist').then(r => setItems(r.data))

  useEffect(() => {
    Promise.all([
      api.get('/checklist'),
      api.get('/trades?per_page=10000').catch(() => ({ data: [] })),
    ]).then(([clRes, trRes]) => {
      const clItems = clRes.data ?? []
      setItems(clItems)
      const raw = trRes.data
      setTrades(Array.isArray(raw) ? raw : (raw?.items ?? []))
      // Auto-seed on first visit so users don't see empty sections
      if (clItems.length === 0) {
        seedDefaults()
      }
    }).finally(() => setLoading(false))
  }, [])

  const onToggle = id => setChecked(prev => ({ ...prev, [id]: !prev[id] }))

  const onAdd = async (text, category) => {
    const pos = items.filter(i => i.category === category).length
    await api.post('/checklist', { text, category, position: pos })
    await loadItems()
  }

  const onDelete = async id => {
    await api.delete(`/checklist/${id}`)
    setChecked(prev => { const n = { ...prev }; delete n[id]; return n })
    await loadItems()
  }

  const seedDefaults = async () => {
    const defaults = {
      pre: [
        ['Skim overnight news & sectoral movers',  '5 min · Money Control · Bloomberg'],
        ['Confirm pre-open gap vs IV range',        'GIFT NIFTY + India VIX < 16'],
        ['Mark today\'s levels on charts',          '1H / 15m / 5m — paint and lock'],
        ['Re-read yesterday\'s debrief',            'What did I get wrong?'],
        ['Sleep, hydration, screen-distance OK',    'Body before book'],
        ['Lock the plan in Morning Brief',          'Risk · setups · bias'],
      ],
      during: [
        ['Walk away from the desk',                 'Two minutes minimum'],
        ['Five-minute box breathing',               '4 in · 4 hold · 4 out · 4 hold'],
        ["Re-read today's mantra",                  'It was written for this exact moment'],
        ['Confirm remaining risk budget',           'Still ₹5,500 left of ₹8k cap'],
        ['Decide: continue, paper-trade, or stop',  'Write the decision down'],
      ],
      post: [
        ['All trades logged in journal',            'Auto-imported from broker · check counts'],
        ['Tag emotions on every trade',             'Calm · Patient · FOMO · Hesitant'],
        ['Rate rule adherence per trade',           'Out of 5 — be honest'],
        ['Pick best & worst trade',                 'Note the why'],
        ["Write tomorrow's bias-in-one-line",       'Future-you will thank present-you'],
        ['Close the laptop. Walk outside.',         'Body before book'],
      ],
    }
    for (const [cat, rows] of Object.entries(defaults)) {
      for (let i = 0; i < rows.length; i++) {
        await api.post('/checklist', { text: rows[i][0], category: cat, position: i })
      }
    }
    await loadItems()
    setSeeded(true)
  }

  if (loading) return <div className="loading">Loading checklists…</div>

  const today     = new Date()
  const dateLabel = today.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })
  const hasItems  = items.length > 0

  return (
    <div className="gn-page" style={{ maxWidth: 960 }}>

      {/* Page header */}
      <div className="cl-page-header cl-reveal">
        <div>
          <div className="cl-eyebrow">
            <span className="cl-eyebrow-label">The Ritual</span>
            <span className="cl-date-badge">
              <span className="cl-date-dot" />
              {dateLabel}
            </span>
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--ds-text)', letterSpacing: '-0.4px' }}>Checklists</div>
          <div style={{ fontSize: 13.5, color: 'var(--ds-text-sec)', marginTop: 4, lineHeight: 1.5 }}>
            The routines that turn random into repeatable.
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {hasItems && (
            <button
              onClick={() => setChecked({})}
              style={{ background: 'none', border: '1px solid var(--ds-border)', borderRadius: 6, padding: '7px 14px', fontSize: 12, color: 'var(--ds-text-sec)', cursor: 'pointer', transition: 'background 0.1s' }}
              onMouseEnter={e => e.currentTarget.style.background = 'var(--ds-surface-2)'}
              onMouseLeave={e => e.currentTarget.style.background = 'none'}
            >Reset session</button>
          )}
          {!hasItems && !seeded && (
            <button
              onClick={seedDefaults}
              style={{ background: 'var(--ds-green)', color: '#fff', border: 'none', borderRadius: 6, padding: '7px 16px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
            >Load defaults</button>
          )}
        </div>
      </div>

      {/* KPI strip */}
      <KpiStrip items={items} checked={checked} trades={trades} />

      {/* Today's routines — 2×2 grid */}
      <div className="cl-section-head cl-reveal">
        <div className="cl-section-bar" />
        <div className="cl-section-text">
          <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--ds-text)', letterSpacing: '-0.01em' }}>Today's routines</span>
          <span style={{ fontSize: 12.5, color: 'var(--ds-text-sec)' }}>Four stages of a clean trading day.</span>
        </div>
      </div>
      <div className="cl-routines-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 8 }}>
        {['pre', 'pretrade', 'during', 'post'].map((catId, i) => (
          <div key={catId} style={{ animationDelay: `${i * 60}ms` }}>
            <RoutineCard
              catId={catId}
              items={items}
              checked={checked}
              onToggle={onToggle}
              onAdd={onAdd}
              onDelete={onDelete}
            />
          </div>
        ))}
      </div>

      {/* Hard rules */}
      <div className="cl-section-head cl-reveal">
        <div className="cl-section-bar" />
        <div className="cl-section-text">
          <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--ds-text)', letterSpacing: '-0.01em' }}>Hard rules</span>
          <span style={{ fontSize: 12.5, color: 'var(--ds-text-sec)' }}>The lines you don't cross. Adherence is tracked automatically.</span>
        </div>
      </div>
      <div style={{ marginBottom: 36 }}>
        <RulesCard />
      </div>

    </div>
  )
}
