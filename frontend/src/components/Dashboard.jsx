import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import Plot from 'react-plotly.js'
import api from '../api.js'
import { useJournal } from '../context/JournalContext.jsx'
import { useSidebar } from '../context/SidebarContext.jsx'
import { useMarketData } from '../hooks/useMarketData.js'
import { useTheme } from '../hooks/useTheme.js'
import ImportModal from './ImportModal.jsx'
import BrokerSettings from './BrokerSettings.jsx'
import LogoMark from './LogoMark.jsx'

/* ── Helpers ──────────────────────────────────────────────────── */
function hexToRgba(hex, a = 1) {
  const h = hex.replace('#', '')
  const full = h.length === 3 ? h.split('').map(c => c + c).join('') : h
  const r = parseInt(full.slice(0, 2), 16)
  const g = parseInt(full.slice(2, 4), 16)
  const b = parseInt(full.slice(4, 6), 16)
  return `rgba(${r},${g},${b},${a})`
}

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
      className="gn-reveal ds-spotlight gn-glass"
      style={{
        borderRadius: 10,
        padding: 20,
        position: 'relative',
        overflow: 'hidden',
        animationDelay: `${delay}ms`,
      }}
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
  const bestVal  = useCountUp(stats?.best_trade || 0)

  const streakType = stats?.streak_type || ''
  const streakCount = stats?.current_streak || 0
  const worstRaw = stats?.worst_trade || 0

  return (
    <div className="ds-stats-grid">
      <StatCard
        delay={0}
        label="Total P&L"
        value={fmtINR(Math.round(totalPnl))}
        valueTone={stats?.total_pnl >= 0 ? 'green' : 'red'}
        sub={stats?.total_trades ? `${stats.total_trades} trades logged` : 'No trades yet'}
        subTone={stats?.total_pnl > 0 ? 'green' : stats?.total_pnl < 0 ? 'red' : 'none'}
      />
      <StatCard
        delay={60}
        label="Win Rate"
        value={`${Math.round(winRate)}%`}
        sub={`${stats?.total_wins || 0}W / ${stats?.total_losses || 0}L`}
      />
      <StatCard
        delay={120}
        label="Current Streak"
        value={streakCount ? `${streakCount}` : '—'}
        valueTone={streakType === 'win' ? 'green' : streakType === 'loss' ? 'red' : 'none'}
        sub={streakType ? `${streakType} streak` : 'no streak'}
        sparkline={<StreakIndicator count={streakCount} type={streakType} />}
      />
      <StatCard
        delay={180}
        label="Profit Factor"
        value={stats?.total_trades ? (stats.profit_factor != null ? stats.profit_factor.toFixed(2) : '—') : '—'}
        valueTone={!stats?.total_trades ? 'none' : stats?.profit_factor >= 1.5 ? 'green' : stats?.profit_factor >= 1 ? 'none' : 'red'}
        sub={!stats?.total_trades ? 'no data yet' : stats?.profit_factor >= 1.5 ? 'strong edge' : stats?.profit_factor >= 1 ? 'marginal edge' : 'losing system'}
      />
    </div>
  )
}

/* ── Equity SVG chart (segment-coloured like scope360) ──────── */
function EquitySVGChart({ filtered, ys, greenStroke, tickColor, peakIdx }) {
  const svgRef = useRef(null)
  const [tip, setTip] = useState(null)
  const RED = '#e05454'

  const W = 800, H = 230
  const PAD = { l: 58, r: 12, t: 14, b: 34 }
  const cW = W - PAD.l - PAD.r
  const cH = H - PAD.t - PAD.b

  const rawMin = Math.min(...ys, 0)
  const rawMax = Math.max(...ys, 0)
  const pad    = (rawMax - rawMin) * 0.08 || 1000
  const minY   = rawMin - pad * 0.3
  const maxY   = rawMax + pad
  const yRange = maxY - minY

  const toX = (i) => PAD.l + (i / Math.max(filtered.length - 1, 1)) * cW
  const toY = (y) => PAD.t + cH - ((y - minY) / yRange) * cH
  const zeroY = toY(0)

  // Line path
  const pts  = ys.map((y, i) => [toX(i), toY(y)])
  const line = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  const fill = `${line} L${pts[pts.length-1][0].toFixed(1)},${zeroY.toFixed(1)} L${pts[0][0].toFixed(1)},${zeroY.toFixed(1)} Z`

  // Per-segment direction
  const segs = []
  for (let i = 1; i < pts.length; i++) {
    segs.push({ x1: pts[i-1][0], y1: pts[i-1][1], x2: pts[i][0], y2: pts[i][1], up: ys[i] >= ys[i-1] })
  }

  // Y-axis nice ticks
  const magnitude = Math.pow(10, Math.floor(Math.log10(yRange / 4)))
  const niceStep  = [1,2,5,10].map(m => m * magnitude).find(s => yRange / s <= 7) || magnitude
  const yTicks    = []
  for (let v = Math.ceil(minY / niceStep) * niceStep; v <= maxY; v += niceStep) yTicks.push(v)

  // X-axis labels (~6)
  const xStep   = Math.max(1, Math.floor(filtered.length / 6))
  const xLabels = filtered.reduce((acc, p, i) => {
    if (i % xStep === 0 || i === filtered.length - 1) acc.push({ p, i })
    return acc
  }, [])

  // Hover
  const onMove = (e) => {
    const rect = svgRef.current?.getBoundingClientRect()
    if (!rect || !filtered.length) return
    const ratio = (e.clientX - rect.left) / rect.width
    const idx   = Math.max(0, Math.min(filtered.length - 1, Math.round(ratio * (filtered.length - 1))))
    setTip({ idx, x: toX(idx), y: toY(ys[idx]), pnl: ys[idx], date: filtered[idx].date })
  }

  const fmtTick = (v) => {
    const abs = Math.abs(v), sign = v < 0 ? '−' : ''
    if (abs >= 100000) return `${sign}₹${(abs/100000).toFixed(1)}L`
    if (abs >= 1000)   return `${sign}₹${(abs/1000).toFixed(abs >= 10000 ? 0 : 1)}k`
    return `${sign}₹${abs.toFixed(0)}`
  }

  const peakPt = filtered[peakIdx]

  return (
    <div style={{ position: 'relative', marginTop: 6 }}>
      <svg ref={svgRef} width="100%" viewBox={`0 0 ${W} ${H}`}
        style={{ display: 'block', overflow: 'visible', cursor: 'crosshair' }}
        onMouseMove={onMove} onMouseLeave={() => setTip(null)}>
        <defs>
          <linearGradient id="eqUp" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%"   stopColor={greenStroke} stopOpacity="0.20"/>
            <stop offset="70%"  stopColor={greenStroke} stopOpacity="0.05"/>
            <stop offset="100%" stopColor={greenStroke} stopOpacity="0"/>
          </linearGradient>
        </defs>

        {/* Zero baseline */}
        {(minY < 0 || maxY >= 0) && (
          <line x1={PAD.l} y1={zeroY} x2={W - PAD.r} y2={zeroY}
            stroke="rgba(150,150,150,0.22)" strokeWidth="1" strokeDasharray="3 4"/>
        )}

        {/* Fill */}
        <path d={fill} fill="url(#eqUp)"/>

        {/* Y-axis ticks */}
        {yTicks.map((v, i) => {
          const ty = toY(v)
          if (ty < PAD.t - 8 || ty > H - PAD.b + 8) return null
          return (
            <text key={i} x={PAD.l - 7} y={ty + 3.5} textAnchor="end"
              fontSize="10.5" fontFamily="'JetBrains Mono',monospace" fill={tickColor}>
              {fmtTick(v)}
            </text>
          )
        })}

        {/* X-axis labels */}
        {xLabels.map(({ p, i }) => (
          <text key={i} x={toX(i)} y={H - 4} textAnchor="middle"
            fontSize="10.5" fontFamily="'JetBrains Mono',monospace" fill={tickColor}>
            {new Date(p.date + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
          </text>
        ))}

        {/* Coloured segments */}
        <g strokeLinecap="round">
          {segs.map((s, i) => (
            <line key={i}
              x1={s.x1.toFixed(1)} y1={s.y1.toFixed(1)}
              x2={s.x2.toFixed(1)} y2={s.y2.toFixed(1)}
              stroke={s.up ? greenStroke : RED} strokeWidth="2.2"/>
          ))}
        </g>

        {/* Peak label */}
        {peakPt && (
          <g>
            <circle cx={toX(peakIdx)} cy={toY(peakPt.cumulative_pnl)} r="3.5"
              fill={greenStroke} stroke="var(--ds-surface)" strokeWidth="2"/>
            <text x={toX(peakIdx)} y={toY(peakPt.cumulative_pnl) - 10}
              textAnchor="middle" fontSize="10" fontFamily="'JetBrains Mono',monospace"
              fill={greenStroke}>
              Peak  {fmtTick(peakPt.cumulative_pnl)}
            </text>
          </g>
        )}

        {/* Hover crosshair */}
        {tip && (
          <g>
            <line x1={tip.x} y1={PAD.t} x2={tip.x} y2={H - PAD.b}
              stroke="rgba(160,160,160,0.3)" strokeWidth="1" strokeDasharray="3 3"/>
            <circle cx={tip.x} cy={tip.y} r="4.5"
              fill={tip.pnl >= 0 ? greenStroke : RED}
              stroke="var(--ds-surface)" strokeWidth="2.5"/>
          </g>
        )}
      </svg>

      {/* Floating tooltip */}
      {tip && (
        <div style={{
          position: 'absolute',
          left: `${(tip.x / W) * 100}%`, top: `${(tip.y / H) * 100}%`,
          transform: 'translate(-50%, -130%)',
          background: 'var(--ds-surface)',
          border: `1px solid ${tip.pnl >= 0 ? greenStroke : RED}`,
          borderRadius: 6, padding: '5px 9px',
          fontSize: 11, fontFamily: "'JetBrains Mono',monospace",
          color: 'var(--ds-text)', whiteSpace: 'nowrap',
          pointerEvents: 'none', zIndex: 10,
          boxShadow: '0 4px 16px rgba(0,0,0,0.35)',
        }}>
          <div style={{ color: 'var(--ds-text-muted)', fontSize: 10, marginBottom: 2 }}>{tip.date}</div>
          <div style={{ color: tip.pnl >= 0 ? greenStroke : RED, fontWeight: 700, fontSize: 13 }}>
            {fmtTick(tip.pnl)}
          </div>
        </div>
      )}
    </div>
  )
}

/* ── Equity curve ────────────────────────────────────────────── */
function EquityCurve({ equity, theme }) {
  const [range, setRange] = useState('1M')

  const isLight = theme === 'light'
  const greenStroke = isLight ? '#0F6E56' : '#1D9E75'
  const tickColor   = isLight ? '#888888' : '#666666'

  // Filter equity by selected range
  const filtered = useMemo(() => {
    if (equity.length < 2 || range === 'All') return equity
    const now = new Date()
    const days = range === '1W' ? 7 : range === '1M' ? 30 : 90
    const cutoff = new Date(now - days * 86400000)
    return equity.filter(p => new Date(p.date) >= cutoff)
  }, [equity, range])

  // KPI calculations
  const latest       = filtered.length ? filtered[filtered.length - 1].cumulative_pnl : 0
  const startVal     = filtered.length ? filtered[0].cumulative_pnl : 0
  const periodChange = latest - startVal
  const periodPct    = startVal ? ((periodChange / Math.abs(startVal)) * 100).toFixed(1) : '0.0'
  const peak         = filtered.reduce((m, p) => Math.max(m, p.cumulative_pnl), 0)
  let runMax = -Infinity, maxDD = 0
  filtered.forEach(p => {
    if (p.cumulative_pnl > runMax) runMax = p.cumulative_pnl
    const dd = p.cumulative_pnl - runMax
    if (dd < maxDD) maxDD = dd
  })
  const peakIdx = filtered.length
    ? filtered.reduce((bi, d, i, a) => d.cumulative_pnl > a[bi].cumulative_pnl ? i : bi, 0)
    : 0

  if (equity.length < 2) {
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
        {equity.length === 1 ? 'Log one more trade to see your equity curve' : 'Log trades to see your equity curve'}
      </div>
    )
  }

  const ys = filtered.map(p => p.cumulative_pnl)

  const EqKpi = ({ label, value, tone, sub }) => (
    <div className="eq-kpi">
      <span className="eq-kpi-l">{label}</span>
      <span className="eq-kpi-v" style={{
        color: tone === 'green' ? 'var(--ds-green)' : tone === 'red' ? 'var(--ds-red)' : 'var(--ds-text)',
      }}>{value}</span>
      {sub && <span className="eq-kpi-s">{sub}</span>}
    </div>
  )

  return (
    <div className="gn-reveal gn-hover-glow" style={{
      background: 'var(--ds-surface)',
      border: '1px solid var(--ds-border)',
      borderRadius: 8, padding: '20px 22px 22px', marginBottom: 24,
      animationDelay: '360ms',
    }}>
      {/* Title + range selector */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <div style={{ fontSize: 11, fontWeight: 500, color: 'var(--ds-text-sec)', textTransform: 'uppercase', letterSpacing: '1px' }}>
          Equity Curve
        </div>
        <div className="ds-seg">
          {['1W', '1M', '3M', 'All'].map(r => (
            <button key={r} onClick={() => setRange(r)}
              className={'ds-seg-b' + (r === range ? ' on' : '')}>{r}</button>
          ))}
        </div>
      </div>

      {/* 4-KPI strip */}
      <div className="ds-eq-kpi-strip" style={{
        display: 'grid', gridTemplateColumns: '1.4fr 1fr 1fr 1fr',
        gap: 24, padding: '0 0 18px', marginBottom: 4,
        borderBottom: '1px solid var(--ds-border)',
      }}>
        <EqKpi label="Current equity" value={fmtINR(latest)} tone={latest >= 0 ? 'green' : 'red'}
               sub="cumulative net P&L" />
        <EqKpi label={`${range} change`}
               value={(periodChange >= 0 ? '+' : '−') + fmtINR(Math.abs(periodChange))}
               tone={periodChange >= 0 ? 'green' : 'red'}
               sub={(periodChange >= 0 ? '+' : '') + periodPct + '% vs start'} />
        <EqKpi label="Peak" value={fmtINR(peak)}
               sub={filtered[peakIdx]?.date || ''} />
        <EqKpi label="Max drawdown"
               value={maxDD === 0 ? '—' : '−' + fmtINR(Math.abs(maxDD))}
               tone={maxDD < 0 ? 'red' : undefined}
               sub={maxDD === 0 ? 'no drawdown' : 'from peak'} />
      </div>

      <EquitySVGChart filtered={filtered} ys={ys} greenStroke={greenStroke} tickColor={tickColor} peakIdx={peakIdx} />
    </div>
  )
}

/* ── Trade Calendar ──────────────────────────────────────────── */
function TradeCalendar({ equity }) {
  const today = new Date()
  const [cursor, setCursor] = useState(new Date(today.getFullYear(), today.getMonth(), 1))

  // Build per-day P&L map from equity curve (derive daily from cumulative)
  const dailyMap = useMemo(() => {
    const map = new Map()
    equity.forEach((p, i) => {
      const pnl = i === 0 ? p.cumulative_pnl : p.cumulative_pnl - equity[i - 1].cumulative_pnl
      const d = new Date(p.date)
      if (!isNaN(d.getTime())) map.set(d.toDateString(), Math.round(pnl))
    })
    return map
  }, [equity])

  const year = cursor.getFullYear()
  const month = cursor.getMonth()
  const monthName = cursor.toLocaleString('en-US', { month: 'long', year: 'numeric' })

  // Monday-start grid
  const first = new Date(year, month, 1)
  const dow = (first.getDay() + 6) % 7 // 0=Mon
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cells = []
  for (let i = 0; i < dow; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d))
  while (cells.length % 7 !== 0) cells.push(null)

  // Month KPIs
  let monthPnl = 0, greenDays = 0, redDays = 0
  cells.forEach(d => {
    if (!d || d.getMonth() !== month) return
    const p = dailyMap.get(d.toDateString()) || 0
    monthPnl += p
    if (p > 0) greenDays++
    if (p < 0) redDays++
  })
  const tradingDays = greenDays + redDays
  const winRate = tradingDays > 0 ? Math.round((greenDays / tradingDays) * 100) : 0

  const isToday  = d => d && d.toDateString() === today.toDateString()
  const isWeekend = d => d && (d.getDay() === 0 || d.getDay() === 6)

  const compactInr = n => {
    if (!n) return ''
    const abs = Math.abs(n), sign = n > 0 ? '+' : '−'
    if (abs >= 1000) return `${sign}₹${(abs / 1000).toFixed(abs >= 10000 ? 0 : 1)}k`
    return `${sign}₹${abs}`
  }

  const navBtn = {
    width: 28, height: 28, borderRadius: 6,
    border: '1px solid var(--ds-border)', background: 'var(--ds-surface)',
    color: 'var(--ds-text-sec)', display: 'grid', placeItems: 'center',
    cursor: 'pointer', transition: 'background 0.12s, color 0.12s, border-color 0.12s',
  }

  return (
    <section className="gn-reveal" style={{ marginBottom: 24, animationDelay: '400ms' }}>
      <div style={{ fontSize: 11, fontWeight: 500, color: 'var(--ds-text-sec)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: 10 }}>
        Trade Calendar
      </div>
      <div className="gn-hover-glow" style={{
        background: 'var(--ds-surface)', border: '1px solid var(--ds-border)',
        borderRadius: 8, overflow: 'hidden',
      }}>
        {/* Header */}
        <div className="tc-cal-header">
          <div className="tc-cal-nav">
            <div style={{ display: 'flex', gap: 4 }}>
              <button style={navBtn} onClick={() => setCursor(new Date(year, month - 1, 1))} aria-label="Previous month">
                <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                  <polyline points="6 2 3 5 6 8" />
                </svg>
              </button>
              <button style={navBtn} onClick={() => setCursor(new Date(year, month + 1, 1))} aria-label="Next month">
                <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                  <polyline points="4 2 7 5 4 8" />
                </svg>
              </button>
            </div>
            <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--ds-text)', letterSpacing: '-0.2px' }}>
              {monthName}
            </span>
            <button
              onClick={() => setCursor(new Date(today.getFullYear(), today.getMonth(), 1))}
              style={{
                fontSize: 10.5, padding: '3px 8px', borderRadius: 4,
                border: '1px solid var(--ds-border)', background: 'transparent',
                color: 'var(--ds-text-sec)', cursor: 'pointer',
                fontFamily: 'var(--ds-mono)', textTransform: 'uppercase', letterSpacing: '0.06em',
              }}>Today</button>
          </div>

          <div className="tc-cal-kpis">
            <div className="cal-kpi">
              <span className="cal-kpi-l">Net P&amp;L</span>
              <span className="cal-kpi-v" style={{ color: monthPnl >= 0 ? 'var(--ds-green)' : 'var(--ds-red)' }}>
                {monthPnl >= 0 ? '+' : '−'}₹{Math.abs(monthPnl).toLocaleString('en-IN')}
              </span>
            </div>
            <div className="cal-kpi">
              <span className="cal-kpi-l">Win rate</span>
              <span className="cal-kpi-v">{winRate}<em>%</em></span>
            </div>
            <div className="cal-kpi">
              <span className="cal-kpi-l">Trading days</span>
              <span className="cal-kpi-v">
                <span style={{ color: 'var(--ds-green)' }}>{greenDays}</span>
                <em>W</em>
                <span style={{ color: 'var(--ds-red)', marginLeft: 4 }}>{redDays}</span>
                <em>L</em>
              </span>
            </div>
          </div>
        </div>

        {/* DOW header */}
        <div className="tc-grid tc-head">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => (
            <div key={d} className="tc-dow">{d}</div>
          ))}
        </div>

        {/* Day grid */}
        <div className="tc-grid tc-body">
          {cells.map((d, i) => {
            if (!d) return <div key={i} className="tc-cell tc-pad" />
            const p = dailyMap.get(d.toDateString()) || 0
            const wknd = isWeekend(d) && !p
            const cls = ['tc-cell']
            if (isToday(d)) cls.push('tc-today')
            if (wknd) cls.push('tc-wknd')
            if (p > 0) cls.push('tc-pos')
            if (p < 0) cls.push('tc-neg')
            return (
              <div key={i} className={cls.join(' ')}>
                <div className="tc-day">{d.getDate()}</div>
                {p !== 0 && (
                  <div className={'tc-pnl ' + (p > 0 ? 'tc-up' : 'tc-down')}>{compactInr(p)}</div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </section>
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
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <div style={{ fontSize: 11, fontWeight: 500, color: 'var(--ds-text-sec)', textTransform: 'uppercase', letterSpacing: '1px' }}>
          Recent Trades
        </div>
      </div>

      {/* ── Desktop table ── */}
      <div className="ds-recent-table ds-spotlight" style={{
        background: 'var(--ds-surface)', border: '1px solid var(--ds-border)',
        borderRadius: 8, overflow: 'hidden', transition: 'background 0.15s, border-color 0.15s',
      }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', background: 'transparent' }}>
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
                const rowAccent = t.outcome === 'win'
                  ? 'rgba(29,158,117,0.55)' : t.outcome === 'loss'
                  ? 'rgba(224,84,84,0.55)' : 'rgba(120,120,120,0.3)'
                return (
                  <tr key={t.id}
                    style={{ transition: 'background 0.12s', borderLeft: `2px solid ${rowAccent}` }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--ds-hover)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  >
                    <td style={{ ...tdBase, borderBottom: rb, color: 'var(--ds-text-sec)' }}>{dateStr}</td>
                    <td style={{ ...tdBase, borderBottom: rb, fontWeight: 500 }}>{t.instrument}</td>
                    <td style={{ ...tdBase, borderBottom: rb }}><Badge kind={t.direction} /></td>
                    <td style={{ ...tdBase, borderBottom: rb, textAlign: 'right', color: 'var(--ds-text-sec)' }}>₹{t.entry_price?.toLocaleString('en-IN')}</td>
                    <td style={{ ...tdBase, borderBottom: rb, textAlign: 'right', color: 'var(--ds-text-sec)' }}>₹{t.exit_price?.toLocaleString('en-IN')}</td>
                    <td style={{ ...tdBase, borderBottom: rb, textAlign: 'right', color: 'var(--ds-text-sec)' }}>{t.quantity}</td>
                    <td style={{ ...tdBase, borderBottom: rb, textAlign: 'right', color: pnlColor, fontWeight: 500 }}>{pnlText}</td>
                    <td style={{ ...tdBase, borderBottom: rb }}><Badge kind={t.outcome} /></td>
                    <td style={{ ...tdBase, borderBottom: rb }}><StrategyTag>{t.strategy}</StrategyTag></td>
                    <td style={{ ...tdBase, borderBottom: rb }}>
                      <button onClick={() => onDelete(t.id)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ds-text-muted)', fontSize: 12, padding: '2px 6px', borderRadius: 4, transition: 'color 0.12s, background 0.12s' }}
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

      {/* ── Mobile cards ── */}
      <div className="ds-recent-cards" style={{
        border: '1px solid var(--ds-border)', borderRadius: 8, overflow: 'hidden',
        background: 'var(--ds-surface)',
      }}>
        {trades.map((t, i) => {
          const pnl = t.pnl ?? 0
          const win = pnl >= 0
          const pnlColor = win ? 'var(--ds-green)' : 'var(--ds-red)'
          const pnlText  = win ? `+${fmtINR(pnl)}` : `−${fmtINR(Math.abs(pnl))}`
          const accentColor = t.outcome === 'win' ? 'var(--ds-green)' : t.outcome === 'loss' ? 'var(--ds-red)' : 'var(--ds-border-strong)'
          const dateStr = t.date
            ? new Date(t.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
            : '—'
          return (
            <div key={t.id} style={{
              display: 'flex', alignItems: 'center', gap: 12,
              padding: '12px 14px',
              borderBottom: i < trades.length - 1 ? '1px solid var(--ds-border)' : 'none',
              borderLeft: `3px solid ${accentColor}`,
            }}>
              {/* Left: instrument + badges */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4, flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 600, fontSize: 13, color: 'var(--ds-text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.instrument}</span>
                  <Badge kind={t.direction} />
                  <Badge kind={t.outcome} />
                </div>
                <div style={{ fontSize: 11, color: 'var(--ds-text-muted)', display: 'flex', gap: 8 }}>
                  <span>{dateStr}</span>
                  {t.strategy && <><span>·</span><span>{t.strategy}</span></>}
                  {t.entry_price && <><span>·</span><span>₹{t.entry_price.toLocaleString('en-IN')}</span></>}
                </div>
              </div>
              {/* Right: P&L + delete */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                <span style={{ fontSize: 14, fontWeight: 700, color: pnlColor, fontVariantNumeric: 'tabular-nums' }}>{pnlText}</span>
                <button onClick={() => onDelete(t.id)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ds-text-muted)', fontSize: 13, padding: '4px', borderRadius: 4, lineHeight: 1 }}
                >✕</button>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

/* ── Log Trade Modal — 3-step floating wizard ────────────────── */

const LT_INSTRUMENTS = [
  { sym: 'RELIANCE',   name: 'Reliance Industries' },
  { sym: 'TCS',        name: 'Tata Consultancy' },
  { sym: 'HDFCBANK',   name: 'HDFC Bank' },
  { sym: 'INFY',       name: 'Infosys' },
  { sym: 'ICICIBANK',  name: 'ICICI Bank' },
  { sym: 'BAJAJFINSV', name: 'Bajaj Finserv' },
  { sym: 'SBIN',       name: 'State Bank of India' },
  { sym: 'BTC/INR',    name: 'Bitcoin · INR' },
  { sym: 'NIFTY',      name: 'Nifty 50 Index' },
  { sym: 'BANKNIFTY',  name: 'Bank Nifty Index' },
]
const LT_SETUPS   = ['EMA + S/R', 'Breakout', 'Trendline', 'Pullback', 'Range reversal', 'Opening drive', 'Gap fade', 'News']
const LT_EMOTIONS = [
  { k: 'Calm', good: true }, { k: 'Patient', good: true }, { k: 'Confident', good: true }, { k: 'Disciplined', good: true },
  { k: 'Hesitant', good: false }, { k: 'FOMO', good: false }, { k: 'Greedy', good: false },
  { k: 'Anxious', good: false }, { k: 'Frustrated', good: false }, { k: 'Revengey', good: false },
]
const LT_RULES = [
  { k: 'confirmed',   label: 'Waited for setup confirmation' },
  { k: 'sized',       label: 'Sized position per plan' },
  { k: 'honoredStop', label: 'Honored the stop loss' },
  { k: 'tookTarget',  label: 'Took planned target (or trailed)' },
  { k: 'noRevenge',   label: 'No revenge trades' },
]
const CONF_LABELS = ['', 'Coin flip', 'Hopeful', 'Solid plan', 'High conviction', 'Best setup all month']

const USD_INR  = 85   // Delta Exchange rate: 1 USD = ₹85
const currSym  = (c) => c === 'USD' ? '$' : '₹'
const toINR    = (val, currency, rate = USD_INR) => currency === 'USD' ? parseFloat(val) * parseFloat(rate || USD_INR) : parseFloat(val)
const fmtAmt   = (n, currency = 'INR') => {
  if (n === null || n === undefined || isNaN(n)) return '—'
  const sign = n < 0 ? '−' : '', abs = Math.abs(n)
  return currency === 'USD'
    ? sign + '$' + abs.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : sign + '₹' + abs.toLocaleString('en-IN', { maximumFractionDigits: 0 })
}

function ltMetrics(t) {
  const e = parseFloat(t.entry), x = parseFloat(t.exit), q = parseFloat(t.qty), s = parseFloat(t.stop)
  const rate = parseFloat(t.usdRate) || USD_INR
  // Convert fees to same currency as trade prices
  let fees = parseFloat(t.fees) || 0
  if (t.feeCurrency === 'USD' && t.currency === 'INR') fees = fees * rate
  else if (t.feeCurrency === 'INR' && t.currency === 'USD') fees = fees / rate
  let pnl = null, r = null, win = null
  if (!isNaN(e) && !isNaN(x) && !isNaN(q)) { pnl = (t.direction === 'Long' ? (x - e) : (e - x)) * q - fees; win = pnl >= 0 }
  if (!isNaN(e) && !isNaN(x) && !isNaN(s)) { const risk = Math.abs(e - s); if (risk > 0) r = (t.direction === 'Long' ? (x - e) : (e - x)) / risk }
  return { pnl, r, win }
}

/* Primitives */
function LtField({ label, hint, children, full }) {
  return (
    <label className={'lt-fld' + (full ? ' lt-fld-full' : '')}>
      <span className="lt-fld-l"><span>{label}</span>{hint && <span className="lt-fld-hint">{hint}</span>}</span>
      {children}
    </label>
  )
}
function LtNum({ value, onChange, prefix, placeholder, suffix }) {
  return (
    <div className="lt-num">
      {prefix && <span className="lt-num-px">{prefix}</span>}
      <input type="text" inputMode="decimal" value={value} placeholder={placeholder}
        onChange={e => onChange(e.target.value.replace(/[^0-9.]/g, ''))} className="lt-num-i" />
      {suffix && <span className="lt-num-sx">{suffix}</span>}
    </div>
  )
}
function LtChip({ active, children, onClick, tone }) {
  return (
    <button type="button"
      className={'lt-chip' + (active ? ' lt-chip-on' : '') + (tone ? ' lt-chip-' + tone : '')}
      onClick={onClick}>{children}</button>
  )
}
function LtCoach({ text, sub }) {
  return (
    <div className="lt-coach">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>
      </svg>
      <div><p className="lt-coach-q">{text}</p>{sub && <p className="lt-coach-s">{sub}</p>}</div>
    </div>
  )
}

/* Step 1 — Setup */
function LtStep1({ t, set, recent, strategies }) {
  const [q, setQ] = useState('')
  const setups = strategies.length > 0 ? strategies.map(s => s.name) : LT_SETUPS
  const filt = q ? LT_INSTRUMENTS.filter(i => i.sym.includes(q) || i.name.toLowerCase().includes(q.toLowerCase())) : []
  return (
    <div className="lt-step">
      <LtCoach text="What did you trade, and what was your edge today?" sub="Be honest — were you reading the chart, or chasing a feeling?" />
      <LtField label="Currency">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {/* Pill toggle */}
          <div style={{
            display: 'inline-flex', padding: 3,
            background: 'var(--bg-tertiary)', border: '1px solid var(--border)',
            borderRadius: 999, gap: 2,
          }}>
            {[
              { v: 'INR', flag: '🇮🇳', label: 'INR' },
              { v: 'USD', flag: '🇺🇸', label: 'USD' },
            ].map(opt => {
              const active = t.currency === opt.v
              return (
                <button key={opt.v} type="button" onClick={() => set({ currency: opt.v })}
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 6,
                    padding: '6px 14px', border: 'none', cursor: 'pointer',
                    borderRadius: 999, fontFamily: 'var(--mono)', fontSize: 12.5,
                    fontWeight: 600, whiteSpace: 'nowrap', transition: 'all 0.18s',
                    background: active ? 'var(--green)' : 'transparent',
                    color: active ? '#fff' : 'var(--text-secondary)',
                    boxShadow: active ? '0 2px 8px rgba(29,158,117,0.35)' : 'none',
                  }}
                >
                  <span style={{ fontSize: 14 }}>{opt.flag}</span>
                  {opt.label}
                </button>
              )
            })}
          </div>

          {/* USD rate input */}
          {t.currency === 'USD' && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '6px 12px', background: 'var(--bg-tertiary)',
              border: '1px solid var(--border)', borderRadius: 8,
            }}>
              <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--mono)', whiteSpace: 'nowrap' }}>1 USD =</span>
              <span style={{ fontSize: 13, color: 'var(--text-muted)', fontFamily: 'var(--mono)' }}>₹</span>
              <input type="text" inputMode="decimal"
                value={t.usdRate}
                onChange={e => set({ usdRate: e.target.value.replace(/[^0-9.]/g, '') })}
                style={{
                  width: 56, border: 'none', outline: 'none', background: 'transparent',
                  fontFamily: 'var(--mono)', fontSize: 13, fontWeight: 600,
                  color: 'var(--text-primary)', padding: 0,
                }}
              />
            </div>
          )}
        </div>
      </LtField>
      <LtField label="Date">
        <input type="date" value={t.date} onChange={e => set({ date: e.target.value })} className="lt-dt" />
      </LtField>
      <LtField label="Instrument" hint={t.instrument ? null : 'type or pick from recent'} full>
        <div style={{ position: 'relative' }}>
          <input className="lt-ins-i" type="text" autoFocus value={t.instrument || q}
            placeholder="Search e.g. RELIANCE, BTC, NIFTY…"
            onChange={e => { setQ(e.target.value.toUpperCase()); set({ instrument: '' }) }} />
          {t.instrument
            ? <button className="lt-ins-clear" onClick={() => { set({ instrument: '' }); setQ('') }}>×</button>
            : <svg className="lt-ins-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          }
        </div>
        {q && filt.length > 0 && !t.instrument && (
          <div className="lt-ins-pop">
            {filt.slice(0, 5).map(i => (
              <button key={i.sym} className="lt-ins-row" onClick={() => { set({ instrument: i.sym }); setQ('') }}>
                <span className="lt-ins-sym">{i.sym}</span><span className="lt-ins-name">{i.name}</span>
              </button>
            ))}
          </div>
        )}
        {!t.instrument && !q && (
          <div className="lt-ins-recent">
            <span className="lt-ins-recent-l">Recent</span>
            {recent.map(s => <LtChip key={s} onClick={() => set({ instrument: s })}>{s}</LtChip>)}
          </div>
        )}
      </LtField>
      <LtField label="Direction" full>
        <div className="lt-dir">
          {[['Long', 'M3 11 L8 5 L13 11 Z', 'bought to open'], ['Short', 'M3 5 L8 11 L13 5 Z', 'sold to open']].map(([dir, path, desc]) => (
            <button key={dir} className={'lt-dir-b' + (t.direction === dir ? ' lt-dir-on lt-' + dir.toLowerCase() : '')}
              onClick={() => set({ direction: dir })}>
              <svg width="14" height="14" viewBox="0 0 16 16"><path d={path} fill="currentColor"/></svg>
              <span>{dir}</span><span className="lt-dir-s">{desc}</span>
            </button>
          ))}
        </div>
      </LtField>
      <LtField label="Setup" hint="what was your edge?" full>
        <div className="lt-chips">
          {setups.map(s => <LtChip key={s} active={t.setupTag === s} onClick={() => set({ setupTag: t.setupTag === s ? '' : s })}>{s}</LtChip>)}
        </div>
      </LtField>
      <LtField label="Pre-trade confidence" hint={`${t.confidence}/5`} full>
        <div className="lt-conf">
          {[1,2,3,4,5].map(n => (
            <button key={n} className={'lt-conf-d' + (n <= t.confidence ? ' lt-conf-on' : '')} onClick={() => set({ confidence: n })}>
              <span />
            </button>
          ))}
          <span className="lt-conf-l">{CONF_LABELS[t.confidence]}</span>
        </div>
      </LtField>
    </div>
  )
}

/* Step 2 — Execution */
function LtStep2({ t, set }) {
  const [showTimes, setShowTimes] = useState(false)
  const m = ltMetrics(t)
  const hold = (() => {
    if (!t.entryTime || !t.exitTime) return null
    const [eh, em] = t.entryTime.split(':').map(Number)
    const [xh, xm] = t.exitTime.split(':').map(Number)
    let mins = (xh * 60 + xm) - (eh * 60 + em)
    if (mins < 0) mins += 1440
    const h = Math.floor(mins / 60), mm = mins % 60
    return h ? `${h}h ${mm}m` : `${mm}m`
  })()
  const rr = (() => {
    const e = parseFloat(t.entry), s = parseFloat(t.stop), tg = parseFloat(t.target)
    if (isNaN(e) || isNaN(s) || isNaN(tg)) return null
    const risk = Math.abs(e - s)
    return risk === 0 ? null : Math.abs(tg - e) / risk
  })()
  const rrClass = rr === null ? '' : rr >= 2 ? 'lt-good' : rr >= 1 ? 'lt-ok' : 'lt-bad'
  return (
    <div className="lt-step">
      <LtCoach text="Did the market do what you expected?" sub="Plug in the levels — we'll compute the rest." />
      <button type="button" className={'lt-opt-toggle' + (showTimes ? ' lt-on' : '')} onClick={() => setShowTimes(v => !v)}>
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/></svg>
        <span>Track entry &amp; exit times</span>
        <span className="lt-opt-switch"><span className="lt-opt-knob" /></span>
      </button>
      <div className="lt-sect">
        <span className="lt-sect-l">Executed</span>
        <div className="lt-sect-body">
          <div className="lt-exec-row">
            <LtField label="Entry"><LtNum value={t.entry} onChange={v => set({ entry: v })} prefix={currSym(t.currency)} placeholder="Price" /></LtField>
            {showTimes
              ? <LtField label="Entry time"><input type="time" value={t.entryTime} onChange={e => set({ entryTime: e.target.value })} className="lt-dt" /></LtField>
              : <LtField label="Exit"><LtNum value={t.exit} onChange={v => set({ exit: v })} prefix={currSym(t.currency)} placeholder="Price" /></LtField>
            }
          </div>
          {showTimes && (
            <div className="lt-exec-row">
              <LtField label="Exit"><LtNum value={t.exit} onChange={v => set({ exit: v })} prefix={currSym(t.currency)} placeholder="Price" /></LtField>
              <LtField label="Exit time"><input type="time" value={t.exitTime} onChange={e => set({ exitTime: e.target.value })} className="lt-dt" /></LtField>
            </div>
          )}
          <div className="lt-exec-row">
            <LtField label="Quantity"><LtNum value={t.qty} onChange={v => set({ qty: v })} placeholder="Shares / lots" suffix="qty" /></LtField>
            {showTimes && hold && <LtField label="Hold time"><div className="lt-readout">{hold}</div></LtField>}
          </div>
        </div>
      </div>
      <div className="lt-sect">
        <span className="lt-sect-l">Plan <em>set before entry</em></span>
        <div className="lt-sect-body">
          <div className="lt-exec-row">
            <LtField label="Stop loss"><LtNum value={t.stop} onChange={v => set({ stop: v })} prefix={currSym(t.currency)} placeholder="Price" /></LtField>
            <LtField label="Target"><LtNum value={t.target} onChange={v => set({ target: v })} prefix={currSym(t.currency)} placeholder="Price" /></LtField>
          </div>
          <div className="lt-exec-row">
            <LtField label="Fees / Brokerage" hint="optional">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <LtNum value={t.fees} onChange={v => set({ fees: v })} prefix={currSym(t.feeCurrency || 'INR')} placeholder="0" />
                <div style={{ display: 'flex', background: 'var(--bg-tertiary)', border: '1px solid var(--border)', borderRadius: 6, overflow: 'hidden', flexShrink: 0 }}>
                  {[{ v: 'INR', label: '₹' }, { v: 'USD', label: '$' }].map((opt) => (
                    <button key={opt.v} type="button"
                      onClick={() => set({ feeCurrency: opt.v })}
                      style={{
                        padding: '5px 9px', fontSize: 11, fontWeight: 600, border: 'none', cursor: 'pointer',
                        background: (t.feeCurrency || 'INR') === opt.v ? 'var(--accent)' : 'transparent',
                        color: (t.feeCurrency || 'INR') === opt.v ? '#fff' : 'var(--text-muted)',
                        transition: 'background 0.15s, color 0.15s',
                      }}
                    >{opt.label}</button>
                  ))}
                </div>
              </div>
            </LtField>
          </div>
          <div className="lt-rr">
            <div className="lt-rr-meta">
              <span className="lt-rr-k">Planned Risk : Reward</span>
              <span className={'lt-rr-v ' + rrClass}>{rr === null ? '—' : `1 : ${rr.toFixed(2)}`}</span>
            </div>
            {rr !== null && (
              <span className={'lt-rr-tag ' + rrClass}>
                {rr >= 2 ? 'Strong setup' : rr >= 1 ? 'Acceptable' : 'Below 1:1 — risky'}
              </span>
            )}
          </div>
        </div>
      </div>
      <div className="lt-sect">
        <span className="lt-sect-l">Result</span>
        <div className="lt-metrics">
          <div className={'lt-mt ' + (m.pnl === null ? '' : m.win ? 'lt-good' : 'lt-bad')}>
            <span className="lt-mt-l">P&amp;L</span>
            <span className="lt-mt-v">{m.pnl === null ? '—' : (m.pnl >= 0 ? '+' : '') + fmtAmt(m.pnl, t.currency)}</span>
          </div>
          <div className={'lt-mt ' + (m.r === null ? '' : m.r >= 0 ? 'lt-good' : 'lt-bad')}>
            <span className="lt-mt-l">R multiple</span>
            <span className="lt-mt-v">{m.r === null ? '—' : (m.r >= 0 ? '+' : '') + m.r.toFixed(2) + 'R'}</span>
          </div>
          <div className="lt-mt">
            <span className="lt-mt-l">Outcome</span>
            <span className="lt-mt-v">{m.win === null ? '—' : m.win ? 'Win' : 'Loss'}</span>
          </div>
        </div>
      </div>
    </div>
  )
}

/* Step 3 — Reflection */
function LtStep3({ t, set }) {
  const toggle = k => set({ emotions: t.emotions.includes(k) ? t.emotions.filter(e => e !== k) : [...t.emotions, k] })
  const toggleRule = k => set({ rules: { ...t.rules, [k]: !t.rules[k] } })
  const score = Object.values(t.rules).filter(Boolean).length
  return (
    <div className="lt-step">
      <LtCoach text="How did this one feel?" sub="The chart is half the trade. The other half is what was going on in your head." />
      <div className="lt-mind-grid">
        <LtField label="Felt sharp" hint="green flags" full>
          <div className="lt-chips">
            {LT_EMOTIONS.filter(e => e.good).map(e => (
              <LtChip key={e.k} active={t.emotions.includes(e.k)} tone="good" onClick={() => toggle(e.k)}>{e.k}</LtChip>
            ))}
          </div>
        </LtField>
        <LtField label="Got in my way" hint="red flags" full>
          <div className="lt-chips">
            {LT_EMOTIONS.filter(e => !e.good).map(e => (
              <LtChip key={e.k} active={t.emotions.includes(e.k)} tone="bad" onClick={() => toggle(e.k)}>{e.k}</LtChip>
            ))}
          </div>
        </LtField>
      </div>
      <LtField label="Rules I followed" hint={`${score}/${LT_RULES.length}`} full>
        <div className="lt-rules">
          {LT_RULES.map(r => (
            <label key={r.k} className={'lt-rule' + (t.rules[r.k] ? ' lt-rule-on' : '')}>
              <input type="checkbox" checked={!!t.rules[r.k]} onChange={() => toggleRule(r.k)} style={{ display: 'none' }} />
              <span className="lt-rule-box">
                <svg width="10" height="10" viewBox="0 0 10 10"><path d="M1 5 L4 8 L9 2" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </span>
              <span>{r.label}</span>
            </label>
          ))}
        </div>
      </LtField>
      <LtField label="What went well?" hint="optional" full>
        <textarea className="lt-ta" rows={2} value={t.wellNote} onChange={e => set({ wellNote: e.target.value })}
          placeholder="e.g. waited for the retest before entering" />
      </LtField>
      <LtField label="What I'd do differently" hint="optional" full>
        <textarea className="lt-ta" rows={2} value={t.diffNote} onChange={e => set({ diffNote: e.target.value })}
          placeholder="e.g. trailed too tight, exited before the move completed" />
      </LtField>
      <LtField label="Screenshot" hint="optional" full>
        <button className="lt-drop" type="button">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>
          </svg>
          <span>Drop chart screenshot, or click to upload</span>
        </button>
      </LtField>
    </div>
  )
}

/* Success screen */
function LtSuccess({ t, m, onLogAnother, onClose }) {
  return (
    <div className="lt-success">
      <div className="lt-success-tick">
        <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 6 L9 17 L4 12"/>
        </svg>
      </div>
      <h3>Logged. Nice work.</h3>
      <p className="lt-success-sub">
        {m.win ? "Add this one to the playbook — you'll want to remember how it set up."
                : 'A loss honored is a tuition payment. Re-read your reflection tomorrow morning.'}
      </p>
      <div className="lt-trade-card">
        <div className="lt-tc-row">
          <span className="lt-tc-date">{t.date}</span>
          <span className="lt-tc-ins">{t.instrument || '—'}</span>
          <span className={'lt-tc-badge lt-tc-' + t.direction.toLowerCase()}>{t.direction}</span>
        </div>
        <div className="lt-tc-row lt-tc-prices">
          <span><em>Entry</em>{currSym(t.currency)}{t.entry || '—'}</span>
          <span className="lt-tc-arrow">→</span>
          <span><em>Exit</em>{currSym(t.currency)}{t.exit || '—'}</span>
          <span className="lt-tc-qty">×{t.qty || '—'}</span>
        </div>
        <div className="lt-tc-row lt-tc-foot">
          <span className={'lt-tc-pnl ' + (m.win ? 'lt-good' : 'lt-bad')}>
            {m.pnl === null ? '—' : (m.pnl >= 0 ? '+' : '') + fmtAmt(m.pnl, t.currency)}
          </span>
          <span className="lt-tc-r">{m.r === null ? '' : (m.r >= 0 ? '+' : '') + m.r.toFixed(2) + 'R'}</span>
          <span className={'lt-tc-out ' + (m.win ? 'lt-tc-win' : 'lt-tc-loss')}>{m.win === null ? '' : m.win ? 'Win' : 'Loss'}</span>
        </div>
        {(t.setupTag || t.emotions.length > 0) && (
          <div className="lt-tc-tags">
            {t.setupTag && <span className="lt-tc-tag">{t.setupTag}</span>}
            {t.emotions.slice(0, 3).map(e => <span key={e} className="lt-tc-tag lt-tc-tag-em">{e}</span>)}
          </div>
        )}
      </div>
      <div className="lt-success-actions">
        <button className="lt-btn-ghost" onClick={onLogAnother}>＋ Log another</button>
        <button className="lt-btn-go" onClick={onClose}>View dashboard →</button>
      </div>
    </div>
  )
}



/* Main modal */
function QuickLogModal({ onClose, onTradeLogged, activeJournal }) {
  const today = new Date().toISOString().slice(0, 10)
  const [step, setStep] = useState(0)
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  const [minimized, setMinimized] = useState(false)
  const [recent, setRecent] = useState(['RELIANCE', 'TCS', 'BTC/INR', 'BAJAJFINSV'])
  const [strategies, setStrategies] = useState([])
  const [t, setT] = useState({
    date: today, instrument: '', direction: 'Long', setupTag: '', confidence: 3,
    currency: 'INR', usdRate: '85', feeCurrency: 'INR',
    entry: '', entryTime: '', exit: '', exitTime: '', qty: '', stop: '', target: '', fees: '',
    emotions: [], rules: { confirmed: false, sized: false, honoredStop: false, tookTarget: false, noRevenge: false },
    wellNote: '', diffNote: '',
  })
  const set = patch => setT(prev => ({ ...prev, ...patch }))

  // Drag
  const winRef = useRef(null)
  const [pos, setPos] = useState({ x: null, y: null })
  const dragRef = useRef(null)
  const onDragStart = e => {
    const r = winRef.current.getBoundingClientRect()
    dragRef.current = { dx: e.clientX - r.left, dy: e.clientY - r.top }
    e.preventDefault()
  }
  useEffect(() => {
    const onMove = e => { if (!dragRef.current) return; setPos({ x: e.clientX - dragRef.current.dx, y: e.clientY - dragRef.current.dy }) }
    const onUp = () => { dragRef.current = null }
    window.addEventListener('mousemove', onMove); window.addEventListener('mouseup', onUp)
    return () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp) }
  }, [])

  useEffect(() => {
    api.get('/strategies').then(({ data }) => setStrategies(data)).catch(() => {})
    api.get('/trades?limit=20').then(({ data }) => {
      const seen = new Set(); const uniq = []
      for (const tr of data) { const s = tr.instrument?.toUpperCase(); if (s && !seen.has(s)) { seen.add(s); uniq.push(s) }; if (uniq.length >= 6) break }
      if (uniq.length) setRecent(uniq)
    }).catch(() => {})
  }, [])

  const m = ltMetrics(t)
  const TITLES = ['Setup', 'Execution', 'Reflection']
  const canAdvance = step === 0 ? !!(t.instrument && t.direction)
    : step === 1 ? !!(t.entry && t.exit && t.qty)
    : true

  const next = async () => {
    if (step < 2) { setStep(step + 1); return }
    setSaving(true)
    try {
      await api.post('/trades', {
        date: t.date, instrument: t.instrument, trade_type: 'intraday',
        direction: t.direction.toLowerCase(),
        entry_price: toINR(t.entry, t.currency, t.usdRate), exit_price: toINR(t.exit, t.currency, t.usdRate), quantity: parseFloat(t.qty),
        fees: parseFloat(t.fees) || 0,
        strategy: t.setupTag || null,
        emotion: t.emotions.length ? t.emotions.join(', ') : null,
        rule_violation: Object.entries(t.rules).filter(([, v]) => !v).map(([k]) => k).join(', ') || null,
        notes: [t.wellNote, t.diffNote].filter(Boolean).join('\n\n') || null,
        journal_id: activeJournal?.id || null,
      })
      onTradeLogged()
      setSaved(true)
    } catch (err) { console.error('Save trade error:', err) }
    finally { setSaving(false) }
  }

  const reset = () => {
    setSaved(false); setStep(0)
    setT(prev => ({
      ...prev, instrument: '', setupTag: '', entry: '', exit: '', qty: '',
      stop: '', target: '', emotions: [], wellNote: '', diffNote: '',
      rules: { confirmed: false, sized: false, honoredStop: false, tookTarget: false, noRevenge: false },
    }))
  }

  if (minimized) {
    return (
      <button className="lt-min-pill" onClick={() => setMinimized(false)}>
        <span className="lt-min-dot" />
        <span className="lt-min-l">
          {saved ? 'Trade saved' : `Logging — ${TITLES[step]}`}
          <em>{saved ? 'tap to expand' : `step ${step + 1} of 3`}</em>
        </span>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="18 15 12 9 6 15"/></svg>
      </button>
    )
  }

  const winStyle = pos.x !== null ? { left: pos.x, top: pos.y, right: 'auto', bottom: 'auto', transform: 'none' } : {}

  return (
    <>
      <div style={{ position: 'fixed', inset: 0, zIndex: 99, background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(2px)' }} onClick={onClose} />
      <div className="lt-win" ref={winRef} style={winStyle}>
        {/* Header */}
        <div className="lt-win-hd" onMouseDown={onDragStart}>
          <div className="lt-win-hd-l">
            <LogoMark size={22} />
            <span className="lt-win-wordmark"><span>Graph</span><span className="lt-wm-2">Nova</span></span>
            <span className="lt-win-sep" />
            <span className="lt-win-title">Log a trade</span>
            <span className="lt-win-step">{saved ? 'Saved ✓' : `Step ${step + 1} of 3 · ${TITLES[step]}`}</span>
          </div>
          <div className="lt-win-hd-r">
            <button className="lt-win-btn" onClick={() => setMinimized(true)} aria-label="Minimize">
              <svg width="10" height="10" viewBox="0 0 10 10"><line x1="2" y1="5" x2="8" y2="5" stroke="currentColor" strokeWidth="1.4"/></svg>
            </button>
            <button className="lt-win-btn" onClick={onClose} aria-label="Close">
              <svg width="10" height="10" viewBox="0 0 10 10">
                <line x1="2" y1="2" x2="8" y2="8" stroke="currentColor" strokeWidth="1.4"/>
                <line x1="8" y1="2" x2="2" y2="8" stroke="currentColor" strokeWidth="1.4"/>
              </svg>
            </button>
          </div>
        </div>

        {/* Progress */}
        {!saved && (
          <div className="lt-prog">
            {[0,1,2].map(i => (
              <div key={i} className={'lt-prog-seg' + (i < step ? ' lt-done' : i === step ? ' lt-now' : '')}
                onClick={() => i < step && setStep(i)}>
                <span className="lt-prog-dot">{i < step ? '✓' : i + 1}</span>
                <span className="lt-prog-l">{TITLES[i]}</span>
              </div>
            ))}
          </div>
        )}

        {/* Body */}
        <div className="lt-win-body">
          {saved
            ? <LtSuccess t={t} m={m} onLogAnother={reset} onClose={onClose} />
            : <>
                {step === 0 && <LtStep1 t={t} set={set} recent={recent} strategies={strategies} />}
                {step === 1 && <LtStep2 t={t} set={set} />}
                {step === 2 && <LtStep3 t={t} set={set} />}
              </>
          }
        </div>

        {/* Footer */}
        {!saved && (
          <div className="lt-win-ft">
            <div className="lt-win-ft-l">
              <button className="lt-lk" type="button">Save draft</button>
              {step === 1 && m.pnl !== null && (
                <span className={'lt-ft-pnl ' + (m.win ? 'lt-good' : 'lt-bad')}>
                  Live P&amp;L · <b>{(m.pnl >= 0 ? '+' : '') + fmtAmt(m.pnl, t.currency)}</b>
                  {m.r !== null && <em> · {(m.r >= 0 ? '+' : '') + m.r.toFixed(2)}R</em>}
                </span>
              )}
            </div>
            <div className="lt-win-ft-r">
              {step > 0 && <button className="lt-btn-ghost" onClick={() => setStep(s => s - 1)}>← Back</button>}
              <button className="lt-btn-primary" disabled={!canAdvance || saving} onClick={next}>
                {saving ? 'Saving…' : step === 2 ? 'Save trade' : 'Next →'}
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  )
}


/* ── Dashboard topbar ────────────────────────────────────────── */
/* ── Today strip ─────────────────────────────────────────────── */
function TodayStrip({ stats }) {
  const todayPnl    = stats?.today_pnl    ?? 0
  const todayTrades = stats?.today_trades ?? 0
  const isWeekend   = [0, 6].includes(new Date().getDay())

  if (!stats || (todayTrades === 0 && isWeekend)) return null

  const pnlColor = todayPnl > 0 ? 'var(--ds-green)' : todayPnl < 0 ? 'var(--ds-red)' : 'var(--ds-text-sec)'
  const pnlText  = todayPnl >= 0 ? `+${fmtINR(todayPnl)}` : `−${fmtINR(Math.abs(todayPnl))}`

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 20,
      padding: '9px 16px',
      borderBottom: '1px solid var(--ds-border)',
      background: 'var(--ds-surface)',
      fontSize: 12, transition: 'background 0.15s, border-color 0.15s',
      overflowX: 'auto', whiteSpace: 'nowrap',
      scrollbarWidth: 'none',
    }}>
      <span style={{ color: 'var(--ds-text-muted)', fontWeight: 500, letterSpacing: '0.4px', textTransform: 'uppercase', fontSize: 11 }}>
        Today
      </span>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{ color: 'var(--ds-text-muted)' }}>P&amp;L</span>
        <span style={{ color: pnlColor, fontWeight: 600 }}>
          {todayTrades === 0 ? '—' : pnlText}
        </span>
      </div>
      <div style={{ width: 1, height: 12, background: 'var(--ds-border)' }} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{ color: 'var(--ds-text-muted)' }}>Trades</span>
        <span style={{ color: 'var(--ds-text)', fontWeight: 600 }}>{todayTrades || '—'}</span>
      </div>
      <div style={{ width: 1, height: 12, background: 'var(--ds-border)' }} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{ color: 'var(--ds-text-muted)' }}>Market</span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: isWeekend ? 'var(--ds-text-muted)' : 'var(--ds-green)', display: 'inline-block' }} />
          <span style={{ color: 'var(--ds-text-sec)', fontWeight: 500 }}>{isWeekend ? 'Weekend' : 'Open · NSE'}</span>
        </span>
      </div>
    </div>
  )
}

/* ── Instrument breakdown ─────────────────────────────────────── */
function InstrumentTable({ instruments }) {
  if (!instruments?.length) return null
  return (
    <section style={{ marginBottom: 24 }}>
      <div style={{
        fontSize: 11, fontWeight: 600, letterSpacing: '0.6px',
        color: 'var(--ds-text-muted)', textTransform: 'uppercase', marginBottom: 10,
      }}>
        By Instrument
      </div>
      <div style={{
        background: 'var(--ds-surface)',
        border: '1px solid var(--ds-border)',
        borderRadius: 8, overflow: 'hidden',
        overflowX: 'auto',
        transition: 'background 0.15s, border-color 0.15s',
      }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, background: 'transparent', minWidth: 320 }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--ds-border)' }}>
              {['Instrument', 'Trades', 'Win Rate', 'Net P&L'].map((h, i) => (
                <th key={h} style={{
                  padding: '8px 14px', textAlign: i === 0 ? 'left' : 'right',
                  fontSize: 11, fontWeight: 600, letterSpacing: '0.4px',
                  color: 'var(--ds-text-muted)', textTransform: 'uppercase',
                }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {instruments.map((ins, i) => {
              const last = i === instruments.length - 1
              const pnlColor = ins.total_pnl >= 0 ? 'var(--ds-green)' : 'var(--ds-red)'
              const pnlText  = ins.total_pnl >= 0 ? `+${fmtINR(ins.total_pnl)}` : `−${fmtINR(Math.abs(ins.total_pnl))}`
              return (
                <tr key={ins.instrument}
                  style={{ borderBottom: last ? 'none' : '1px solid var(--ds-border)', transition: 'background 0.1s' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--ds-hover)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  <td style={{ padding: '10px 14px', fontWeight: 600, color: 'var(--ds-text)' }}>{ins.instrument}</td>
                  <td style={{ padding: '10px 14px', textAlign: 'right', color: 'var(--ds-text-sec)' }}>{ins.total_trades}</td>
                  <td style={{ padding: '10px 14px', textAlign: 'right', color: 'var(--ds-text-sec)' }}>{ins.win_rate}%</td>
                  <td style={{ padding: '10px 14px', textAlign: 'right', fontWeight: 600, color: pnlColor }}>{pnlText}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function Topbar({ activeJournal, onImport, onBrokers }) {
  const { setMobileOpen } = useSidebar()
  const ghostBtn = {
    display: 'flex', alignItems: 'center', gap: 6,
    padding: '7px 14px', borderRadius: 7,
    background: 'transparent',
    border: '1px solid var(--ds-border)',
    color: 'var(--ds-text-sec)',
    fontSize: 13, fontWeight: 500,
    cursor: 'pointer',
    transition: 'border-color 0.12s, color 0.12s, background 0.12s',
  }
  const ghostEnter = e => {
    e.currentTarget.style.borderColor = 'var(--ds-border-strong)'
    e.currentTarget.style.color = 'var(--ds-text)'
    e.currentTarget.style.background = 'var(--ds-hover)'
  }
  const ghostLeave = e => {
    e.currentTarget.style.borderColor = 'var(--ds-border)'
    e.currentTarget.style.color = 'var(--ds-text-sec)'
    e.currentTarget.style.background = 'transparent'
  }
  return (
    <div className="ds-topbar" style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      height: 56, padding: '0 28px',
      borderBottom: '1px solid var(--ds-border)',
      background: 'var(--ds-bg)',
      position: 'sticky', top: 0, zIndex: 5,
      transition: 'background 0.15s, border-color 0.15s',
    }}>
      {/* Hamburger — inline, mobile only */}
      <button className="gn-mob-inline-ham" onClick={() => setMobileOpen(true)} aria-label="Open navigation">
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <line x1="3" y1="5" x2="17" y2="5" />
          <line x1="3" y1="10" x2="17" y2="10" />
          <line x1="3" y1="15" x2="17" y2="15" />
        </svg>
      </button>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <LogoMark size={28} />
          <span style={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.4px', lineHeight: 1 }}>
            <span style={{ color: 'var(--ds-text)' }}>Graph</span><span style={{ color: 'var(--ds-green)' }}>Nova</span>
          </span>
        </div>
        <div className="ds-topbar-subtitle">
          {activeJournal ? `${activeJournal.name} · ` : ''}{todayStr()}
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <button
          className="ds-topbar-btn"
          onClick={onBrokers}
          style={ghostBtn}
          onMouseEnter={ghostEnter}
          onMouseLeave={ghostLeave}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
          </svg>
          <span className="ds-topbar-btn-label">Brokers</span>
        </button>
        <button
          className="ds-topbar-btn"
          onClick={onImport}
          style={ghostBtn}
          onMouseEnter={ghostEnter}
          onMouseLeave={ghostLeave}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
          <span className="ds-topbar-btn-label">Import</span>
        </button>
      </div>
    </div>
  )
}

/* ── Main Dashboard ──────────────────────────────────────────── */
/* ── Simple first-trade form ────────────────────────────────── */
function SimpleTradeForm({ onSaved, onClose, activeJournal }) {
  const today = new Date().toISOString().split('T')[0]
  const [f, setF] = useState({ instrument: '', direction: 'Long', entry: '', exit: '', date: today, note: '' })
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')
  const set = (k, v) => setF(p => ({ ...p, [k]: v }))

  const save = async () => {
    if (!f.instrument.trim() || !f.entry || !f.exit) { setErr('Please fill in instrument, entry and exit price.'); return }
    setSaving(true); setErr('')
    try {
      await api.post('/trades', {
        instrument: f.instrument.trim().toUpperCase(),
        direction:  f.direction,
        entry_price: parseFloat(f.entry),
        exit_price:  parseFloat(f.exit),
        quantity: 1,
        date: f.date,
        notes: f.note || null,
        trade_type: 'intraday',
        ...(activeJournal ? { journal_id: activeJournal.id } : {}),
      })
      onSaved()
    } catch(e) { setErr('Something went wrong. Try again.') }
    finally { setSaving(false) }
  }

  const inp = { background: 'var(--ds-surface-2)', border: '1px solid var(--ds-border)', borderRadius: 8, padding: '10px 12px', fontSize: 14, color: 'var(--ds-text)', outline: 'none', width: '100%', fontFamily: 'inherit', boxSizing: 'border-box' }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 300, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
      onClick={onClose}>
      <div style={{ background: 'var(--ds-surface)', border: '1px solid var(--ds-border)', borderRadius: 14, padding: '28px 24px', width: '100%', maxWidth: 420, boxShadow: '0 24px 60px rgba(0,0,0,0.5)' }}
        onClick={e => e.stopPropagation()}>
        <div style={{ fontSize: 17, fontWeight: 700, color: 'var(--ds-text)', marginBottom: 4 }}>Add your first trade</div>
        <div style={{ fontSize: 13, color: 'var(--ds-text-sec)', marginBottom: 22 }}>Just the basics — takes 20 seconds.</div>

        {/* Instrument */}
        <div style={{ marginBottom: 14 }}>
          <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--ds-text-sec)', textTransform: 'uppercase', letterSpacing: '.06em', display: 'block', marginBottom: 6 }}>What did you trade?</label>
          <input style={inp} value={f.instrument} onChange={e => set('instrument', e.target.value)} placeholder="e.g. NIFTY, RELIANCE, BTC" autoFocus />
        </div>

        {/* Direction */}
        <div style={{ marginBottom: 14 }}>
          <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--ds-text-sec)', textTransform: 'uppercase', letterSpacing: '.06em', display: 'block', marginBottom: 6 }}>Did you buy or sell?</label>
          <div style={{ display: 'flex', gap: 8 }}>
            {['Long','Short'].map(d => (
              <button key={d} onClick={() => set('direction', d)} style={{
                flex: 1, padding: '10px', border: `1.5px solid ${f.direction === d ? (d === 'Long' ? 'var(--ds-green)' : '#e05454') : 'var(--ds-border)'}`,
                borderRadius: 8, background: f.direction === d ? (d === 'Long' ? 'rgba(29,158,117,0.1)' : 'rgba(224,84,84,0.1)') : 'var(--ds-surface-2)',
                color: f.direction === d ? (d === 'Long' ? 'var(--ds-green)' : '#e05454') : 'var(--ds-text-sec)',
                fontWeight: 600, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit',
              }}>{d === 'Long' ? '↑ Buy / Long' : '↓ Sell / Short'}</button>
            ))}
          </div>
        </div>

        {/* Prices */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
          <div>
            <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--ds-text-sec)', textTransform: 'uppercase', letterSpacing: '.06em', display: 'block', marginBottom: 6 }}>Entry price</label>
            <input style={inp} type="number" inputMode="decimal" value={f.entry} onChange={e => set('entry', e.target.value)} placeholder="0.00" />
          </div>
          <div>
            <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--ds-text-sec)', textTransform: 'uppercase', letterSpacing: '.06em', display: 'block', marginBottom: 6 }}>Exit price</label>
            <input style={inp} type="number" inputMode="decimal" value={f.exit} onChange={e => set('exit', e.target.value)} placeholder="0.00" />
          </div>
        </div>

        {/* Date */}
        <div style={{ marginBottom: 14 }}>
          <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--ds-text-sec)', textTransform: 'uppercase', letterSpacing: '.06em', display: 'block', marginBottom: 6 }}>Date</label>
          <input style={{ ...inp, colorScheme: 'dark' }} type="date" value={f.date} onChange={e => set('date', e.target.value)} />
        </div>

        {/* Note */}
        <div style={{ marginBottom: 20 }}>
          <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--ds-text-sec)', textTransform: 'uppercase', letterSpacing: '.06em', display: 'block', marginBottom: 6 }}>Your note <span style={{ fontWeight: 400, textTransform: 'none' }}>(optional)</span></label>
          <textarea style={{ ...inp, resize: 'none', minHeight: 64, lineHeight: 1.5 }} value={f.note} onChange={e => set('note', e.target.value)} placeholder="Why did you take this trade? Did you follow your plan?" />
        </div>

        {err && <div style={{ fontSize: 12.5, color: '#e05454', marginBottom: 14 }}>{err}</div>}

        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={save} disabled={saving} style={{
            flex: 1, padding: '12px', background: 'var(--ds-green)', color: '#fff', border: 'none',
            borderRadius: 9, fontSize: 14, fontWeight: 700, cursor: saving ? 'default' : 'pointer',
            opacity: saving ? 0.7 : 1, fontFamily: 'inherit',
          }}>{saving ? 'Saving…' : 'Save trade'}</button>
          <button onClick={onClose} style={{ padding: '12px 16px', background: 'transparent', color: 'var(--ds-text-sec)', border: '1px solid var(--ds-border)', borderRadius: 9, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}>Cancel</button>
        </div>
      </div>
    </div>
  )
}

/* ── Welcome / empty state ──────────────────────────────────── */
function WelcomeState({ onFirstTrade }) {
  const SAMPLE = [
    { label: 'Win rate',   value: '68%',    color: 'var(--ds-green)' },
    { label: 'Avg R:R',    value: '+2.3R',  color: 'var(--ds-green)' },
    { label: 'Best setup', value: 'VWAP',   color: 'var(--ds-text)' },
    { label: 'Worst day',  value: 'Friday', color: 'var(--ds-red,#e05454)' },
  ]
  return (
    <div style={{ padding: '48px 28px 64px', maxWidth: 560, margin: '0 auto', textAlign: 'center' }}>
      <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ds-green)', textTransform: 'uppercase', letterSpacing: '.14em', fontFamily: 'var(--ds-mono)', marginBottom: 16 }}>
        Welcome to Graph Nova
      </div>
      <h2 style={{ margin: '0 0 14px', fontSize: 28, fontWeight: 800, letterSpacing: '-.025em', color: 'var(--ds-text)', lineHeight: 1.1 }}>
        Your edge is waiting.
      </h2>
      <p style={{ margin: '0 auto 36px', maxWidth: 400, fontSize: 14.5, color: 'var(--ds-text-sec)', lineHeight: 1.7 }}>
        Add your first trade to get started. Takes 20 seconds — no broker setup needed.
      </p>

      {/* Primary CTA */}
      <button onClick={onFirstTrade} style={{
        display: 'inline-flex', alignItems: 'center', gap: 10,
        padding: '14px 28px', background: 'var(--ds-green)', color: '#fff',
        border: 'none', borderRadius: 12, fontSize: 15, fontWeight: 700, cursor: 'pointer',
        boxShadow: '0 6px 24px rgba(29,158,117,0.4)', marginBottom: 48,
        letterSpacing: '-.01em',
      }}>
        <svg width="17" height="17" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M8 3v10M3 8h10"/></svg>
        Add your first trade
      </button>

      {/* Sample preview */}
      <div style={{ background: 'var(--ds-surface)', border: '1px solid var(--ds-border)', borderRadius: 12, padding: '18px 20px', opacity: 0.6, textAlign: 'left' }}>
        <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--ds-text-muted)', textTransform: 'uppercase', letterSpacing: '.08em', fontFamily: 'var(--ds-mono)', marginBottom: 12 }}>
          What you'll see once you add trades
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 10 }}>
          {SAMPLE.map(s => (
            <div key={s.label} style={{ background: 'var(--ds-surface-2)', border: '1px solid var(--ds-border)', borderRadius: 8, padding: '10px 12px' }}>
              <div style={{ fontSize: 10, fontFamily: 'var(--ds-mono)', color: 'var(--ds-text-muted)', textTransform: 'uppercase', letterSpacing: '.08em', marginBottom: 5 }}>{s.label}</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: s.color }}>{s.value}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ── After-first-trade broker nudge banner ──────────────────── */
function BrokerNudge({ onConnect }) {
  const [dismissed, setDismissed] = useState(false)
  if (dismissed) return null
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
      background: 'var(--ds-surface)', border: '1px solid var(--ds-border)',
      borderRadius: 10, padding: '13px 16px', marginBottom: 20, flexWrap: 'wrap',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--ds-green)" strokeWidth="2" strokeLinecap="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
        <span style={{ fontSize: 13, color: 'var(--ds-text-sec)' }}>
          Want all your trades imported automatically?
        </span>
      </div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <button onClick={onConnect} style={{
          padding: '6px 13px', background: 'var(--ds-surface-2)', color: 'var(--ds-text)',
          border: '1px solid var(--ds-border)', borderRadius: 7, fontSize: 12.5, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
        }}>
          Connect your broker →
        </button>
        <button onClick={() => setDismissed(true)} style={{ background: 'none', border: 'none', color: 'var(--ds-text-muted)', cursor: 'pointer', fontSize: 16, lineHeight: 1, padding: '2px 4px' }}>×</button>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { activeJournal, loadingJournals } = useJournal()
  const { quotes } = useMarketData(30000)
  const { theme } = useTheme()

  const [stats,  setStats]  = useState(null)
  const [trades, setTrades] = useState([])
  const [equity, setEquity] = useState([])
  const [instruments, setInstruments] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal,       setShowModal]       = useState(false)
  const [showImport,      setShowImport]      = useState(false)
  const [showBrokers,     setShowBrokers]     = useState(false)
  const [showFirstTrade,  setShowFirstTrade]  = useState(false)

  // Cursor spotlight: track mouse over .ds-spotlight elements
  useEffect(() => {
    const onMove = e => {
      const els = document.querySelectorAll('.ds-spotlight')
      els.forEach(el => {
        const r = el.getBoundingClientRect()
        if (e.clientX < r.left - 80 || e.clientX > r.right + 80 ||
            e.clientY < r.top - 80 || e.clientY > r.bottom + 80) return
        el.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`)
        el.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`)
      })
    }
    window.addEventListener('pointermove', onMove)
    return () => window.removeEventListener('pointermove', onMove)
  }, [])

  const fetchData = useCallback(() => {
    const jq = activeJournal ? `?journal_id=${activeJournal.id}` : ''
    return Promise.all([
      api.get(`/stats${jq}`),
      api.get(`/trades?limit=10${activeJournal ? `&journal_id=${activeJournal.id}` : ''}`),
      api.get(`/stats/equity-curve${jq}`),
      api.get(`/stats/instrument${jq}`),
    ]).then(([sRes, tRes, eRes, iRes]) => {
      setStats(sRes.data)
      setTrades(tRes.data)
      setEquity(eRes.data)
      setInstruments(iRes.data.slice(0, 6))
    }).catch(console.error)
      .finally(() => setLoading(false))
  }, [activeJournal?.id])

  useEffect(() => {
    if (loadingJournals) return   // wait for activeJournal to resolve before fetching
    setLoading(true)
    fetchData()
  }, [fetchData, loadingJournals])

  const handleDelete = async (id) => {
    if (!confirm('Delete this trade?')) return
    await api.delete(`/trades/${id}`)
    setTrades(ts => ts.filter(t => t.id !== id))
    const jq = activeJournal ? `?journal_id=${activeJournal.id}` : ''
    const [sRes, eRes, iRes] = await Promise.all([
      api.get(`/stats${jq}`),
      api.get(`/stats/equity-curve${jq}`),
      api.get(`/stats/instrument${jq}`),
    ])
    setStats(sRes.data)
    setEquity(eRes.data)
    setInstruments(iRes.data.slice(0, 6))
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
      {showBrokers && (
        <BrokerSettings onClose={() => setShowBrokers(false)} />
      )}
      {showImport && (
        <ImportModal
          onClose={() => setShowImport(false)}
          onImported={() => { setShowImport(false); fetchData() }}
          activeJournal={activeJournal}
        />
      )}
      {showModal && (
        <QuickLogModal
          onClose={() => setShowModal(false)}
          onTradeLogged={() => { setShowModal(false); fetchData() }}
          activeJournal={activeJournal}
        />
      )}

      <Topbar
        activeJournal={activeJournal}
        onImport={() => setShowImport(true)}
        onBrokers={() => setShowBrokers(true)}
      />
      <TodayStrip stats={stats} />
      <TickerStrip quotes={quotes} />

      {showFirstTrade && (
        <SimpleTradeForm
          onSaved={() => { setShowFirstTrade(false); fetchData() }}
          onClose={() => setShowFirstTrade(false)}
          activeJournal={activeJournal}
        />
      )}

      <main className="ds-main">
        {stats?.total_trades === 0 ? (
          <WelcomeState onFirstTrade={() => setShowFirstTrade(true)} />
        ) : (
          <>
            {stats?.total_trades === 1 && <BrokerNudge onConnect={() => setShowBrokers(true)} />}
            <StatsGrid stats={stats} />
            <EquityCurve equity={equity} theme={theme} />
            <TradeCalendar equity={equity} />
            <InstrumentTable instruments={instruments} />
            <RecentTradesTable trades={trades} onDelete={handleDelete} />
          </>
        )}
      </main>

      {/* Floating action button — enters from center on load */}
      <button
        className="ds-fab"
        onClick={() => setShowModal(true)}
      >
        <svg width="17" height="17" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
          <path d="M8 3v10M3 8h10" />
        </svg>
        Log Trade
      </button>
    </div>
  )
}
