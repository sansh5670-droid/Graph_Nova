import { useState, useEffect, useMemo } from 'react'
import api from '../api.js'

/* ── CSS ── */
let _injected = false
function injectCss() {
  if (_injected) return; _injected = true
  const s = document.createElement('style')
  s.textContent = `
@keyframes rp-popIn { from{opacity:0;transform:translateY(10px)} to{opacity:1;transform:none} }

/* Code hero card */
.rp-hero { position:relative;background:var(--ds-surface);border:1px solid var(--ds-border);
  border-radius:14px;padding:32px 36px;margin-bottom:28px;
  animation:rp-popIn .4s cubic-bezier(.2,.7,.2,1) both; }
.rp-kicker { font-family:var(--ds-mono);font-size:10.5px;font-weight:700;text-transform:uppercase;
  letter-spacing:.12em;color:var(--ds-green);margin-bottom:12px;display:block; }
.rp-h { margin:0 0 8px;font-size:22px;font-weight:700;letter-spacing:-.02em;color:var(--ds-text); }
.rp-sub { margin:0 0 24px;font-size:13.5px;line-height:1.6;color:var(--ds-text-sec); }

/* Code display */
.rp-code-display { display:flex;align-items:center;gap:12px;
  background:var(--ds-surface-2);border:1px solid var(--ds-border);border-radius:10px;
  padding:12px 16px;margin-bottom:14px; }
.rp-code-tag { font-family:var(--ds-mono);font-size:11px;font-weight:600;color:var(--ds-text-muted);
  text-transform:uppercase;letter-spacing:.08em;white-space:nowrap; }
.rp-code-val { font-family:var(--ds-mono);font-size:18px;font-weight:700;letter-spacing:.06em;
  color:var(--ds-text);flex:1; }
.rp-copy-btn { display:inline-flex;align-items:center;gap:6px;
  background:var(--ds-surface);border:1px solid var(--ds-border);color:var(--ds-text-sec);
  border-radius:7px;padding:7px 13px;font-size:12px;font-weight:500;cursor:pointer;
  transition:all .12s;white-space:nowrap;font-family:inherit; }
.rp-copy-btn:hover { color:var(--ds-text);border-color:var(--ds-border); }
.rp-copy-btn.done { color:var(--ds-green);border-color:rgba(29,158,117,.4);background:rgba(29,158,117,.06); }

/* Link row */
.rp-link-row { display:flex;align-items:center;gap:8px;
  background:var(--ds-surface-2);border:1px solid var(--ds-border);border-radius:8px;
  padding:10px 14px; }
.rp-link-ico { color:var(--ds-text-muted);flex:none;display:flex; }
.rp-link-val { font-family:var(--ds-mono);font-size:12.5px;color:var(--ds-text-sec);
  flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap; }

/* Stats strip */
.rp-stats { display:grid;grid-template-columns:repeat(3,1fr);gap:1px;
  background:var(--ds-border);border:1px solid var(--ds-border);border-radius:12px;
  overflow:hidden;margin-bottom:28px; }
.rp-stat { background:var(--ds-surface);padding:16px 20px;display:flex;flex-direction:column;gap:4px; }
.rp-stat-l { font-family:var(--ds-mono);font-size:10px;font-weight:600;text-transform:uppercase;
  letter-spacing:.1em;color:var(--ds-text-sec); }
.rp-stat-v { font-size:24px;font-weight:700;letter-spacing:-.02em;font-variant-numeric:tabular-nums;color:var(--ds-text); }

/* Block */
.rp-block { margin-bottom:28px; }
.rp-block-hd { display:flex;align-items:center;gap:14px;margin-bottom:14px; }
.rp-block-l { font-size:13px;font-weight:600;color:var(--ds-text);white-space:nowrap; }
.rp-block-rule { flex:1;height:1px;background:var(--ds-border); }

/* Filter chips */
.rp-fseg { display:inline-flex;padding:2px;background:var(--ds-surface-2);border:1px solid var(--ds-border);border-radius:6px;gap:2px; }
.rp-fchip { border:1px solid transparent;background:transparent;color:var(--ds-text-sec);border-radius:5px;
  font-size:11.5px;font-weight:500;padding:5px 10px;cursor:pointer;white-space:nowrap;
  font-family:var(--ds-mono);letter-spacing:.02em;transition:all .12s;font-family:inherit; }
.rp-fchip:hover { color:var(--ds-text); }
.rp-fchip.on { background:var(--ds-surface);color:var(--ds-text);box-shadow:0 1px 2px rgba(0,0,0,.25); }
.rp-fchip-n { color:var(--ds-text-muted); }
.rp-fchip.on .rp-fchip-n { color:var(--ds-green); }

/* Student table */
.rp-table { border:1px solid var(--ds-border);border-radius:12px;overflow:hidden;background:var(--ds-surface); }
.rp-row { display:grid;grid-template-columns:1fr 120px 120px;align-items:center;gap:12px;padding:12px 18px; }
.rp-row+.rp-row { border-top:1px solid var(--ds-border); }
.rp-head { background:var(--ds-surface-2);font-family:var(--ds-mono);font-size:10px;font-weight:600;
  text-transform:uppercase;letter-spacing:.08em;color:var(--ds-text-sec);padding:9px 18px; }
.rp-row:not(.rp-head):hover { background:var(--ds-surface-2); }
.rp-who { display:flex;align-items:center;gap:10px;min-width:0; }
.rp-av { width:30px;height:30px;border-radius:50%;flex:none;background:var(--ds-surface-2);
  border:1px solid var(--ds-border);display:grid;place-items:center;font-size:11px;font-weight:600;color:var(--ds-text-sec); }
.rp-name { font-size:13px;font-weight:500;color:var(--ds-text);overflow:hidden;text-overflow:ellipsis;white-space:nowrap; }
.rp-date { font-family:var(--ds-mono);font-size:12px;color:var(--ds-text-sec); }
.rp-badge { display:inline-flex;align-items:center;gap:4px;font-family:var(--ds-mono);
  font-size:10.5px;font-weight:600;text-transform:uppercase;letter-spacing:.06em;
  padding:3px 10px;border-radius:999px;border:1px solid; }
.rp-badge.active { color:var(--ds-green);border-color:rgba(29,158,117,.38);background:rgba(29,158,117,.08); }
.rp-badge.joined { color:var(--ds-text-sec);border-color:var(--ds-border);background:var(--ds-surface-2); }

/* Code editor */
.rp-editor { background:var(--ds-surface);border:1px solid var(--ds-border);border-radius:10px;padding:20px 22px; }
.rp-input-row { display:flex;gap:8px;align-items:center;margin-bottom:8px; }
.rp-input { background:var(--ds-surface-2);border:1px solid var(--ds-border);border-radius:7px;
  padding:9px 12px;font-size:14px;font-family:var(--ds-mono);font-weight:600;letter-spacing:.06em;
  color:var(--ds-text);outline:none;width:200px;text-transform:uppercase;transition:border-color .15s; }
.rp-input:focus { border-color:var(--ds-green); }
.rp-save-btn { background:var(--ds-green);color:#fff;border:none;border-radius:7px;
  padding:9px 18px;font-size:12.5px;font-weight:600;cursor:pointer;
  transition:filter .12s;font-family:inherit; }
.rp-save-btn:hover:not(:disabled) { filter:brightness(1.1); }
.rp-save-btn:disabled { opacity:.5;cursor:default; }
.rp-hint { font-size:12px;color:var(--ds-text-muted); }
.rp-err  { font-size:12px;color:var(--ds-red,#e05454); }

@media(max-width:768px) {
  .rp-hero { padding:22px 20px; }
  .rp-stats { grid-template-columns:1fr 1fr; }
  .rp-row { grid-template-columns:1fr 100px; }
  .rp-row > :last-child { display:none; }
  .rp-head > :last-child { display:none; }
}
`
  document.head.appendChild(s)
}

/* ── utils ── */
const initials = (name) => (name || '?').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()

/* ── icons ── */
const IcLink  = (p) => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg>
const IcCopy  = (p) => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
const IcCheck = (p) => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" {...p}><polyline points="20 6 9 17 4 12"/></svg>

/* ── copy hook ── */
function useCopy() {
  const [copied, setCopied] = useState(false)
  const copy = (text) => {
    const done = () => { setCopied(true); setTimeout(() => setCopied(false), 1600) }
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done).catch(done)
    else {
      const ta = document.createElement('textarea')
      ta.value = text; document.body.appendChild(ta); ta.select()
      try { document.execCommand('copy') } catch {}
      document.body.removeChild(ta); done()
    }
  }
  return [copied, copy]
}

export default function ReferralPage() {
  useEffect(() => { injectCss() }, [])

  const [info,       setInfo]       = useState(null)
  const [loading,    setLoading]    = useState(true)
  const [codeInput,  setCodeInput]  = useState('')
  const [codeSaving, setCodeSaving] = useState(false)
  const [codeErr,    setCodeErr]    = useState('')
  const [filter,     setFilter]     = useState('All')
  const [linkCopied, copyLink]      = useCopy()
  const [codeCopied, copyCode]      = useCopy()

  useEffect(() => {
    api.get('/referral').then(r => {
      setInfo(r.data)
      setCodeInput(r.data.code || '')
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const saveCode = async () => {
    if (!codeInput.trim()) return
    setCodeSaving(true); setCodeErr('')
    try {
      const r = await api.put('/referral/code', { code: codeInput.trim() })
      setInfo(prev => ({ ...prev, code: r.data.code }))
      setCodeInput(r.data.code)
    } catch (e) {
      setCodeErr(e?.data?.detail || 'That code is unavailable — try another')
    } finally { setCodeSaving(false) }
  }

  const code     = info?.code || ''
  const fullLink = `https://www.graphnova.co.in/pricing${code ? `?ref=${code}` : ''}`
  const dispLink = `graphnova.co.in/pricing${code ? `?ref=${code}` : ''}`

  const total    = info?.total_referred  ?? 0
  const active   = info?.active_count    ?? 0
  const students = info?.referrals ?? []

  const counts = useMemo(() => {
    const c = { All: students.length, Active: 0, Joined: 0 }
    students.forEach(r => { c[r.is_active ? 'Active' : 'Joined']++ })
    return c
  }, [students])

  const filtered = filter === 'All' ? students : students.filter(r => (filter === 'Active') === r.is_active)

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 200, color: 'var(--ds-text-muted)', fontSize: 13 }}>Loading…</div>
  )

  return (
    <div style={{ padding: '24px 28px 64px', maxWidth: 860, width: '100%' }}>

      {/* ── Header ── */}
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ margin: '0 0 6px', fontSize: 20, fontWeight: 700, color: 'var(--ds-text)', letterSpacing: '-.02em' }}>Discount Code</h1>
        <p style={{ margin: 0, fontSize: 13, color: 'var(--ds-text-sec)' }}>
          Share this code with your students to give them ₹100 off their Graph Nova subscription.
        </p>
      </div>

      {/* ── Code hero ── */}
      <div className="rp-hero">
        <span className="rp-kicker">Your code</span>

        {code ? (
          <>
            {/* Code + copy */}
            <div className="rp-code-display">
              <span className="rp-code-tag">Code</span>
              <span className="rp-code-val">{code}</span>
              <button className={`rp-copy-btn${codeCopied ? ' done' : ''}`} onClick={() => copyCode(code)}>
                {codeCopied ? <><IcCheck width="12" height="12" /> Copied</> : <><IcCopy /> Copy code</>}
              </button>
            </div>

            {/* Shareable link */}
            <div className="rp-link-row">
              <span className="rp-link-ico"><IcLink /></span>
              <span className="rp-link-val">{dispLink}</span>
              <button className={`rp-copy-btn${linkCopied ? ' done' : ''}`} onClick={() => copyLink(fullLink)}>
                {linkCopied ? <><IcCheck width="12" height="12" /> Copied</> : <><IcCopy /> Copy link</>}
              </button>
            </div>

            <p style={{ margin: '16px 0 0', fontSize: 12.5, color: 'var(--ds-text-muted)', lineHeight: 1.5 }}>
              When a student uses this code on the pricing page, they get ₹100 off their monthly subscription. The code works for as many students as you share it with.
            </p>
          </>
        ) : (
          <p style={{ margin: 0, fontSize: 13.5, color: 'var(--ds-text-sec)' }}>
            Set a code below to start sharing discounts with your students.
          </p>
        )}
      </div>

      {/* ── Stats ── */}
      <div className="rp-stats">
        <div className="rp-stat">
          <span className="rp-stat-l">Students signed up</span>
          <span className="rp-stat-v">{total}</span>
        </div>
        <div className="rp-stat">
          <span className="rp-stat-l">Currently active</span>
          <span className="rp-stat-v" style={{ color: active > 0 ? 'var(--ds-green)' : 'var(--ds-text)' }}>{active}</span>
        </div>
        <div className="rp-stat">
          <span className="rp-stat-l">Your code</span>
          <span className="rp-stat-v" style={{ fontFamily: 'var(--ds-mono)', fontSize: 16, letterSpacing: '.04em' }}>{code || '—'}</span>
        </div>
      </div>

      {/* ── Student list ── */}
      <div className="rp-block">
        <div className="rp-block-hd">
          <span className="rp-block-l">Students</span>
          {students.length > 0 && (
            <div className="rp-fseg">
              {['All', 'Active', 'Joined'].map(v => (
                <button key={v} className={`rp-fchip${v === filter ? ' on' : ''}`} onClick={() => setFilter(v)}>
                  {v}<span className="rp-fchip-n"> {counts[v] ?? 0}</span>
                </button>
              ))}
            </div>
          )}
          <span className="rp-block-rule" />
        </div>

        {students.length === 0 ? (
          <div style={{ padding: '48px 24px', textAlign: 'center', border: '1px dashed var(--ds-border)', borderRadius: 12, color: 'var(--ds-text-muted)', fontSize: 13 }}>
            No students have used your code yet. Share the link above to get started.
          </div>
        ) : (
          <div className="rp-table">
            <div className="rp-row rp-head">
              <span>Student</span><span>Joined</span><span>Status</span>
            </div>
            {filtered.map((r, i) => (
              <div className="rp-row" key={i}>
                <div className="rp-who">
                  <span className="rp-av">{initials(r.username)}</span>
                  <span className="rp-name">{r.username}</span>
                </div>
                <span className="rp-date">{r.joined_at}</span>
                <span className={`rp-badge ${r.is_active ? 'active' : 'joined'}`}>
                  {r.is_active && <IcCheck width="11" height="11" />}
                  {r.is_active ? 'Active' : 'Joined'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Set / change code ── */}
      <div className="rp-block">
        <div className="rp-block-hd">
          <span className="rp-block-l">{code ? 'Change your code' : 'Set your code'}</span>
          <span className="rp-block-rule" />
        </div>
        <div className="rp-editor">
          <div className="rp-input-row">
            <input className="rp-input" value={codeInput}
              onChange={e => { setCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, '')); setCodeErr('') }}
              placeholder="E.G. FINPRO2026" maxLength={20}
              onKeyDown={e => e.key === 'Enter' && saveCode()} />
            <button className="rp-save-btn" onClick={saveCode}
              disabled={codeSaving || !codeInput.trim() || codeInput === code}>
              {codeSaving ? 'Saving…' : code ? 'Update' : 'Save code'}
            </button>
          </div>
          {codeErr && <div className="rp-err">{codeErr}</div>}
          <div className="rp-hint">3–20 characters · letters, numbers & underscores only
            {code && " · Changing your code will break links you've already shared."}
          </div>
        </div>
      </div>

    </div>
  )
}
