import { useState, useEffect } from 'react'
import Plot from 'react-plotly.js'
import api from '../api.js'
import { useJournal } from '../context/JournalContext.jsx'

const PLOT_CONFIG = { displayModeBar: false, responsive: true }

const DARK_LAYOUT = {
  paper_bgcolor: 'transparent',
  plot_bgcolor: 'transparent',
  font: { color: '#8B949E', family: '-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif', size: 12 },
  margin: { t: 8, r: 8, b: 40, l: 60 },
  xaxis: { gridcolor: '#21262D', linecolor: '#30363D', zerolinecolor: '#30363D' },
  yaxis: { gridcolor: '#21262D', linecolor: '#30363D', zerolinecolor: '#30363D' },
  showlegend: false,
}

function barColor(value) {
  return value >= 0 ? '#1D9E75' : '#F85149'
}

export default function Analytics() {
  const { activeJournal } = useJournal()
  const [equity, setEquity] = useState([])
  const [byInstrument, setByInstrument] = useState([])
  const [byStrategy, setByStrategy] = useState([])
  const [byEmotion, setByEmotion] = useState([])
  const [byDay, setByDay] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    const jid = activeJournal?.id
    const q = jid ? `?journal_id=${jid}` : ''
    Promise.all([
      api.get(`/stats/equity-curve${q}`),
      api.get(`/stats/instrument${q}`),
      api.get(`/stats/strategy${q}`),
      api.get(`/stats/emotion${q}`),
      api.get(`/stats/dayofweek${q}`),
    ]).then(([eq, inst, strat, emo, day]) => {
      setEquity(eq.data)
      setByInstrument(inst.data)
      setByStrategy(strat.data)
      setByEmotion(emo.data)
      setByDay(day.data)
    }).finally(() => setLoading(false))
  }, [activeJournal?.id])

  if (loading) return <div className="loading">Loading analytics…</div>

  const hasData = equity.length > 0

  if (!hasData) {
    return (
      <div>
        <div className="page-header">
          <div className="page-title">Analytics</div>
        </div>
        <div className="empty-state">
          <h3>Not enough data</h3>
          <p>Log some trades to see your analytics</p>
        </div>
      </div>
    )
  }

  // Equity curve
  const equityTrace = {
    x: equity.map(p => p.date),
    y: equity.map(p => p.cumulative_pnl),
    type: 'scatter',
    mode: 'lines+markers',
    line: { color: '#1D9E75', width: 2 },
    marker: { size: 4, color: '#1D9E75' },
    fill: 'tozeroy',
    fillcolor: 'rgba(29,158,117,0.08)',
    hovertemplate: '%{x}<br>₹%{y:,.0f}<extra></extra>',
  }

  // Instrument bar
  const instTrace = {
    x: byInstrument.map(d => d.instrument),
    y: byInstrument.map(d => d.total_pnl),
    type: 'bar',
    marker: { color: byInstrument.map(d => barColor(d.total_pnl)) },
    hovertemplate: '%{x}<br>₹%{y:,.0f}<extra></extra>',
  }

  // Day of week bar
  const dayTrace = {
    x: byDay.map(d => d.day.slice(0, 3)),
    y: byDay.map(d => d.total_pnl),
    type: 'bar',
    marker: { color: byDay.map(d => barColor(d.total_pnl)) },
    hovertemplate: '%{x}<br>₹%{y:,.0f}<extra></extra>',
  }

  // Strategy bar
  const stratTrace = {
    x: byStrategy.map(d => d.strategy),
    y: byStrategy.map(d => d.total_pnl),
    type: 'bar',
    marker: { color: byStrategy.map(d => barColor(d.total_pnl)) },
    hovertemplate: '%{x}<br>₹%{y:,.0f}<extra></extra>',
  }

  // Emotion bar
  const emoTrace = {
    x: byEmotion.map(d => d.emotion),
    y: byEmotion.map(d => d.total_pnl),
    type: 'bar',
    marker: { color: byEmotion.map(d => barColor(d.total_pnl)) },
    hovertemplate: '%{x}<br>₹%{y:,.0f}<extra></extra>',
  }

  // Win/Loss pie
  const wins = equity.filter((_, i) => {
    const pnls = equity.map(p => p.pnl)
    return pnls[i] > 0
  }).length
  const losses = equity.length - wins

  const pieTrace = {
    values: [wins, losses],
    labels: ['Wins', 'Losses'],
    type: 'pie',
    marker: { colors: ['#1D9E75', '#F85149'] },
    hole: 0.5,
    textinfo: 'label+percent',
    textfont: { color: '#E6EDF3' },
    hovertemplate: '%{label}: %{value}<extra></extra>',
  }

  const plotSize = { width: undefined, height: 260 }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Analytics</div>
          {activeJournal && (
            <div className="page-subtitle">{activeJournal.name}</div>
          )}
        </div>
      </div>

      <div className="charts-grid">
        <div className="chart-card">
          <div className="chart-title">Equity Curve</div>
          <Plot
            data={[equityTrace]}
            layout={{ ...DARK_LAYOUT, height: 280, yaxis: { ...DARK_LAYOUT.yaxis, tickprefix: '₹' } }}
            config={PLOT_CONFIG}
            style={{ width: '100%' }}
            useResizeHandler
          />
        </div>

        <div className="charts-two-col">
          <div className="chart-card">
            <div className="chart-title">Win / Loss Ratio</div>
            <Plot
              data={[pieTrace]}
              layout={{ ...DARK_LAYOUT, ...plotSize, margin: { t: 8, r: 8, b: 8, l: 8 } }}
              config={PLOT_CONFIG}
              style={{ width: '100%' }}
              useResizeHandler
            />
          </div>

          <div className="chart-card">
            <div className="chart-title">P&amp;L by Day of Week</div>
            <Plot
              data={[dayTrace]}
              layout={{ ...DARK_LAYOUT, ...plotSize, yaxis: { ...DARK_LAYOUT.yaxis, tickprefix: '₹' } }}
              config={PLOT_CONFIG}
              style={{ width: '100%' }}
              useResizeHandler
            />
          </div>
        </div>

        <div className="chart-card">
          <div className="chart-title">P&amp;L by Instrument</div>
          <Plot
            data={[instTrace]}
            layout={{ ...DARK_LAYOUT, height: 240, yaxis: { ...DARK_LAYOUT.yaxis, tickprefix: '₹' } }}
            config={PLOT_CONFIG}
            style={{ width: '100%' }}
            useResizeHandler
          />
        </div>

        <div className="charts-two-col">
          <div className="chart-card">
            <div className="chart-title">P&amp;L by Strategy</div>
            <Plot
              data={[stratTrace]}
              layout={{ ...DARK_LAYOUT, ...plotSize, yaxis: { ...DARK_LAYOUT.yaxis, tickprefix: '₹' } }}
              config={PLOT_CONFIG}
              style={{ width: '100%' }}
              useResizeHandler
            />
          </div>

          <div className="chart-card">
            <div className="chart-title">P&amp;L by Emotion</div>
            <Plot
              data={[emoTrace]}
              layout={{ ...DARK_LAYOUT, ...plotSize, yaxis: { ...DARK_LAYOUT.yaxis, tickprefix: '₹' } }}
              config={PLOT_CONFIG}
              style={{ width: '100%' }}
              useResizeHandler
            />
          </div>
        </div>
      </div>
    </div>
  )
}
