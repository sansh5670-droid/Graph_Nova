import { useState, useEffect } from 'react'
import api from '../api.js'
import { useJournal } from '../context/JournalContext.jsx'

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']
const DOWS   = ['SUN','MON','TUE','WED','THU','FRI','SAT']

function fmtINR(v) {
  const a = Math.abs(v)
  if (a >= 1e5) return '₹' + (a / 1e5).toFixed(1) + 'L'
  return '₹' + a.toLocaleString('en-IN', { maximumFractionDigits: 0 })
}

export default function CalendarPage() {
  const { activeJournal, loadingJournals } = useJournal()
  const now = new Date()
  const [month,   setMonth]   = useState(now.getMonth())
  const [year,    setYear]    = useState(now.getFullYear())
  const [trades,  setTrades]  = useState([])
  const [selDay,  setSelDay]  = useState(null)
  const [popup,   setPopup]   = useState({ x: 0, y: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (loadingJournals) return
    setLoading(true)
    const q = activeJournal?.id ? `?journal_id=${activeJournal.id}&limit=1000` : '?limit=1000'
    api.get(`/trades${q}`).then(r => setTrades(r.data)).finally(() => setLoading(false))
  }, [activeJournal?.id, loadingJournals])

  const prevMonth = () => month === 0 ? (setMonth(11), setYear(y => y - 1)) : setMonth(m => m - 1)
  const nextMonth = () => month === 11 ? (setMonth(0), setYear(y => y + 1)) : setMonth(m => m + 1)

  const byDate = {}
  trades.forEach(t => { (byDate[t.date] ??= []).push(t) })

  const firstDow    = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const today       = new Date()
  const pad         = d => String(d).padStart(2, '0')
  const ds          = d => `${year}-${pad(month + 1)}-${pad(d)}`

  const monthPrefix = `${year}-${pad(month + 1)}`
  const monthTrades = trades.filter(t => t.date?.startsWith(monthPrefix))
  const monthPnl    = monthTrades.reduce((s, t) => s + t.pnl, 0)
  const monthWins   = monthTrades.filter(t => t.outcome === 'win').length
  const winRate     = monthTrades.length ? Math.round(monthWins / monthTrades.length * 100) : null

  const selTrades = selDay ? (byDate[selDay] || []) : []
  const selPnl    = selTrades.reduce((s, t) => s + t.pnl, 0)

  const handleDayClick = (e, key, hasTrades) => {
    if (!hasTrades) { setSelDay(null); return }
    if (selDay === key) { setSelDay(null); return }

    const rect   = e.currentTarget.getBoundingClientRect()
    const cardW  = 320
    const cardH  = 300
    let x = rect.left + rect.width / 2 - cardW / 2
    let y = rect.bottom + 10
    if (x + cardW > window.innerWidth  - 12) x = window.innerWidth  - cardW - 12
    if (x < 12)                              x = 12
    if (y + cardH > window.innerHeight - 12) y = rect.top - cardH - 10

    setPopup({ x, y })
    setSelDay(key)
  }

  if (loading) return <div className="loading">Loading…</div>

  return (
    <div className="gn-page" style={{ maxWidth: 1080 }}>

      {/* ── Floating popup ─────────────────────────────────────── */}
      {selDay && (
        <>
          <div onClick={() => setSelDay(null)}
            style={{ position: 'fixed', inset: 0, zIndex: 99 }} />

          <div style={{
            position: 'fixed', left: popup.x, top: popup.y, width: 320, zIndex: 100,
            background: 'rgba(18,18,22,0.94)',
            backdropFilter: 'blur(28px) saturate(180%)',
            WebkitBackdropFilter: 'blur(28px) saturate(180%)',
            border: '1px solid rgba(255,255,255,0.09)',
            borderRadius: 18,
            boxShadow: '0 24px 64px rgba(0,0,0,0.7), inset 0 1px 0 rgba(255,255,255,0.06)',
            overflow: 'hidden',
          }}>
            {/* popup header */}
            <div style={{
              padding: '16px 18px 13px',
              borderBottom: '1px solid rgba(255,255,255,0.07)',
              display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between',
            }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.55)', letterSpacing: '0.01em' }}>
                  {new Date(selDay + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
                </div>
                <div style={{
                  fontSize: 26, fontWeight: 800, letterSpacing: '-1px', lineHeight: 1.1, marginTop: 5,
                  color: selPnl >= 0 ? '#1D9E75' : '#e05555',
                }}>
                  {selPnl >= 0 ? '+' : '−'}{fmtINR(Math.abs(selPnl))}
                </div>
                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.35)', marginTop: 5, display: 'flex', gap: 10 }}>
                  <span>{selTrades.length} trade{selTrades.length !== 1 ? 's' : ''}</span>
                  <span style={{ color: '#1D9E75' }}>{selTrades.filter(t => t.outcome === 'win').length}W</span>
                  <span style={{ color: '#e05555' }}>{selTrades.filter(t => t.outcome === 'loss').length}L</span>
                </div>
              </div>
              <button onClick={() => setSelDay(null)} style={{
                background: 'rgba(255,255,255,0.07)', border: 'none', borderRadius: 7,
                width: 28, height: 28, cursor: 'pointer', color: 'rgba(255,255,255,0.45)',
                fontSize: 14, display: 'grid', placeItems: 'center', flexShrink: 0,
                transition: 'background 0.1s',
              }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.12)'}
                onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.07)'}
              >✕</button>
            </div>

            {/* trade rows */}
            <div style={{ maxHeight: 240, overflowY: 'auto' }}>
              {selTrades.map((t, i) => (
                <div key={t.id} style={{
                  padding: '11px 18px',
                  borderBottom: i < selTrades.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none',
                  display: 'flex', alignItems: 'center', gap: 12,
                }}>
                  <div style={{
                    width: 3, alignSelf: 'stretch', borderRadius: 2, flexShrink: 0,
                    background: t.outcome === 'win' ? '#1D9E75' : t.outcome === 'loss' ? '#e05555' : '#555',
                  }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 13, fontWeight: 600, color: '#fff' }}>{t.instrument}</span>
                      <span style={{ fontSize: 13, fontWeight: 700, color: t.pnl >= 0 ? '#1D9E75' : '#e05555' }}>
                        {t.pnl >= 0 ? '+' : '−'}{fmtINR(Math.abs(t.pnl))}
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: 8, marginTop: 4, alignItems: 'center' }}>
                      <span style={{
                        fontSize: 10, fontWeight: 700, padding: '1px 6px', borderRadius: 4,
                        background: t.direction === 'long' ? 'rgba(90,171,221,0.18)' : 'rgba(221,138,90,0.18)',
                        color: t.direction === 'long' ? '#5aabdd' : '#dd8a5a',
                        textTransform: 'uppercase',
                      }}>{t.direction}</span>
                      <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)' }}>
                        ₹{t.entry_price?.toLocaleString('en-IN')} → ₹{t.exit_price?.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* ── Month header ───────────────────────────────────────── */}
      <div className="cal-month-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 32 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <h2 style={{ fontSize: 28, fontWeight: 800, color: 'var(--ds-text)', margin: 0, letterSpacing: '-0.7px' }}>
            {MONTHS[month]} {year}
          </h2>
          <div style={{ display: 'flex', gap: 6 }}>
            {[{ fn: prevMonth, d: 'M 9 2 L 4 7 L 9 12' }, { fn: nextMonth, d: 'M 5 2 L 10 7 L 5 12' }].map(({ fn, d }, i) => (
              <button key={i} onClick={fn} style={{
                width: 32, height: 32, borderRadius: '50%',
                border: '1px solid var(--ds-border)',
                background: 'none', cursor: 'pointer',
                display: 'grid', placeItems: 'center',
                color: 'var(--ds-text-sec)',
                transition: 'background 0.12s, border-color 0.12s',
              }}
                onMouseEnter={e => { e.currentTarget.style.background = 'var(--ds-hover)'; e.currentTarget.style.borderColor = 'var(--ds-border-strong)' }}
                onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.borderColor = 'var(--ds-border)' }}
              >
                <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d={d} />
                </svg>
              </button>
            ))}
          </div>
        </div>

        {/* Win-rate badge (mirrors "98%" from inspo) */}
        {winRate !== null ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--ds-text-sec)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Monthly P&amp;L</div>
              <div style={{
                fontSize: 20, fontWeight: 800, letterSpacing: '-0.6px',
                color: monthPnl >= 0 ? 'var(--ds-green)' : 'var(--ds-red)',
              }}>
                {monthPnl >= 0 ? '+' : '−'}{fmtINR(Math.abs(monthPnl))}
              </div>
            </div>
            <div style={{
              width: 62, height: 62, borderRadius: '50%', flexShrink: 0,
              border: `2.5px solid ${winRate >= 50 ? 'var(--ds-green)' : 'var(--ds-red)'}`,
              boxShadow: `0 0 18px ${winRate >= 50 ? 'rgba(29,158,117,0.28)' : 'rgba(224,85,85,0.28)'}`,
              display: 'grid', placeItems: 'center',
            }}>
              <div style={{ textAlign: 'center', lineHeight: 1 }}>
                <div style={{ fontSize: 17, fontWeight: 800, color: 'var(--ds-text)', letterSpacing: '-0.5px' }}>{winRate}%</div>
                <div style={{ fontSize: 9, color: 'var(--ds-text-sec)', textTransform: 'uppercase', letterSpacing: '0.08em', marginTop: 2 }}>win</div>
              </div>
            </div>
          </div>
        ) : (
          <div style={{ fontSize: 13, color: 'var(--ds-text-sec)' }}>No trades this month</div>
        )}
      </div>

      {/* ── DOW labels ─────────────────────────────────────────── */}
      <div className="cal-grid-wrap" style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 8, marginBottom: 10 }}>
        {DOWS.map(d => (
          <div key={d} style={{
            textAlign: 'center', fontSize: 10, fontWeight: 700,
            color: 'var(--ds-text-sec)', textTransform: 'uppercase', letterSpacing: '0.12em',
          }}>{d}</div>
        ))}
      </div>

      {/* ── Day cells ──────────────────────────────────────────── */}
      <div className="cal-grid-wrap" style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 8 }}>
        {Array.from({ length: firstDow }).map((_, i) => <div key={`pad${i}`} />)}

        {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(d => {
          const key       = ds(d)
          const dayTrades = byDate[key] || []
          const pnl       = dayTrades.reduce((s, t) => s + t.pnl, 0)
          const hasTrades = dayTrades.length > 0
          const isToday   = today.getDate() === d && today.getMonth() === month && today.getFullYear() === year
          const isSel     = selDay === key
          const isWknd    = new Date(year, month, d).getDay() % 6 === 0

          const barColor = pnl > 0 ? '#1D9E75' : '#e05555'
          const barGlow  = pnl > 0 ? 'rgba(29,158,117,0.7)' : 'rgba(224,85,85,0.7)'

          return (
            <div key={d}
              className="cal-day-cell"
              onClick={e => handleDayClick(e, key, hasTrades)}
              style={{
                minHeight: 86,
                borderRadius: 12,
                background: isSel
                  ? 'rgba(29,158,117,0.1)'
                  : 'var(--ds-surface-2)',
                border: `1px solid ${
                  isSel    ? 'rgba(29,158,117,0.45)' :
                  isToday  ? 'rgba(29,158,117,0.35)' :
                  'transparent'
                }`,
                cursor: hasTrades ? 'pointer' : 'default',
                position: 'relative', overflow: 'hidden',
                padding: '10px 10px 16px',
                display: 'flex', flexDirection: 'column',
                opacity: isWknd && !hasTrades ? 0.4 : 1,
                transition: 'background 0.15s, border-color 0.15s, transform 0.12s, box-shadow 0.12s',
              }}
              onMouseEnter={e => {
                if (!hasTrades) return
                e.currentTarget.style.transform = 'translateY(-2px)'
                e.currentTarget.style.boxShadow = '0 0 0 1px rgba(29,158,117,0.25), 0 8px 32px rgba(29,158,117,0.15), 0 4px 12px rgba(0,0,0,0.2)'
                e.currentTarget.style.borderColor = 'rgba(29,158,117,0.35)'
              }}
              onMouseLeave={e => {
                e.currentTarget.style.transform = 'none'
                e.currentTarget.style.boxShadow = 'none'
                e.currentTarget.style.borderColor = isSel ? 'rgba(29,158,117,0.45)' : isToday ? 'rgba(29,158,117,0.35)' : 'transparent'
              }}
            >
              {/* Day number */}
              <div className="cal-day-num" style={{
                fontSize: 12, fontWeight: isToday ? 700 : 400,
                color: isToday ? 'var(--ds-green)' : 'var(--ds-text-sec)',
                lineHeight: 1,
              }}>{d}</div>

              {/* P&L + trade count */}
              {hasTrades && (
                <div className="cal-day-pnl" style={{ marginTop: 'auto' }}>
                  <div style={{
                    fontSize: 12, fontWeight: 700,
                    fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.3px',
                    color: pnl >= 0 ? '#1D9E75' : '#e05555',
                  }}>
                    {pnl >= 0 ? '+' : '−'}{fmtINR(Math.abs(pnl))}
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--ds-text-sec)', marginTop: 1 }}>
                    {dayTrades.length} trade{dayTrades.length !== 1 ? 's' : ''}
                  </div>
                </div>
              )}

              {/* Glowing bottom bar */}
              {hasTrades && (
                <div style={{
                  position: 'absolute', bottom: 0, left: 10, right: 10, height: 3,
                  borderRadius: '2px 2px 0 0',
                  background: barColor,
                  boxShadow: `0 0 10px ${barGlow}, 0 0 5px ${barGlow}`,
                }} />
              )}

              {/* Today dot */}
              {isToday && (
                <div style={{
                  position: 'absolute', top: 9, right: 9,
                  width: 5, height: 5, borderRadius: '50%',
                  background: 'var(--ds-green)',
                  boxShadow: '0 0 8px rgba(29,158,117,0.9)',
                }} />
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
