import { useState, useEffect, useMemo } from 'react'
import api from '../api.js'

/* ── CSS injection ── */
let _injected = false
function injectCss() {
  if (_injected) return; _injected = true
  const s = document.createElement('style')
  s.textContent = `
    @keyframes dc-pulse {
      0%   { box-shadow: 0 0 0 0   rgba(29,158,117,0.55); }
      70%  { box-shadow: 0 0 0 7px rgba(29,158,117,0);    }
      100% { box-shadow: 0 0 0 0   rgba(29,158,117,0);    }
    }
    @keyframes dc-fadeUp { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:none; } }

    .dc-page { max-width: 520px; padding: 28px 28px 64px; }

    /* Header */
    .dc-h1  { margin: 0 0 6px; font-size: 24px; font-weight: 700; letter-spacing: -0.025em; line-height: 1.1; }
    .dc-sub { margin: 0 0 22px; font-size: 13.5px; line-height: 1.5; color: var(--ds-text-sec); }
    .dc-lbl { font-family: var(--ds-mono); font-size: 10.5px; font-weight: 600; text-transform: uppercase; letter-spacing: .13em; color: var(--ds-text-muted); white-space: nowrap; }

    /* Code card */
    .dc-card {
      border: 1px solid var(--ds-border-strong); border-radius: 12px;
      background: linear-gradient(150deg, var(--ds-surface-2), var(--ds-surface));
      padding: 18px; margin-bottom: 24px;
      position: relative; overflow: hidden;
      animation: dc-fadeUp .4s cubic-bezier(.2,.7,.2,1) both;
    }
    .dc-card::after {
      content: ""; position: absolute; top: -55%; right: -18%;
      width: 280px; height: 280px; border-radius: 50%;
      background: radial-gradient(circle, rgba(29,158,117,0.13), transparent 65%);
      pointer-events: none;
    }
    .dc-card-top { position: relative; display: flex; align-items: center; justify-content: space-between; margin-bottom: 11px; }
    .dc-live { display: inline-flex; align-items: center; gap: 6px; font-family: var(--ds-mono); font-size: 10px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: var(--ds-green); }
    .dc-live-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--ds-green); animation: dc-pulse 1.8s ease-out infinite; }
    .dc-code-val { position: relative; font-family: var(--ds-mono); font-size: 30px; font-weight: 700; letter-spacing: .07em; color: var(--ds-text); margin-bottom: 16px; }
    .dc-copy-btn {
      position: relative; width: 100%; padding: 14px; border: none; border-radius: 10px;
      background: var(--ds-green); color: #fff; font-size: 15px; font-weight: 600; cursor: pointer;
      display: flex; align-items: center; justify-content: center; gap: 8px; font-family: inherit;
      box-shadow: 0 12px 24px -12px rgba(29,158,117,0.5); transition: filter .15s, transform .1s;
    }
    .dc-copy-btn:hover  { filter: brightness(1.1); }
    .dc-copy-btn:active { transform: translateY(1px); }
    .dc-copy-btn.done   { background: var(--ds-surface-2); color: var(--ds-green); box-shadow: none; border: 1px solid rgba(29,158,117,.3); }
    .dc-card-hint { position: relative; margin-top: 12px; font-size: 12.5px; line-height: 1.5; color: var(--ds-text-muted); text-align: center; }
    .dc-change-toggle { display: flex; justify-content: center; margin-top: 10px; }
    .dc-change-link { font-size: 12px; color: var(--ds-text-muted); background: none; border: none; cursor: pointer; font-family: inherit; transition: color .12s; }
    .dc-change-link:hover { color: var(--ds-text-sec); text-decoration: underline; }
    .dc-change-panel { margin-top: 14px; padding-top: 14px; border-top: 1px solid var(--ds-border); }
    .dc-inline-row { display: flex; gap: 8px; }

    /* No-code setup */
    .dc-setup { border: 1px dashed var(--ds-border); border-radius: 12px; padding: 28px 24px; margin-bottom: 24px; text-align: center; }
    .dc-setup-t { font-size: 16px; font-weight: 600; margin-bottom: 8px; }
    .dc-setup-s { font-size: 13.5px; color: var(--ds-text-sec); line-height: 1.55; margin-bottom: 20px; }

    /* Shared input / button */
    .dc-input {
      background: var(--ds-surface-2); border: 1px solid var(--ds-border-strong); border-radius: 8px;
      padding: 10px 14px; font-size: 15px; font-family: var(--ds-mono); font-weight: 600;
      letter-spacing: .06em; color: var(--ds-text); outline: none; width: 100%;
      text-transform: uppercase; transition: border-color .15s; margin-bottom: 10px;
    }
    .dc-input:focus { border-color: var(--ds-green); }
    .dc-btn-primary {
      padding: 12px 20px; border: none; border-radius: 8px; background: var(--ds-green); color: #fff;
      font-size: 14px; font-weight: 600; cursor: pointer; font-family: inherit;
      transition: filter .15s; white-space: nowrap;
    }
    .dc-btn-primary:hover:not(:disabled) { filter: brightness(1.1); }
    .dc-btn-primary:disabled { opacity: .5; cursor: default; }
    .dc-err  { font-size: 12px; color: var(--ds-red,#e05454); margin-top: 6px; }
    .dc-hint { font-size: 12px; color: var(--ds-text-muted); margin-top: 6px; }

    /* Stats grid */
    .dc-stats { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 24px; }
    .dc-stat {
      border: 1px solid var(--ds-border); border-radius: 12px;
      background: var(--ds-surface); padding: 15px;
      display: flex; flex-direction: column; gap: 8px;
    }
    .dc-stat.hero {
      grid-column: 1 / -1;
      background: linear-gradient(150deg, var(--ds-surface-2), var(--ds-surface));
    }
    .dc-stat-num { font-family: var(--ds-mono); font-size: 27px; font-weight: 700; letter-spacing: -.02em; color: var(--ds-text); font-variant-numeric: tabular-nums; line-height: 1; }
    .dc-stat.hero .dc-stat-num { font-size: 38px; color: #5DCAA5; }
    .dc-stat-foot { display: flex; align-items: center; gap: 7px; }
    .dc-trend { display: inline-flex; align-items: center; gap: 3px; font-family: var(--ds-mono); font-size: 11px; font-weight: 600; color: var(--ds-green); }
    .dc-trend-note { font-size: 11.5px; color: var(--ds-text-muted); }

    /* Section */
    .dc-section { margin-bottom: 24px; }
    .dc-sec-hd { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 12px; }
    .dc-sec-t { font-size: 15px; font-weight: 600; letter-spacing: -.01em; }
    .dc-sec-meta { font-family: var(--ds-mono); font-size: 11px; color: var(--ds-text-muted); }

    /* Bar chart */
    .dc-chart { border: 1px solid var(--ds-border); border-radius: 12px; background: var(--ds-surface); padding: 18px 16px 13px; }
    .dc-bars { display: flex; align-items: flex-end; justify-content: space-between; gap: 10px; height: 130px; }
    .dc-bar-col { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 8px; height: 100%; }
    .dc-bar-val { font-family: var(--ds-mono); font-size: 11px; font-weight: 600; color: var(--ds-text-muted); min-height: 14px; }
    .dc-bar-col.cur .dc-bar-val { color: #5DCAA5; }
    .dc-bar-wrap { width: 100%; flex: 1; display: flex; align-items: flex-end; }
    .dc-bar { width: 100%; border-radius: 5px 5px 2px 2px; background: var(--ds-surface-2); transition: height .7s cubic-bezier(.2,.7,.2,1); min-height: 4px; }
    .dc-bar-col.cur .dc-bar { background: linear-gradient(180deg, #5DCAA5, #1D9E75); box-shadow: 0 0 16px -2px rgba(29,158,117,.45); }
    .dc-bar-m { font-family: var(--ds-mono); font-size: 10px; letter-spacing: .04em; color: var(--ds-text-muted); text-transform: uppercase; }
    .dc-bar-col.cur .dc-bar-m { color: var(--ds-text-sec); }

    /* User list */
    .dc-users { border: 1px solid var(--ds-border); border-radius: 12px; background: var(--ds-surface); overflow: hidden; }
    .dc-user { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 12px; padding: 13px 15px; }
    .dc-user + .dc-user { border-top: 1px solid var(--ds-border); }
    .dc-user-av {
      width: 36px; height: 36px; border-radius: 9px; flex: none;
      background: var(--ds-surface-2); border: 1px solid var(--ds-border-strong);
      display: grid; place-items: center; font-family: var(--ds-mono); font-size: 11px; font-weight: 600; color: var(--ds-text-sec);
    }
    .dc-user-mid { min-width: 0; }
    .dc-user-name { font-size: 13.5px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .dc-user-meta { display: flex; align-items: center; gap: 8px; margin-top: 3px; }
    .dc-status { display: inline-flex; align-items: center; gap: 5px; font-size: 11.5px; color: var(--ds-text-sec); }
    .dc-sdot { width: 7px; height: 7px; border-radius: 50%; flex: none; }
    .dc-sdot.on  { background: var(--ds-green); }
    .dc-sdot.off { background: var(--ds-border-strong); }
    .dc-user-date { font-family: var(--ds-mono); font-size: 11px; color: var(--ds-text-muted); }
    .dc-user-date::before { content: "·"; margin-right: 8px; color: var(--ds-text-muted); }
    .dc-user-amt { text-align: right; font-family: var(--ds-mono); font-size: 13px; font-weight: 600; color: var(--ds-green); font-variant-numeric: tabular-nums; }
    .dc-user-amt.muted { color: var(--ds-text-muted); }
    .dc-user-amt small { display: block; font-size: 9.5px; font-weight: 500; color: var(--ds-text-muted); letter-spacing: .05em; margin-top: 2px; }
    .dc-show-all { width: 100%; margin-top: 10px; padding: 12px; border: 1px solid var(--ds-border); border-radius: 10px;
      background: transparent; color: var(--ds-text-sec); font-size: 13px; font-weight: 600;
      cursor: pointer; transition: background .15s, border-color .15s; font-family: inherit; }
    .dc-show-all:hover { background: var(--ds-surface); border-color: var(--ds-border-strong); }

    /* How it works */
    .dc-how { border: 1px solid var(--ds-border); border-radius: 12px; background: var(--ds-surface); overflow: hidden; }
    .dc-how-hd { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 16px; cursor: pointer; user-select: none; }
    .dc-how-t { font-size: 15px; font-weight: 600; }
    .dc-how-chev { color: var(--ds-text-muted); display: flex; transition: transform .25s; }
    .dc-how.open .dc-how-chev { transform: rotate(180deg); }
    .dc-how-body { padding: 0 16px; max-height: 0; overflow: hidden; transition: max-height .32s ease, padding .32s ease; }
    .dc-how.open .dc-how-body { max-height: 400px; padding: 0 16px 18px; }
    .dc-step { display: flex; gap: 13px; align-items: flex-start; }
    .dc-step + .dc-step { margin-top: 15px; }
    .dc-step-n {
      width: 27px; height: 27px; flex: none; border-radius: 8px;
      background: rgba(29,158,117,.1); border: 1px solid rgba(29,158,117,.25);
      color: var(--ds-green); display: grid; place-items: center;
      font-family: var(--ds-mono); font-size: 12px; font-weight: 700;
    }
    .dc-step-tx { font-size: 13.5px; line-height: 1.5; color: var(--ds-text-sec); padding-top: 4px; }
    .dc-step-tx b { color: var(--ds-text); font-weight: 600; }

    /* Empty state */
    .dc-empty { padding: 48px 24px; text-align: center; border: 1px dashed var(--ds-border); border-radius: 12px; color: var(--ds-text-muted); font-size: 13px; }

    /* ── Mobile ── */
    @media(max-width:600px){
      .dc-page { padding: 20px 16px 56px; }
      .dc-h1 { font-size: 21px; }
      .dc-code-val { font-size: 24px; }
      .dc-copy-btn { font-size: 14px; padding: 12px; }
      .dc-stat.hero .dc-stat-num { font-size: 32px; }
      .dc-user { gap: 10px; padding: 11px 12px; }
      .dc-user-av { width: 32px; height: 32px; font-size: 10px; }
      .dc-inline-row { flex-direction: column; }
      .dc-inline-row .dc-btn-primary { width: 100%; padding: 11px; }
    }
    @media(max-width:380px){
      .dc-stats { grid-template-columns: 1fr; }
      .dc-stat.hero { grid-column: auto; }
    }
  `
  document.head.appendChild(s)
}

/* ── Icons ── */
const IcCopy  = (p) => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
const IcCheck = (p) => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" {...p}><polyline points="20 6 9 17 4 12"/></svg>
const IcChev  = (p) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><polyline points="6 9 12 15 18 9"/></svg>
const IcUp    = (p) => <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" {...p}><polyline points="6 15 12 9 18 15"/></svg>

/* ── Copy hook ── */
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

  const [info,           setInfo]           = useState(null)
  const [loading,        setLoading]        = useState(true)
  const [codeInput,      setCodeInput]      = useState('')
  const [codeSaving,     setCodeSaving]     = useState(false)
  const [codeErr,        setCodeErr]        = useState('')
  const [showChange,     setShowChange]     = useState(false)
  const [howOpen,        setHowOpen]        = useState(false)
  const [showAll,        setShowAll]        = useState(false)
  const [mounted,        setMounted]        = useState(false)
  const [copied, copy]  = useCopy()

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 120)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    api.get('/referral')
      .then(r => { setInfo(r.data); setCodeInput(r.data.code || '') })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const saveCode = async () => {
    if (!codeInput.trim()) return
    setCodeSaving(true); setCodeErr('')
    try {
      const r = await api.put('/referral/code', { code: codeInput.trim() })
      setInfo(prev => ({ ...prev, code: r.data.code }))
      setCodeInput(r.data.code)
      setShowChange(false)
    } catch (e) {
      setCodeErr(e?.response?.data?.detail || 'That code is unavailable — try another')
    } finally { setCodeSaving(false) }
  }

  const code     = info?.code || ''
  const total    = info?.total_referred ?? 0
  const active   = info?.active_count   ?? 0
  const students = info?.referrals      ?? []

  /* "This month" count from referrals list */
  const thisMonth = useMemo(() => {
    const now = new Date()
    return students.filter(r => {
      if (!r.joined_at) return false
      const d = new Date(r.joined_at)
      return !isNaN(d) && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
    }).length
  }, [students])

  /* Monthly chart — last 6 months, computed from referrals */
  const chart = useMemo(() => {
    const now = new Date()
    const months = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1)
      return {
        m:   d.toLocaleString('default', { month: 'short' }),
        key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
        cur: i === 5,
        v:   0,
      }
    })
    students.forEach(r => {
      if (!r.joined_at) return
      const d = new Date(r.joined_at)
      if (isNaN(d)) return
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      const slot = months.find(m => m.key === key)
      if (slot) slot.v++
    })
    return months
  }, [students])

  const maxBar = Math.max(1, ...chart.map(c => c.v))
  const visible = showAll ? students : students.slice(0, 5)

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 200, color: 'var(--ds-text-muted)', fontSize: 13 }}>
      Loading…
    </div>
  )

  return (
    <div className="dc-page">

      {/* ── Header ── */}
      <h1 className="dc-h1">Your discount code</h1>
      <p className="dc-sub">See how many people used it to sign up.</p>

      {/* ── Code card (has code) ── */}
      {code ? (
        <div className="dc-card">
          <div className="dc-card-top">
            <span className="dc-lbl">Share this code</span>
            <span className="dc-live"><span className="dc-live-dot" /> Live</span>
          </div>
          <div className="dc-code-val">{code}</div>
          <button className={`dc-copy-btn${copied ? ' done' : ''}`} onClick={() => copy(code)}>
            {copied ? <><IcCheck /> Copied</> : <><IcCopy /> Copy code</>}
          </button>
          <div className="dc-card-hint">Anyone who uses this code gets ₹100 off — every month.</div>
          <div className="dc-change-toggle">
            <button className="dc-change-link" onClick={() => { setShowChange(v => !v); setCodeErr('') }}>
              {showChange ? 'Cancel' : 'Change code'}
            </button>
          </div>
          {showChange && (
            <div className="dc-change-panel">
              <div className="dc-inline-row">
                <input className="dc-input" style={{ marginBottom: 0 }} value={codeInput}
                  onChange={e => { setCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, '')); setCodeErr('') }}
                  placeholder="NEW CODE" maxLength={20}
                  onKeyDown={e => e.key === 'Enter' && saveCode()} />
                <button className="dc-btn-primary" onClick={saveCode}
                  disabled={codeSaving || !codeInput.trim() || codeInput === code}>
                  {codeSaving ? 'Saving…' : 'Save'}
                </button>
              </div>
              {codeErr && <div className="dc-err">{codeErr}</div>}
              <div className="dc-hint">Changing will break links you've already shared.</div>
            </div>
          )}
        </div>
      ) : (
        /* ── No-code setup ── */
        <div className="dc-setup">
          <div className="dc-setup-t">Set up your discount code</div>
          <div className="dc-setup-s">Create a code to share. Anyone who uses it gets ₹100 off every month.</div>
          <input className="dc-input" value={codeInput}
            onChange={e => { setCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, '')); setCodeErr('') }}
            placeholder="E.G. FINPRO2026" maxLength={20}
            onKeyDown={e => e.key === 'Enter' && saveCode()} />
          <button className="dc-btn-primary" style={{ width: '100%' }} onClick={saveCode}
            disabled={codeSaving || !codeInput.trim()}>
            {codeSaving ? 'Creating…' : 'Create code'}
          </button>
          {codeErr && <div className="dc-err">{codeErr}</div>}
        </div>
      )}

      {/* ── Stats ── */}
      <div className="dc-stats">
        <div className="dc-stat hero">
          <span className="dc-lbl">Total uses</span>
          <span className="dc-stat-num">{total}</span>
          <div className="dc-stat-foot">
            <span className="dc-trend-note">people signed up with your code</span>
          </div>
        </div>
        <div className="dc-stat">
          <span className="dc-lbl">Active now</span>
          <span className="dc-stat-num">{active}</span>
          <div className="dc-stat-foot">
            <span className="dc-trend-note">still subscribed</span>
          </div>
        </div>
        <div className="dc-stat">
          <span className="dc-lbl">This month</span>
          <span className="dc-stat-num">{thisMonth}</span>
          <div className="dc-stat-foot">
            <span className="dc-trend-note">new sign-ups</span>
          </div>
        </div>
      </div>

      {/* ── Chart ── */}
      <div className="dc-section">
        <div className="dc-sec-hd">
          <span className="dc-sec-t">Uses per month</span>
          <span className="dc-sec-meta">Last 6 months</span>
        </div>
        <div className="dc-chart">
          <div className="dc-bars">
            {chart.map(c => (
              <div className={`dc-bar-col${c.cur ? ' cur' : ''}`} key={c.m}>
                <span className="dc-bar-val">{c.v > 0 ? c.v : ''}</span>
                <div className="dc-bar-wrap">
                  <div className="dc-bar" style={{ height: mounted && c.v > 0 ? `${(c.v / maxBar) * 100}%` : '4px' }} />
                </div>
                <span className="dc-bar-m">{c.m}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Who used your code ── */}
      <div className="dc-section">
        <div className="dc-sec-hd">
          <span className="dc-sec-t">Who used your code</span>
          <span className="dc-sec-meta">{active} active · {total} total</span>
        </div>
        {students.length === 0 ? (
          <div className="dc-empty">No one has used your code yet. Share it to get started.</div>
        ) : (
          <>
            <div className="dc-users">
              {visible.map((u, i) => (
                <div className="dc-user" key={i}>
                  <div className="dc-user-av">U{i + 1}</div>
                  <div className="dc-user-mid">
                    <div className="dc-user-name">User {i + 1}</div>
                    <div className="dc-user-meta">
                      <span className="dc-status">
                        <span className={`dc-sdot ${u.is_active ? 'on' : 'off'}`} />
                        {u.is_active ? 'Active' : 'Inactive'}
                      </span>
                      <span className="dc-user-date">{u.joined_at}</span>
                    </div>
                  </div>
                  <div className={`dc-user-amt${u.is_active ? '' : ' muted'}`}>
                    {u.is_active ? '₹100 off' : '—'}
                    <small>{u.is_active ? 'EVERY MONTH' : 'EXPIRED'}</small>
                  </div>
                </div>
              ))}
            </div>
            {!showAll && students.length > 5 && (
              <button className="dc-show-all" onClick={() => setShowAll(true)}>
                Show all {total}
              </button>
            )}
          </>
        )}
      </div>

      {/* ── How it works ── */}
      <div className={`dc-how${howOpen ? ' open' : ''}`}>
        <div className="dc-how-hd" onClick={() => setHowOpen(v => !v)}>
          <span className="dc-how-t">How it works</span>
          <span className="dc-how-chev"><IcChev /></span>
        </div>
        <div className="dc-how-body">
          <div className="dc-step">
            <span className="dc-step-n">1</span>
            <span className="dc-step-tx"><b>Share your code</b> with anyone.</span>
          </div>
          <div className="dc-step">
            <span className="dc-step-n">2</span>
            <span className="dc-step-tx">They get <b>₹100 off</b> their subscription, every month.</span>
          </div>
          <div className="dc-step">
            <span className="dc-step-n">3</span>
            <span className="dc-step-tx"><b>Track every use</b> right here as people sign up with your code.</span>
          </div>
        </div>
      </div>

    </div>
  )
}
