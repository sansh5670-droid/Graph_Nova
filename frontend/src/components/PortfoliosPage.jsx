import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api.js'
import { useJournal } from '../context/JournalContext.jsx'

/* ── Constants ───────────────────────────────────────────────── */
const MARKETS = ['stocks', 'options', 'futures', 'crypto', 'forex', 'other']

const MKT = {
  stocks:  { icon: '📈', label: 'Equity',  color: '#1D9E75', soft: 'rgba(29,158,117,0.12)'  },
  options: { icon: '⚡', label: 'Options', color: '#E8A838', soft: 'rgba(232,168,56,0.12)'  },
  futures: { icon: '🔮', label: 'Futures', color: '#7C6FE0', soft: 'rgba(124,111,224,0.12)' },
  crypto:  { icon: '₿',  label: 'Crypto',  color: '#F7931A', soft: 'rgba(247,147,26,0.12)'  },
  forex:   { icon: '💱', label: 'Forex',   color: '#2D8FE8', soft: 'rgba(45,143,232,0.12)'  },
  other:   { icon: '📊', label: 'Other',   color: '#888888', soft: 'rgba(136,136,136,0.12)' },
}

const COLORS = ['#1D9E75','#E8A838','#7C6FE0','#F7931A','#2D8FE8','#E05454','#5DCAA5','#D29922']

function fmtPnl(v) {
  if (v === undefined || v === null) return '—'
  const neg = v < 0
  const abs = Math.abs(v)
  const s = abs >= 1e5 ? '₹' + (abs / 1e5).toFixed(1) + 'L'
           : abs >= 1e3 ? '₹' + (abs / 1e3).toFixed(1) + 'K'
           : '₹' + Math.round(abs).toLocaleString('en-IN')
  return (neg ? '−' : '+') + s
}

/* ── Portfolio modal ─────────────────────────────────────────── */
function PortfolioModal({ portfolio, onClose, onSaved }) {
  const isEdit = !!portfolio?.id
  const [form, setForm] = useState({
    name: '', market_type: 'stocks', description: '', color: '#1D9E75', is_default: false,
    ...portfolio,
  })
  const [saving, setSaving] = useState(false)
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const save = async () => {
    if (!form.name.trim()) return
    setSaving(true)
    try {
      if (isEdit) await api.put(`/journals/${portfolio.id}`, form)
      else        await api.post('/journals', form)
      onSaved()
      onClose()
    } catch (e) { console.error(e) }
    finally { setSaving(false) }
  }

  const labelStyle = { fontSize: 11, fontWeight: 600, color: 'var(--ds-text-sec)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }
  const inputStyle = {
    width: '100%', background: 'var(--ds-surface-2)', border: '1px solid var(--ds-border-strong)',
    borderRadius: 7, padding: '8px 11px', fontSize: 13, color: 'var(--ds-text)',
    outline: 'none', transition: 'border-color 0.15s', boxSizing: 'border-box',
  }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 200, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(3px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}
      onClick={onClose}>
      <div style={{
        background: 'var(--ds-surface)', border: '1px solid var(--ds-border)',
        borderRadius: 14, padding: 28, width: 460,
        display: 'flex', flexDirection: 'column', gap: 18,
        boxShadow: '0 24px 60px rgba(0,0,0,0.5)',
      }} onClick={e => e.stopPropagation()}>
        <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--ds-text)' }}>
          {isEdit ? 'Edit Portfolio' : 'New Portfolio'}
        </div>

        {/* Name */}
        <div>
          <div style={labelStyle}>Portfolio Name *</div>
          <input value={form.name} onChange={e => set('name', e.target.value)}
            placeholder="e.g. Crypto 2025, Nifty Options…"
            style={inputStyle}
            onFocus={e => e.target.style.borderColor = 'var(--ds-green)'}
            onBlur={e => e.target.style.borderColor = 'var(--ds-border-strong)'}
          />
        </div>

        {/* Market type */}
        <div>
          <div style={labelStyle}>Asset Class</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
            {MARKETS.map(m => {
              const mk = MKT[m]
              const active = form.market_type === m
              return (
                <button key={m} onClick={() => set('market_type', m)}
                  style={{
                    padding: '10px 8px', borderRadius: 8, cursor: 'pointer',
                    background: active ? mk.soft : 'var(--ds-surface-2)',
                    border: `1.5px solid ${active ? mk.color : 'var(--ds-border)'}`,
                    display: 'flex', alignItems: 'center', gap: 7, transition: 'all 0.12s',
                  }}>
                  <span style={{ fontSize: 15 }}>{mk.icon}</span>
                  <span style={{ fontSize: 12, fontWeight: 600, color: active ? mk.color : 'var(--ds-text-sec)' }}>{mk.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Color */}
        <div>
          <div style={labelStyle}>Colour</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {COLORS.map(c => (
              <button key={c} onClick={() => set('color', c)}
                style={{
                  width: 26, height: 26, borderRadius: '50%', background: c,
                  border: form.color === c ? `2px solid var(--ds-text)` : '2px solid transparent',
                  cursor: 'pointer', padding: 0, transition: 'transform 0.1s',
                  transform: form.color === c ? 'scale(1.2)' : 'scale(1)',
                }} />
            ))}
          </div>
        </div>

        {/* Description */}
        <div>
          <div style={labelStyle}>Notes (optional)</div>
          <textarea value={form.description || ''} onChange={e => set('description', e.target.value)}
            placeholder="Strategy focus, risk rules, goals…"
            rows={2}
            style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.5 }}
            onFocus={e => e.target.style.borderColor = 'var(--ds-green)'}
            onBlur={e => e.target.style.borderColor = 'var(--ds-border-strong)'}
          />
        </div>

        {/* Default toggle */}
        <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
          <div style={{
            width: 36, height: 20, borderRadius: 999,
            background: form.is_default ? 'var(--ds-green)' : 'var(--ds-surface-3)',
            border: '1px solid var(--ds-border-strong)', position: 'relative', transition: 'background 0.2s',
          }} onClick={() => set('is_default', !form.is_default)}>
            <span style={{
              position: 'absolute', top: 2, borderRadius: '50%', background: '#fff',
              width: 14, height: 14, transition: 'left 0.18s',
              left: form.is_default ? 18 : 2,
            }} />
          </div>
          <span style={{ fontSize: 12, color: 'var(--ds-text-sec)' }}>Set as default portfolio</span>
        </label>

        {/* Actions */}
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 4 }}>
          <button onClick={onClose} style={{
            padding: '8px 18px', borderRadius: 8, border: '1px solid var(--ds-border)',
            background: 'none', color: 'var(--ds-text-sec)', fontWeight: 600, fontSize: 13, cursor: 'pointer',
          }}>Cancel</button>
          <button onClick={save} disabled={saving || !form.name.trim()} style={{
            padding: '8px 22px', borderRadius: 8, border: 'none',
            background: 'var(--ds-green)', color: '#fff', fontWeight: 700, fontSize: 13, cursor: 'pointer',
            opacity: saving || !form.name.trim() ? 0.6 : 1,
          }}>{saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Portfolio'}</button>
        </div>
      </div>
    </div>
  )
}

/* ── Stat pill ───────────────────────────────────────────────── */
function Pill({ label, value, color }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <div style={{ fontSize: 11, color: 'var(--ds-text-sec)', fontWeight: 500 }}>{label}</div>
      <div style={{ fontSize: 14, fontWeight: 700, color: color || 'var(--ds-text)', fontVariantNumeric: 'tabular-nums' }}>{value}</div>
    </div>
  )
}

/* ── Portfolio card ──────────────────────────────────────────── */
function PortfolioCard({ journal, stats, isActive, onSwitch, onEdit, onDelete }) {
  const mk = MKT[journal.market_type] || MKT.other
  const pnl = stats?.total_pnl ?? null
  const pnlColor = pnl === null ? 'var(--ds-text)' : pnl >= 0 ? 'var(--ds-green)' : 'var(--ds-red)'

  return (
    <div className="gn-reveal gn-glass" style={{
      borderRadius: 13,
      border: isActive ? `1.5px solid ${journal.color || mk.color}` : '1px solid rgba(255,255,255,0.07)',
      padding: '20px 20px 16px',
      display: 'flex', flexDirection: 'column', gap: 0,
      boxShadow: isActive ? `0 0 0 3px ${journal.color || mk.color}22` : 'none',
      transition: 'box-shadow 0.18s, border-color 0.18s',
      position: 'relative',
    }}>
      {/* Active badge */}
      {isActive && (
        <div style={{
          position: 'absolute', top: 12, right: 12,
          background: journal.color || mk.color,
          color: '#fff', fontSize: 9, fontWeight: 800,
          padding: '2px 8px', borderRadius: 999,
          textTransform: 'uppercase', letterSpacing: '0.08em',
        }}>Active</div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
        <div style={{
          width: 40, height: 40, borderRadius: 10, flexShrink: 0,
          background: mk.soft, border: `1px solid ${mk.color}44`,
          display: 'grid', placeItems: 'center', fontSize: 18,
        }}>{mk.icon}</div>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--ds-text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {journal.name}
          </div>
          <div style={{ fontSize: 11, color: 'var(--ds-text-sec)', marginTop: 2 }}>{mk.label}</div>
        </div>
      </div>

      {/* P&L hero */}
      <div style={{ marginBottom: 14 }}>
        <div style={{ fontSize: 11, color: 'var(--ds-text-sec)', fontWeight: 500, marginBottom: 4 }}>Total P&L</div>
        <div style={{ fontSize: 26, fontWeight: 800, color: pnlColor, letterSpacing: '-1px', fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>
          {pnl !== null ? fmtPnl(pnl) : '—'}
        </div>
      </div>

      {/* Stats row */}
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)',
        gap: 0, padding: '12px 0',
        borderTop: '1px solid rgba(255,255,255,0.06)',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        marginBottom: 14,
      }}>
        <Pill label="Win Rate" value={stats ? `${stats.win_rate}%` : '—'} color={stats?.win_rate >= 50 ? 'var(--ds-green)' : stats ? 'var(--ds-red)' : undefined} />
        <Pill label="Trades"   value={stats?.total_trades ?? '—'} />
        <Pill label="P. Factor" value={stats?.profit_factor != null ? stats.profit_factor.toFixed(1) : '—'} color={stats?.profit_factor >= 1.5 ? 'var(--ds-green)' : stats?.profit_factor >= 1 ? 'var(--ds-text)' : stats?.profit_factor != null ? 'var(--ds-red)' : undefined} />
      </div>

      {journal.description && (
        <div style={{ fontSize: 12, color: 'var(--ds-text-sec)', lineHeight: 1.55, marginBottom: 14, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
          {journal.description}
        </div>
      )}

      {/* Actions */}
      <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
        <button
          onClick={onSwitch}
          style={{
            flex: 1, padding: '8px', borderRadius: 8, border: 'none', cursor: 'pointer',
            background: isActive ? 'rgba(255,255,255,0.06)' : journal.color || mk.color,
            color: isActive ? 'var(--ds-text-sec)' : '#fff',
            fontWeight: 700, fontSize: 12, transition: 'filter 0.12s',
          }}
          onMouseEnter={e => !isActive && (e.currentTarget.style.filter = 'brightness(1.12)')}
          onMouseLeave={e => e.currentTarget.style.filter = 'none'}
        >
          {isActive ? '✓ Selected' : 'Switch to'}
        </button>
        <button onClick={onEdit} style={{
          padding: '8px 10px', borderRadius: 8,
          background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.07)',
          color: 'var(--ds-text-sec)', cursor: 'pointer', fontSize: 13, transition: 'color 0.1s',
        }}
          onMouseEnter={e => e.currentTarget.style.color = 'var(--ds-text)'}
          onMouseLeave={e => e.currentTarget.style.color = 'var(--ds-text-sec)'}
        >
          <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11.5 2.5l2 2L5 13H3v-2L11.5 2.5z"/>
          </svg>
        </button>
        <button onClick={onDelete} style={{
          padding: '8px 10px', borderRadius: 8,
          background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.07)',
          color: 'var(--ds-text-sec)', cursor: 'pointer', fontSize: 13, transition: 'color 0.1s',
        }}
          onMouseEnter={e => e.currentTarget.style.color = 'var(--ds-red)'}
          onMouseLeave={e => e.currentTarget.style.color = 'var(--ds-text-sec)'}
        >
          <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 4h10M5 4V3h6v1M6 7v5M10 7v5M4 4l1 9h6l1-9"/>
          </svg>
        </button>
      </div>
    </div>
  )
}

/* ── New portfolio card ──────────────────────────────────────── */
function NewCard({ onClick }) {
  return (
    <button
      onClick={onClick}
      className="gn-reveal"
      style={{
        borderRadius: 13, border: '1.5px dashed rgba(255,255,255,0.12)',
        padding: '20px', background: 'none', cursor: 'pointer',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        gap: 10, minHeight: 200, transition: 'border-color 0.15s, background 0.15s',
      }}
      onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--ds-green)'; e.currentTarget.style.background = 'rgba(29,158,117,0.04)' }}
      onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.12)'; e.currentTarget.style.background = 'none' }}
    >
      <div style={{
        width: 40, height: 40, borderRadius: 10,
        background: 'var(--ds-green-soft)', border: '1px solid rgba(29,158,117,0.3)',
        display: 'grid', placeItems: 'center',
      }}>
        <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="var(--ds-green)" strokeWidth="2.2" strokeLinecap="round">
          <path d="M8 3v10M3 8h10"/>
        </svg>
      </div>
      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--ds-text-sec)' }}>New Portfolio</div>
    </button>
  )
}

/* ── Main ────────────────────────────────────────────────────── */
export default function PortfoliosPage() {
  const navigate = useNavigate()
  const { journals, activeJournal, switchJournal, addJournal, removeJournal, fetchJournals } = useJournal()
  const [statsMap, setStatsMap]   = useState({})
  const [modal,    setModal]      = useState(null) // null | 'new' | journal object
  const [loading,  setLoading]    = useState(true)

  // Fetch stats for every journal in parallel
  useEffect(() => {
    if (!journals.length) { setLoading(false); return }
    Promise.all(
      journals.map(j =>
        api.get(`/stats?journal_id=${j.id}`)
           .then(r => ({ id: j.id, data: r.data }))
           .catch(() => ({ id: j.id, data: null }))
      )
    ).then(results => {
      const m = {}
      results.forEach(r => { m[r.id] = r.data })
      setStatsMap(m)
      setLoading(false)
    })
  }, [journals])

  // Animate
  useEffect(() => {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } })
    }, { threshold: 0.04 })
    document.querySelectorAll('.gn-reveal').forEach(el => io.observe(el))
    return () => io.disconnect()
  }, [journals])

  const handleSwitch = (j) => {
    switchJournal(j)
    navigate('/app/')
  }

  const handleDelete = async (j) => {
    if (!window.confirm(`Delete "${j.name}"? All trades in this portfolio will be removed.`)) return
    try {
      await api.delete(`/journals/${j.id}`)
      removeJournal(j.id)
    } catch (e) { console.error(e) }
  }

  const handleSaved = () => fetchJournals()

  // Combined stats across all portfolios
  const totalPnl    = Object.values(statsMap).reduce((a, s) => a + (s?.total_pnl   || 0), 0)
  const totalTrades = Object.values(statsMap).reduce((a, s) => a + (s?.total_trades || 0), 0)

  return (
    <div style={{ padding: '28px', maxWidth: 1100, width: '100%' }}>

      {/* ── Header ─────────────────────────────────────────── */}
      <div className="gn-reveal" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 28, gap: 16, flexWrap: 'wrap' }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--ds-green)', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 8 }}>
            Portfolios
          </div>
          <h1 style={{ fontSize: 26, fontWeight: 800, color: 'var(--ds-text)', margin: '0 0 6px', letterSpacing: '-0.4px' }}>
            Your trading portfolios
          </h1>
          <p style={{ fontSize: 13, color: 'var(--ds-text-sec)', margin: 0 }}>
            Separate P&L, analytics and trade history per asset class.
          </p>
        </div>
        <button
          onClick={() => setModal('new')}
          style={{
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '9px 18px', background: 'var(--ds-green)', border: 'none',
            borderRadius: 9, color: '#fff', fontWeight: 700, fontSize: 13, cursor: 'pointer',
            transition: 'filter 0.12s', flexShrink: 0,
          }}
          onMouseEnter={e => e.currentTarget.style.filter = 'brightness(1.1)'}
          onMouseLeave={e => e.currentTarget.style.filter = 'none'}
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M8 3v10M3 8h10"/></svg>
          New Portfolio
        </button>
      </div>

      {/* ── Overview strip ─────────────────────────────────── */}
      {journals.length > 0 && (
        <div className="gn-reveal gn-glass" style={{
          borderRadius: 11, border: '1px solid rgba(255,255,255,0.07)',
          padding: '14px 20px', marginBottom: 24,
          display: 'flex', gap: 32, flexWrap: 'wrap',
        }}>
          <div>
            <div style={{ fontSize: 11, color: 'var(--ds-text-sec)', fontWeight: 500, marginBottom: 3 }}>Combined P&L</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: totalPnl >= 0 ? 'var(--ds-green)' : 'var(--ds-red)', letterSpacing: '-0.5px', fontVariantNumeric: 'tabular-nums' }}>
              {fmtPnl(totalPnl)}
            </div>
          </div>
          <div style={{ width: 1, background: 'rgba(255,255,255,0.07)', alignSelf: 'stretch' }} />
          <div>
            <div style={{ fontSize: 11, color: 'var(--ds-text-sec)', fontWeight: 500, marginBottom: 3 }}>Total Trades</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--ds-text)', letterSpacing: '-0.5px' }}>{totalTrades}</div>
          </div>
          <div style={{ width: 1, background: 'rgba(255,255,255,0.07)', alignSelf: 'stretch' }} />
          <div>
            <div style={{ fontSize: 11, color: 'var(--ds-text-sec)', fontWeight: 500, marginBottom: 3 }}>Portfolios</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--ds-text)', letterSpacing: '-0.5px' }}>{journals.length}</div>
          </div>
          <div style={{ width: 1, background: 'rgba(255,255,255,0.07)', alignSelf: 'stretch' }} />
          <div>
            <div style={{ fontSize: 11, color: 'var(--ds-text-sec)', fontWeight: 500, marginBottom: 3 }}>Active</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginTop: 3 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: activeJournal?.color || 'var(--ds-green)', display: 'inline-block', flexShrink: 0 }} />
              <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--ds-text)' }}>{activeJournal?.name || '—'}</span>
            </div>
          </div>
        </div>
      )}

      {/* ── Grid ───────────────────────────────────────────── */}
      {loading ? (
        <div className="loading">Loading portfolios…</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 }}>
          {journals.map((j, i) => (
            <div key={j.id} className="gn-reveal" style={{ animationDelay: `${i * 50}ms` }}>
              <PortfolioCard
                journal={j}
                stats={statsMap[j.id]}
                isActive={activeJournal?.id === j.id}
                onSwitch={() => handleSwitch(j)}
                onEdit={() => setModal(j)}
                onDelete={() => handleDelete(j)}
              />
            </div>
          ))}
          <div className="gn-reveal" style={{ animationDelay: `${journals.length * 50}ms` }}>
            <NewCard onClick={() => setModal('new')} />
          </div>
        </div>
      )}

      {/* ── Empty state ─────────────────────────────────────── */}
      {!loading && journals.length === 0 && (
        <div className="gn-reveal" style={{
          textAlign: 'center', padding: '60px 28px',
          background: 'var(--ds-surface)', border: '1px solid var(--ds-border)', borderRadius: 14,
        }}>
          <div style={{ fontSize: 40, marginBottom: 14 }}>📂</div>
          <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--ds-text)', marginBottom: 8 }}>No portfolios yet</div>
          <div style={{ fontSize: 13, color: 'var(--ds-text-sec)', marginBottom: 22 }}>Create your first portfolio to start tracking trades.</div>
          <button onClick={() => setModal('new')} style={{
            padding: '10px 24px', background: 'var(--ds-green)', border: 'none',
            borderRadius: 9, color: '#fff', fontWeight: 700, fontSize: 13, cursor: 'pointer',
          }}>Create Portfolio</button>
        </div>
      )}

      {/* ── Modal ──────────────────────────────────────────── */}
      {modal !== null && (
        <PortfolioModal
          portfolio={modal === 'new' ? null : modal}
          onClose={() => setModal(null)}
          onSaved={handleSaved}
        />
      )}
    </div>
  )
}
