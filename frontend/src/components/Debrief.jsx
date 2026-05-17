import { useState } from 'react'
import api from '../api.js'

function formatINR(amount) {
  const abs = Math.abs(amount)
  const formatted = new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR',
    minimumFractionDigits: 0, maximumFractionDigits: 0,
  }).format(abs)
  return amount < 0 ? `-${formatted}` : formatted
}

export default function Debrief() {
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [analyzing, setAnalyzing] = useState(false)
  const [analysis, setAnalysis] = useState(null)

  const generateDebrief = async () => {
    setError('')
    setLoading(true)
    try {
      const { data } = await api.post('/ai/debrief')
      setResult(data)
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to generate debrief')
    } finally {
      setLoading(false)
    }
  }

  const analyzePatterns = async () => {
    setAnalyzing(true)
    try {
      const { data } = await api.post('/ai/analyze-patterns')
      setAnalysis(data.analysis)
    } catch (err) {
      setError(err.response?.data?.detail || 'Need at least 5 trades for pattern analysis')
    } finally {
      setAnalyzing(false)
    }
  }

  const pnlColor = result?.total_pnl >= 0 ? 'var(--green-light)' : 'var(--red)'

  return (
    <div className="debrief-container">
      <div className="page-header">
        <div>
          <div className="page-title">End-of-Day Debrief</div>
          <div className="page-subtitle">AI-powered review of today's trading</div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-secondary" onClick={analyzePatterns} disabled={analyzing}>
            {analyzing ? 'Analysing…' : 'Pattern Analysis'}
          </button>
          <button className="btn btn-primary" onClick={generateDebrief} disabled={loading}>
            {loading ? 'Generating…' : 'Generate Debrief'}
          </button>
        </div>
      </div>

      {error && (
        <div className="auth-error" style={{ marginBottom: 16 }}>{error}</div>
      )}

      {result && (
        <>
          <div className="debrief-meta">
            <div className="stat-card">
              <div className="stat-label">Today's P&amp;L</div>
              <div className="stat-value" style={{ color: pnlColor }}>
                {formatINR(result.total_pnl)}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Trades Today</div>
              <div className="stat-value neutral">{result.total_trades}</div>
            </div>
          </div>

          <div className="card">
            <div className="card-title">AI Debrief</div>
            <div className="ai-response">{result.debrief}</div>
          </div>
        </>
      )}

      {analysis && (
        <div className="card" style={{ marginTop: 20 }}>
          <div className="card-title">Pattern Analysis</div>
          <div className="ai-response">{analysis}</div>
        </div>
      )}

      {!result && !analysis && !error && (
        <div className="empty-state">
          <h3>No debrief yet</h3>
          <p>Log some trades today and click "Generate Debrief" to get AI feedback</p>
        </div>
      )}
    </div>
  )
}
