import { useState, useEffect, useRef } from 'react'
import api from '../api.js'

/* ── Broker config ──────────────────────────────────────────────── */
const BROKERS = [
  {
    id: 'delta_exchange',
    name: 'Delta Exchange',
    accent: '#F7931A',
    fields: [
      {
        key: 'api_key',
        label: 'Your key',
        type: 'text',
        hint: 'Find this in Delta Exchange → Settings → Keys',
      },
      {
        key: 'api_secret',
        label: 'Your secret',
        type: 'password',
        hint: 'Same page — copy the secret and paste it here',
      },
    ],
  },
  {
    id: 'upstox',
    name: 'Upstox',
    accent: '#6B4FBB',
    fields: [
      {
        key: 'access_token',
        label: 'Your access code',
        type: 'password',
        hint: 'Go to Upstox Developer Console → My Apps to get this',
      },
    ],
  },
  {
    id: 'dhan',
    name: 'Dhan',
    accent: '#00C2CB',
    fields: [
      {
        key: 'client_id',
        label: 'Your client number',
        type: 'text',
        hint: 'Your Dhan account number (numeric)',
      },
      {
        key: 'access_token',
        label: 'Your access code',
        type: 'password',
        hint: 'Go to Dhan → Algo Trading → Enable to get this',
      },
    ],
  },
  {
    id: 'angel_one',
    name: 'Angel One',
    accent: '#E8601C',
    fields: [
      {
        key: 'api_key',
        label: 'Your key',
        type: 'text',
        hint: 'Go to SmartAPI → My Apps to get this',
      },
      {
        key: 'client_code',
        label: 'Your client code',
        type: 'text',
        hint: 'Your Angel One login ID',
      },
      {
        key: 'jwt_token',
        label: 'Your access code',
        type: 'password',
        hint: 'Go to SmartAPI → Generate Token to get this',
      },
    ],
  },
]

/* ── Relative time helper ──────────────────────────────────────── */
function relativeTime(iso) {
  if (!iso) return null
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  return `${days}d ago`
}

/* ── Spinner ─────────────────────────────────────────────────────── */
function Spinner() {
  return (
    <span
      style={{
        display: 'inline-block',
        width: 12,
        height: 12,
        border: '2px solid var(--ds-border-strong)',
        borderTopColor: 'var(--ds-text)',
        borderRadius: '50%',
        animation: 'bs-spin 0.7s linear infinite',
        flexShrink: 0,
      }}
    />
  )
}

/* ── Single broker card ──────────────────────────────────────────── */
function BrokerCard({ broker, connection, onConnected, onDisconnected }) {
  const [expanded, setExpanded] = useState(false)
  const [creds, setCreds] = useState(() =>
    Object.fromEntries(broker.fields.map(f => [f.key, '']))
  )
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [syncing, setSyncing] = useState(false)
  const [syncMsg, setSyncMsg] = useState(null) // { ok, text }
  const syncTimerRef = useRef(null)

  const isConnected = !!connection
  const lastSynced = connection?.last_synced_at
    ? relativeTime(connection.last_synced_at)
    : null

  /* clear sync message after 5s */
  const showSyncMsg = (msg) => {
    if (syncTimerRef.current) clearTimeout(syncTimerRef.current)
    setSyncMsg(msg)
    syncTimerRef.current = setTimeout(() => setSyncMsg(null), 5000)
  }

  const handleSave = async () => {
    setSaving(true)
    setSaveError('')
    try {
      await api.post('/brokers/connect', { broker: broker.id, credentials: creds })
      onConnected(broker.id)
      setExpanded(false)
      setCreds(Object.fromEntries(broker.fields.map(f => [f.key, ''])))
    } catch (err) {
      setSaveError(err?.response?.data?.detail || err?.message || 'Connection failed')
    } finally {
      setSaving(false)
    }
  }

  const handleSync = async () => {
    if (!connection?.id) return
    setSyncing(true)
    try {
      const { data } = await api.post(`/brokers/${connection.id}/sync`)
      const count = data?.trades_synced ?? data?.count ?? null
      showSyncMsg({
        ok: true,
        text: count !== null ? `${count} trades synced` : 'Sync complete',
      })
      onConnected(broker.id) // refresh connection info
    } catch (err) {
      showSyncMsg({
        ok: false,
        text: `Error: ${err?.response?.data?.detail || err?.message || 'sync failed'}`,
      })
    } finally {
      setSyncing(false)
    }
  }

  const handleDisconnect = async () => {
    if (!connection?.id) return
    if (!window.confirm(`Disconnect ${broker.name}?`)) return
    try {
      await api.delete(`/brokers/${connection.id}`)
      onDisconnected(broker.id)
    } catch (err) {
      console.error('Disconnect error', err)
    }
  }

  const handleCancel = () => {
    setExpanded(false)
    setSaveError('')
    setCreds(Object.fromEntries(broker.fields.map(f => [f.key, ''])))
  }

  return (
    <div
      style={{
        borderRadius: 8,
        border: '1px solid var(--ds-border)',
        overflow: 'hidden',
        transition: 'border-color 0.15s',
      }}
      onMouseEnter={e =>
        !expanded && (e.currentTarget.style.borderColor = 'var(--ds-border-strong)')
      }
      onMouseLeave={e =>
        !expanded && (e.currentTarget.style.borderColor = 'var(--ds-border)')
      }
    >
      {/* Card header row */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '14px 16px',
          borderLeft: `4px solid ${broker.accent}`,
          background: 'var(--ds-surface-2)',
          gap: 12,
        }}
      >
        {/* Left: name + status */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          {/* accent dot */}
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: broker.accent,
              flexShrink: 0,
              opacity: 0.85,
            }}
          />
          <span
            style={{
              fontSize: 14,
              fontWeight: 600,
              color: 'var(--ds-text)',
              letterSpacing: '-0.1px',
            }}
          >
            {broker.name}
          </span>
          {/* status badge */}
          {isConnected ? (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                fontSize: 11,
                fontWeight: 500,
                color: 'var(--ds-green)',
                background: 'var(--ds-green-soft)',
                border: '1px solid var(--ds-green)',
                borderRadius: 4,
                padding: '2px 7px',
                opacity: 0.9,
              }}
            >
              <span
                style={{
                  width: 5,
                  height: 5,
                  borderRadius: '50%',
                  background: 'var(--ds-green)',
                }}
              />
              Connected
            </span>
          ) : (
            <span
              style={{
                fontSize: 11,
                fontWeight: 500,
                color: 'var(--ds-text-muted)',
                border: '1px solid var(--ds-border)',
                borderRadius: 4,
                padding: '2px 7px',
              }}
            >
              Not connected
            </span>
          )}
          {lastSynced && !expanded && (
            <span
              style={{
                fontSize: 11,
                color: 'var(--ds-text-muted)',
                fontFamily: 'var(--ds-mono)',
              }}
            >
              Last synced {lastSynced}
            </span>
          )}
        </div>

        {/* Right: action buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          {isConnected && !expanded && (
            <>
              <button
                onClick={handleSync}
                disabled={syncing}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '5px 12px',
                  borderRadius: 6,
                  border: '1px solid var(--ds-border)',
                  background: 'transparent',
                  color: 'var(--ds-text-sec)',
                  fontSize: 12,
                  fontWeight: 500,
                  cursor: syncing ? 'default' : 'pointer',
                  transition: 'border-color 0.12s, color 0.12s, background 0.12s',
                  opacity: syncing ? 0.7 : 1,
                }}
                onMouseEnter={e => {
                  if (!syncing) {
                    e.currentTarget.style.borderColor = 'var(--ds-border-strong)'
                    e.currentTarget.style.color = 'var(--ds-text)'
                    e.currentTarget.style.background = 'var(--ds-hover)'
                  }
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.borderColor = 'var(--ds-border)'
                  e.currentTarget.style.color = 'var(--ds-text-sec)'
                  e.currentTarget.style.background = 'transparent'
                }}
              >
                {syncing ? <Spinner /> : (
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="23 4 23 10 17 10" />
                    <polyline points="1 20 1 14 7 14" />
                    <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
                  </svg>
                )}
                {syncing ? 'Syncing…' : 'Sync now'}
              </button>
              <button
                onClick={() => setExpanded(true)}
                style={{
                  padding: '5px 12px',
                  borderRadius: 6,
                  border: '1px solid var(--ds-border)',
                  background: 'transparent',
                  color: 'var(--ds-text-sec)',
                  fontSize: 12,
                  fontWeight: 500,
                  cursor: 'pointer',
                  transition: 'border-color 0.12s, color 0.12s, background 0.12s',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.borderColor = 'var(--ds-border-strong)'
                  e.currentTarget.style.color = 'var(--ds-text)'
                  e.currentTarget.style.background = 'var(--ds-hover)'
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.borderColor = 'var(--ds-border)'
                  e.currentTarget.style.color = 'var(--ds-text-sec)'
                  e.currentTarget.style.background = 'transparent'
                }}
              >
                Edit
              </button>
            </>
          )}
          {!isConnected && !expanded && (
            <button
              onClick={() => setExpanded(true)}
              style={{
                padding: '5px 14px',
                borderRadius: 6,
                border: `1px solid ${broker.accent}`,
                background: 'transparent',
                color: broker.accent,
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'background 0.12s, opacity 0.12s',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.background = `${broker.accent}18`
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = 'transparent'
              }}
            >
              Connect
            </button>
          )}
        </div>
      </div>

      {/* Sync status message */}
      {syncMsg && (
        <div
          style={{
            padding: '8px 20px',
            fontSize: 12,
            fontWeight: 500,
            borderLeft: `4px solid ${broker.accent}`,
            background: syncMsg.ok ? 'var(--ds-green-soft)' : 'rgba(224,84,84,0.08)',
            color: syncMsg.ok ? 'var(--ds-green)' : 'var(--ds-red)',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <span>{syncMsg.ok ? '✓' : '✗'}</span>
          <span>{syncMsg.text}</span>
        </div>
      )}

      {/* Expanded credential form */}
      {expanded && (
        <div
          style={{
            padding: '18px 20px 20px',
            borderTop: '1px solid var(--ds-border)',
            background: 'var(--ds-surface)',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          {broker.fields.map(field => (
            <div key={field.key} style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              <label
                style={{
                  fontSize: 12,
                  fontWeight: 500,
                  color: 'var(--ds-text-sec)',
                  letterSpacing: '0.2px',
                }}
              >
                {field.label}
              </label>
              <input
                type={field.type}
                value={creds[field.key]}
                placeholder={field.label}
                autoComplete="off"
                onChange={e =>
                  setCreds(prev => ({ ...prev, [field.key]: e.target.value }))
                }
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: '8px 12px',
                  borderRadius: 6,
                  border: '1px solid var(--ds-border)',
                  background: 'var(--ds-bg)',
                  color: 'var(--ds-text)',
                  fontSize: 13,
                  fontFamily: field.type === 'password' ? 'var(--ds-mono)' : 'inherit',
                  outline: 'none',
                  transition: 'border-color 0.12s',
                }}
                onFocus={e => (e.currentTarget.style.borderColor = broker.accent)}
                onBlur={e => (e.currentTarget.style.borderColor = 'var(--ds-border)')}
              />
              <span
                style={{
                  fontSize: 11,
                  color: 'var(--ds-text-muted)',
                  lineHeight: 1.4,
                }}
              >
                {field.hint}
              </span>
            </div>
          ))}

          {saveError && (
            <div
              style={{
                fontSize: 12,
                color: 'var(--ds-red)',
                background: 'rgba(224,84,84,0.08)',
                border: '1px solid rgba(224,84,84,0.25)',
                borderRadius: 6,
                padding: '8px 12px',
              }}
            >
              {saveError}
            </div>
          )}

          {/* Form actions */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginTop: 2,
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <button
                onClick={handleSave}
                disabled={saving || broker.fields.some(f => !creds[f.key].trim())}
                style={{
                  padding: '7px 18px',
                  borderRadius: 6,
                  border: 'none',
                  background: saving ? 'var(--ds-border)' : broker.accent,
                  color: '#fff',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: saving ? 'default' : 'pointer',
                  opacity: broker.fields.some(f => !creds[f.key].trim()) && !saving ? 0.5 : 1,
                  transition: 'opacity 0.12s',
                }}
              >
                {saving ? 'Saving…' : 'Save'}
              </button>
              <button
                onClick={handleCancel}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--ds-text-sec)',
                  fontSize: 13,
                  cursor: 'pointer',
                  padding: '4px 2px',
                  textDecoration: 'underline',
                  textDecorationColor: 'transparent',
                  transition: 'color 0.12s, text-decoration-color 0.12s',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.color = 'var(--ds-text)'
                  e.currentTarget.style.textDecorationColor = 'var(--ds-text-muted)'
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.color = 'var(--ds-text-sec)'
                  e.currentTarget.style.textDecorationColor = 'transparent'
                }}
              >
                Cancel
              </button>
            </div>

            {isConnected && (
              <button
                onClick={handleDisconnect}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--ds-red)',
                  fontSize: 12,
                  cursor: 'pointer',
                  padding: '4px 2px',
                  opacity: 0.75,
                  transition: 'opacity 0.12s',
                }}
                onMouseEnter={e => (e.currentTarget.style.opacity = '1')}
                onMouseLeave={e => (e.currentTarget.style.opacity = '0.75')}
              >
                Disconnect
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

/* ── BrokerSettings modal ────────────────────────────────────────── */
export default function BrokerSettings({ onClose }) {
  /* connections: Map of broker_id → { id, last_synced_at } */
  const [connections, setConnections] = useState({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .get('/brokers')
      .then(({ data }) => {
        const map = {}
        for (const conn of data) {
          map[conn.broker] = conn
        }
        setConnections(map)
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  /* Close on Escape */
  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const handleConnected = brokerId => {
    /* Re-fetch connections after save so last_synced_at / id are fresh */
    api
      .get('/brokers')
      .then(({ data }) => {
        const map = {}
        for (const conn of data) map[conn.broker] = conn
        setConnections(map)
      })
      .catch(console.error)
  }

  const handleDisconnected = brokerId => {
    setConnections(prev => {
      const next = { ...prev }
      delete next[brokerId]
      return next
    })
  }

  const connectedCount = Object.keys(connections).length

  return (
    <>
      {/* Keyframe for spinner — injected once */}
      <style>{`@keyframes bs-spin { to { transform: rotate(360deg) } }`}</style>

      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 100,
          background: 'rgba(0,0,0,0.65)',
          backdropFilter: 'blur(2px)',
        }}
      />

      {/* Modal */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Import your trades automatically"
        style={{
          position: 'fixed',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          zIndex: 101,
          width: 560,
          maxWidth: 'calc(100vw - 32px)',
          maxHeight: '80vh',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: 10,
          background: 'var(--ds-surface)',
          border: '1px solid var(--ds-border-strong)',
          boxShadow: '0 24px 64px rgba(0,0,0,0.45)',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '16px 20px',
            borderBottom: '1px solid var(--ds-border)',
            flexShrink: 0,
            background: 'var(--ds-surface)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {/* Lightning bolt icon */}
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="var(--ds-text-sec)"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
            </svg>
            <span
              style={{
                fontSize: 15,
                fontWeight: 600,
                color: 'var(--ds-text)',
                letterSpacing: '-0.2px',
              }}
            >
              Import your trades automatically
            </span>
            {!loading && (
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 500,
                  color: 'var(--ds-text-muted)',
                  background: 'var(--ds-surface-2)',
                  border: '1px solid var(--ds-border)',
                  borderRadius: 4,
                  padding: '2px 7px',
                  fontFamily: 'var(--ds-mono)',
                }}
              >
                {connectedCount}/{BROKERS.length}
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            style={{
              width: 28,
              height: 28,
              borderRadius: 6,
              border: '1px solid var(--ds-border)',
              background: 'transparent',
              color: 'var(--ds-text-sec)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'border-color 0.12s, color 0.12s, background 0.12s',
              flexShrink: 0,
            }}
            onMouseEnter={e => {
              e.currentTarget.style.borderColor = 'var(--ds-border-strong)'
              e.currentTarget.style.color = 'var(--ds-text)'
              e.currentTarget.style.background = 'var(--ds-hover)'
            }}
            onMouseLeave={e => {
              e.currentTarget.style.borderColor = 'var(--ds-border)'
              e.currentTarget.style.color = 'var(--ds-text-sec)'
              e.currentTarget.style.background = 'transparent'
            }}
          >
            <svg width="10" height="10" viewBox="0 0 10 10">
              <line x1="2" y1="2" x2="8" y2="8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              <line x1="8" y1="2" x2="2" y2="8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {/* Scrollable body */}
        <div
          style={{
            overflowY: 'auto',
            padding: '16px 20px 24px',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          {loading ? (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '48px 0',
                color: 'var(--ds-text-muted)',
                fontSize: 13,
                gap: 10,
              }}
            >
              <Spinner />
              Loading broker connections…
            </div>
          ) : (
            <>
              <p
                style={{
                  margin: '0 0 4px',
                  fontSize: 12,
                  color: 'var(--ds-text-muted)',
                  lineHeight: 1.5,
                }}
              >
                Choose your broker below to have your trades imported automatically. Your details are stored securely and never shared.
              </p>
              {BROKERS.map(broker => (
                <BrokerCard
                  key={broker.id}
                  broker={broker}
                  connection={connections[broker.id] || null}
                  onConnected={handleConnected}
                  onDisconnected={handleDisconnected}
                />
              ))}
            </>
          )}
        </div>
      </div>
    </>
  )
}
