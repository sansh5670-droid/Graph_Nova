import { useState, useEffect } from 'react'
import api from '../api.js'

const TIMEFRAMES = ['1m','3m','5m','15m','30m','1h','4h','Daily','Weekly']
const MARKETS    = ['stocks','options','futures','crypto','forex','other']
const MKT_ICON   = { stocks:'📈', options:'⚡', futures:'🔮', crypto:'₿', forex:'💱', other:'📊' }

function fmtINR(v) {
  const a = Math.abs(v)
  if (a >= 1e5) return '₹' + (a / 1e5).toFixed(1) + 'L'
  return '₹' + a.toLocaleString('en-IN', { maximumFractionDigits: 0 })
}

/* ── Strategy modal ─────────────────────────────────────────── */
function StrategyModal({ strategy, onClose, onSaved }) {
  const isEdit = !!strategy?.id
  const [form, setForm] = useState({
    name: '', description: '', timeframe: '', market_type: 'stocks',
    ...strategy,
  })
  const [saving, setSaving] = useState(false)
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const save = async () => {
    if (!form.name.trim()) return
    setSaving(true)
    try {
      isEdit
        ? await api.put(`/strategies/${strategy.id}`, form)
        : await api.post('/strategies', form)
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
    <div style={{ position: 'fixed', inset: 0, zIndex: 200, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(2px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}
      onClick={onClose}>
      <div className="st-modal" style={{
        background: 'var(--ds-surface)', border: '1px solid var(--ds-border)',
        borderRadius: 14, padding: 28, width: 480, display: 'flex', flexDirection: 'column', gap: 18,
        boxShadow: '0 24px 60px rgba(0,0,0,0.5)',
      }} onClick={e => e.stopPropagation()}>
        <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--ds-text)' }}>{isEdit ? 'Edit Strategy' : 'New Strategy'}</div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Name */}
          <div>
            <div style={labelStyle}>Strategy Name *</div>
            <input value={form.name} onChange={e => set('name', e.target.value)} placeholder="e.g. EMA Breakout"
              style={inputStyle}
              onFocus={e => e.target.style.borderColor = 'var(--ds-green)'}
              onBlur={e => e.target.style.borderColor = 'var(--ds-border-strong)'}
            />
          </div>

          {/* Timeframe + Market */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <div style={labelStyle}>Timeframe</div>
              <select value={form.timeframe} onChange={e => set('timeframe', e.target.value)}
                style={{ ...inputStyle, cursor: 'pointer', appearance: 'none' }}>
                <option value="">— select —</option>
                {TIMEFRAMES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <div style={labelStyle}>Market</div>
              <select value={form.market_type} onChange={e => set('market_type', e.target.value)}
                style={{ ...inputStyle, cursor: 'pointer', appearance: 'none' }}>
                {MARKETS.map(m => <option key={m} value={m}>{MKT_ICON[m]} {m.charAt(0).toUpperCase() + m.slice(1)}</option>)}
              </select>
            </div>
          </div>

          {/* Description */}
          <div>
            <div style={labelStyle}>Description / Rules</div>
            <textarea value={form.description || ''} onChange={e => set('description', e.target.value)}
              placeholder="Describe your setup, entry/exit rules, conditions…"
              rows={5}
              style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.6, fontFamily: 'inherit' }}
              onFocus={e => e.target.style.borderColor = 'var(--ds-green)'}
              onBlur={e => e.target.style.borderColor = 'var(--ds-border-strong)'}
            />
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <button onClick={onClose} style={{
            background: 'none', border: '1px solid var(--ds-border)', borderRadius: 7,
            padding: '8px 16px', fontSize: 13, color: 'var(--ds-text-sec)', cursor: 'pointer',
          }}>Cancel</button>
          <button onClick={save} disabled={!form.name.trim() || saving} style={{
            background: 'var(--ds-green)', color: '#fff', border: 'none',
            borderRadius: 7, padding: '8px 18px', fontSize: 13, fontWeight: 600, cursor: 'pointer',
            opacity: (!form.name.trim() || saving) ? 0.5 : 1,
          }}>{saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create strategy'}</button>
        </div>
      </div>
    </div>
  )
}

/* ── Strategy card ──────────────────────────────────────────── */
function StrategyCard({ strategy, stats, onEdit, onDelete }) {
  const s = stats || {}
  const pfColor = !s.profit_factor ? 'var(--ds-text-sec)'
    : s.profit_factor >= 1.5 ? 'var(--ds-green)'
    : s.profit_factor >= 1   ? 'var(--ds-text)'
    : 'var(--ds-red)'

  return (
    <div style={{
      background: 'var(--ds-surface)', border: '1px solid var(--ds-border)',
      borderRadius: 12, padding: '18px 20px',
      display: 'flex', flexDirection: 'column', gap: 12,
      transition: 'background 0.15s, border-color 0.15s, box-shadow 0.15s',
    }}
      onMouseEnter={e => e.currentTarget.style.boxShadow = '0 4px 16px rgba(0,0,0,0.12)'}
      onMouseLeave={e => e.currentTarget.style.boxShadow = 'none'}
    >
      {/* Top row */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
        <div style={{ fontSize: 22, lineHeight: 1, marginTop: 1 }}>{MKT_ICON[strategy.market_type] || '📊'}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--ds-text)', marginBottom: 3 }}>{strategy.name}</div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {strategy.timeframe && (
              <span style={{ fontSize: 10, padding: '1px 7px', borderRadius: 4, background: 'var(--ds-surface-2)', border: '1px solid var(--ds-border)', color: 'var(--ds-text-sec)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {strategy.timeframe}
              </span>
            )}
            <span style={{ fontSize: 10, padding: '1px 7px', borderRadius: 4, background: 'var(--ds-surface-2)', border: '1px solid var(--ds-border)', color: 'var(--ds-text-sec)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {strategy.market_type}
            </span>
          </div>
        </div>
        {/* Action buttons */}
        <div style={{ display: 'flex', gap: 4 }}>
          <button onClick={() => onEdit(strategy)} style={{
            background: 'none', border: '1px solid var(--ds-border)', borderRadius: 5,
            width: 28, height: 28, cursor: 'pointer', fontSize: 13, color: 'var(--ds-text-sec)',
            display: 'grid', placeItems: 'center', transition: 'background 0.1s, color 0.1s',
          }}
            onMouseEnter={e => { e.currentTarget.style.background = 'var(--ds-hover)'; e.currentTarget.style.color = 'var(--ds-text)' }}
            onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = 'var(--ds-text-sec)' }}
            title="Edit">✎</button>
          <button onClick={() => onDelete(strategy.id)} style={{
            background: 'none', border: '1px solid var(--ds-border)', borderRadius: 5,
            width: 28, height: 28, cursor: 'pointer', fontSize: 13, color: 'var(--ds-text-sec)',
            display: 'grid', placeItems: 'center', transition: 'background 0.1s, color 0.1s',
          }}
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(224,84,84,0.08)'; e.currentTarget.style.color = 'var(--ds-red)' }}
            onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = 'var(--ds-text-sec)' }}
            title="Delete">✕</button>
        </div>
      </div>

      {/* Description */}
      {strategy.description && (
        <div style={{ fontSize: 12, color: 'var(--ds-text-sec)', lineHeight: 1.6, borderTop: '1px solid var(--ds-border)', paddingTop: 10 }}>
          {strategy.description}
        </div>
      )}

      {/* Stats (if traded) */}
      {s.total_trades > 0 && (
        <div className="st-card-stats" style={{
          display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 0, borderTop: '1px solid var(--ds-border)', paddingTop: 10,
        }}>
          {[
            { label: 'Trades',   value: s.total_trades,         color: 'var(--ds-text)'     },
            { label: 'Win Rate', value: `${s.win_rate}%`,       color: s.win_rate >= 50 ? 'var(--ds-green)' : 'var(--ds-red)' },
            { label: 'P. Factor', value: s.profit_factor != null ? `${s.profit_factor}×` : '—', color: pfColor },
            { label: 'Net P&L',  value: s.total_pnl >= 0 ? `+${fmtINR(s.total_pnl)}` : `−${fmtINR(Math.abs(s.total_pnl))}`, color: s.total_pnl >= 0 ? 'var(--ds-green)' : 'var(--ds-red)' },
          ].map(({ label, value, color }) => (
            <div key={label} style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 10, color: 'var(--ds-text-sec)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 3 }}>{label}</div>
              <div style={{ fontSize: 14, fontWeight: 700, color, fontVariantNumeric: 'tabular-nums' }}>{value}</div>
            </div>
          ))}
        </div>
      )}
      {!s.total_trades && (
        <div style={{ fontSize: 11, color: 'var(--ds-text-muted)', borderTop: '1px solid var(--ds-border)', paddingTop: 10, fontStyle: 'italic' }}>
          No trades tagged with this strategy yet
        </div>
      )}
    </div>
  )
}

/* ── Main ────────────────────────────────────────────────────── */
export default function StrategiesPage() {
  const [strategies, setStrategies] = useState([])
  const [statsMap,   setStatsMap]   = useState({})
  const [loading,    setLoading]    = useState(true)
  const [modal,      setModal]      = useState(null)  // null | 'new' | strategy object

  const load = async () => {
    try {
      const [strRes, statsRes] = await Promise.all([
        api.get('/strategies'),
        api.get('/stats/strategy'),
      ])
      setStrategies(Array.isArray(strRes.data) ? strRes.data : [])
      const map = {}
      ;(Array.isArray(statsRes.data) ? statsRes.data : []).forEach(s => { map[s.strategy] = s })
      setStatsMap(map)
    } catch (e) {
      console.error('Strategies load error:', e)
      setStrategies([])
      setStatsMap({})
    }
  }

  useEffect(() => { load().finally(() => setLoading(false)) }, [])

  const onDelete = async id => {
    if (!window.confirm('Delete this strategy?')) return
    await api.delete(`/strategies/${id}`)
    await load()
  }

  if (loading) return <div className="loading">Loading strategies…</div>

  return (
    <div className="gn-page" style={{ maxWidth: 1100 }}>
      {/* Header */}
      <div className="gn-reveal st-page-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 }}>
        <div>
          <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--ds-text)', letterSpacing: '-0.3px' }}>Strategies</div>
          <div style={{ fontSize: 13, color: 'var(--ds-text-sec)', marginTop: 2 }}>
            {strategies.length} saved strateg{strategies.length === 1 ? 'y' : 'ies'}
          </div>
        </div>
        <button onClick={() => setModal('new')} style={{
          display: 'flex', alignItems: 'center', gap: 7,
          background: 'var(--ds-green)', color: '#fff', border: 'none',
          borderRadius: 8, padding: '9px 18px', fontSize: 13, fontWeight: 600, cursor: 'pointer',
          transition: 'filter 0.12s',
        }}
          onMouseEnter={e => e.currentTarget.style.filter = 'brightness(1.1)'}
          onMouseLeave={e => e.currentTarget.style.filter = 'none'}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M7 1v12M1 7h12"/></svg>
          New Strategy
        </button>
      </div>

      {strategies.length === 0 ? (
        <div className="gn-reveal" style={{
          background: 'var(--ds-surface)', border: '1px solid var(--ds-border)',
          borderRadius: 12, padding: '64px 32px', textAlign: 'center',
        }}>
          <div style={{ fontSize: 40, marginBottom: 16 }}>🎯</div>
          <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--ds-text)', marginBottom: 8 }}>No strategies yet</div>
          <div style={{ fontSize: 13, color: 'var(--ds-text-sec)', marginBottom: 24 }}>
            Document your trading strategies to track their performance over time
          </div>
          <button onClick={() => setModal('new')} style={{
            background: 'var(--ds-green)', color: '#fff', border: 'none',
            borderRadius: 8, padding: '10px 24px', fontSize: 14, fontWeight: 600, cursor: 'pointer',
          }}>Create your first strategy</button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}>
          {strategies.map((s, i) => (
            <div key={s.id} className="gn-reveal" style={{ animationDelay: `${i * 50}ms` }}>
              <StrategyCard
                strategy={s}
                stats={statsMap[s.name]}
                onEdit={s => setModal(s)}
                onDelete={onDelete}
              />
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {modal && (
        <StrategyModal
          strategy={modal === 'new' ? null : modal}
          onClose={() => setModal(null)}
          onSaved={load}
        />
      )}
    </div>
  )
}
