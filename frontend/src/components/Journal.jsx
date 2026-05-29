import { useState, useEffect } from 'react'
import api from '../api.js'
import { useJournal } from '../context/JournalContext.jsx'

function fmtINR(v) {
  const a = Math.abs(v)
  if (a >= 1e5) return '₹' + (a / 1e5).toFixed(1) + 'L'
  return '₹' + a.toLocaleString('en-IN', { maximumFractionDigits: 0 })
}

const EMOTION_COLORS = {
  Calm: '#1D9E75', Patient: '#1D9E75', Confident: '#5aabdd', Disciplined: '#1D9E75',
  Hesitant: '#dd8a5a', FOMO: '#e05454', Greedy: '#e05454',
  Anxious: '#dd8a5a', Frustrated: '#e05454', Revengey: '#e05454',
}

function DayEntry({ date, trades }) {
  const [open, setOpen] = useState(false)
  const pnl   = trades.reduce((s, t) => s + t.pnl, 0)
  const wins  = trades.filter(t => t.outcome === 'win').length
  const losses = trades.filter(t => t.outcome === 'loss').length

  // format date nicely — add T00:00:00 to avoid timezone shift
  const dateObj   = new Date(date + 'T00:00:00')
  const today     = new Date()
  const yesterday = new Date(today); yesterday.setDate(today.getDate() - 1)
  const isToday   = dateObj.toDateString() === today.toDateString()
  const isYest    = dateObj.toDateString() === yesterday.toDateString()
  const label     = isToday ? 'Today' : isYest ? 'Yesterday'
    : dateObj.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <div style={{
      background: 'var(--ds-surface)', border: '1px solid var(--ds-border)',
      borderRadius: 10, overflow: 'hidden', marginBottom: 12,
      transition: 'background 0.15s, border-color 0.15s',
    }}>
      {/* Day header */}
      <div
        onClick={() => setOpen(v => !v)}
        style={{
          display: 'flex', alignItems: 'center', gap: 16,
          padding: '14px 20px', cursor: 'pointer',
          transition: 'background 0.1s',
        }}
        onMouseEnter={e => e.currentTarget.style.background = 'var(--ds-hover)'}
        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
      >
        {/* Outcome bar */}
        <div style={{
          width: 4, height: 36, borderRadius: 2, flexShrink: 0,
          background: pnl > 0 ? 'var(--ds-green)' : pnl < 0 ? 'var(--ds-red)' : 'var(--ds-border-strong)',
        }} />

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--ds-text)' }}>{label}</div>
          <div style={{ fontSize: 12, color: 'var(--ds-text-sec)', marginTop: 2 }}>
            {trades.length} trade{trades.length > 1 ? 's' : ''} · {wins}W {losses}L
            {trades[0]?.strategy && ` · ${[...new Set(trades.map(t => t.strategy).filter(Boolean))].join(', ')}`}
          </div>
        </div>

        {/* P&L */}
        <div style={{ fontSize: 18, fontWeight: 700, color: pnl >= 0 ? 'var(--ds-green)' : 'var(--ds-red)', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
          {pnl >= 0 ? '+' : '−'}{fmtINR(Math.abs(pnl))}
        </div>

        {/* Chevron */}
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.8"
          style={{ color: 'var(--ds-text-sec)', flexShrink: 0, transition: 'transform 0.2s', transform: open ? 'rotate(180deg)' : 'none' }}>
          <polyline points="2 4 7 10 12 4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>

      {/* Trade list (expanded) */}
      {open && (
        <div style={{ borderTop: '1px solid var(--ds-border)' }}>
          {trades.map((t, i) => (
            <div key={t.id} style={{
              padding: '12px 20px',
              borderBottom: i < trades.length - 1 ? '1px solid var(--ds-border)' : 'none',
              display: 'flex', flexDirection: 'column', gap: 6,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <span style={{ fontWeight: 600, fontSize: 13, color: 'var(--ds-text)' }}>{t.instrument}</span>

                {/* Direction badge */}
                <span style={{
                  fontSize: 10, fontWeight: 600, padding: '1px 7px', borderRadius: 4,
                  textTransform: 'uppercase', letterSpacing: '0.04em',
                  background: t.direction === 'long' ? 'rgba(58,130,246,0.12)' : 'rgba(245,100,50,0.12)',
                  color: t.direction === 'long' ? '#5aabdd' : '#dd8a5a',
                }}>{t.direction}</span>

                {/* Outcome badge */}
                <span style={{
                  fontSize: 10, fontWeight: 600, padding: '1px 7px', borderRadius: 4,
                  textTransform: 'uppercase', letterSpacing: '0.04em',
                  background: t.outcome === 'win' ? 'rgba(29,158,117,0.12)' : t.outcome === 'loss' ? 'rgba(224,84,84,0.12)' : 'var(--ds-surface-2)',
                  color: t.outcome === 'win' ? 'var(--ds-green)' : t.outcome === 'loss' ? 'var(--ds-red)' : 'var(--ds-text-sec)',
                }}>{t.outcome}</span>

                <span style={{ marginLeft: 'auto', fontWeight: 700, fontSize: 13, color: t.pnl >= 0 ? 'var(--ds-green)' : 'var(--ds-red)', fontVariantNumeric: 'tabular-nums' }}>
                  {t.pnl >= 0 ? '+' : '−'}{fmtINR(Math.abs(t.pnl))}
                </span>
              </div>

              {/* Entry/Exit/Qty */}
              <div style={{ fontSize: 12, color: 'var(--ds-text-sec)', display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <span>Entry ₹{t.entry_price?.toLocaleString('en-IN')}</span>
                <span>→</span>
                <span>Exit ₹{t.exit_price?.toLocaleString('en-IN')}</span>
                <span>·</span>
                <span>Qty {t.quantity}</span>
                {t.fees > 0 && <><span>·</span><span>Fees {fmtINR(t.fees)}</span></>}
              </div>

              {/* Tags */}
              {(t.strategy || t.emotion) && (
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {t.strategy && (
                    <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 999, background: 'var(--ds-surface-2)', border: '1px solid var(--ds-border)', color: 'var(--ds-text-sec)' }}>
                      📐 {t.strategy}
                    </span>
                  )}
                  {t.emotion && (
                    <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 999, background: 'var(--ds-surface-2)', border: '1px solid var(--ds-border)', color: EMOTION_COLORS[t.emotion] || 'var(--ds-text-sec)' }}>
                      {t.emotion}
                    </span>
                  )}
                  {t.rule_violation && (
                    <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 999, background: 'rgba(224,84,84,0.08)', border: '1px solid rgba(224,84,84,0.3)', color: 'var(--ds-red)' }}>
                      ⚠ {t.rule_violation}
                    </span>
                  )}
                </div>
              )}

              {/* Notes */}
              {t.notes && (
                <div style={{
                  fontSize: 12, color: 'var(--ds-text-sec)', lineHeight: 1.6,
                  borderLeft: '2px solid var(--ds-border-strong)',
                  paddingLeft: 10, fontStyle: 'italic',
                }}>
                  {t.notes}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default function Journal() {
  const { activeJournal, loadingJournals } = useJournal()
  const [trades,  setTrades]  = useState([])
  const [loading, setLoading] = useState(true)
  const [search,  setSearch]  = useState('')

  useEffect(() => {
    if (loadingJournals) return
    setLoading(true)
    const q = activeJournal?.id ? `?journal_id=${activeJournal.id}&limit=1000` : '?limit=1000'
    api.get(`/trades${q}`).then(r => setTrades(r.data)).finally(() => setLoading(false))
  }, [activeJournal?.id, loadingJournals])

  // Group by date (trades already sorted desc by date from backend)
  const byDate = {}
  trades.forEach(t => { (byDate[t.date] ??= []).push(t) })
  const days = Object.keys(byDate).sort((a, b) => b.localeCompare(a))

  // Filter by search
  const filtered = search.trim()
    ? days.filter(d =>
        byDate[d].some(t =>
          t.instrument?.toLowerCase().includes(search.toLowerCase()) ||
          t.strategy?.toLowerCase().includes(search.toLowerCase()) ||
          t.notes?.toLowerCase().includes(search.toLowerCase()) ||
          t.emotion?.toLowerCase().includes(search.toLowerCase())
        )
      )
    : days

  if (loading) return <div className="loading">Loading journal…</div>

  return (
    <div className="gn-page" style={{ maxWidth: 900 }}>
      {/* Header */}
      <div className="gn-reveal jn-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--ds-text)', letterSpacing: '-0.3px' }}>Journal</div>
          {activeJournal && <div style={{ fontSize: 13, color: 'var(--ds-text-sec)', marginTop: 2 }}>{activeJournal.name}</div>}
        </div>
        {/* Search */}
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search trades, strategies…"
          className="jn-search"
          style={{
            background: 'var(--ds-surface)', border: '1px solid var(--ds-border)',
            borderRadius: 7, padding: '7px 12px', fontSize: 13,
            color: 'var(--ds-text)', outline: 'none', width: 220,
            transition: 'border-color 0.15s',
          }}
          onFocus={e => e.target.style.borderColor = 'var(--ds-green)'}
          onBlur={e => e.target.style.borderColor = 'var(--ds-border)'}
        />
      </div>

      {filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '64px 24px', color: 'var(--ds-text-sec)' }}>
          <div style={{ fontSize: 32, marginBottom: 12 }}>📒</div>
          <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--ds-text)', marginBottom: 6 }}>
            {search ? 'No matching entries' : 'No trades logged yet'}
          </div>
          <div style={{ fontSize: 13 }}>
            {search ? 'Try a different search term' : 'Start logging trades to build your journal'}
          </div>
        </div>
      ) : (
        filtered.map((d, i) => (
          <div key={d} className="gn-reveal" style={{ animationDelay: `${Math.min(i * 40, 400)}ms` }}>
            <DayEntry date={d} trades={byDate[d]} />
          </div>
        ))
      )}
    </div>
  )
}
