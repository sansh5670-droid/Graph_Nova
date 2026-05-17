import { useState, useEffect, useCallback } from 'react'
import api from '../api.js'
import { useJournal } from '../context/JournalContext.jsx'

const fmtINR = (n) => {
  const neg = n < 0
  const abs = Math.abs(n)
  const s = abs.toLocaleString('en-IN', { maximumFractionDigits: 0 })
  return (neg ? '−' : '') + '₹' + s
}

const fmtDate = (d) =>
  new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })

function Badge({ kind }) {
  const map = {
    long:  { b: 'var(--bd-long-b)',  c: 'var(--bd-long-t)',  label: 'Long'  },
    short: { b: 'var(--bd-short-b)', c: 'var(--bd-short-t)', label: 'Short' },
    win:   { b: 'var(--bd-win-b)',   c: 'var(--bd-win-t)',   label: 'Win'   },
    loss:  { b: 'var(--bd-loss-b)',  c: 'var(--bd-loss-t)',  label: 'Loss'  },
  }
  const t = map[kind?.toLowerCase()] || map.long
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center',
      border: `1px solid ${t.b}`, color: t.c,
      background: 'transparent', borderRadius: 4,
      padding: '2px 8px', fontSize: 11, fontWeight: 500, lineHeight: 1.4,
    }}>{t.label}</span>
  )
}

export default function PastTrades() {
  const { activeJournal } = useJournal()
  const [trades, setTrades]       = useState([])
  const [loading, setLoading]     = useState(true)
  const [search, setSearch]       = useState('')
  const [filterDir, setFilterDir] = useState('all')  // all | long | short
  const [filterOut, setFilterOut] = useState('all')  // all | win | loss
  const [sortBy, setSortBy]       = useState('date') // date | pnl
  const [sortAsc, setSortAsc]     = useState(false)

  const fetchTrades = useCallback(async () => {
    setLoading(true)
    try {
      const q = activeJournal ? `?journal_id=${activeJournal.id}&limit=500` : '?limit=500'
      const { data } = await api.get(`/trades${q}`)
      setTrades(data)
    } catch {
      setTrades([])
    } finally {
      setLoading(false)
    }
  }, [activeJournal?.id])

  useEffect(() => { fetchTrades() }, [fetchTrades])

  const handleDelete = async (id) => {
    if (!confirm('Delete this trade?')) return
    await api.delete(`/trades/${id}`)
    setTrades(ts => ts.filter(t => t.id !== id))
  }

  const toggleSort = (col) => {
    if (sortBy === col) setSortAsc(a => !a)
    else { setSortBy(col); setSortAsc(false) }
  }

  // Filter + sort
  const visible = trades
    .filter(t => {
      const sym = t.instrument?.toUpperCase() || ''
      if (search && !sym.includes(search.toUpperCase())) return false
      if (filterDir !== 'all' && t.direction?.toLowerCase() !== filterDir) return false
      if (filterOut !== 'all' && t.outcome?.toLowerCase() !== filterOut) return false
      return true
    })
    .sort((a, b) => {
      let diff
      if (sortBy === 'pnl') diff = a.pnl - b.pnl
      else diff = new Date(a.date) - new Date(b.date)
      return sortAsc ? diff : -diff
    })

  const totalPnl  = visible.reduce((s, t) => s + (t.pnl || 0), 0)
  const wins      = visible.filter(t => t.outcome === 'win').length
  const winRate   = visible.length ? Math.round((wins / visible.length) * 100) : 0

  const SortIcon = ({ col }) => {
    if (sortBy !== col) return <span style={{ opacity: 0.25, marginLeft: 3 }}>↕</span>
    return <span style={{ color: 'var(--ds-green)', marginLeft: 3 }}>{sortAsc ? '↑' : '↓'}</span>
  }

  const thStyle = {
    fontSize: 11, fontWeight: 500, color: 'var(--ds-text-sec)',
    textTransform: 'uppercase', letterSpacing: '0.6px',
    padding: '10px 16px',
    borderBottom: '1px solid var(--ds-border)',
    background: 'var(--ds-surface)',
    whiteSpace: 'nowrap', textAlign: 'left',
    cursor: 'pointer', userSelect: 'none',
  }
  const tdStyle = {
    fontSize: 13, color: 'var(--ds-text)',
    padding: '11px 16px',
    borderBottom: '1px solid var(--ds-border)',
    fontVariantNumeric: 'tabular-nums',
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--ds-bg)', transition: 'background 0.15s' }}>
      {/* Topbar */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        height: 56, padding: '0 28px',
        borderBottom: '1px solid var(--ds-border)',
        background: 'var(--ds-bg)',
        position: 'sticky', top: 0, zIndex: 5,
        transition: 'background 0.15s, border-color 0.15s',
      }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600, color: 'var(--ds-text)', letterSpacing: '-0.3px' }}>
            Past Trades
          </h1>
          <div style={{ fontSize: 12, color: 'var(--ds-text-sec)' }}>
            {activeJournal ? activeJournal.name : 'All journals'}
          </div>
        </div>
        {/* Summary pills */}
        {!loading && visible.length > 0 && (
          <div style={{ display: 'flex', gap: 10 }}>
            <span style={{
              padding: '5px 12px', borderRadius: 6, fontSize: 12, fontWeight: 500,
              background: 'var(--ds-surface)', border: '1px solid var(--ds-border)',
              color: 'var(--ds-text-sec)',
            }}>
              {visible.length} trade{visible.length !== 1 ? 's' : ''}
            </span>
            <span style={{
              padding: '5px 12px', borderRadius: 6, fontSize: 12, fontWeight: 500,
              background: 'var(--ds-surface)', border: '1px solid var(--ds-border)',
              color: winRate >= 50 ? 'var(--ds-green)' : 'var(--ds-red)',
            }}>
              {winRate}% win rate
            </span>
            <span style={{
              padding: '5px 12px', borderRadius: 6, fontSize: 12, fontWeight: 500,
              background: 'var(--ds-surface)', border: '1px solid var(--ds-border)',
              color: totalPnl >= 0 ? 'var(--ds-green)' : 'var(--ds-red)',
            }}>
              {totalPnl >= 0 ? '+' : ''}{fmtINR(totalPnl)}
            </span>
          </div>
        )}
      </div>

      <main style={{ padding: '24px 28px 64px' }}>
        {/* Filter bar */}
        <div style={{
          display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap', alignItems: 'center',
        }}>
          {/* Search */}
          <div style={{ position: 'relative', flexShrink: 0 }}>
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="var(--ds-text-muted)" strokeWidth="1.5"
              style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}>
              <circle cx="6.5" cy="6.5" r="4.5" /><path d="M10.5 10.5L14 14" strokeLinecap="round" />
            </svg>
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search instrument…"
              style={{
                paddingLeft: 30, paddingRight: 12, paddingTop: 7, paddingBottom: 7,
                borderRadius: 6, border: '1px solid var(--ds-border)',
                background: 'var(--ds-surface)', color: 'var(--ds-text)',
                fontSize: 13, outline: 'none', width: 200,
              }}
              onFocus={e => e.target.style.borderColor = 'var(--ds-green)'}
              onBlur={e => e.target.style.borderColor = 'var(--ds-border)'}
            />
          </div>

          {/* Direction filter */}
          {['all', 'long', 'short'].map(v => (
            <button key={v} onClick={() => setFilterDir(v)} style={{
              padding: '6px 13px', borderRadius: 6, fontSize: 12, fontWeight: 500,
              border: '1px solid',
              borderColor: filterDir === v ? 'var(--ds-green)' : 'var(--ds-border)',
              background: filterDir === v ? 'var(--ds-green-soft)' : 'transparent',
              color: filterDir === v ? 'var(--ds-green)' : 'var(--ds-text-sec)',
              cursor: 'pointer', transition: 'all 0.12s', textTransform: 'capitalize',
            }}>{v === 'all' ? 'All directions' : v}</button>
          ))}

          <div style={{ width: 1, height: 20, background: 'var(--ds-border)' }} />

          {/* Outcome filter */}
          {['all', 'win', 'loss'].map(v => (
            <button key={v} onClick={() => setFilterOut(v)} style={{
              padding: '6px 13px', borderRadius: 6, fontSize: 12, fontWeight: 500,
              border: '1px solid',
              borderColor: filterOut === v ? 'var(--ds-green)' : 'var(--ds-border)',
              background: filterOut === v ? 'var(--ds-green-soft)' : 'transparent',
              color: filterOut === v ? 'var(--ds-green)' : 'var(--ds-text-sec)',
              cursor: 'pointer', transition: 'all 0.12s', textTransform: 'capitalize',
            }}>{v === 'all' ? 'All outcomes' : v + 's'}</button>
          ))}
        </div>

        {/* Table */}
        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 200, color: 'var(--ds-text-muted)', fontSize: 13 }}>
            Loading…
          </div>
        ) : visible.length === 0 ? (
          <div style={{
            background: 'var(--ds-surface)', border: '1px solid var(--ds-border)',
            borderRadius: 8, padding: '60px 40px', textAlign: 'center',
          }}>
            <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--ds-text)', marginBottom: 6 }}>
              {trades.length === 0 ? 'No trades logged yet' : 'No trades match the current filters'}
            </div>
            <div style={{ fontSize: 13, color: 'var(--ds-text-sec)' }}>
              {trades.length === 0 ? 'Use "Log Trade" on the dashboard to add your first trade' : 'Try adjusting the search or filters above'}
            </div>
          </div>
        ) : (
          <div style={{ background: 'var(--ds-surface)', border: '1px solid var(--ds-border)', borderRadius: 8, overflow: 'hidden', transition: 'background 0.15s, border-color 0.15s' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    <th style={thStyle} onClick={() => toggleSort('date')}>Date <SortIcon col="date" /></th>
                    <th style={thStyle}>Instrument</th>
                    <th style={thStyle}>Direction</th>
                    <th style={{ ...thStyle, textAlign: 'right' }}>Entry</th>
                    <th style={{ ...thStyle, textAlign: 'right' }}>Exit</th>
                    <th style={{ ...thStyle, textAlign: 'right' }}>Qty</th>
                    <th style={{ ...thStyle, textAlign: 'right', cursor: 'pointer' }} onClick={() => toggleSort('pnl')}>P&amp;L <SortIcon col="pnl" /></th>
                    <th style={thStyle}>Outcome</th>
                    <th style={thStyle}>Strategy</th>
                    <th style={thStyle}>Emotion</th>
                    <th style={thStyle}></th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((t, i) => {
                    const last = i === visible.length - 1
                    const rb = last ? 'none' : '1px solid var(--ds-border)'
                    const pnlColor = t.pnl >= 0 ? 'var(--ds-green)' : 'var(--ds-red)'
                    return (
                      <tr
                        key={t.id}
                        style={{ transition: 'background 0.1s' }}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--ds-hover)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      >
                        <td style={{ ...tdStyle, borderBottom: rb, color: 'var(--ds-text-sec)' }}>{fmtDate(t.date)}</td>
                        <td style={{ ...tdStyle, borderBottom: rb, fontWeight: 500 }}>{t.instrument}</td>
                        <td style={{ ...tdStyle, borderBottom: rb }}><Badge kind={t.direction} /></td>
                        <td style={{ ...tdStyle, borderBottom: rb, textAlign: 'right', color: 'var(--ds-text-sec)' }}>₹{t.entry_price?.toLocaleString('en-IN')}</td>
                        <td style={{ ...tdStyle, borderBottom: rb, textAlign: 'right', color: 'var(--ds-text-sec)' }}>₹{t.exit_price?.toLocaleString('en-IN')}</td>
                        <td style={{ ...tdStyle, borderBottom: rb, textAlign: 'right', color: 'var(--ds-text-sec)' }}>{t.quantity}</td>
                        <td style={{ ...tdStyle, borderBottom: rb, textAlign: 'right', color: pnlColor, fontWeight: 600 }}>
                          {t.pnl >= 0 ? '+' : '−'}{fmtINR(Math.abs(t.pnl))}
                        </td>
                        <td style={{ ...tdStyle, borderBottom: rb }}><Badge kind={t.outcome} /></td>
                        <td style={{ ...tdStyle, borderBottom: rb, color: 'var(--ds-text-sec)', fontSize: 12 }}>
                          {t.strategy ? (
                            <span style={{ padding: '2px 7px', borderRadius: 4, border: '1px solid var(--ds-border)', fontSize: 11 }}>{t.strategy}</span>
                          ) : '—'}
                        </td>
                        <td style={{ ...tdStyle, borderBottom: rb, color: 'var(--ds-text-sec)', fontSize: 12 }}>{t.emotion || '—'}</td>
                        <td style={{ ...tdStyle, borderBottom: rb }}>
                          <button
                            onClick={() => handleDelete(t.id)}
                            style={{
                              background: 'none', border: 'none', cursor: 'pointer',
                              color: 'var(--ds-text-muted)', fontSize: 12, padding: '2px 6px',
                              borderRadius: 4, transition: 'color 0.12s, background 0.12s',
                            }}
                            onMouseEnter={e => { e.currentTarget.style.color = 'var(--ds-red)'; e.currentTarget.style.background = 'rgba(224,84,84,0.08)' }}
                            onMouseLeave={e => { e.currentTarget.style.color = 'var(--ds-text-muted)'; e.currentTarget.style.background = 'none' }}
                          >✕</button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
