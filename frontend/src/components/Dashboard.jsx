import { useState, useEffect, useRef, useCallback } from 'react'
import Plot from 'react-plotly.js'
import api from '../api.js'
import { useJournal } from '../context/JournalContext.jsx'
import { useMarketData } from '../hooks/useMarketData.js'
import { useTheme } from '../hooks/useTheme.js'

/* ── Helpers ──────────────────────────────────────────────────── */
const fmtINR = (n) => {
  const neg = n < 0
  const abs = Math.abs(n)
  const s = abs.toLocaleString('en-IN', { maximumFractionDigits: 0 })
  return (neg ? '−' : '') + '₹' + s
}

const todayStr = () =>
  new Date().toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  })

function fmtPrice(n) {
  if (n === undefined || n === null) return '—'
  if (n >= 1000) return n.toLocaleString('en-IN', { maximumFractionDigits: 2 })
  return n.toFixed(2)
}

/* ── Count-up hook ────────────────────────────────────────────── */
function useCountUp(target, duration = 900) {
  const [v, setV] = useState(0)
  useEffect(() => {
    let raf
    const start = performance.now()
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      setV(target * eased)
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, duration])
  return v
}

/* ── Ticker strip ────────────────────────────────────────────── */
function TickerArrow({ up }) {
  return (
    <svg width="9" height="9" viewBox="0 0 10 10" aria-hidden="true" style={{ flexShrink: 0 }}>
      <path
        d={up ? 'M5 2 L9 8 L1 8 Z' : 'M5 8 L1 2 L9 2 Z'}
        fill={up ? 'var(--ds-green)' : 'var(--ds-red)'}
      />
    </svg>
  )
}

function TickerStrip({ quotes }) {
  const items = [...quotes, ...quotes] // duplicate for seamless loop
  return (
    <div
      className="gn-ticker-strip"
      style={{
        position: 'relative',
        borderBottom: '1px solid var(--ds-border)',
        background: 'var(--ds-bg)',
        overflow: 'hidden',
        height: 36,
        display: 'flex',
        alignItems: 'center',
        transition: 'background 0.15s, border-color 0.15s',
      }}
    >
      {/* fade edges */}
      <span style={{
        position: 'absolute', left: 0, top: 0, bottom: 0, width: 48,
        background: 'linear-gradient(to right, var(--ds-bg), transparent)',
        zIndex: 2, pointerEvents: 'none',
      }} />
      <span style={{
        position: 'absolute', right: 0, top: 0, bottom: 0, width: 48,
        background: 'linear-gradient(to left, var(--ds-bg), transparent)',
        zIndex: 2, pointerEvents: 'none',
      }} />

      {/* LIVE pin */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 6,
        padding: '0 14px',
        borderRight: '1px solid var(--ds-border)',
        height: '100%',
        background: 'var(--ds-bg)',
        position: 'relative',
        zIndex: 3,
        flexShrink: 0,
      }}>
        <span className="gn-live-dot" />
        <span style={{
          fontSize: 10, fontWeight: 600, letterSpacing: '1.5px',
          color: 'var(--ds-text-sec)', textTransform: 'uppercase',
        }}>Live</span>
      </div>

      {/* scrolling track */}
      <div className="gn-ticker-track">
        {items.map((q, i) => (
          <span key={i} style={{
            display: 'inline-flex', alignItems: 'center', gap: 7,
            padding: '0 22px',
            borderRight: '1px solid var(--ds-border)',
            fontSize: 12,
            color: 'var(--ds-text-sec)',
            fontVariantNumeric: 'tabular-nums',
            whiteSpace: 'nowrap',
          }}>
            <span style={{ color: 'var(--ds-text)', fontWeight: 500, letterSpacing: '0.2px' }}>
              {q.name}
            </span>
            <span>₹{fmtPrice(q.price)}</span>
            <TickerArrow up={q.up} />
            <span style={{ color: q.up ? 'var(--ds-green)' : 'var(--ds-red)' }}>
              {q.up ? '+' : '−'}{Math.abs(q.change_pct).toFixed(2)}%
            </span>
          </span>
        ))}
      </div>
    </div>
  )
}

/* ── Stat card ────────────────────────────────────────────────── */
function StatCard({ label, value, valueTone, sub, subTone, sparkline, delay = 0 }) {
  const valueColor =
    valueTone === 'green' ? 'var(--ds-green)' :
    valueTone === 'red'   ? 'var(--ds-red)'   :
    'var(--ds-text)'

  const subColor =
    subTone === 'green' ? 'var(--ds-green)' :
    subTone === 'red'   ? 'var(--ds-red)'   :
    'var(--ds-text-muted)'

  return (
    <div
      className="gn-reveal"
      style={{
        background: 'var(--ds-surface)',
        border: '1px solid var(--ds-border)',
        borderRadius: 8,
        padding: 20,
        position: 'relative',
        overflow: 'hidden',
        animationDelay: `${delay}ms`,
        transition: 'border-color 0.15s, background 0.15s',
      }}
      onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--ds-border-strong)'}
      onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--ds-border)'}
    >
      {sparkline && (
        <div style={{ position: 'absolute', right: 14, top: 14, opacity: 0.85 }}>
          {sparkline}
        </div>
      )}
      <div style={{
        fontSize: 11, fontWeight: 500, color: 'var(--ds-text-sec)',
        textTransform: 'uppercase', letterSpacing: '1px',
      }}>{label}</div>
      <div style={{
        fontSize: 24, fontWeight: 600, letterSpacing: '-0.5px',
        color: valueColor, marginTop: 10, marginBottom: 6,
        fontVariantNumeric: 'tabular-nums',
      }}>{value}</div>
      <div style={{ fontSize: 12, color: subColor, fontVariantNumeric: 'tabular-nums' }}>
        {sub}
      </div>
    </div>
  )
}

/* small win-streak WWWW indicator */
function StreakIndicator({ count, type }) {
  if (!count || !type) return null
  const isWin = type === 'win'
  const color = isWin ? 'var(--ds-green)' : 'var(--ds-red)'
  const soft = isWin ? 'var(--ds-green-soft)' : 'rgba(224,84,84,0.1)'
  const letter = isWin ? 'W' : 'L'
  return (
    <div style={{ display: 'flex', gap: 3 }}>
      {Array.from({ length: Math.min(count, 5) }).map((_, i) => (
        <span key={i} style={{
          width: 10, height: 14,
          background: soft,
          border: `1px solid ${color}`,
          color,
          fontSize: 9, fontWeight: 600,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          borderRadius: 2,
        }}>{letter}</span>
      ))}
    </div>
  )
}

/* ── Stats grid ──────────────────────────────────────────────── */
function StatsGrid({ stats }) {
  const totalPnl = useCountUp(stats?.total_pnl || 0)
  const winRate  = useCountUp(stats?.win_rate  || 0)
  const avgPnl   = useCountUp(stats?.avg_pnl   || 0)
  const bestVal  = useCountUp(stats?.best_trade || 0)

  const streakType = stats?.streak_type || ''
  const streakCount = stats?.current_streak || 0
  const worstRaw = stats?.worst_trade || 0

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
      gap: 16,
      marginBottom: 24,
    }}>
      <StatCard
        delay={0}
        label="Total P&L"
        value={fmtINR(Math.round(totalPnl))}
        valueTone="green"
        sub={stats?.total_trades ? `${stats.total_trades} trades logged` : 'No trades yet'}
        subTone={stats?.total_pnl > 0 ? 'green' : 'none'}
      />
      <StatCard
        delay={60}
        label="Win Rate"
        value={`${Math.round(winRate)}%`}
        sub={`${stats?.total_wins || 0}W / ${stats?.total_losses || 0}L`}
      />
      <StatCard
        delay={120}
        label="Avg P&L / Trade"
        value={fmtINR(Math.round(avgPnl))}
        valueTone={(stats?.avg_pnl || 0) >= 0 ? 'none' : 'red'}
        sub="per trade"
      />
      <StatCard
        delay={180}
        label="Current Streak"
        value={streakCount ? `${streakCount}${streakType === 'win' ? 'W' : 'L'}` : '—'}
        valueTone={streakType === 'win' ? 'green' : streakType === 'loss' ? 'red' : 'none'}
        sub={streakType ? `${streakType} streak` : 'no streak'}
        sparkline={<StreakIndicator count={streakCount} type={streakType} />}
      />
      <StatCard
        delay={240}
        label="Best Trade"
        value={stats?.best_trade ? fmtINR(Math.round(bestVal)) : '—'}
        valueTone="green"
        sub={stats?.best_trade_meta || ''}
      />
      <StatCard
        delay={300}
        label="Worst Trade"
        value={worstRaw ? `−${fmtINR(Math.abs(worstRaw))}` : '—'}
        valueTone={worstRaw ? 'red' : 'none'}
        sub={stats?.worst_trade_meta || ''}
      />
    </div>
  )
}

/* ── Equity curve ────────────────────────────────────────────── */
function EquityCurve({ equity, theme }) {
  const [range, setRange] = useState('M')

  const isLight = theme === 'light'
  const greenStroke = isLight ? '#0F6E56' : '#1D9E75'
  const gridColor   = isLight ? '#e5e5e5' : '#1f1f1f'
  const tickColor   = isLight ? '#888888' : '#666666'

  const latest = equity.length ? equity[equity.length - 1].cumulative_pnl : 0
  const prev   = equity.length > 1 ? equity[equity.length - 2].cumulative_pnl : 0
  const delta  = latest - prev
  const deltaPct = prev ? ((delta / Math.abs(prev)) * 100).toFixed(2) : '0.00'

  const data = [{
    x: equity.map(p => p.date),
    y: equity.map(p => p.cumulative_pnl),
    type: 'scatter',
    mode: 'lines+markers',
    line: { color: greenStroke, width: 1.5, shape: 'spline', smoothing: 0.6 },
    marker: { color: greenStroke, size: 0 },
    fill: 'tozeroy',
    fillcolor: isLight ? 'rgba(15,110,86,0.07)' : 'rgba(29,158,117,0.07)',
    hovertemplate: '<b>%{x}</b><br>₹%{y:,}<extra></extra>',
    hoverlabel: {
      bgcolor: '#0a0a0a',
      bordercolor: greenStroke,
      font: { color: '#f0f0f0', size: 12 },
    },
  }]

  const layout = {
    margin: { l: 56, r: 16, t: 8, b: 32 },
    paper_bgcolor: 'rgba(0,0,0,0)',
    plot_bgcolor:  'rgba(0,0,0,0)',
    xaxis: {
      showgrid: false, showline: false, zeroline: false,
      tickfont: { color: tickColor, size: 11 },
    },
    yaxis: {
      showgrid: false, zeroline: false, showline: false,
      tickfont: { color: tickColor, size: 11 },
      tickprefix: '₹', tickformat: ',.0f',
    },
    showlegend: false,
    hovermode: 'x unified',
  }

  if (!equity.length) {
    return (
      <div className="gn-reveal" style={{
        background: 'var(--ds-surface)',
        border: '1px solid var(--ds-border)',
        borderRadius: 8, padding: 20, marginBottom: 24,
        animationDelay: '360ms',
        minHeight: 180,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: 'var(--ds-text-muted)', fontSize: 13,
        transition: 'background 0.15s, border-color 0.15s',
      }}>
        Log trades to see your equity curve
      </div>
    )
  }

  return (
    <div className="gn-reveal" style={{
      background: 'var(--ds-surface)',
      border: '1px solid var(--ds-border)',
      borderRadius: 8, padding: 20, marginBottom: 24,
      animationDelay: '360ms',
      transition: 'background 0.15s, border-color 0.15s',
    }}>
      {/* Header row */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
        <div>
          <div style={{
            fontSize: 11, fontWeight: 500, color: 'var(--ds-text-sec)',
            textTransform: 'uppercase', letterSpacing: '1px', marginBottom: 8,
          }}>Equity Curve</div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
            <span style={{
              fontSize: 22, fontWeight: 600, letterSpacing: '-0.5px',
              color: 'var(--ds-text)', fontVariantNumeric: 'tabular-nums',
            }}>{fmtINR(latest)}</span>
            {delta !== 0 && (
              <span style={{ fontSize: 12, color: delta >= 0 ? 'var(--ds-green)' : 'var(--ds-red)', fontVariantNumeric: 'tabular-nums' }}>
                {delta >= 0 ? '↑' : '↓'} {fmtINR(Math.abs(delta))} ({deltaPct}%)
              </span>
            )}
          </div>
        </div>
        {/* D/W/M tabs */}
        <div style={{ display: 'flex', gap: 16 }}>
          {['D', 'W', 'M'].map(r => (
            <button key={r} onClick={() => setRange(r)} style={{
              background: 'transparent',
              border: 'none',
              color: r === range ? 'var(--ds-text)' : 'var(--ds-text-sec)',
              fontSize: 12, fontWeight: 500, padding: '4px 0', cursor: 'pointer',
              borderBottom: r === range ? '1.5px solid var(--ds-green)' : '1.5px solid transparent',
              transition: 'color 0.12s, border-color 0.12s',
            }}>{r}</button>
          ))}
        </div>
      </div>

      <Plot
        data={data}
        layout={{ ...layout, height: 260 }}
        config={{ displayModeBar: false, responsive: true }}
        style={{ width: '100%' }}
        useResizeHandler
      />
    </div>
  )
}

/* ── Trade badges ────────────────────────────────────────────── */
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
      border: `1px solid ${t.b}`,
      color: t.c,
      background: 'transparent',
      borderRadius: 4,
      padding: '2px 8px',
      fontSize: 11, fontWeight: 500,
      letterSpacing: '0.2px', lineHeight: 1.4,
    }}>{t.label}</span>
  )
}

function StrategyTag({ children }) {
  if (!children) return <span style={{ color: 'var(--ds-text-muted)' }}>—</span>
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center',
      border: '1px solid var(--ds-border)',
      color: 'var(--ds-text-sec)',
      borderRadius: 4,
      padding: '2px 7px',
      fontSize: 11, lineHeight: 1.4,
    }}>{children}</span>
  )
}

/* ── Recent trades table ─────────────────────────────────────── */
function RecentTradesTable({ trades, onDelete }) {
  const cols = ['Date', 'Instrument', 'Direction', 'Entry', 'Exit', 'Qty', 'P&L', 'Outcome', 'Strategy', '']
  const thStyle = {
    fontSize: 11, fontWeight: 500, color: 'var(--ds-text-sec)',
    textTransform: 'uppercase', letterSpacing: '0.6px',
    padding: '10px 20px',
    borderBottom: '1px solid var(--ds-border)',
    background: 'var(--ds-surface)',
    whiteSpace: 'nowrap',
  }
  const tdBase = {
    fontSize: 13, color: 'var(--ds-text)',
    padding: '12px 20px',
    fontVariantNumeric: 'tabular-nums',
    borderBottom: '1px solid var(--ds-border)',
  }

  if (!trades.length) {
    return (
      <section className="gn-reveal" style={{ animationDelay: '440ms' }}>
        <div style={{ fontSize: 11, fontWeight: 500, color: 'var(--ds-text-sec)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: 10 }}>
          Recent Trades
        </div>
        <div style={{
          background: 'var(--ds-surface)',
          border: '1px solid var(--ds-border)',
          borderRadius: 8,
          minHeight: 280,
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
          gap: 12, padding: 40,
          transition: 'background 0.15s, border-color 0.15s',
        }}>
          <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--ds-text)' }}>No trades logged yet</div>
          <div style={{ fontSize: 13, color: 'var(--ds-text-sec)' }}>Log your first trade to get started</div>
        </div>
      </section>
    )
  }

  return (
    <section className="gn-reveal" style={{ animationDelay: '440ms' }}>
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        marginBottom: 10,
      }}>
        <div style={{ fontSize: 11, fontWeight: 500, color: 'var(--ds-text-sec)', textTransform: 'uppercase', letterSpacing: '1px' }}>
          Recent Trades
        </div>
      </div>
      <div style={{
        background: 'var(--ds-surface)',
        border: '1px solid var(--ds-border)',
        borderRadius: 8,
        overflow: 'hidden',
        transition: 'background 0.15s, border-color 0.15s',
      }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                {cols.map((c, i) => (
                  <th key={i} style={{
                    ...thStyle,
                    textAlign: ['Entry', 'Exit', 'Qty', 'P&L'].includes(c) ? 'right' : 'left',
                  }}>{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {trades.map((t, i) => {
                const last = i === trades.length - 1
                const rb = last ? 'none' : '1px solid var(--ds-border)'
                const pnlColor = t.pnl >= 0 ? 'var(--ds-green)' : 'var(--ds-red)'
                const pnlText  = t.pnl >= 0 ? `+${fmtINR(t.pnl)}` : `−${fmtINR(Math.abs(t.pnl))}`
                const dateStr  = t.date
                  ? new Date(t.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
                  : '—'

                return (
                  <tr
                    key={t.id}
                    style={{ transition: 'background 0.12s' }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--ds-hover)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  >
                    <td style={{ ...tdBase, borderBottom: rb, color: 'var(--ds-text-sec)' }}>{dateStr}</td>
                    <td style={{ ...tdBase, borderBottom: rb, fontWeight: 500 }}>{t.instrument}</td>
                    <td style={{ ...tdBase, borderBottom: rb }}>
                      <Badge kind={t.direction} />
                    </td>
                    <td style={{ ...tdBase, borderBottom: rb, textAlign: 'right', color: 'var(--ds-text-sec)' }}>
                      ₹{t.entry_price?.toLocaleString('en-IN')}
                    </td>
                    <td style={{ ...tdBase, borderBottom: rb, textAlign: 'right', color: 'var(--ds-text-sec)' }}>
                      ₹{t.exit_price?.toLocaleString('en-IN')}
                    </td>
                    <td style={{ ...tdBase, borderBottom: rb, textAlign: 'right', color: 'var(--ds-text-sec)' }}>
                      {t.quantity}
                    </td>
                    <td style={{ ...tdBase, borderBottom: rb, textAlign: 'right', color: pnlColor, fontWeight: 500 }}>
                      {pnlText}
                    </td>
                    <td style={{ ...tdBase, borderBottom: rb }}>
                      <Badge kind={t.outcome} />
                    </td>
                    <td style={{ ...tdBase, borderBottom: rb }}>
                      <StrategyTag>{t.strategy}</StrategyTag>
                    </td>
                    <td style={{ ...tdBase, borderBottom: rb }}>
                      <button
                        onClick={() => onDelete(t.id)}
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
    </section>
  )
}

/* ── Trade-log step wizard ───────────────────────────────────── */

// Step definitions — each describes how to render that question
const STEPS = [
  {
    id: 'instrument',
    q: 'What did you trade?',
    type: 'text',
    placeholder: 'e.g. NIFTY, BANKNIFTY, RELIANCE',
    hint: 'Type a symbol or pick a recent one',
  },
  {
    id: 'direction',
    q: 'Which direction?',
    type: 'cards',
    options: [
      { value: 'Long',  icon: '↑', desc: 'Bought · Bullish' },
      { value: 'Short', icon: '↓', desc: 'Sold · Bearish'   },
    ],
  },
  {
    id: 'entry_price',
    q: 'Entry price?',
    type: 'number',
    placeholder: 'e.g. 22500',
    prefix: '₹',
  },
  {
    id: 'exit_price',
    q: 'Exit price?',
    type: 'number',
    placeholder: 'e.g. 22680',
    prefix: '₹',
  },
  {
    id: 'quantity',
    q: 'Quantity?',
    type: 'number',
    placeholder: 'Lots / shares',
    quickPick: [1, 2, 5, 10, 25, 50, 100],
  },
  {
    id: 'trade_type',
    q: 'Trade type?',
    type: 'chips',
    options: ['Intraday', 'Swing', 'Positional'],
  },
  {
    id: 'strategy',
    q: 'Which setup?',
    type: 'chips',
    options: [], // filled from user strategies at runtime
    allowCustom: true,
    placeholder: 'Or type a custom setup…',
  },
  {
    id: 'emotion',
    q: 'How were you feeling?',
    type: 'chips',
    options: ['Calm', 'Confident', 'Focused', 'Anxious', 'FOMO', 'Fearful', 'Greedy', 'Neutral', 'Frustrated', 'Excited'],
  },
  {
    id: 'rule_violation',
    q: 'Any rule violations?',
    type: 'chips',
    options: ['None', 'Chased entry', 'Moved SL', 'Overtraded', 'No plan', 'Oversized position', 'Revenge trade', 'Early exit', 'Ignored signal'],
  },
]

// Shared chip button
function Chip({ label, selected, onClick, green }) {
  const base = {
    padding: '8px 16px', borderRadius: 6, fontSize: 13, fontWeight: 500,
    cursor: 'pointer', border: '1px solid', transition: 'all 0.12s',
    whiteSpace: 'nowrap',
  }
  if (selected || green) return (
    <button onClick={onClick} style={{
      ...base,
      background: 'var(--ds-green-soft)',
      borderColor: 'var(--ds-green)',
      color: 'var(--ds-green)',
    }}>{label}</button>
  )
  return (
    <button onClick={onClick} style={{
      ...base,
      background: 'transparent',
      borderColor: 'var(--ds-border)',
      color: 'var(--ds-text-sec)',
    }}
    onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--ds-border-strong)'; e.currentTarget.style.color = 'var(--ds-text)' }}
    onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--ds-border)'; e.currentTarget.style.color = 'var(--ds-text-sec)' }}
    >{label}</button>
  )
}

function QuickLogModal({ onClose, onTradeLogged, activeJournal }) {
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState({})
  const [inputVal, setInputVal] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [strategies, setStrategies] = useState([])
  const [recentInstruments, setRecentInstruments] = useState([])
  const inputRef = useRef(null)

  // Fetch user strategies + recent instruments on mount
  useEffect(() => {
    api.get('/strategies').then(({ data }) => setStrategies(data)).catch(() => {})
    api.get('/trades?limit=20').then(({ data }) => {
      const seen = new Set()
      const uniq = []
      for (const t of data) {
        const sym = t.instrument?.toUpperCase()
        if (sym && !seen.has(sym)) { seen.add(sym); uniq.push(sym) }
        if (uniq.length >= 6) break
      }
      setRecentInstruments(uniq)
    }).catch(() => {})
  }, [])

  // Reset input when step changes; autofocus text/number inputs
  useEffect(() => {
    setInputVal(answers[currentStep?.id] ?? '')
    setError('')
    setTimeout(() => inputRef.current?.focus(), 50)
  }, [step])

  const currentStep = STEPS[step]
  const totalSteps  = STEPS.length

  // Inject live strategies into the strategy step
  const stepOptions = currentStep?.id === 'strategy'
    ? strategies.map(s => s.name)
    : currentStep?.options ?? []

  const commit = (value) => {
    const val = String(value).trim()
    if (!val) return
    const newAnswers = { ...answers, [currentStep.id]: val }
    setAnswers(newAnswers)

    if (step < totalSteps - 1) {
      setStep(s => s + 1)
    } else {
      submit(newAnswers)
    }
  }

  const submit = async (finalAnswers) => {
    setLoading(true)
    setError('')
    try {
      const { data } = await api.post('/ai/log-trade', {
        answers: finalAnswers,
        journal_id: activeJournal?.id ?? null,
      })
      setResult(data)
      onTradeLogged()
    } catch (err) {
      setError(err.response?.data?.detail || 'Something went wrong. Please try again.')
      setLoading(false)
    }
  }

  const handleNext = () => {
    const val = inputVal.trim()
    if (!val) { setError('Please enter a value'); return }
    if ((currentStep.type === 'number') && isNaN(Number(val))) {
      setError('Please enter a valid number'); return
    }
    commit(val)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleNext()
  }

  const goBack = () => {
    if (step > 0) setStep(s => s - 1)
  }

  // ── Result screen ──────────────────────────────────────────────
  if (result) {
    const isWin = result.pnl >= 0
    return (
      <div className="modal-overlay" onClick={onClose}>
        <div className="modal-panel" onClick={e => e.stopPropagation()} style={{ maxWidth: 440 }}>
          <div className="modal-header">
            <span style={{ fontWeight: 600, fontSize: 14 }}>Trade Logged</span>
            <button className="modal-close" onClick={onClose}>✕</button>
          </div>
          <div style={{ padding: '32px 28px', textAlign: 'center' }}>
            {/* P&L circle */}
            <div style={{
              width: 80, height: 80, borderRadius: '50%', margin: '0 auto 20px',
              background: isWin ? 'var(--ds-green-soft)' : 'rgba(224,84,84,0.1)',
              border: `2px solid ${isWin ? 'var(--ds-green)' : 'var(--ds-red)'}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 28,
            }}>
              {isWin ? '✓' : '✗'}
            </div>
            <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '1px', color: 'var(--ds-text-sec)', marginBottom: 8 }}>
              {result.instrument} · {result.direction?.toUpperCase()} · {result.outcome?.toUpperCase()}
            </div>
            <div style={{
              fontSize: 36, fontWeight: 700, letterSpacing: '-1px',
              color: isWin ? 'var(--ds-green)' : 'var(--ds-red)',
              fontVariantNumeric: 'tabular-nums', marginBottom: 6,
            }}>
              {isWin ? '+' : '−'}{fmtINR(Math.abs(result.pnl))}
            </div>
            <div style={{ fontSize: 13, color: 'var(--ds-text-sec)', fontVariantNumeric: 'tabular-nums' }}>
              ₹{result.entry_price?.toLocaleString('en-IN')} → ₹{result.exit_price?.toLocaleString('en-IN')} · Qty {result.quantity}
            </div>
            {result.strategy && (
              <div style={{ marginTop: 16 }}>
                <span style={{
                  display: 'inline-block', padding: '3px 10px', borderRadius: 4,
                  border: '1px solid var(--ds-border)', fontSize: 12, color: 'var(--ds-text-sec)',
                }}>{result.strategy}</span>
              </div>
            )}
          </div>
          <div style={{ padding: '0 28px 24px', display: 'flex', gap: 10 }}>
            <button
              className="btn btn-secondary" style={{ flex: 1 }}
              onClick={() => { setResult(null); setStep(0); setAnswers({}) }}
            >Log another</button>
            <button className="btn btn-primary" style={{ flex: 1 }} onClick={onClose}>Done</button>
          </div>
        </div>
      </div>
    )
  }

  // ── Analysing overlay ─────────────────────────────────────────
  if (loading) {
    return (
      <div className="modal-overlay">
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16,
          color: 'var(--ds-text)',
        }}>
          <div style={{
            width: 48, height: 48, borderRadius: '50%',
            border: '2px solid var(--ds-border)',
            borderTopColor: 'var(--ds-green)',
            animation: 'gn-spin 0.8s linear infinite',
          }} />
          <div style={{ fontSize: 14, color: 'var(--ds-text-sec)' }}>Analysing your trade…</div>
        </div>
      </div>
    )
  }

  // ── Step body ─────────────────────────────────────────────────
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-panel"
        onClick={e => e.stopPropagation()}
        style={{ maxWidth: 500, display: 'flex', flexDirection: 'column' }}
      >
        {/* Header */}
        <div className="modal-header" style={{ flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {step > 0 && (
              <button onClick={goBack} style={{
                background: 'none', border: 'none', cursor: 'pointer',
                color: 'var(--ds-text-sec)', fontSize: 16, padding: '2px 6px',
                borderRadius: 4, lineHeight: 1,
              }}>←</button>
            )}
            <span style={{ fontWeight: 600, fontSize: 14 }}>
              Log Trade
              {activeJournal && (
                <span style={{ fontWeight: 400, color: 'var(--ds-text-muted)', fontSize: 12, marginLeft: 6 }}>
                  · {activeJournal.name}
                </span>
              )}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 12, color: 'var(--ds-text-muted)' }}>
              {step + 1} / {totalSteps}
            </span>
            <button className="modal-close" onClick={onClose}>✕</button>
          </div>
        </div>

        {/* Progress bar */}
        <div style={{ height: 2, background: 'var(--ds-border)', flexShrink: 0 }}>
          <div style={{
            height: '100%',
            width: `${((step + 1) / totalSteps) * 100}%`,
            background: 'var(--ds-green)',
            transition: 'width 0.3s ease',
          }} />
        </div>

        {/* Body */}
        <div style={{ padding: '28px 28px 12px', flex: 1 }}>
          {/* Step indicator dots */}
          <div style={{ display: 'flex', gap: 5, marginBottom: 24, justifyContent: 'center' }}>
            {STEPS.map((_, i) => (
              <span key={i} style={{
                width: i === step ? 18 : 6,
                height: 6, borderRadius: 3,
                background: i < step ? 'var(--ds-green)'
                  : i === step ? 'var(--ds-green)'
                  : 'var(--ds-border)',
                transition: 'all 0.2s',
              }} />
            ))}
          </div>

          {/* Question */}
          <div style={{
            fontSize: 20, fontWeight: 600, color: 'var(--ds-text)',
            letterSpacing: '-0.3px', marginBottom: 6, textAlign: 'center',
          }}>
            {currentStep.q}
          </div>
          {currentStep.hint && (
            <div style={{ fontSize: 12, color: 'var(--ds-text-muted)', textAlign: 'center', marginBottom: 20 }}>
              {currentStep.hint}
            </div>
          )}

          {/* ── cards (direction) ── */}
          {currentStep.type === 'cards' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 20 }}>
              {currentStep.options.map(opt => (
                <button
                  key={opt.value}
                  onClick={() => commit(opt.value)}
                  style={{
                    padding: '24px 16px', borderRadius: 8, cursor: 'pointer',
                    border: '1px solid var(--ds-border)',
                    background: answers[currentStep.id] === opt.value
                      ? 'var(--ds-green-soft)' : 'var(--ds-surface)',
                    borderColor: answers[currentStep.id] === opt.value
                      ? 'var(--ds-green)' : 'var(--ds-border)',
                    display: 'flex', flexDirection: 'column',
                    alignItems: 'center', gap: 8,
                    transition: 'all 0.14s',
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.borderColor = 'var(--ds-green)'
                    e.currentTarget.style.background = 'var(--ds-green-soft)'
                  }}
                  onMouseLeave={e => {
                    if (answers[currentStep.id] !== opt.value) {
                      e.currentTarget.style.borderColor = 'var(--ds-border)'
                      e.currentTarget.style.background = 'var(--ds-surface)'
                    }
                  }}
                >
                  <span style={{
                    fontSize: 28, lineHeight: 1,
                    color: opt.value === 'Long' ? 'var(--ds-green)' : 'var(--ds-red)',
                  }}>{opt.icon}</span>
                  <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--ds-text)' }}>{opt.value}</span>
                  <span style={{ fontSize: 12, color: 'var(--ds-text-sec)' }}>{opt.desc}</span>
                </button>
              ))}
            </div>
          )}

          {/* ── chips ── */}
          {currentStep.type === 'chips' && (
            <div style={{ marginTop: 16 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
                {stepOptions.map(opt => (
                  <Chip
                    key={opt}
                    label={opt}
                    selected={answers[currentStep.id] === opt}
                    onClick={() => commit(opt)}
                  />
                ))}
              </div>
              {/* Custom input for strategy step */}
              {currentStep.allowCustom && (
                <div style={{ marginTop: 16 }}>
                  <div style={{ fontSize: 11, color: 'var(--ds-text-muted)', textAlign: 'center', marginBottom: 8 }}>
                    or type a custom setup
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      ref={inputRef}
                      value={inputVal}
                      onChange={e => setInputVal(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder={currentStep.placeholder}
                      style={{
                        flex: 1, padding: '9px 12px', borderRadius: 6,
                        border: '1px solid var(--ds-border)',
                        background: 'var(--ds-surface-2)', color: 'var(--ds-text)',
                        fontSize: 13, outline: 'none',
                      }}
                      onFocus={e => e.target.style.borderColor = 'var(--ds-green)'}
                      onBlur={e => e.target.style.borderColor = 'var(--ds-border)'}
                    />
                    <button
                      onClick={handleNext}
                      disabled={!inputVal.trim()}
                      style={{
                        padding: '9px 16px', borderRadius: 6, border: 'none',
                        background: inputVal.trim() ? 'var(--ds-green)' : 'var(--ds-border)',
                        color: '#fff', fontSize: 14, cursor: inputVal.trim() ? 'pointer' : 'default',
                      }}
                    >→</button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── text ── */}
          {currentStep.type === 'text' && (
            <div style={{ marginTop: 16 }}>
              {/* Recent suggestions */}
              {recentInstruments.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, justifyContent: 'center', marginBottom: 14 }}>
                  {recentInstruments.map(sym => (
                    <Chip
                      key={sym}
                      label={sym}
                      selected={inputVal.toUpperCase() === sym}
                      onClick={() => commit(sym)}
                    />
                  ))}
                </div>
              )}
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  ref={inputRef}
                  value={inputVal}
                  onChange={e => setInputVal(e.target.value.toUpperCase())}
                  onKeyDown={handleKeyDown}
                  placeholder={currentStep.placeholder}
                  style={{
                    flex: 1, padding: '11px 14px', borderRadius: 6,
                    border: '1px solid var(--ds-border)',
                    background: 'var(--ds-surface-2)', color: 'var(--ds-text)',
                    fontSize: 15, outline: 'none', fontWeight: 500, letterSpacing: '0.5px',
                  }}
                  onFocus={e => e.target.style.borderColor = 'var(--ds-green)'}
                  onBlur={e => e.target.style.borderColor = 'var(--ds-border)'}
                />
                <button
                  onClick={handleNext}
                  disabled={!inputVal.trim()}
                  style={{
                    padding: '11px 18px', borderRadius: 6, border: 'none',
                    background: inputVal.trim() ? 'var(--ds-green)' : 'var(--ds-border)',
                    color: '#fff', fontSize: 15, cursor: inputVal.trim() ? 'pointer' : 'default',
                  }}
                >→</button>
              </div>
            </div>
          )}

          {/* ── number ── */}
          {currentStep.type === 'number' && (
            <div style={{ marginTop: 16 }}>
              {/* Quick-pick row */}
              {currentStep.quickPick && (
                <div style={{ display: 'flex', gap: 7, justifyContent: 'center', flexWrap: 'wrap', marginBottom: 14 }}>
                  {currentStep.quickPick.map(v => (
                    <Chip
                      key={v}
                      label={String(v)}
                      selected={inputVal === String(v)}
                      onClick={() => commit(String(v))}
                    />
                  ))}
                </div>
              )}
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                {currentStep.prefix && (
                  <span style={{ fontSize: 20, color: 'var(--ds-text-sec)', fontWeight: 500 }}>
                    {currentStep.prefix}
                  </span>
                )}
                <input
                  ref={inputRef}
                  type="number"
                  value={inputVal}
                  onChange={e => setInputVal(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={currentStep.placeholder}
                  style={{
                    flex: 1, padding: '11px 14px', borderRadius: 6,
                    border: '1px solid var(--ds-border)',
                    background: 'var(--ds-surface-2)', color: 'var(--ds-text)',
                    fontSize: 20, outline: 'none', fontWeight: 600,
                    fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.5px',
                  }}
                  onFocus={e => e.target.style.borderColor = 'var(--ds-green)'}
                  onBlur={e => e.target.style.borderColor = 'var(--ds-border)'}
                />
                <button
                  onClick={handleNext}
                  disabled={!inputVal.trim()}
                  style={{
                    padding: '11px 18px', borderRadius: 6, border: 'none',
                    background: inputVal.trim() ? 'var(--ds-green)' : 'var(--ds-border)',
                    color: '#fff', fontSize: 15, cursor: inputVal.trim() ? 'pointer' : 'default',
                  }}
                >→</button>
              </div>
            </div>
          )}

          {error && (
            <div style={{ marginTop: 12, fontSize: 12, color: 'var(--ds-red)', textAlign: 'center' }}>
              {error}
            </div>
          )}
        </div>

        {/* Summary strip — show what's been answered so far */}
        {step > 0 && (
          <div style={{
            padding: '10px 28px 16px',
            display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center',
          }}>
            {STEPS.slice(0, step).map(s => (
              <span key={s.id} style={{
                fontSize: 11, padding: '3px 8px', borderRadius: 4,
                background: 'var(--ds-surface-2)',
                border: '1px solid var(--ds-border)',
                color: 'var(--ds-text-sec)',
                fontVariantNumeric: 'tabular-nums',
              }}>
                {s.id === 'entry_price' || s.id === 'exit_price'
                  ? `₹${Number(answers[s.id]).toLocaleString('en-IN')}`
                  : answers[s.id]}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

/* ── Dashboard topbar ────────────────────────────────────────── */
function Topbar({ activeJournal }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      height: 56, padding: '0 28px',
      borderBottom: '1px solid var(--ds-border)',
      background: 'var(--ds-bg)',
      position: 'sticky', top: 0, zIndex: 5,
      transition: 'background 0.15s, border-color 0.15s',
    }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600, color: 'var(--ds-text)', letterSpacing: '-0.3px' }}>
          Dashboard
        </h1>
        <div style={{ fontSize: 12, color: 'var(--ds-text-sec)' }}>
          {activeJournal ? `${activeJournal.name} · ` : ''}{todayStr()}
        </div>
      </div>
    </div>
  )
}

/* ── Main Dashboard ──────────────────────────────────────────── */
export default function Dashboard() {
  const { activeJournal } = useJournal()
  const { quotes } = useMarketData(30000)
  const { theme } = useTheme()

  const [stats,  setStats]  = useState(null)
  const [trades, setTrades] = useState([])
  const [equity, setEquity] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)

  const fetchData = useCallback(() => {
    const jq = activeJournal ? `?journal_id=${activeJournal.id}` : ''
    return Promise.all([
      api.get(`/stats${jq}`),
      api.get(`/trades?limit=10${activeJournal ? `&journal_id=${activeJournal.id}` : ''}`),
      api.get(`/stats/equity-curve${jq}`),
    ]).then(([sRes, tRes, eRes]) => {
      setStats(sRes.data)
      setTrades(tRes.data)
      setEquity(eRes.data)
    }).catch(console.error)
      .finally(() => setLoading(false))
  }, [activeJournal?.id])

  useEffect(() => {
    setLoading(true)
    fetchData()
  }, [fetchData])

  const handleDelete = async (id) => {
    if (!confirm('Delete this trade?')) return
    await api.delete(`/trades/${id}`)
    setTrades(ts => ts.filter(t => t.id !== id))
    const jq = activeJournal ? `?journal_id=${activeJournal.id}` : ''
    const [sRes, eRes] = await Promise.all([
      api.get(`/stats${jq}`),
      api.get(`/stats/equity-curve${jq}`),
    ])
    setStats(sRes.data)
    setEquity(eRes.data)
  }

  if (loading) {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        height: '60vh', color: 'var(--ds-text-muted)', fontSize: 13,
      }}>
        Loading…
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--ds-bg)', transition: 'background 0.15s' }}>
      {showModal && (
        <QuickLogModal
          onClose={() => setShowModal(false)}
          onTradeLogged={() => { setShowModal(false); fetchData() }}
          activeJournal={activeJournal}
        />
      )}

      <Topbar activeJournal={activeJournal} />
      <TickerStrip quotes={quotes} />

      <main style={{ padding: '28px 28px 120px', maxWidth: 1200 }}>
        <StatsGrid stats={stats} />
        <EquityCurve equity={equity} theme={theme} />
        <RecentTradesTable trades={trades} onDelete={handleDelete} />
      </main>

      {/* Floating action button — enters from center on load */}
      <button
        onClick={() => setShowModal(true)}
        style={{
          position: 'fixed',
          bottom: 36,
          right: 40,
          zIndex: 50,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '16px 28px',
          borderRadius: 50,
          border: 'none',
          background: 'var(--ds-green)',
          color: '#fff',
          fontSize: 16,
          fontWeight: 700,
          letterSpacing: '-0.2px',
          cursor: 'pointer',
          boxShadow: '0 8px 32px rgba(29,158,117,0.45), 0 2px 8px rgba(0,0,0,0.25)',
          transition: 'box-shadow 0.15s',
        }}
        onMouseEnter={e => {
          e.currentTarget.style.boxShadow = '0 14px 36px rgba(29,158,117,0.6), 0 4px 12px rgba(0,0,0,0.25)'
        }}
        onMouseLeave={e => {
          e.currentTarget.style.boxShadow = '0 8px 32px rgba(29,158,117,0.45), 0 2px 8px rgba(0,0,0,0.25)'
        }}
      >
        <svg width="17" height="17" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
          <path d="M8 3v10M3 8h10" />
        </svg>
        Log Trade
      </button>
    </div>
  )
}
