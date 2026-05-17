import { useState, useEffect } from 'react'
import api from '../api.js'

function today() {
  return new Date().toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  })
}

export default function MorningBrief() {
  const [plan, setPlan] = useState('')
  const [existing, setExisting] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/ai/morning-brief')
      .then(res => {
        if (res.data) {
          setExisting(res.data)
          setPlan(res.data.plan)
        }
      })
      .finally(() => setLoading(false))
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!plan.trim()) return
    setError('')
    setSaving(true)
    try {
      const { data } = await api.post('/ai/morning-brief', { plan })
      setExisting(data)
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to save brief')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="loading">Loading…</div>

  return (
    <div className="brief-container">
      <div className="page-header">
        <div>
          <div className="page-title">Morning Brief</div>
          <div className="page-subtitle">{today()}</div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <form onSubmit={handleSubmit}>
          <div className="form-group" style={{ marginBottom: 12 }}>
            <label className="form-label">Today's Trading Plan</label>
            <textarea
              className="form-input"
              placeholder={`What's your plan for today?\n\n• Markets I'm watching\n• Key levels (support/resistance)\n• Setups I'll take\n• Risk per trade\n• Max loss for the day\n• Any macro events?`}
              value={plan}
              onChange={e => setPlan(e.target.value)}
              rows={8}
            />
          </div>
          {error && <div className="auth-error" style={{ marginBottom: 12 }}>{error}</div>}
          <button className="btn btn-primary" type="submit" disabled={saving || !plan.trim()}>
            {saving ? 'Saving…' : existing ? 'Update Plan' : 'Save Plan & Get AI Summary'}
          </button>
        </form>
      </div>

      {existing?.ai_summary && (
        <div className="card">
          <div className="card-title">AI Coach Summary</div>
          <div className="ai-response">{existing.ai_summary}</div>
        </div>
      )}
    </div>
  )
}
