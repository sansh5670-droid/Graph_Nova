import { useState, useEffect, useMemo } from 'react'
import api from '../api.js'

/* ── CSS ── */
let _injected = false
function injectCss() {
  if (_injected) return; _injected = true
  const s = document.createElement('style')
  s.textContent = `
@keyframes rp-pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.35;transform:scale(.85)} }
@keyframes rp-popIn { from{opacity:0;transform:translateY(12px)} to{opacity:1;transform:none} }
@keyframes rp-glow  { 0%,100%{transform:translate(0,0) scale(1)} 50%{transform:translate(-6%,4%) scale(1.08)} }

.rp-live-dot { width:6px;height:6px;border-radius:50%;background:var(--ds-green);display:inline-block;
  animation:rp-pulse 1.6s ease-in-out infinite; }

/* Hero */
.rp-hero { position:relative;display:grid;grid-template-columns:1fr 280px;gap:28px;overflow:hidden;
  background:linear-gradient(140deg,var(--ds-surface-2),var(--ds-surface));
  border:1px solid var(--ds-border);border-radius:16px;padding:28px 30px;margin-bottom:30px;
  animation:rp-popIn .5s cubic-bezier(.2,.7,.2,1) both; }
.rp-glow { position:absolute;top:-40%;right:-10%;width:460px;height:460px;border-radius:50%;
  background:radial-gradient(circle,rgba(29,158,117,.18),transparent 65%);filter:blur(8px);
  animation:rp-glow 9s ease-in-out infinite;pointer-events:none; }
.rp-hero-body { position:relative;z-index:1; }
.rp-kicker { display:inline-flex;align-items:center;gap:6px;font-family:var(--ds-mono);font-size:11px;
  font-weight:600;text-transform:uppercase;letter-spacing:.1em;color:var(--ds-green);margin-bottom:14px; }
.rp-h { margin:0 0 10px;font-size:28px;font-weight:700;letter-spacing:-.025em;line-height:1.05;color:var(--ds-text); }
.rp-p { margin:0 0 22px;font-size:14px;line-height:1.6;color:var(--ds-text-sec);max-width:480px; }
.rp-p strong { color:#5DCAA5;font-weight:600; }

.rp-share-row { display:flex;align-items:center;gap:14px;flex-wrap:wrap; }
.rp-share-row-sub { margin-top:14px;justify-content:space-between; }
.rp-share-field { display:flex;align-items:center;gap:10px;background:var(--ds-bg,#0a0a0a);
  border:1px solid var(--ds-border);border-radius:10px;padding:8px 8px 8px 14px;width:100%;max-width:480px; }
.rp-share-ico { color:var(--ds-text-muted);display:flex;flex:none; }
.rp-share-val { font-family:var(--ds-mono);font-size:13.5px;font-weight:500;color:var(--ds-text);flex:1;
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap; }
.rp-copy-btn { display:inline-flex;align-items:center;gap:7px;background:var(--ds-green);color:#fff;
  border:1px solid var(--ds-green);border-radius:7px;padding:8px 14px;font-size:12.5px;font-weight:600;
  cursor:pointer;white-space:nowrap;flex:none;transition:background .14s;font-family:inherit; }
.rp-copy-btn:hover { filter:brightness(1.1); }
.rp-copy-btn.done { background:var(--ds-surface-2);color:var(--ds-green);border-color:rgba(29,158,117,.4); }

.rp-code-field { display:flex;align-items:center;gap:10px; }
.rp-code-l { font-family:var(--ds-mono);font-size:11px;color:var(--ds-text-sec);text-transform:uppercase;letter-spacing:.06em; }
.rp-code-chip { display:inline-flex;align-items:center;gap:9px;background:var(--ds-surface-2);
  border:1px dashed var(--ds-border);border-radius:7px;padding:6px 11px;cursor:pointer;
  color:var(--ds-text-sec);transition:all .14s;font-family:inherit; }
.rp-code-chip:hover { border-color:var(--ds-green);color:var(--ds-green); }
.rp-code-chip.done { border-style:solid;border-color:rgba(29,158,117,.4);color:var(--ds-green); }
.rp-code-val { font-family:var(--ds-mono);font-size:13px;font-weight:600;letter-spacing:.04em;color:var(--ds-text); }

.rp-share-btns { display:flex;gap:8px;flex-wrap:wrap; }
.rp-sh-btn { display:inline-flex;align-items:center;gap:7px;background:var(--ds-surface);
  border:1px solid var(--ds-border);color:var(--ds-text-sec);border-radius:7px;padding:7px 12px;
  font-size:12px;font-weight:500;transition:all .14s;text-decoration:none;font-family:inherit; }
.rp-sh-btn:hover { color:var(--ds-text);border-color:var(--ds-border);transform:translateY(-1px); }
.rp-sh-btn.wa:hover { color:#25D366;border-color:rgba(37,211,102,.4); }
.rp-sh-btn.tw:hover { color:#fff;border-color:var(--ds-text-muted); }
.rp-sh-btn.ml:hover { color:#5aabdd;border-color:rgba(90,171,221,.4); }

.rp-aside { position:relative;z-index:1;display:flex;flex-direction:column;gap:12px; }
.rp-earn-big { background:var(--ds-bg,#0a0a0a);border:1px solid var(--ds-border);border-radius:12px;
  padding:18px 20px;display:flex;flex-direction:column;gap:3px; }
.rp-earn-l { font-family:var(--ds-mono);font-size:10px;font-weight:600;text-transform:uppercase;
  letter-spacing:.1em;color:var(--ds-text-sec); }
.rp-earn-v { font-size:30px;font-weight:700;letter-spacing:-.03em;color:var(--ds-green);
  font-variant-numeric:tabular-nums;line-height:1.1; }
.rp-earn-s { font-family:var(--ds-mono);font-size:11.5px;color:#d29922; }
.rp-earn-split { display:grid;grid-template-columns:repeat(3,1fr);gap:1px;
  background:var(--ds-border);border:1px solid var(--ds-border);border-radius:11px;overflow:hidden; }
.rp-earn-cell { background:var(--ds-bg,#0a0a0a);padding:12px 6px;display:flex;flex-direction:column;align-items:center;gap:3px; }
.rp-ec-v { font-family:var(--ds-mono);font-size:18px;font-weight:700;font-variant-numeric:tabular-nums; }
.rp-ec-l { font-family:var(--ds-mono);font-size:9.5px;color:var(--ds-text-sec);text-transform:uppercase;letter-spacing:.06em; }

/* Block */
.rp-block { margin-bottom:32px; }
.rp-block-hd { display:flex;align-items:center;gap:14px;margin-bottom:16px; }
.rp-block-l { font-size:13px;font-weight:600;color:var(--ds-text);letter-spacing:-.01em;white-space:nowrap; }
.rp-block-meta { font-family:var(--ds-mono);font-size:11px;color:var(--ds-text-sec);white-space:nowrap; }
.rp-block-rule { flex:1;height:1px;background:var(--ds-border); }

/* Steps */
.rp-steps { display:grid;grid-template-columns:repeat(3,1fr);gap:14px; }
.rp-step { position:relative;background:var(--ds-surface);border:1px solid var(--ds-border);border-radius:12px;
  padding:18px;display:flex;flex-direction:column;gap:10px;overflow:hidden; }
.rp-step-n { position:absolute;top:12px;right:16px;font-family:var(--ds-mono);font-size:30px;font-weight:700;
  color:var(--ds-surface-2);letter-spacing:-.04em; }
.rp-step-ico { width:38px;height:38px;border-radius:10px;background:rgba(29,158,117,.1);
  border:1px solid rgba(29,158,117,.3);color:var(--ds-green);display:grid;place-items:center; }
.rp-step-t { font-size:14px;font-weight:600;color:var(--ds-text); }
.rp-step-d { font-size:12.5px;line-height:1.55;color:var(--ds-text-sec); }

/* Tiers */
.rp-tier-track { position:relative; }
.rp-tier-line { position:absolute;top:18px;left:8%;right:8%;height:3px;background:var(--ds-border);
  border-radius:999px;overflow:hidden;z-index:0; }
.rp-tier-fill { height:100%;background:linear-gradient(90deg,#0F6E56,var(--ds-green));border-radius:999px;transition:width .5s; }
.rp-tier-grid { position:relative;z-index:1;display:grid;grid-template-columns:repeat(3,1fr);gap:14px; }
.rp-tier { background:var(--ds-surface);border:1px solid var(--ds-border);border-radius:12px;
  padding:14px 16px 16px;display:flex;flex-direction:column;align-items:center;text-align:center;gap:5px; }
.rp-tier-node { width:36px;height:36px;border-radius:50%;background:var(--ds-surface-2);
  border:2px solid var(--ds-border);color:var(--ds-text-muted);display:grid;place-items:center;
  font-family:var(--ds-mono);font-size:14px;font-weight:700;margin-bottom:6px;transition:all .2s; }
.rp-tier.reached .rp-tier-node { background:var(--ds-green);border-color:var(--ds-green);color:#fff;
  box-shadow:0 0 0 5px rgba(29,158,117,.12); }
.rp-tier.next .rp-tier-node { border-color:var(--ds-green);color:var(--ds-green); }
.rp-tier-name { font-family:var(--ds-mono);font-size:10.5px;font-weight:700;text-transform:uppercase;
  letter-spacing:.1em;color:var(--ds-text-sec); }
.rp-tier.reached .rp-tier-name { color:var(--ds-green); }
.rp-tier-reward { font-size:15px;font-weight:600;color:var(--ds-text);letter-spacing:-.01em; }
.rp-tier-bonus { font-size:12px;color:var(--ds-text-sec);line-height:1.4; }
.rp-tier-need { margin-top:4px;font-family:var(--ds-mono);font-size:10px;padding:3px 9px;
  border-radius:999px;border:1px solid var(--ds-border);color:var(--ds-text-muted); }
.rp-tier.reached .rp-tier-need { color:var(--ds-green);border-color:rgba(29,158,117,.35);background:rgba(29,158,117,.08); }
.rp-tier.next .rp-tier-need { color:#d29922;border-color:rgba(210,153,34,.35);background:rgba(210,153,34,.08); }

/* Referral table */
.rp-fseg { display:inline-flex;padding:2px;background:var(--ds-surface-2);border:1px solid var(--ds-border);border-radius:6px;gap:2px; }
.rp-fchip { border:1px solid transparent;background:transparent;color:var(--ds-text-sec);border-radius:5px;
  font-size:11.5px;font-weight:500;padding:5px 10px;cursor:pointer;white-space:nowrap;font-family:var(--ds-mono);
  letter-spacing:.02em;transition:all .12s;font-family:inherit; }
.rp-fchip:hover { color:var(--ds-text); }
.rp-fchip.on { background:var(--ds-surface);color:var(--ds-text);box-shadow:0 1px 2px rgba(0,0,0,.25); }
.rp-fchip-n { color:var(--ds-text-muted); }
.rp-fchip.on .rp-fchip-n { color:var(--ds-green); }

.rp-table { border:1px solid var(--ds-border);border-radius:12px;overflow:hidden;background:var(--ds-surface); }
.rp-row { display:grid;grid-template-columns:1fr 110px 130px 110px;align-items:center;gap:12px;padding:13px 18px; }
.rp-row+.rp-row { border-top:1px solid var(--ds-border); }
.rp-head { background:var(--ds-surface-2);font-family:var(--ds-mono);font-size:10px;font-weight:600;
  text-transform:uppercase;letter-spacing:.08em;color:var(--ds-text-sec);padding:10px 18px; }
.rp-row:not(.rp-head):hover { background:var(--ds-surface-2); }
.rp-r { text-align:right; }
.rp-who { display:flex;align-items:center;gap:11px;min-width:0; }
.rp-av { width:32px;height:32px;border-radius:50%;flex:none;background:var(--ds-surface-2);
  border:1px solid var(--ds-border);display:grid;place-items:center;font-size:11px;font-weight:600;color:var(--ds-text-sec); }
.rp-nm { display:flex;flex-direction:column;gap:1px;min-width:0; }
.rp-name { font-size:13px;font-weight:600;color:var(--ds-text); }
.rp-handle { font-family:var(--ds-mono);font-size:11px;color:var(--ds-text-muted); }
.rp-date { font-family:var(--ds-mono);font-size:12px;color:var(--ds-text-sec); }
.rp-badge { display:inline-flex;align-items:center;gap:4px;justify-self:start;font-family:var(--ds-mono);
  font-size:10.5px;font-weight:600;text-transform:uppercase;letter-spacing:.06em;
  padding:3px 10px;border-radius:999px;border:1px solid; }
.rp-badge.active  { color:var(--ds-green);border-color:rgba(29,158,117,.38);background:rgba(29,158,117,.1); }
.rp-badge.joined  { color:var(--ds-text-sec);border-color:var(--ds-border);background:var(--ds-surface-2); }
.rp-reward { font-family:var(--ds-mono);font-size:13px;font-weight:600;text-align:right;font-variant-numeric:tabular-nums; }
.rp-reward.good  { color:var(--ds-green); }
.rp-reward.muted { color:var(--ds-text-muted); }

.rp-foot { display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-top:12px;padding:0 2px; }
.rp-foot-note { font-size:11.5px;color:var(--ds-text-muted); }

/* code editor (set your code section) */
.rp-code-editor { background:var(--ds-surface);border:1px solid var(--ds-border);border-radius:10px;
  padding:18px 20px;display:flex;flex-direction:column;gap:10px; }
.rp-code-input-row { display:flex;gap:8px;align-items:center; }
.rp-code-input { background:var(--ds-surface-2);border:1px solid var(--ds-border);border-radius:7px;
  padding:9px 12px;font-size:13px;font-family:var(--ds-mono);font-weight:600;letter-spacing:.04em;
  color:var(--ds-text);outline:none;width:200px;text-transform:uppercase;transition:border-color .15s; }
.rp-code-input:focus { border-color:var(--ds-green); }
.rp-code-save { background:var(--ds-green);color:#fff;border:none;border-radius:7px;padding:9px 16px;
  font-size:12.5px;font-weight:600;cursor:pointer;transition:filter .12s;font-family:inherit; }
.rp-code-save:hover:not(:disabled) { filter:brightness(1.1); }
.rp-code-save:disabled { opacity:.5;cursor:default; }
.rp-code-hint { font-size:11.5px;color:var(--ds-text-muted); }

@media(max-width:900px) {
  .rp-hero { grid-template-columns:1fr; }
  .rp-aside { flex-direction:row; }
  .rp-earn-big { flex:1; }
  .rp-earn-split { flex:1.4; }
  .rp-steps { grid-template-columns:1fr; }
  .rp-tier-line { display:none; }
  .rp-tier-grid { grid-template-columns:1fr; }
  .rp-row { grid-template-columns:1fr 100px 110px; }
  .rp-row > :nth-child(2) { display:none; }
  .rp-head > :nth-child(2) { display:none; }
}
`
  document.head.appendChild(s)
}

/* ── utils ── */
const fmtInr = (n) => '₹' + Math.abs(n).toLocaleString('en-IN')
const initials = (name) => (name || '?').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()

/* ── icons ── */
const IcLink    = (p) => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg>
const IcCopy    = (p) => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
const IcCheck   = (p) => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" {...p}><polyline points="20 6 9 17 4 12"/></svg>
const IcGift    = (p) => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" {...p}><rect x="2" y="6.5" width="12" height="7.5" rx="1"/><path d="M1.5 6.5h13M8 6.5V14"/><path d="M8 6.5S7 3 5.2 3a1.7 1.7 0 0 0 0 3.5zM8 6.5S9 3 10.8 3a1.7 1.7 0 0 1 0 3.5z"/></svg>
const IcArrow   = (p) => <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
const IcWA      = (p) => <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" {...p}><path d="M17.6 6.3A7.85 7.85 0 0 0 12 4a7.94 7.94 0 0 0-6.9 11.9L4 20l4.2-1.1A7.93 7.93 0 0 0 12 19.9 7.95 7.95 0 0 0 17.6 6.3ZM12 18.5a6.6 6.6 0 0 1-3.4-.9l-.24-.15-2.5.65.67-2.43-.16-.25A6.6 6.6 0 1 1 12 18.5Zm3.6-4.95c-.2-.1-1.17-.58-1.35-.64s-.31-.1-.44.1-.5.64-.62.77-.23.15-.43.05a5.4 5.4 0 0 1-1.6-1 6 6 0 0 1-1.1-1.37c-.12-.2 0-.3.09-.4s.2-.23.3-.35a1.35 1.35 0 0 0 .2-.34.37.37 0 0 0 0-.35c0-.1-.44-1.06-.6-1.45s-.32-.33-.44-.34h-.38a.72.72 0 0 0-.52.24 2.2 2.2 0 0 0-.69 1.64 3.83 3.83 0 0 0 .8 2 8.76 8.76 0 0 0 3.35 2.96c.47.2.83.32 1.11.42a2.69 2.69 0 0 0 1.23.08 2 2 0 0 0 1.32-.93 1.66 1.66 0 0 0 .11-.93c-.04-.08-.17-.13-.37-.23Z"/></svg>
const IcTwitter = (p) => <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" {...p}><path d="M18.9 2H22l-7.1 8.1L23 22h-6.5l-5.1-6.6L5.6 22H2.5l7.6-8.7L1.6 2h6.6l4.6 6.1L18.9 2Zm-1.1 18h1.7L7.3 3.8H5.5L17.8 20Z"/></svg>
const IcMail    = (p) => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/></svg>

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

const TIERS = [
  { count: 3,  label: 'Bronze', reward: '1 month Pro free',   bonus: '₹1,500 bonus credit' },
  { count: 6,  label: 'Silver', reward: '3 months Pro free',  bonus: 'Custom dashboard themes' },
  { count: 10, label: 'Gold',   reward: '1 year Pro free',    bonus: 'Lifetime API access' },
]

export default function ReferralPage() {
  useEffect(() => { injectCss() }, [])

  const [info,        setInfo]        = useState(null)
  const [loading,     setLoading]     = useState(true)
  const [codeInput,   setCodeInput]   = useState('')
  const [codeSaving,  setCodeSaving]  = useState(false)
  const [codeErr,     setCodeErr]     = useState('')
  const [filter,      setFilter]      = useState('All')
  const [linkCopied,  copyLink]       = useCopy()
  const [codeCopied,  copyCode]       = useCopy()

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
      setCodeErr(e?.data?.detail || 'Code unavailable — try another')
    } finally { setCodeSaving(false) }
  }

  const code   = info?.code || ''
  const link   = code ? `graphnova.co.in/pricing?ref=${code}` : 'graphnova.co.in/pricing'
  const fullLink = `https://www.graphnova.co.in/pricing${code ? `?ref=${code}` : ''}`

  const invited      = info?.total_referred  ?? 0
  const activePro    = info?.active_count    ?? 0
  const earned       = activePro * 1500
  const pending      = Math.max(0, invited - activePro) * 1500

  const referrals    = info?.referrals ?? []
  const counts       = useMemo(() => {
    const c = { All: referrals.length, Active: 0, Joined: 0 }
    referrals.forEach(r => { c[r.is_active ? 'Active' : 'Joined']++ })
    return c
  }, [referrals])
  const filtered     = filter === 'All' ? referrals : referrals.filter(r => (filter === 'Active') === r.is_active)

  const proCount = activePro
  const maxTier  = TIERS[TIERS.length - 1].count
  const tierPct  = Math.min(100, (proCount / maxTier) * 100)

  const shareText = encodeURIComponent(`I track every trade with GraphNova — clean journal, real edge. Use my link for ₹1,500 off Pro:`)
  const encUrl    = encodeURIComponent(fullLink)

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 200, color: 'var(--ds-text-muted)', fontSize: 13 }}>Loading…</div>

  return (
    <div style={{ padding: '24px 28px 64px', maxWidth: 1160, width: '100%' }}>

      {/* ── Hero ── */}
      <section className="rp-hero">
        <div className="rp-glow" aria-hidden />
        <div className="rp-hero-body">
          <span className="rp-kicker"><IcGift /> Referral programme</span>
          <h2 className="rp-h">Trade better, together.</h2>
          <p className="rp-p">Share GraphNova with a fellow trader. When they upgrade to Pro, you both get <strong>₹1,500 in credit</strong> — and you climb toward free months and perks.</p>

          {/* Link field */}
          <div className="rp-share-row">
            <div className="rp-share-field">
              <span className="rp-share-ico"><IcLink /></span>
              <span className="rp-share-val">{link}</span>
              <button className={`rp-copy-btn${linkCopied ? ' done' : ''}`} onClick={() => copyLink(fullLink)}>
                {linkCopied ? <><IcCheck width="13" height="13" /> Copied</> : <><IcCopy /> Copy link</>}
              </button>
            </div>
          </div>

          {/* Code + share buttons */}
          <div className="rp-share-row rp-share-row-sub">
            <div className="rp-code-field">
              <span className="rp-code-l">Your code</span>
              {code ? (
                <button className={`rp-code-chip${codeCopied ? ' done' : ''}`} onClick={() => copyCode(code)} title="Copy code">
                  <span className="rp-code-val">{code}</span>
                  {codeCopied ? <IcCheck width="12" height="12" /> : <IcCopy width="12" height="12" />}
                </button>
              ) : (
                <span style={{ fontSize: 12, color: 'var(--ds-text-muted)', fontStyle: 'italic' }}>not set — add below</span>
              )}
            </div>
            <div className="rp-share-btns">
              <a className="rp-sh-btn wa" href={`https://wa.me/?text=${shareText}%20${encUrl}`} target="_blank" rel="noopener"><IcWA /> WhatsApp</a>
              <a className="rp-sh-btn tw" href={`https://twitter.com/intent/tweet?text=${shareText}&url=${encUrl}`} target="_blank" rel="noopener"><IcTwitter /> Post</a>
              <a className="rp-sh-btn ml" href={`mailto:?subject=Try%20GraphNova&body=${shareText}%20${fullLink}`}><IcMail /> Email</a>
            </div>
          </div>
        </div>

        {/* Aside stats */}
        <div className="rp-aside">
          <div className="rp-earn-big">
            <span className="rp-earn-l">Total earned</span>
            <span className="rp-earn-v">{fmtInr(earned)}</span>
            {pending > 0 && <span className="rp-earn-s">{fmtInr(pending)} pending</span>}
          </div>
          <div className="rp-earn-split">
            <div className="rp-earn-cell"><span className="rp-ec-v">{invited}</span><span className="rp-ec-l">Invited</span></div>
            <div className="rp-earn-cell"><span className="rp-ec-v">{invited}</span><span className="rp-ec-l">Joined</span></div>
            <div className="rp-earn-cell"><span className="rp-ec-v" style={{ color: 'var(--ds-green)' }}>{activePro}</span><span className="rp-ec-l">Active</span></div>
          </div>
        </div>
      </section>

      {/* ── Set your code ── */}
      {!code && (
        <section className="rp-block">
          <div className="rp-block-hd">
            <span className="rp-block-l">Set your referral code</span>
            <span className="rp-block-rule" />
          </div>
          <div className="rp-code-editor">
            <div className="rp-code-input-row">
              <input className="rp-code-input" value={codeInput}
                onChange={e => { setCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, '')); setCodeErr('') }}
                placeholder="E.G. FINPRO2026" maxLength={20}
                onKeyDown={e => e.key === 'Enter' && saveCode()} />
              <button className="rp-code-save" onClick={saveCode} disabled={codeSaving || !codeInput.trim()}>
                {codeSaving ? 'Saving…' : 'Save code'}
              </button>
            </div>
            {codeErr && <span style={{ fontSize: 12, color: 'var(--ds-red,#e05454)' }}>{codeErr}</span>}
            <span className="rp-code-hint">3–20 characters · letters, numbers & underscores · uppercase</span>
          </div>
        </section>
      )}

      {/* ── How it works ── */}
      <section className="rp-block">
        <div className="rp-block-hd">
          <span className="rp-block-l">How it works</span>
          <span className="rp-block-rule" />
        </div>
        <div className="rp-steps">
          {[
            { n: 1, Icon: IcLink,  t: 'Share your link',   d: "Send your personal link or code to a trader who'd love a cleaner journal." },
            { n: 2, Icon: IcGift,  t: 'They get ₹1,500',   d: 'Your friend signs up and gets ₹1,500 off their first Pro plan — no strings.' },
            { n: 3, Icon: IcCheck, t: 'You both earn',      d: 'The moment they go Pro, ₹1,500 credit lands in your account too.' },
          ].map(({ n, Icon, t, d }) => (
            <div className="rp-step" key={n}>
              <span className="rp-step-n">{String(n).padStart(2, '0')}</span>
              <span className="rp-step-ico"><Icon width="17" height="17" /></span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <span className="rp-step-t">{t}</span>
                <span className="rp-step-d">{d}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Milestone tiers ── */}
      <section className="rp-block">
        <div className="rp-block-hd">
          <span className="rp-block-l">Milestone rewards</span>
          <span className="rp-block-meta">{proCount} of {maxTier} active referrals</span>
          <span className="rp-block-rule" />
        </div>
        <div className="rp-tier-track">
          <div className="rp-tier-line"><div className="rp-tier-fill" style={{ width: tierPct + '%' }} /></div>
          <div className="rp-tier-grid">
            {TIERS.map(t => {
              const reached = proCount >= t.count
              const isNext  = !reached && TIERS.find(x => proCount < x.count)?.count === t.count
              return (
                <div className={`rp-tier${reached ? ' reached' : ''}${isNext ? ' next' : ''}`} key={t.count}>
                  <div className="rp-tier-node">{reached ? <IcCheck width="14" height="14" /> : t.count}</div>
                  <span className="rp-tier-name">{t.label}</span>
                  <span className="rp-tier-reward">{t.reward}</span>
                  <span className="rp-tier-bonus">{t.bonus}</span>
                  <span className="rp-tier-need">
                    {reached ? 'Unlocked' : isNext ? `${t.count - proCount} more to go` : `${t.count} referrals`}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* ── Referral list ── */}
      <section className="rp-block">
        <div className="rp-block-hd">
          <span className="rp-block-l">Your referrals</span>
          <div className="rp-fseg">
            {['All', 'Active', 'Joined'].map(v => (
              <button key={v} className={`rp-fchip${v === filter ? ' on' : ''}`} onClick={() => setFilter(v)}>
                {v}<span className="rp-fchip-n"> {counts[v] ?? 0}</span>
              </button>
            ))}
          </div>
          <span className="rp-block-rule" />
        </div>

        {referrals.length === 0 ? (
          <div style={{ padding: '48px 20px', textAlign: 'center', color: 'var(--ds-text-muted)', fontSize: 13, border: '1px dashed var(--ds-border)', borderRadius: 12 }}>
            No referrals yet — share your link to get started.
          </div>
        ) : (
          <>
            <div className="rp-table">
              <div className="rp-row rp-head">
                <span>Trader</span><span>Joined</span><span>Status</span><span className="rp-r">Reward</span>
              </div>
              {filtered.map((r, i) => (
                <div className="rp-row" key={i}>
                  <div className="rp-who">
                    <span className="rp-av">{initials(r.username)}</span>
                    <div className="rp-nm">
                      <span className="rp-name">{r.username}</span>
                      <span className="rp-handle">@{r.username}</span>
                    </div>
                  </div>
                  <span className="rp-date">{r.joined_at}</span>
                  <span className={`rp-badge ${r.is_active ? 'active' : 'joined'}`}>
                    {r.is_active && <IcCheck width="11" height="11" />}
                    {r.is_active ? 'Active' : 'Joined'}
                  </span>
                  <span className={`rp-reward ${r.is_active ? 'good' : 'muted'}`}>
                    {r.is_active ? '+₹1,500' : '—'}
                  </span>
                </div>
              ))}
            </div>
            <div className="rp-foot">
              <span className="rp-foot-note">Rewards are credited automatically when a referral goes Pro.</span>
            </div>
          </>
        )}
      </section>

      {/* Change code (if already set) */}
      {code && (
        <section className="rp-block">
          <div className="rp-block-hd">
            <span className="rp-block-l">Change your code</span>
            <span className="rp-block-rule" />
          </div>
          <div className="rp-code-editor">
            <div className="rp-code-input-row">
              <input className="rp-code-input" value={codeInput}
                onChange={e => { setCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, '')); setCodeErr('') }}
                maxLength={20}
                onKeyDown={e => e.key === 'Enter' && saveCode()} />
              <button className="rp-code-save" onClick={saveCode}
                disabled={codeSaving || !codeInput.trim() || codeInput === code}>
                {codeSaving ? 'Saving…' : 'Update'}
              </button>
            </div>
            {codeErr && <span style={{ fontSize: 12, color: 'var(--ds-red,#e05454)' }}>{codeErr}</span>}
            <span className="rp-code-hint">Changing your code will break old links.</span>
          </div>
        </section>
      )}
    </div>
  )
}
