import { useState, useRef, useCallback } from 'react'
import api from '../api.js'

/* ── Broker definitions ──────────────────────────────────────── */
const BROKERS = [
  {
    id: 'zerodha',
    name: 'Zerodha',
    accent: '#387ED1',
    tagline: 'Console → Tax P&L report',
    badge: 'XLSX',
    instructions: [
      'Open console.zerodha.com in your browser.',
      'Navigate to Reports → Tax P&L.',
      'Set your desired date range (financial year or custom).',
      'Click "Download" — Zerodha exports an Excel (.xlsx) file.',
    ],
  },
  {
    id: 'upstox',
    name: 'Upstox',
    accent: '#6B4FBB',
    tagline: 'Reports → P&L statement',
    badge: 'CSV',
    instructions: [
      'Log in to pro.upstox.com.',
      'Go to Reports → P&L Statement.',
      'Choose the date range you want to import.',
      'Click Export and select CSV.',
    ],
  },
  {
    id: 'dhan',
    name: 'Dhan',
    accent: '#00C2CB',
    tagline: 'Reports → Trade Book',
    badge: 'CSV',
    instructions: [
      'Log in to web.dhan.co.',
      'Open Reports → Trade Book from the side menu.',
      'Select the date range for your trades.',
      'Click Download and save the CSV file.',
    ],
  },
  {
    id: 'angel_one',
    name: 'Angel One',
    accent: '#E8601C',
    tagline: 'Reports → Trade Book',
    badge: 'CSV',
    instructions: [
      'Log in to smartapi.angelbroking.com or the Angel One app.',
      'Navigate to Reports → Trade Book.',
      'Filter by your desired date range.',
      'Download the report as a CSV file.',
    ],
  },
  {
    id: 'delta_exchange',
    name: 'Delta Exchange',
    accent: '#F7931A',
    tagline: 'Positions → Closed Positions',
    badge: 'CSV',
    instructions: [
      'Log in to delta.exchange and open your account.',
      'Go to Positions → Closed Positions (not Transaction Logs).',
      'Set the date range you want to export.',
      'Click Download CSV and save the file.',
    ],
  },
]

/* ── Tiny spinner ────────────────────────────────────────────── */
function Spinner() {
  return (
    <div style={{
      width: 28, height: 28,
      border: '2.5px solid var(--ds-border)',
      borderTopColor: 'var(--ds-green)',
      borderRadius: '50%',
      animation: 'im-spin 0.7s linear infinite',
    }} />
  )
}

/* ── Step 1 — Broker chooser ─────────────────────────────────── */
function StepChooseBroker({ selected, onSelect, onNext }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
      <p style={{ margin: '0 0 18px', fontSize: 13, color: 'var(--ds-text-sec)' }}>
        Select your broker to get started.
      </p>

      <div className="im-broker-grid">
        {BROKERS.map(b => {
          const isSelected = selected?.id === b.id
          return (
            <button
              key={b.id}
              onClick={() => onSelect(b)}
              style={{
                display: 'flex', alignItems: 'flex-start', gap: 12,
                padding: '14px 14px 14px 0',
                background: isSelected ? 'var(--ds-green-soft)' : 'var(--ds-surface-2)',
                border: isSelected
                  ? '1.5px solid var(--ds-green)'
                  : '1.5px solid var(--ds-border)',
                borderLeft: `4px solid ${b.accent}`,
                borderRadius: 8,
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'border-color 0.12s, background 0.12s',
              }}
            >
              <div style={{ paddingLeft: 14, flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <span style={{
                    fontSize: 13, fontWeight: 600, color: 'var(--ds-text)',
                  }}>{b.name}</span>
                  <span style={{
                    fontSize: 10, fontWeight: 600, letterSpacing: '0.4px',
                    padding: '2px 6px', borderRadius: 4,
                    background: `${b.accent}22`,
                    color: b.accent,
                    border: `1px solid ${b.accent}44`,
                  }}>{b.badge}</span>
                </div>
                <div style={{ fontSize: 11, color: 'var(--ds-text-muted)', lineHeight: 1.4 }}>
                  {b.tagline}
                </div>
              </div>
            </button>
          )
        })}
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--ds-border)' }}>
        <button
          onClick={onNext}
          disabled={!selected}
          style={{
            padding: '9px 22px', borderRadius: 7,
            background: selected ? 'var(--ds-green)' : 'var(--ds-surface-2)',
            color: selected ? '#fff' : 'var(--ds-text-muted)',
            border: 'none', fontSize: 13, fontWeight: 600,
            cursor: selected ? 'pointer' : 'not-allowed',
            transition: 'background 0.12s, color 0.12s',
          }}
        >
          Next →
        </button>
      </div>
    </div>
  )
}

/* ── Step 2 — Upload file ────────────────────────────────────── */
function StepUpload({ broker, onBack, onParsed }) {
  const [dragging, setDragging] = useState(false)
  const [parsing, setParsing] = useState(false)
  const [error, setError] = useState(null)
  const fileRef = useRef(null)

  const handleFile = useCallback(async (file) => {
    if (!file) return
    setError(null)
    setParsing(true)
    try {
      const fd = new FormData()
      fd.append('broker', broker.id)
      fd.append('file', file)
      const { data } = await api.post('/trades/import/parse', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      onParsed(data)
    } catch (err) {
      const msg = err?.response?.data?.detail
        || err?.response?.data?.message
        || err?.message
        || 'Parse failed. Check the file format.'
      setError(msg)
    } finally {
      setParsing(false)
    }
  }, [broker, onParsed])

  const onDrop = e => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }

  return (
    <div className="im-upload-body">
      {/* Left: instructions */}
      <div className="im-upload-instructions">
        <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.6px', color: 'var(--ds-text-muted)', textTransform: 'uppercase', marginBottom: 12 }}>
          How to export from {broker.name}
        </div>
        <ol style={{ margin: 0, paddingLeft: 18, listStyle: 'decimal' }}>
          {broker.instructions.map((step, i) => (
            <li key={i} style={{
              fontSize: 13, color: 'var(--ds-text-sec)', lineHeight: 1.6,
              marginBottom: 10,
            }}>{step}</li>
          ))}
        </ol>
      </div>

      {/* Right: drop zone */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div
          onDragOver={e => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          onClick={() => !parsing && fileRef.current?.click()}
          style={{
            flex: 1,
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center', gap: 12,
            border: `2px dashed ${dragging ? 'var(--ds-green)' : 'var(--ds-border)'}`,
            borderRadius: 10,
            background: dragging ? 'var(--ds-green-soft)' : 'var(--ds-surface-2)',
            cursor: parsing ? 'default' : 'pointer',
            transition: 'border-color 0.12s, background 0.12s',
            minHeight: 180,
            padding: 24,
          }}
        >
          {parsing ? (
            <>
              <Spinner />
              <span style={{ fontSize: 13, color: 'var(--ds-text-muted)' }}>
                Parsing your {broker.badge} file…
              </span>
            </>
          ) : (
            <>
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--ds-text-muted)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--ds-text)', marginBottom: 4 }}>
                  Drop your {broker.badge} file here
                </div>
                <div style={{ fontSize: 12, color: 'var(--ds-text-muted)' }}>
                  or click to browse
                </div>
              </div>
            </>
          )}
        </div>

        {error && (
          <div style={{
            padding: '10px 14px', borderRadius: 7,
            background: 'rgba(239,68,68,0.08)',
            border: '1px solid rgba(239,68,68,0.25)',
            fontSize: 12, color: 'var(--ds-red)', lineHeight: 1.5,
          }}>
            {error}
          </div>
        )}

        <input
          ref={fileRef}
          type="file"
          accept={broker.badge === 'XLSX' ? '.xlsx,.xls' : '.csv'}
          style={{ display: 'none' }}
          onChange={e => handleFile(e.target.files[0])}
        />

        <div style={{ display: 'flex', justifyContent: 'flex-start', paddingTop: 4 }}>
          <button
            onClick={onBack}
            style={{
              padding: '8px 16px', borderRadius: 7,
              background: 'transparent', color: 'var(--ds-text-sec)',
              border: '1px solid var(--ds-border)', fontSize: 13,
              cursor: 'pointer',
            }}
          >
            ← Back
          </button>
        </div>
      </div>
    </div>
  )
}

/* ── Step 3 — Preview & confirm ──────────────────────────────── */
function StepPreview({ broker, parsed, activeJournal, onBack, onImported }) {
  const [importing, setImporting] = useState(false)
  const [importError, setImportError] = useState(null)
  const [success, setSuccess] = useState(null)
  const [errorsExpanded, setErrorsExpanded] = useState(false)

  const trades = parsed?.trades ?? []
  const parseErrors = parsed?.errors ?? []
  const validTrades = trades.filter(t => !t._error)

  const handleImport = async () => {
    setImporting(true)
    setImportError(null)
    try {
      const { data } = await api.post('/trades/import/save', {
        trades: validTrades,
        journal_id: activeJournal?.id ?? null,
      })
      setSuccess(data?.imported ?? validTrades.length)
    } catch (err) {
      const msg = err?.response?.data?.detail
        || err?.response?.data?.message
        || err?.message
        || 'Import failed. Please try again.'
      setImportError(msg)
    } finally {
      setImporting(false)
    }
  }

  if (success !== null) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, gap: 16 }}>
        <div style={{
          width: 56, height: 56, borderRadius: '50%',
          background: 'var(--ds-green-soft)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--ds-green)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--ds-text)', marginBottom: 6 }}>
            {success} {success === 1 ? 'trade' : 'trades'} imported
          </div>
          <div style={{ fontSize: 13, color: 'var(--ds-text-muted)' }}>
            Your trades have been added to your account.
          </div>
        </div>
        <button
          onClick={() => onImported(success)}
          style={{
            marginTop: 8, padding: '10px 28px', borderRadius: 7,
            background: 'var(--ds-green)', color: '#fff',
            border: 'none', fontSize: 13, fontWeight: 600, cursor: 'pointer',
          }}
        >
          Close
        </button>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
      {/* Summary bar */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 16,
        padding: '10px 14px', borderRadius: 8,
        background: 'var(--ds-surface-2)',
        border: '1px solid var(--ds-border)',
        marginBottom: 14, flexShrink: 0,
      }}>
        <div style={{ fontSize: 13, color: 'var(--ds-text)', fontWeight: 600 }}>
          <span style={{ color: 'var(--ds-green)', fontFamily: 'var(--ds-mono)', marginRight: 4 }}>{validTrades.length}</span>
          trades parsed
        </div>
        {parseErrors.length > 0 && (
          <>
            <div style={{ width: 1, height: 16, background: 'var(--ds-border)' }} />
            <div style={{ fontSize: 13, color: 'var(--ds-red)', fontWeight: 500 }}>
              <span style={{ fontFamily: 'var(--ds-mono)', marginRight: 4 }}>{parseErrors.length}</span>
              {parseErrors.length === 1 ? 'error' : 'errors'}
            </div>
          </>
        )}
        <div style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--ds-text-muted)' }}>
          from {broker.name}
        </div>
      </div>

      {/* Table */}
      <div className="im-table-wrap">
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, fontFamily: 'var(--ds-mono)' }}>
          <thead>
            <tr style={{ position: 'sticky', top: 0, background: 'var(--ds-surface-2)', zIndex: 1 }}>
              {['Date', 'Instrument', 'Direction', 'Entry', 'Exit', 'Qty', 'P&L'].map(col => (
                <th key={col} style={{
                  padding: '8px 10px', textAlign: col === 'P&L' || col === 'Entry' || col === 'Exit' || col === 'Qty' ? 'right' : 'left',
                  fontSize: 10, fontWeight: 600, letterSpacing: '0.5px', textTransform: 'uppercase',
                  color: 'var(--ds-text-muted)', borderBottom: '1px solid var(--ds-border)',
                  fontFamily: 'inherit',
                }}>{col}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {trades.map((t, i) => {
              const hasIssue = !!t._error
              const pnl = t.pnl ?? t.p_and_l ?? null
              const pnlNum = pnl !== null ? parseFloat(pnl) : null
              const isLong = (t.direction || t.trade_direction || '').toLowerCase().includes('long') ||
                             (t.direction || '').toLowerCase() === 'buy'
              return (
                <tr key={i} style={{
                  background: hasIssue ? 'rgba(239,68,68,0.05)' : 'transparent',
                  borderBottom: '1px solid var(--ds-border)',
                }}>
                  <td style={{ padding: '7px 10px', color: 'var(--ds-text-sec)' }}>{t.date || '—'}</td>
                  <td style={{ padding: '7px 10px', color: 'var(--ds-text)', fontWeight: 500 }}>{t.instrument || t.symbol || t.scrip || '—'}</td>
                  <td style={{ padding: '7px 10px' }}>
                    <span style={{
                      display: 'inline-block',
                      padding: '2px 7px', borderRadius: 4, fontSize: 11, fontWeight: 600,
                      background: isLong ? 'rgba(29,158,117,0.12)' : 'rgba(239,68,68,0.10)',
                      color: isLong ? 'var(--ds-green)' : 'var(--ds-red)',
                      fontFamily: 'sans-serif',
                    }}>
                      {isLong ? 'Long' : 'Short'}
                    </span>
                  </td>
                  <td style={{ padding: '7px 10px', textAlign: 'right', color: 'var(--ds-text-sec)' }}>{t.entry_price ?? t.entry ?? '—'}</td>
                  <td style={{ padding: '7px 10px', textAlign: 'right', color: 'var(--ds-text-sec)' }}>{t.exit_price ?? t.exit ?? '—'}</td>
                  <td style={{ padding: '7px 10px', textAlign: 'right', color: 'var(--ds-text-sec)' }}>{t.quantity ?? t.qty ?? '—'}</td>
                  <td style={{
                    padding: '7px 10px', textAlign: 'right', fontWeight: 600,
                    color: pnlNum === null ? 'var(--ds-text-muted)' : pnlNum >= 0 ? 'var(--ds-green)' : 'var(--ds-red)',
                  }}>
                    {pnlNum === null ? '—' : (pnlNum >= 0 ? '+' : '') + pnlNum.toFixed(2)}
                  </td>
                </tr>
              )
            })}
            {trades.length === 0 && (
              <tr>
                <td colSpan={7} style={{ padding: '24px', textAlign: 'center', color: 'var(--ds-text-muted)', fontSize: 13, fontFamily: 'sans-serif' }}>
                  No trades found in this file.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Expandable parse errors */}
      {parseErrors.length > 0 && (
        <div style={{
          marginBottom: 14, borderRadius: 8,
          border: '1px solid rgba(239,68,68,0.25)',
          background: 'rgba(239,68,68,0.04)',
          flexShrink: 0, overflow: 'hidden',
        }}>
          <button
            onClick={() => setErrorsExpanded(x => !x)}
            style={{
              width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '9px 14px', background: 'transparent', border: 'none',
              fontSize: 12, color: 'var(--ds-red)', cursor: 'pointer', fontWeight: 600,
            }}
          >
            <span>{parseErrors.length} {parseErrors.length === 1 ? 'row' : 'rows'} had issues</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"
              style={{ transform: errorsExpanded ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }}>
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>
          {errorsExpanded && (
            <div style={{ padding: '0 14px 10px', borderTop: '1px solid rgba(239,68,68,0.15)' }}>
              {parseErrors.map((e, i) => (
                <div key={i} style={{ fontSize: 11, color: 'var(--ds-red)', padding: '4px 0', lineHeight: 1.5 }}>
                  {typeof e === 'string' ? e : e.message || e.error || JSON.stringify(e)}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {importError && (
        <div style={{
          marginBottom: 12, padding: '9px 14px', borderRadius: 7,
          background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)',
          fontSize: 12, color: 'var(--ds-red)', flexShrink: 0,
        }}>
          {importError}
        </div>
      )}

      {/* Footer */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0, paddingTop: 4 }}>
        <button
          onClick={onBack}
          style={{
            padding: '8px 16px', borderRadius: 7,
            background: 'transparent', color: 'var(--ds-text-sec)',
            border: '1px solid var(--ds-border)', fontSize: 13, cursor: 'pointer',
          }}
        >
          ← Back
        </button>
        <button
          onClick={handleImport}
          disabled={importing || validTrades.length === 0}
          style={{
            padding: '9px 22px', borderRadius: 7,
            background: validTrades.length > 0 && !importing ? 'var(--ds-green)' : 'var(--ds-surface-2)',
            color: validTrades.length > 0 && !importing ? '#fff' : 'var(--ds-text-muted)',
            border: 'none', fontSize: 13, fontWeight: 600,
            cursor: importing || validTrades.length === 0 ? 'not-allowed' : 'pointer',
            transition: 'background 0.12s, color 0.12s',
          }}
        >
          {importing ? 'Importing…' : `Import ${validTrades.length} ${validTrades.length === 1 ? 'trade' : 'trades'} →`}
        </button>
      </div>
    </div>
  )
}

const IM_STYLE = `
@keyframes im-spin { to { transform: rotate(360deg); } }

.im-modal {
  position: fixed;
  top: 50%; left: 50%;
  transform: translate(-50%, -50%);
  z-index: 201;
  width: 640px;
  max-height: 85vh;
  border-radius: 10px;
  background: var(--ds-surface);
  border: 1px solid var(--ds-border-strong);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 24px 64px rgba(0,0,0,0.45);
}

/* Step 2: side-by-side instructions + dropzone */
.im-upload-body {
  display: flex;
  flex: 1;
  gap: 20px;
  overflow: hidden;
}
.im-upload-instructions {
  width: 40%;
  flex-shrink: 0;
  overflow-y: auto;
}

/* Step 3: scrollable table */
.im-table-wrap {
  flex: 1;
  overflow-y: auto;
  border-radius: 8px;
  border: 1px solid var(--ds-border);
  margin-bottom: 14px;
}

/* Step 1: broker grid */
.im-broker-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  overflow-y: auto;
  flex: 1;
  padding-right: 2px;
}

@media (max-width: 768px) {
  .im-modal {
    top: auto;
    bottom: 0;
    left: 0;
    right: 0;
    transform: none;
    width: 100%;
    max-height: 92vh;
    border-radius: 16px 16px 0 0;
  }

  .im-upload-body {
    flex-direction: column;
    overflow-y: auto;
    gap: 14px;
  }
  .im-upload-instructions {
    width: 100%;
    overflow-y: visible;
  }

  .im-table-wrap {
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
  }
  .im-table-wrap table {
    min-width: 520px;
  }

  .im-broker-grid {
    grid-template-columns: 1fr;
  }
}
`

/* ── Main ImportModal ─────────────────────────────────────────── */
export default function ImportModal({ onClose, onImported, activeJournal }) {
  const [step, setStep] = useState(0)
  const [broker, setBroker] = useState(null)
  const [parsed, setParsed] = useState(null)

  const stepLabels = ['Choose broker', 'Upload CSV', 'Preview & confirm']

  const handleParsed = useCallback((data) => {
    setParsed(data)
    setStep(2)
  }, [])

  const handleImported = useCallback((count) => {
    onImported(count)
  }, [onImported])

  return (
    <>
      {/* Inject styles */}
      <style>{IM_STYLE}</style>

      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: 'fixed', inset: 0, zIndex: 200,
          background: 'rgba(0,0,0,0.65)',
          backdropFilter: 'blur(2px)',
          WebkitBackdropFilter: 'blur(2px)',
        }}
      />

      {/* Modal window */}
      <div className="im-modal">
        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '16px 20px 14px',
          borderBottom: '1px solid var(--ds-border)',
          flexShrink: 0,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {/* Colour dot */}
            <div style={{
              width: 10, height: 10, borderRadius: '50%',
              background: broker ? broker.accent : 'var(--ds-text-muted)',
              transition: 'background 0.2s',
              flexShrink: 0,
            }} />
            <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--ds-text)', letterSpacing: '-0.2px' }}>
              Import Trades
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            {/* Step indicator dots */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {[0, 1, 2].map(i => (
                <div key={i} style={{
                  width: i === step ? 18 : 7,
                  height: 7,
                  borderRadius: 4,
                  background: i === step ? 'var(--ds-green)' : i < step ? 'var(--ds-green-soft)' : 'var(--ds-border)',
                  border: i < step ? '1px solid var(--ds-green)' : 'none',
                  transition: 'width 0.18s, background 0.18s',
                }} />
              ))}
            </div>
            <span style={{ fontSize: 11, color: 'var(--ds-text-muted)', fontWeight: 500, letterSpacing: '0.2px' }}>
              Step {step + 1} of 3
            </span>
            {/* Close button */}
            <button
              onClick={onClose}
              style={{
                width: 28, height: 28, borderRadius: 6,
                background: 'transparent', border: '1px solid var(--ds-border)',
                cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: 'var(--ds-text-muted)',
              }}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        </div>

        {/* Step subtitle */}
        <div style={{
          padding: '10px 20px 6px',
          fontSize: 11, fontWeight: 600, letterSpacing: '0.5px', textTransform: 'uppercase',
          color: 'var(--ds-text-muted)', flexShrink: 0,
        }}>
          {stepLabels[step]}
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column', padding: '8px 20px 20px' }}>
          {step === 0 && (
            <StepChooseBroker
              selected={broker}
              onSelect={setBroker}
              onNext={() => setStep(1)}
            />
          )}
          {step === 1 && (
            <StepUpload
              broker={broker}
              onBack={() => setStep(0)}
              onParsed={handleParsed}
            />
          )}
          {step === 2 && (
            <StepPreview
              broker={broker}
              parsed={parsed}
              activeJournal={activeJournal}
              onBack={() => setStep(1)}
              onImported={handleImported}
            />
          )}
        </div>
      </div>
    </>
  )
}
