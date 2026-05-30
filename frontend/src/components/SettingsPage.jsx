import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api.js'

/* ── CSS injection ──────────────────────────────────────────────────────── */
let _stInjected = false
function injectStStyles() {
  if (_stInjected) return; _stInjected = true
  const s = document.createElement('style'); s.id = 'st-styles'
  s.textContent = `
    .st-card{background:var(--ds-surface);border:1px solid var(--ds-border);border-radius:10px;overflow:hidden;margin-bottom:16px;}
    .st-card-h{padding:16px 22px 12px;border-bottom:1px solid var(--ds-border);display:flex;align-items:flex-start;justify-content:space-between;gap:12px;}
    .st-card-body{padding:16px 22px 20px;}
    .st-card-body.flush{padding:0;}
    .st-card-foot{padding:10px 22px;border-top:1px solid var(--ds-border);background:var(--ds-surface-2);display:flex;align-items:center;justify-content:space-between;gap:12px;}
    .st-row{display:flex;align-items:flex-start;gap:16px;padding:14px 0;border-bottom:1px solid var(--ds-border);}
    .st-row:last-child{border-bottom:none;}
    .st-row.compact{padding:9px 0;}
    .st-row-l{flex:0 0 200px;display:flex;flex-direction:column;gap:3px;padding-top:4px;}
    .st-row-r{flex:1;min-width:0;display:flex;flex-direction:column;gap:6px;}
    .st-input{background:var(--ds-surface-2);border:1px solid var(--ds-border-strong);color:var(--ds-text);padding:8px 12px;border-radius:6px;font-size:13px;width:100%;font-family:inherit;transition:border-color .15s,box-shadow .15s;outline:none;}
    .st-input:focus{border-color:rgba(29,158,117,.6);box-shadow:0 0 0 3px rgba(29,158,117,.1);}
    .st-input:disabled{opacity:.6;cursor:not-allowed;}
    .st-select{background:var(--ds-surface-2);border:1px solid var(--ds-border-strong);color:var(--ds-text);padding:8px 12px;border-radius:6px;font-size:13px;width:100%;font-family:inherit;outline:none;cursor:pointer;}
    .st-select:focus{border-color:rgba(29,158,117,.6);box-shadow:0 0 0 3px rgba(29,158,117,.1);}
    .st-textarea{background:var(--ds-surface-2);border:1px solid var(--ds-border-strong);color:var(--ds-text);padding:8px 12px;border-radius:6px;font-size:13px;width:100%;font-family:inherit;outline:none;resize:vertical;min-height:72px;line-height:1.55;}
    .st-textarea:focus{border-color:rgba(29,158,117,.6);box-shadow:0 0 0 3px rgba(29,158,117,.1);}
    .st-btn{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--ds-border-strong);background:var(--ds-surface);color:var(--ds-text);border-radius:6px;padding:7px 13px;font-size:12.5px;font-weight:500;cursor:pointer;transition:all .12s;font-family:inherit;white-space:nowrap;}
    .st-btn:hover{background:var(--ds-surface-2);}
    .st-btn.primary{background:var(--ds-green);border-color:var(--ds-green);color:#fff;}
    .st-btn.primary:hover{filter:brightness(1.1);}
    .st-btn.primary:disabled{opacity:.5;cursor:default;filter:none;}
    .st-btn.ghost{border-color:var(--ds-border);background:transparent;color:var(--ds-text-sec);}
    .st-btn.ghost:hover{color:var(--ds-text);background:var(--ds-surface-2);}
    .st-btn.danger{color:var(--ds-red);border-color:rgba(220,60,60,.3);background:transparent;}
    .st-btn.danger:hover{background:rgba(220,60,60,.08);border-color:var(--ds-red);}
    .st-btn.sm{padding:4px 9px;font-size:11.5px;}
    .st-toggle{position:relative;width:34px;height:18px;border-radius:999px;cursor:pointer;background:var(--ds-surface-2);border:1px solid var(--ds-border-strong);transition:background .18s,border-color .18s;flex:none;}
    .st-toggle::after{content:"";position:absolute;top:1px;left:1px;width:14px;height:14px;border-radius:50%;background:var(--ds-text-sec);transition:left .18s cubic-bezier(.4,.1,.2,1),background .18s;}
    .st-toggle.on{background:var(--ds-green);border-color:var(--ds-green);}
    .st-toggle.on::after{left:17px;background:#fff;}
    .st-chip{display:inline-flex;align-items:center;border:1px solid var(--ds-border-strong);background:var(--ds-surface-2);color:var(--ds-text-sec);border-radius:999px;padding:4px 10px;font-size:11.5px;font-weight:500;cursor:pointer;transition:all .12s;font-family:inherit;}
    .st-chip:hover{color:var(--ds-text);}
    .st-chip.on{background:rgba(29,158,117,.1);border-color:var(--ds-green);color:var(--ds-green);}
    .st-seg{display:inline-flex;padding:2px;background:var(--ds-surface-2);border:1px solid var(--ds-border);border-radius:6px;gap:2px;}
    .st-seg button{border:none;background:transparent;color:var(--ds-text-sec);font-size:12px;font-weight:500;padding:5px 11px;border-radius:4px;cursor:pointer;font-family:inherit;transition:background .12s,color .12s;}
    .st-seg button:hover{color:var(--ds-text);}
    .st-seg button.on{background:var(--ds-surface);color:var(--ds-text);box-shadow:0 1px 2px rgba(0,0,0,.15);}
    .st-subnav-link{display:flex;align-items:center;gap:10px;padding:7px 10px;border-radius:6px;color:var(--ds-text-sec);text-decoration:none;font-size:13px;font-weight:500;cursor:pointer;transition:background .12s,color .12s;position:relative;border:none;background:transparent;width:100%;text-align:left;}
    .st-subnav-link:hover{background:var(--ds-surface-2);color:var(--ds-text);}
    .st-subnav-link.on{background:var(--ds-surface-2);color:var(--ds-text);}
    .st-subnav-link.on::before{content:"";position:absolute;left:-4px;top:8px;bottom:8px;width:2px;background:var(--ds-green);border-radius:2px;}
    .st-subnav-link.on .st-nav-ic{color:var(--ds-green);}
    .st-badge{display:inline-flex;align-items:center;gap:4px;font-size:10.5px;font-weight:600;padding:2px 7px;border-radius:4px;letter-spacing:.04em;}
    .st-badge.pro{background:rgba(29,158,117,.1);color:var(--ds-green);border:1px solid rgba(29,158,117,.35);}
    .st-badge.live{background:rgba(29,158,117,.08);color:var(--ds-green);border:1px solid rgba(29,158,117,.25);}
    .st-badge.warn{background:rgba(210,153,34,.1);color:#d29922;border:1px solid rgba(210,153,34,.3);}
    .st-badge.muted{background:var(--ds-surface-2);color:var(--ds-text-sec);border:1px solid var(--ds-border-strong);}
    .st-conn-row{display:flex;align-items:center;gap:12px;padding:12px 16px;border:1px solid var(--ds-border);border-radius:8px;background:var(--ds-surface-2);transition:border-color .15s;}
    .st-conn-row:hover{border-color:var(--ds-border-strong);}
    .st-session{display:flex;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid var(--ds-border);}
    .st-session:last-child{border-bottom:none;}
    .st-danger{border:1px solid rgba(220,60,60,.3);border-radius:8px;padding:16px 18px;background:rgba(220,60,60,.04);margin-bottom:10px;}
    .st-danger:last-child{margin-bottom:0;}
    .st-swatch{width:26px;height:26px;border-radius:6px;border:2px solid transparent;cursor:pointer;flex:none;transition:transform .12s,box-shadow .12s;}
    .st-swatch:hover{transform:scale(1.1);}
    .st-swatch.on{box-shadow:0 0 0 2px var(--ds-green);}
    .st-save-bar{position:sticky;bottom:0;z-index:30;margin:0 -28px -48px;padding:11px 28px;border-top:1px solid var(--ds-border);background:rgba(10,10,10,.92);backdrop-filter:blur(10px);display:flex;align-items:center;justify-content:space-between;gap:12px;transition:transform .25s cubic-bezier(.2,.7,.2,1),opacity .2s;}
    .st-save-bar.hidden{transform:translateY(120%);opacity:0;pointer-events:none;}
    html.light .st-save-bar{background:rgba(245,245,245,.95);}
    .st-help{font-size:11.5px;color:var(--ds-text-sec);}
    .st-help.ok{color:var(--ds-green);}
    .st-help.bad{color:var(--ds-red);}
    .st-tbl{width:100%;border-collapse:collapse;}
    .st-tbl th,.st-tbl td{padding:10px 14px;text-align:left;border-bottom:1px solid var(--ds-border);font-size:12.5px;}
    .st-tbl th{font-size:10.5px;font-weight:600;color:var(--ds-text-sec);text-transform:uppercase;letter-spacing:.08em;background:var(--ds-surface-2);}
    .st-tbl tr:last-child td{border-bottom:none;}
    .st-tbl tr.st-tbl-row:hover td{background:var(--ds-surface-2);}
    .st-pub-card{background:var(--ds-surface-2);border:1px solid var(--ds-border-strong);border-radius:12px;padding:20px;position:relative;overflow:hidden;}
    .st-pub-card::after{content:"";position:absolute;right:-40px;top:-40px;width:150px;height:150px;border-radius:50%;background:radial-gradient(circle,rgba(29,158,117,.1),transparent 70%);pointer-events:none;}
    .st-avatar{display:flex;align-items:center;justify-content:center;border-radius:50%;background:linear-gradient(135deg,var(--ds-green) 0%,#0F6E56 100%);color:#fff;font-weight:700;letter-spacing:-.02em;flex:none;}
    @keyframes st-pulse{0%,100%{opacity:1;transform:scale(1);}50%{opacity:.35;transform:scale(.85);}}
    .st-live-dot{width:6px;height:6px;border-radius:50%;background:var(--ds-green);animation:st-pulse 1.6s ease-in-out infinite;flex:none;}
  `
  document.head.appendChild(s)
}

/* ── Icons ──────────────────────────────────────────────────────────────── */
const Ic = {
  User:     p => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" {...p}><circle cx="8" cy="5.5" r="2.5"/><path d="M3 13.5c.7-2.4 2.7-3.5 5-3.5s4.3 1.1 5 3.5"/></svg>,
  Shield:   p => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" {...p}><path d="M8 2l5 2v4.2c0 3-2 5-5 5.8-3-.8-5-2.8-5-5.8V4l5-2z"/></svg>,
  Card:     p => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" {...p}><rect x="2" y="4" width="12" height="9" rx="1.5"/><path d="M2 7.5h12"/></svg>,
  Sliders:  p => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" {...p}><path d="M3 4h10M3 8h10M3 12h10" strokeLinecap="round"/><circle cx="6" cy="4" r="1.5" fill="var(--ds-surface)"/><circle cx="11" cy="8" r="1.5" fill="var(--ds-surface)"/><circle cx="5" cy="12" r="1.5" fill="var(--ds-surface)"/></svg>,
  Risk:     p => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" {...p}><path d="M8 1.5l6.5 12H1.5L8 1.5z"/><path d="M8 6.5v3" strokeLinecap="round"/><circle cx="8" cy="11.5" r="0.5" fill="currentColor"/></svg>,
  Plug:     p => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" {...p}><path d="M6 2v3M10 2v3"/><path d="M4.5 5h7v4a3.5 3.5 0 0 1-7 0V5z"/><path d="M8 12.5V14.5"/></svg>,
  Brush:    p => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" {...p}><path d="M9 9l-5 5"/><path d="M12 2l2 2-6 6-2-2 6-6z"/><path d="M3 13l1 1"/></svg>,
  Bell:     p => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" {...p}><path d="M3.5 11.5h9V8a4.5 4.5 0 1 0-9 0v3.5z"/><path d="M7 13.5a1 1 0 0 0 2 0"/></svg>,
  Database: p => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" {...p}><ellipse cx="8" cy="3.5" rx="5" ry="1.8"/><path d="M3 3.5v9c0 1 2.2 1.8 5 1.8s5-.8 5-1.8v-9"/><path d="M3 8c0 1 2.2 1.8 5 1.8s5-.8 5-1.8"/></svg>,
  Check:    p => <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" {...p}><polyline points="3 8 7 12 13 4"/></svg>,
  Eye:      p => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" {...p}><path d="M1.5 8C3 5 5.3 3.5 8 3.5S13 5 14.5 8C13 11 10.7 12.5 8 12.5S3 11 1.5 8z"/><circle cx="8" cy="8" r="2"/></svg>,
  Download: p => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M8 2v9"/><polyline points="4.5 7.5 8 11 11.5 7.5"/><path d="M3 13h10"/></svg>,
  Upload:   p => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M8 11V2"/><polyline points="4.5 5.5 8 2 11.5 5.5"/><path d="M3 13h10"/></svg>,
  Trash:    p => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" {...p}><path d="M3 4.5h10"/><path d="M6 4.5V3a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1.5"/><path d="M4.5 4.5l.7 8a1 1 0 0 0 1 .9h3.6a1 1 0 0 0 1-.9l.7-8"/></svg>,
  Plus:     p => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" {...p}><path d="M8 3v10M3 8h10"/></svg>,
  Copy:     p => <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" {...p}><rect x="5" y="5" width="9" height="9" rx="1.5"/><path d="M3 11V3.5a1 1 0 0 1 1-1H11"/></svg>,
  Camera:   p => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" {...p}><rect x="2" y="4.5" width="12" height="9" rx="1.5"/><path d="M6 4.5l1-1.5h2l1 1.5"/><circle cx="8" cy="9" r="2.2"/></svg>,
  Arrow:    p => <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" {...p}><polyline points="4 2 7 5 4 8"/></svg>,
  Monitor:  p => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" {...p}><rect x="2" y="3" width="12" height="8" rx="1"/><path d="M5 13.5h6M8 11v2.5"/></svg>,
  Phone:    p => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" {...p}><rect x="4" y="1.5" width="8" height="13" rx="1.5"/><circle cx="8" cy="12.5" r="0.6" fill="currentColor"/></svg>,
}

/* ── Primitives ─────────────────────────────────────────────────────────── */
function Card({ eyebrow, title, sub, actions, children, foot, flush = false }) {
  return (
    <div className="st-card">
      {(eyebrow || title || sub || actions) && (
        <div className="st-card-h">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}>
            {eyebrow && (
              <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--ds-text-sec)', textTransform: 'uppercase', letterSpacing: '.12em', fontFamily: 'var(--ds-mono)' }}>
                {eyebrow}
              </div>
            )}
            {title && <div style={{ fontSize: 14.5, fontWeight: 600, letterSpacing: '-.01em' }}>{title}</div>}
            {sub && <div style={{ fontSize: 12.5, color: 'var(--ds-text-sec)', marginTop: 1, lineHeight: 1.5, maxWidth: 560 }}>{sub}</div>}
          </div>
          {actions && <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>{actions}</div>}
        </div>
      )}
      <div className={'st-card-body' + (flush ? ' flush' : '')}>{children}</div>
      {foot && <div className="st-card-foot">{foot}</div>}
    </div>
  )
}

function Row({ label, hint, children, compact }) {
  return (
    <div className={'st-row' + (compact ? ' compact' : '')}>
      <div className="st-row-l">
        <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--ds-text)', letterSpacing: '-.01em' }}>{label}</div>
        {hint && <div style={{ fontSize: 12, color: 'var(--ds-text-sec)', lineHeight: 1.5 }}>{hint}</div>}
      </div>
      <div className="st-row-r">{children}</div>
    </div>
  )
}

function Toggle({ on, onChange, label, hint }) {
  return (
    <label style={{ display: 'flex', alignItems: 'flex-start', gap: 12, cursor: 'pointer', padding: '6px 0' }}>
      <div className={'st-toggle' + (on ? ' on' : '')} onClick={() => onChange(!on)} role="switch" aria-checked={on} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {label && <span style={{ fontSize: 13, color: 'var(--ds-text)', fontWeight: 500 }}>{label}</span>}
        {hint && <span style={{ fontSize: 12, color: 'var(--ds-text-sec)', lineHeight: 1.5 }}>{hint}</span>}
      </div>
    </label>
  )
}

function Chip({ on, onClick, children }) {
  return <button type="button" className={'st-chip' + (on ? ' on' : '')} onClick={onClick}>{children}</button>
}

function Seg({ options, value, onChange }) {
  return (
    <div className="st-seg">
      {options.map(o => (
        <button key={o} className={value === o ? 'on' : ''} onClick={() => onChange(o)}>{o}</button>
      ))}
    </div>
  )
}

function Badge({ variant = 'muted', children }) {
  return <span className={`st-badge ${variant}`}>{children}</span>
}

function SectionHeader({ section }) {
  const meta = {
    profile:       { eyebrow: 'Account', title: 'Your profile',          sub: 'Your trader card, personal details, and what others see about you.' },
    security:      { eyebrow: 'Account', title: 'Account & security',    sub: 'Sign-in details, password, and active sessions.' },
    billing:       { eyebrow: 'Account', title: 'Plan & billing',        sub: 'Your subscription, payment method and past invoices.' },
    trading:       { eyebrow: 'Trading', title: 'Trading preferences',   sub: 'Defaults used in Log Trade, currency, fees, and your setup vocabulary.' },
    risk:          { eyebrow: 'Trading', title: 'Risk rules',            sub: 'Hard limits, position sizing, and rules that keep you honest.' },
    connections:   { eyebrow: 'Trading', title: 'Connections & API',     sub: 'Brokers, integrations, and personal API access tokens.' },
    appearance:    { eyebrow: 'App',     title: 'Appearance',            sub: 'Theme, accent color, density, and chart style.' },
    notifications: { eyebrow: 'App',     title: 'Notifications',         sub: 'Channels, per-type controls, and quiet hours.' },
    data:          { eyebrow: 'App',     title: 'Data & export',         sub: 'Export your trades, import a tradebook, and the danger zone.' },
  }
  const h = meta[section]; if (!h) return null
  return (
    <div className="gn-reveal" style={{ marginBottom: 22 }}>
      <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--ds-green)', textTransform: 'uppercase', letterSpacing: '.14em', fontFamily: 'var(--ds-mono)', marginBottom: 5 }}>{h.eyebrow}</div>
      <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700, letterSpacing: '-.3px' }}>{h.title}</h2>
      <div style={{ fontSize: 13, color: 'var(--ds-text-sec)', marginTop: 5, maxWidth: 600, lineHeight: 1.55 }}>{h.sub}</div>
    </div>
  )
}

/* ── Sub-nav ─────────────────────────────────────────────────────────────── */
const SUBNAV = [
  { group: 'Account', items: [
    { id: 'profile',       label: 'Profile',             icon: Ic.User },
    { id: 'security',      label: 'Account & Security',  icon: Ic.Shield },
    { id: 'billing',       label: 'Plan & Billing',      icon: Ic.Card },
  ]},
  { group: 'Trading', items: [
    { id: 'trading',       label: 'Trading Preferences', icon: Ic.Sliders },
    { id: 'risk',          label: 'Risk Rules',          icon: Ic.Risk },
    { id: 'connections',   label: 'Connections & API',   icon: Ic.Plug },
  ]},
  { group: 'App', items: [
    { id: 'appearance',    label: 'Appearance',          icon: Ic.Brush },
    { id: 'notifications', label: 'Notifications',       icon: Ic.Bell },
    { id: 'data',          label: 'Data & Export',       icon: Ic.Database },
  ]},
]

function SubNav({ active, onChange }) {
  return (
    <div style={{ position: 'sticky', top: 16, alignSelf: 'start', display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="st-card" style={{ overflow: 'visible' }}>
        <div style={{ padding: '4px 4px' }}>
          {SUBNAV.map((g, gi) => (
            <div key={g.group}>
              <div style={{ fontSize: 9.5, fontWeight: 600, color: 'var(--ds-text-sec)', textTransform: 'uppercase', letterSpacing: '.14em', padding: gi === 0 ? '10px 10px 5px' : '14px 10px 5px', opacity: .7 }}>{g.group}</div>
              {g.items.map(it => (
                <button key={it.id} className={'st-subnav-link' + (active === it.id ? ' on' : '')} onClick={() => onChange(it.id)}>
                  <span className="st-nav-ic" style={{ display: 'flex', color: 'inherit' }}><it.icon /></span>
                  <span style={{ flex: 1 }}>{it.label}</span>
                  {active === it.id && <Ic.Arrow />}
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="st-card" style={{ padding: 16 }}>
        <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--ds-green)', textTransform: 'uppercase', letterSpacing: '.1em', fontFamily: 'var(--ds-mono)', marginBottom: 6 }}>Need help?</div>
        <div style={{ fontSize: 12.5, color: 'var(--ds-text-sec)', lineHeight: 1.5, marginBottom: 10 }}>
          Trouble with your account or broker connection? Drop us a line.
        </div>
        <button className="st-btn ghost" style={{ width: '100%', justifyContent: 'center', fontSize: 12 }}>Contact support</button>
      </div>
    </div>
  )
}

/* ── Toast ──────────────────────────────────────────────────────────────── */
function Toast({ msg, type = 'success', onDone }) {
  useEffect(() => { const t = setTimeout(onDone, 2800); return () => clearTimeout(t) }, [msg])
  return (
    <div style={{
      position: 'fixed', bottom: 28, right: 28, zIndex: 1200,
      padding: '12px 20px', borderRadius: 10,
      background: type === 'success' ? 'rgba(29,158,117,.15)' : 'rgba(220,60,60,.15)',
      border: `1px solid ${type === 'success' ? 'rgba(29,158,117,.4)' : 'rgba(220,60,60,.4)'}`,
      color: type === 'success' ? 'var(--ds-green)' : 'var(--ds-red)',
      fontSize: 13, fontWeight: 600,
      boxShadow: '0 8px 32px rgba(0,0,0,.3)', backdropFilter: 'blur(12px)',
    }}>{msg}</div>
  )
}

/* ══════════════════════════ SECTION: PROFILE ══════════════════════════ */
function ProfileSection({ profile, setProfile, onSave, saving, dirty }) {
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const initials = ((profile.firstName?.[0] || '') + (profile.lastName?.[0] || '')).toUpperCase() || (user.username?.[0] || 'U').toUpperCase()

  const upd = (k, v) => setProfile(p => ({ ...p, [k]: v }))
  const toggleMkt = m => {
    const has = profile.markets.includes(m)
    upd('markets', has ? profile.markets.filter(x => x !== m) : [...profile.markets, m])
  }

  return (
    <div>
      {/* Trader card preview */}
      <Card eyebrow="01 / Public profile" title="Trader card"
        sub="What other GraphNova members see on your public profile page."
        actions={<button className="st-btn ghost" style={{ fontSize: 12 }}>View public page</button>}>
        <div className="st-pub-card">
          <div style={{ display: 'flex', gap: 18, alignItems: 'flex-start', position: 'relative', zIndex: 1 }}>
            <div style={{ position: 'relative' }}>
              <div className="st-avatar" style={{ width: 72, height: 72, fontSize: 26 }}>{initials}</div>
              <button title="Change photo" style={{
                position: 'absolute', bottom: -2, right: -2,
                width: 26, height: 26, borderRadius: '50%',
                background: 'var(--ds-surface)', border: '1px solid var(--ds-border-strong)',
                color: 'var(--ds-text)', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}><Ic.Camera /></button>
            </div>
            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 7 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 9, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 18, fontWeight: 700, letterSpacing: '-.02em' }}>
                  {profile.firstName} {profile.lastName}
                </span>
                <Badge variant="pro">Pro</Badge>
                <Badge variant="live"><span className="st-live-dot" style={{ width: 5, height: 5 }} /> Live</Badge>
              </div>
              <div style={{ fontSize: 12, color: 'var(--ds-text-sec)', fontFamily: 'var(--ds-mono)', letterSpacing: '.03em' }}>
                @{user.username || 'username'} · {profile.location} · trading since {profile.tradingSince}
              </div>
              <div style={{ fontSize: 13, color: 'var(--ds-text-sec)', lineHeight: 1.55, maxWidth: 580 }}>{profile.bio}</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 2 }}>
                {profile.markets.map(m => <Badge key={m}>{m}</Badge>)}
                <Badge>{profile.style} trader</Badge>
              </div>
            </div>
          </div>
          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14,
            marginTop: 18, paddingTop: 16, borderTop: '1px solid var(--ds-border)',
            position: 'relative', zIndex: 1,
          }}>
            <TraderStatRow />
          </div>
        </div>
      </Card>

      {/* Personal info */}
      <Card eyebrow="02 / Personal info" title="The basics" sub="Used for your account and the trader card above.">
        <Row label="Email" hint="Email cannot be changed.">
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input className="st-input" value={user.email || ''} disabled />
            <Badge variant="live"><Ic.Check /> Verified</Badge>
          </div>
        </Row>
        <Row label="Full name" hint="Displayed on your public trader card.">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <input className="st-input" value={profile.firstName} onChange={e => upd('firstName', e.target.value)} placeholder="First" />
            <input className="st-input" value={profile.lastName} onChange={e => upd('lastName', e.target.value)} placeholder="Last" />
          </div>
        </Row>
        <Row label="Bio" hint="Short pitch — markets, style, what you're working on. (240 chars)">
          <textarea className="st-textarea" value={profile.bio} onChange={e => upd('bio', e.target.value.slice(0, 240))} />
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span className="st-help">Markdown not supported.</span>
            <span className="st-help" style={{ fontFamily: 'var(--ds-mono)' }}>{profile.bio.length} / 240</span>
          </div>
        </Row>
        <Row label="Location" hint="City and country code.">
          <input className="st-input" value={profile.location} onChange={e => upd('location', e.target.value)} />
        </Row>
        <Row label="Timezone" compact>
          <select className="st-select" value={profile.timezone} onChange={e => upd('timezone', e.target.value)}>
            <option>Asia/Kolkata (GMT+5:30)</option>
            <option>Asia/Singapore (GMT+8:00)</option>
            <option>Asia/Dubai (GMT+4:00)</option>
            <option>Europe/London (GMT+0:00)</option>
            <option>America/New_York (GMT−5:00)</option>
          </select>
        </Row>
      </Card>

      {/* Trading identity */}
      <Card eyebrow="03 / Trader identity" title="How you trade" sub="Shapes analytics, morning brief, and your public card.">
        <Row label="Markets traded" hint="Pick any that apply.">
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {['Equity', 'Options', 'Futures', 'Crypto', 'Forex', 'Commodities'].map(m => (
              <Chip key={m} on={profile.markets.includes(m)} onClick={() => toggleMkt(m)}>{m}</Chip>
            ))}
          </div>
        </Row>
        <Row label="Trading style" hint="Your primary holding window.">
          <Seg options={['Scalp', 'Day', 'Swing', 'Position']} value={profile.style} onChange={v => upd('style', v)} />
        </Row>
        <Row label="Experience" compact>
          <Seg options={['<1y', '1y', '2y', '3-5y', '5y+']} value={profile.experience} onChange={v => upd('experience', v)} />
        </Row>
        <Row label="Trading since" hint="Goes on your trader card." compact>
          <input className="st-input" value={profile.tradingSince} onChange={e => upd('tradingSince', e.target.value)} style={{ maxWidth: 240 }} />
        </Row>
      </Card>

      {/* Privacy */}
      <Card eyebrow="04 / Privacy" title="What others see">
        <Toggle on={profile.publicProfile} onChange={v => upd('publicProfile', v)}
          label="Public trader profile"
          hint="Let other members find you at graphnova.app/@username." />
        <Toggle on={profile.showPnl} onChange={v => upd('showPnl', v)}
          label="Show P&L numbers"
          hint="Display absolute ₹ figures on your public card. Win rate stays visible either way." />
        <Toggle on={true} onChange={() => {}}
          label="Show top setups" hint="Reveal your best-performing setups on the public profile." />
        <Toggle on={false} onChange={() => {}}
          label="Allow follow requests" hint="Let other traders subscribe to your weekly reports." />
      </Card>
    </div>
  )
}

/* ══════════════════════════ SECTION: SECURITY ══════════════════════════ */
function SecuritySection({ isGoogle, username, email, curPwd, setCurPwd, newPwd, setNewPwd, confirmPwd, setConfirmPwd, pwdSaving, pwdErr, changePassword }) {
  const [showPwd, setShowPwd] = useState(false)
  return (
    <div>
      <Card eyebrow="01 / Sign-in" title="Email and password">
        <Row label="Email" hint="Security and notification mail is sent here.">
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input className="st-input" value={email} disabled />
            <Badge variant="live"><Ic.Check /> Verified</Badge>
          </div>
        </Row>
        {!isGoogle ? (
          <>
            <Row label="Current password" hint="Enter your existing password to make changes.">
              <div style={{ position: 'relative' }}>
                <input className="st-input" type={showPwd ? 'text' : 'password'} value={curPwd}
                  onChange={e => setCurPwd(e.target.value)} placeholder="••••••••" style={{ paddingRight: 36 }} />
                <button onClick={() => setShowPwd(!showPwd)} style={{
                  position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)',
                  background: 'transparent', border: 'none', color: 'var(--ds-text-sec)', cursor: 'pointer',
                }}><Ic.Eye /></button>
              </div>
            </Row>
            <Row label="New password" hint="At least 8 characters.">
              <input className="st-input" type="password" value={newPwd} onChange={e => setNewPwd(e.target.value)} placeholder="min. 8 characters" />
            </Row>
            <Row label="Confirm new">
              <div style={{ display: 'flex', gap: 8 }}>
                <input className="st-input" type="password" value={confirmPwd} onChange={e => setConfirmPwd(e.target.value)} placeholder="repeat new password" />
                <button className="st-btn primary" onClick={changePassword} disabled={!curPwd || !newPwd || !confirmPwd || pwdSaving}>
                  {pwdSaving ? 'Saving…' : 'Update'}
                </button>
              </div>
              {pwdErr && <span className="st-help bad">{pwdErr}</span>}
            </Row>
          </>
        ) : (
          <Row label="Password">
            <div className="st-help" style={{ paddingTop: 6 }}>You signed in with Google. Password login is not enabled.</div>
          </Row>
        )}
      </Card>

      <Card eyebrow="02 / Two-factor auth" title="2FA"
        sub="Required for password changes and broker re-links."
        actions={<Badge variant="live"><Ic.Check /> Enabled</Badge>}>
        <Row label="Authenticator app" hint="Time-based codes from Google Authenticator or 1Password.">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <Badge variant="live">Active</Badge>
            <span className="st-help">Set up 12 March 2026</span>
            <div style={{ flex: 1 }} />
            <button className="st-btn ghost sm">Regenerate</button>
          </div>
        </Row>
        <Row label="Recovery codes" hint="Eight one-time codes. Keep them somewhere safe." compact>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="st-btn"><Ic.Download /> Download codes</button>
            <button className="st-btn ghost">Generate new set</button>
          </div>
        </Row>
      </Card>

      <Card eyebrow="03 / Sessions" title="Where you're signed in"
        sub="Sign out anywhere you don't recognize."
        actions={<button className="st-btn ghost sm">Sign out all other</button>}
        flush>
        <div style={{ padding: '0 22px' }}>
          {[
            { dev: 'MacBook Pro · Chrome', loc: 'Mumbai, IN', time: 'Now', current: true, icon: 'monitor' },
            { dev: 'iPhone · GraphNova iOS', loc: 'Mumbai, IN', time: '2h ago', icon: 'phone' },
            { dev: 'iPad · Safari', loc: 'Goa, IN', time: 'Yesterday', icon: 'phone' },
            { dev: 'Windows · Firefox', loc: 'Bengaluru, IN', time: '11 May', icon: 'monitor' },
          ].map((s, i) => (
            <div key={i} className="st-session">
              <div style={{ width: 34, height: 34, borderRadius: 7, background: 'var(--ds-surface-2)', border: '1px solid var(--ds-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--ds-text-sec)' }}>
                {s.icon === 'phone' ? <Ic.Phone /> : <Ic.Monitor />}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', gap: 7, alignItems: 'center' }}>
                  <span style={{ fontSize: 13, fontWeight: 500 }}>{s.dev}</span>
                  {s.current && <Badge variant="live">This device</Badge>}
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--ds-text-sec)', marginTop: 2, fontFamily: 'var(--ds-mono)' }}>
                  {s.loc} · {s.time}
                </div>
              </div>
              {!s.current && <button className="st-btn ghost sm">Sign out</button>}
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}

/* ══════════════════════════ SECTION: BILLING ══════════════════════════ */
function BillingSection({ user }) {
  return (
    <div>
      <Card eyebrow="01 / Plan" title="GraphNova Pro" sub="Billed monthly. Cancel any time before the next renewal."
        actions={<Badge variant="pro">Active</Badge>}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 1, background: 'var(--ds-border)', borderRadius: 8, overflow: 'hidden', border: '1px solid var(--ds-border)', marginBottom: 14 }}>
          {[['Plan', 'Pro'], ['Price', '₹999 / mo'], ['Next charge', '12 Aug 2026'], ['Trades synced', '1,284 / ∞']].map(([l, v]) => (
            <div key={l} style={{ background: 'var(--ds-surface)', padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontSize: 10, color: 'var(--ds-text-sec)', textTransform: 'uppercase', letterSpacing: '.08em', fontFamily: 'var(--ds-mono)' }}>{l}</span>
              <span style={{ fontSize: 15, fontWeight: 700, letterSpacing: '-.01em' }}>{v}</span>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="st-btn">Change plan</button>
          <div style={{ flex: 1 }} />
          <button className="st-btn danger">Cancel subscription</button>
        </div>
      </Card>

      <Card eyebrow="02 / Payment method" title="Card on file">
        <div className="st-conn-row">
          <div style={{ width: 36, height: 36, borderRadius: 8, background: 'var(--ds-surface)', border: '1px solid var(--ds-border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="22" height="14" viewBox="0 0 32 20"><circle cx="12" cy="10" r="7" fill="#EB001B" opacity=".85"/><circle cx="20" cy="10" r="7" fill="#F79E1B" opacity=".85"/></svg>
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 13, fontWeight: 500, fontFamily: 'var(--ds-mono)', letterSpacing: '.04em' }}>•••• •••• •••• 4831</div>
            <div style={{ fontSize: 11.5, color: 'var(--ds-text-sec)', marginTop: 2 }}>Mastercard · expires 09/27</div>
          </div>
          <Badge variant="live"><Ic.Check /> Default</Badge>
          <button className="st-btn ghost sm">Edit</button>
        </div>
        <button className="st-btn" style={{ marginTop: 12 }}><Ic.Plus /> Add payment method</button>
      </Card>

      <Card eyebrow="03 / Invoices" title="Past charges"
        actions={<button className="st-btn ghost sm"><Ic.Download /> Download all</button>}
        flush>
        <table className="st-tbl">
          <thead>
            <tr><th>Date</th><th>Description</th><th>Amount</th><th style={{ textAlign: 'right' }}></th></tr>
          </thead>
          <tbody>
            {[
              ['12 Jul 2026', 'GraphNova Pro · monthly', '₹999.00'],
              ['12 Jun 2026', 'GraphNova Pro · monthly', '₹999.00'],
              ['12 May 2026', 'GraphNova Pro · monthly', '₹999.00'],
              ['12 Apr 2026', 'GraphNova Pro · monthly', '₹999.00'],
              ['12 Mar 2026', 'GraphNova Pro · monthly', '₹999.00'],
            ].map((r, i) => (
              <tr key={i} className="st-tbl-row">
                <td style={{ color: 'var(--ds-text-sec)', fontFamily: 'var(--ds-mono)', fontSize: 12 }}>{r[0]}</td>
                <td>{r[1]}</td>
                <td style={{ fontFamily: 'var(--ds-mono)' }}>{r[2]}</td>
                <td style={{ textAlign: 'right' }}><button className="st-btn ghost sm"><Ic.Download /> PDF</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  )
}

/* ══════════════════════════ SECTION: TRADING PREFS ══════════════════════════ */
function TradingPrefsSection({ capital, setCapital, saveCapital, capitalSaving }) {
  const SETUPS = ['EMA + S/R', 'Breakout', 'Pullback', 'Trendline', 'Opening drive', 'Range reversal', 'News', 'Gap fade']
  const COUNTS = [4, 6, 5, 4, 3, 2, 2, 1]
  return (
    <div>
      <Card eyebrow="01 / Trading defaults" title="What appears when you log a new trade">
        <Row label="Default broker" hint="Pre-selected on the Log Trade screen.">
          <select className="st-select">
            <option>Zerodha</option><option>Upstox</option><option>Interactive Brokers</option><option>Binance</option><option>Other</option>
          </select>
        </Row>
        <Row label="Base currency" hint="All P&L and export figures roll up to this.">
          <Seg options={['₹ INR', '$ USD', '€ EUR', '£ GBP']} value="₹ INR" onChange={() => {}} />
        </Row>
        <Row label="Starting capital" hint="Used to calculate returns on the equity curve.">
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: 1, maxWidth: 280 }}>
              <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 13, color: 'var(--ds-text-sec)' }}>₹</span>
              <input type="number" className="st-input" value={capital} onChange={e => setCapital(e.target.value)} placeholder="0" style={{ paddingLeft: 24 }} />
            </div>
            <button className="st-btn primary" onClick={saveCapital} disabled={capitalSaving}>{capitalSaving ? 'Saving…' : 'Save'}</button>
          </div>
        </Row>
        <Row label="Round-trip fees" hint="Subtracted from gross P&L on every trade.">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, maxWidth: 300 }}>
            <div style={{ position: 'relative' }}>
              <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', fontSize: 11, color: 'var(--ds-text-sec)', fontFamily: 'var(--ds-mono)' }}>EQ %</span>
              <input className="st-input" defaultValue="0.05" style={{ paddingLeft: 44 }} />
            </div>
            <div style={{ position: 'relative' }}>
              <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', fontSize: 11, color: 'var(--ds-text-sec)', fontFamily: 'var(--ds-mono)' }}>FO ₹</span>
              <input className="st-input" defaultValue="40" style={{ paddingLeft: 40 }} />
            </div>
          </div>
          <span className="st-help">Equity as a percentage; F&O as flat per-leg fee.</span>
        </Row>
      </Card>

      <Card eyebrow="02 / Display" title="How numbers look across the app">
        <Row label="Number format">
          <Seg options={['12,34,567 (Indian)', '1,234,567 (Western)', '12.34L (Compact)']} value="12,34,567 (Indian)" onChange={() => {}} />
        </Row>
        <Row label="Date format" compact>
          <Seg options={['13 May 2026', '13/05/2026', '2026-05-13']} value="13 May 2026" onChange={() => {}} />
        </Row>
        <Row label="First day of week" compact>
          <Seg options={['Sun', 'Mon']} value="Mon" onChange={() => {}} />
        </Row>
        <Row label="Show pre-market" hint="Include 09:00–09:15 in hourly P&L charts." compact>
          <Toggle on={false} onChange={() => {}} />
        </Row>
      </Card>

      <Card eyebrow="03 / Setups & tags" title="Your tagging vocabulary"
        sub="Every trade can be tagged with one setup. Reorder by dragging.">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {SETUPS.map((s, i) => (
            <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '9px 14px', border: '1px solid var(--ds-border)', borderRadius: 6, background: 'var(--ds-surface-2)' }}>
              <span style={{ color: 'var(--ds-text-sec)', cursor: 'grab', fontFamily: 'var(--ds-mono)', fontSize: 11, letterSpacing: '.1em' }}>⋮⋮</span>
              <span style={{ flex: 1, fontSize: 13, fontWeight: 500 }}>{s}</span>
              <span style={{ fontSize: 11, color: 'var(--ds-text-sec)', fontFamily: 'var(--ds-mono)' }}>{COUNTS[i]} trades</span>
              <button className="st-btn ghost sm">Edit</button>
            </div>
          ))}
        </div>
        <button className="st-btn" style={{ marginTop: 12 }}><Ic.Plus /> Add setup</button>
      </Card>
    </div>
  )
}

/* ══════════════════════════ SECTION: RISK ══════════════════════════ */
function RiskSection() {
  const [riskPct, setRiskPct] = useState(1.0)
  return (
    <div>
      <Card eyebrow="01 / Hard limits" title="Trading guardrails"
        sub="When you hit a limit, GraphNova flags it and pauses the Log Trade button until you acknowledge it.">
        <Row label="Max daily loss" hint="If your day P&L drops below this, trading is locked.">
          <div style={{ position: 'relative', maxWidth: 240 }}>
            <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 13, color: 'var(--ds-text-sec)' }}>₹</span>
            <input className="st-input" defaultValue="5,000" style={{ paddingLeft: 24 }} />
          </div>
        </Row>
        <Row label="Max position size" hint="Per-trade exposure cap in your base currency.">
          <div style={{ position: 'relative', maxWidth: 240 }}>
            <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 13, color: 'var(--ds-text-sec)' }}>₹</span>
            <input className="st-input" defaultValue="1,00,000" style={{ paddingLeft: 24 }} />
          </div>
        </Row>
        <Row label="Max trades per day" hint="Past this count, Log Trade shows a warning before opening." compact>
          <input className="st-input" defaultValue="6" style={{ maxWidth: 100 }} />
        </Row>
        <Row label="Lockout enforcement" compact>
          <Seg options={['Soft (warn me)', 'Hard (block log)', 'Off']} value="Soft (warn me)" onChange={() => {}} />
        </Row>
      </Card>

      <Card eyebrow="02 / Sizing" title="Risk per trade"
        sub="Used by the position-size calculator on Log Trade. Expressed as % of account equity.">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <input type="range" min="0.25" max="3" step="0.25" value={riskPct}
              onChange={e => setRiskPct(parseFloat(e.target.value))}
              style={{ flex: 1, accentColor: 'var(--ds-green)' }} />
            <span style={{ fontSize: 20, fontWeight: 700, minWidth: 60, textAlign: 'right', fontFamily: 'var(--ds-mono)', color: 'var(--ds-text)' }}>
              {riskPct.toFixed(2)}%
            </span>
          </div>
          <div style={{
            fontSize: 12, color: 'var(--ds-text-sec)', fontFamily: 'var(--ds-mono)',
            padding: '10px 14px', border: '1px solid var(--ds-border)', borderRadius: 6,
            background: 'var(--ds-surface-2)', display: 'flex', justifyContent: 'space-between',
          }}>
            <span>On an account of ₹10,00,000 you risk</span>
            <span style={{ color: 'var(--ds-green)', fontWeight: 600 }}>
              ₹{(10000 * riskPct).toLocaleString('en-IN')} per trade
            </span>
          </div>
        </div>
      </Card>

      <Card eyebrow="03 / Behavioral rules" title="Self-imposed rules"
        sub="Checked against your journal and surfaced in your Debrief.">
        {[
          { t: 'No revenge trades', h: 'After a losing trade, force a 15-minute cooldown.', on: true },
          { t: 'No trading 12:00–13:00', h: 'Lunch-hour drift costs you — this time is off-limits.', on: true },
          { t: 'Stop must be on chart', h: 'Block log-trade if the Stop field is empty.', on: true },
          { t: 'Cap losing days per week', h: 'After 2 red days in a week, switch to paper trading.', on: false },
          { t: 'Tag every loss', h: 'Force a journal entry on any trade < 0R.', on: true },
        ].map((r, i) => (
          <Toggle key={i} on={r.on} onChange={() => {}} label={r.t} hint={r.h} />
        ))}
      </Card>
    </div>
  )
}

/* ══════════════════════════ SECTION: CONNECTIONS ══════════════════════════ */
function ConnectionsSection() {
  const [copied, setCopied] = useState('')
  const copy = (text, key) => {
    navigator.clipboard?.writeText(text)
    setCopied(key)
    setTimeout(() => setCopied(''), 1800)
  }

  const brokers = [
    { id: 'zerodha', name: 'Zerodha Kite',        logo: 'Z', color: '#387ED1', status: 'connected', detail: 'Auto-syncing trades hourly · last sync 2 min ago',     account: 'ZX3819' },
    { id: 'upstox',  name: 'Upstox Pro',           logo: 'U', color: '#7E22CE', status: 'connected', detail: 'Auto-syncing trades hourly · last sync 14 min ago',    account: 'UP-93481' },
    { id: 'binance', name: 'Binance',              logo: 'B', color: '#F0B90B', status: 'needs_reauth', detail: 'Token expired on 12 May. Re-connect to resume sync.', account: 'binance@nova.in' },
    { id: 'ibkr',    name: 'Interactive Brokers',  logo: 'IB', color: '#E11D48', status: 'disconnected', detail: 'Connect to import trades from your TWS account.' },
  ]
  const tools = [
    { id: 'tv',   name: 'TradingView alerts', logo: 'TV', color: '#2962FF', status: 'disconnected', detail: 'Push alerts to GraphNova as journal entries via webhook.' },
    { id: 'gcal', name: 'Google Calendar',    logo: 'G',  color: '#34A853', status: 'connected',    detail: 'Earnings & macro events on your trade calendar.', account: 'user@gmail.com' },
  ]

  const ConnRow = ({ c }) => (
    <div className="st-conn-row">
      <div style={{ width: 36, height: 36, borderRadius: 8, background: c.color + '22', color: c.color, border: `1px solid ${c.color}55`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--ds-mono)', fontWeight: 700, fontSize: 13, flexShrink: 0 }}>{c.logo}</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 13.5, fontWeight: 500 }}>{c.name}</span>
          {c.status === 'connected' && <Badge variant="live"><Ic.Check /> Connected</Badge>}
          {c.status === 'needs_reauth' && <Badge variant="warn">Re-auth needed</Badge>}
          {c.status === 'disconnected' && <Badge>Not connected</Badge>}
        </div>
        <div style={{ fontSize: 12, color: 'var(--ds-text-sec)', marginTop: 3 }}>{c.detail}</div>
        {c.account && <div style={{ fontSize: 11, color: 'var(--ds-text-sec)', marginTop: 2, fontFamily: 'var(--ds-mono)' }}>{c.account}</div>}
      </div>
      {c.status === 'connected' && <><button className="st-btn ghost sm">Sync now</button><button className="st-btn ghost sm">Disconnect</button></>}
      {c.status === 'needs_reauth' && <button className="st-btn primary sm">Re-connect</button>}
      {c.status === 'disconnected' && <button className="st-btn sm">Connect</button>}
    </div>
  )

  return (
    <div>
      <Card eyebrow="01 / Brokers" title="Where your trades live"
        sub="Connect a broker to auto-import fills, positions and fees. We never store credentials — OAuth or read-only API tokens only.">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {brokers.map(c => <ConnRow key={c.id} c={c} />)}
        </div>
      </Card>

      <Card eyebrow="02 / Tools & calendars" title="Adjacent integrations">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {tools.map(c => <ConnRow key={c.id} c={c} />)}
        </div>
      </Card>

      <Card eyebrow="03 / API" title="Personal API access"
        sub="Pull your trades and P&L from your own scripts. Tokens scoped to read-only.">
        <Row label="Personal token" hint="Treat this like a password. Rotate any time.">
          <div style={{ position: 'relative' }}>
            <input className="st-input" type="password" value="gn_pat_••••••••••••a83f" readOnly style={{ paddingRight: 36, fontFamily: 'var(--ds-mono)' }} />
            <button onClick={() => copy('gn_pat_example', 'token')} style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'transparent', border: 'none', color: 'var(--ds-text-sec)', cursor: 'pointer' }}>
              {copied === 'token' ? <Ic.Check /> : <Ic.Copy />}
            </button>
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 2 }}>
            <button className="st-btn ghost sm"><Ic.Eye /> Reveal</button>
            <button className="st-btn ghost sm">Rotate</button>
          </div>
          <span className="st-help" style={{ fontFamily: 'var(--ds-mono)' }}>Created 18 Mar 2026 · Last used 2 hours ago.</span>
        </Row>
        <Row label="Webhook URL" hint="POST trades here from Pine, TradingView, or a custom bot." compact>
          <div style={{ position: 'relative' }}>
            <input className="st-input" value="https://api.graphnova.app/v1/in/whk_28d1f" readOnly style={{ paddingRight: 36, fontFamily: 'var(--ds-mono)', fontSize: 12 }} />
            <button onClick={() => copy('https://api.graphnova.app/v1/in/whk_28d1f', 'webhook')} style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'transparent', border: 'none', color: 'var(--ds-text-sec)', cursor: 'pointer' }}>
              {copied === 'webhook' ? <Ic.Check /> : <Ic.Copy />}
            </button>
          </div>
        </Row>
      </Card>
    </div>
  )
}

/* ══════════════════════════ SECTION: APPEARANCE ══════════════════════════ */
function AppearanceSection() {
  const ACCENTS = [
    { id: 'green',  hex: '#1D9E75', label: 'Nova green' },
    { id: 'teal',   hex: '#1E9EAE', label: 'Teal' },
    { id: 'blue',   hex: '#3A7BD5', label: 'Trader blue' },
    { id: 'violet', hex: '#7B61FF', label: 'Violet' },
    { id: 'amber',  hex: '#D29922', label: 'Amber' },
  ]
  const [accent, setAccent] = useState('green')
  const [density, setDensity] = useState('Comfortable')
  const [chartStyle, setChartStyle] = useState('Hollow')

  // Read current theme
  const isDark = !document.documentElement.classList.contains('light')
  const [theme, setTheme] = useState(isDark ? 'dark' : 'light')

  const applyTheme = t => {
    setTheme(t === 'system' ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : t)
    document.documentElement.classList.toggle('light', t === 'light' || (t === 'system' && !window.matchMedia('(prefers-color-scheme: dark)').matches))
  }

  return (
    <div>
      <Card eyebrow="01 / Theme" title="Light or dark"
        sub="Theme syncs across your devices. The default follows your OS at sign-in.">
        <Row label="Mode">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, maxWidth: 500 }}>
            {[
              { id: 'dark', title: 'Dark', desc: 'For long sessions' },
              { id: 'light', title: 'Light', desc: 'For bright rooms' },
              { id: 'system', title: 'System', desc: 'Follow OS' },
            ].map(opt => (
              <button key={opt.id} onClick={() => applyTheme(opt.id)} style={{
                border: `1px solid ${theme === opt.id ? 'var(--ds-green)' : 'var(--ds-border)'}`,
                background: 'var(--ds-surface-2)', borderRadius: 8, padding: 12,
                cursor: 'pointer', textAlign: 'left', color: 'var(--ds-text)',
                boxShadow: theme === opt.id ? '0 0 0 3px rgba(29,158,117,.12)' : 'none',
                transition: 'all .15s',
              }}>
                <div style={{
                  height: 50, borderRadius: 4, marginBottom: 8,
                  background: opt.id === 'light' ? '#f5f5f5' : opt.id === 'dark' ? '#0a0a0a' : 'linear-gradient(90deg, #0a0a0a 0%, #0a0a0a 50%, #f5f5f5 50%, #f5f5f5 100%)',
                  border: '1px solid var(--ds-border)', display: 'flex', padding: 5, gap: 4,
                }}>
                  <div style={{ width: 12, background: opt.id === 'light' ? '#fff' : '#161616', borderRadius: 2 }} />
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4, paddingTop: 4 }}>
                    <div style={{ width: '60%', height: 4, background: opt.id === 'light' ? '#111' : '#f0f0f0', borderRadius: 2 }} />
                    <div style={{ width: '40%', height: 3, background: '#1D9E75', borderRadius: 2 }} />
                  </div>
                </div>
                <div style={{ fontSize: 13, fontWeight: 500 }}>{opt.title}</div>
                <div style={{ fontSize: 11.5, color: 'var(--ds-text-sec)', marginTop: 2 }}>{opt.desc}</div>
              </button>
            ))}
          </div>
        </Row>

        <Row label="Accent color" hint="Used for charts, nav rail, and your trader card highlight.">
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            {ACCENTS.map(a => (
              <button key={a.id} title={a.label}
                className={'st-swatch' + (accent === a.id ? ' on' : '')}
                onClick={() => setAccent(a.id)}
                style={{ background: a.hex }} />
            ))}
            <span className="st-help" style={{ marginLeft: 4, fontFamily: 'var(--ds-mono)' }}>
              {ACCENTS.find(a => a.id === accent)?.label} · {ACCENTS.find(a => a.id === accent)?.hex}
            </span>
          </div>
        </Row>

        <Row label="Density" hint="Trades table and dashboard cards adapt to this.">
          <Seg options={['Compact', 'Comfortable', 'Roomy']} value={density} onChange={setDensity} />
        </Row>

        <Row label="Chart style" hint="Candle style across analytics and the dashboard.">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, maxWidth: 400 }}>
            {['Hollow', 'Filled', 'Bars'].map(c => (
              <button key={c} onClick={() => setChartStyle(c)} style={{
                border: `1px solid ${chartStyle === c ? 'var(--ds-green)' : 'var(--ds-border)'}`,
                background: 'var(--ds-surface-2)', borderRadius: 8, padding: '10px 12px',
                cursor: 'pointer', color: 'var(--ds-text)', textAlign: 'left',
                boxShadow: chartStyle === c ? '0 0 0 3px rgba(29,158,117,.1)' : 'none',
              }}>
                <svg width="100%" height="34" viewBox="0 0 100 36" style={{ display: 'block', marginBottom: 6 }}>
                  {c === 'Bars' ? (
                    <><path d="M15 8v20M15 14h5M10 22h5" stroke="#1D9E75" strokeWidth="1.5"/><path d="M40 6v24M40 10h5M35 24h5" stroke="#e05454" strokeWidth="1.5"/><path d="M65 10v18M65 14h5M60 24h5" stroke="#1D9E75" strokeWidth="1.5"/><path d="M90 4v28M90 8h5M85 26h5" stroke="#1D9E75" strokeWidth="1.5"/></>
                  ) : c === 'Filled' ? (
                    <><rect x="10" y="14" width="10" height="14" fill="#1D9E75"/><line x1="15" y1="8" x2="15" y2="14" stroke="#1D9E75" strokeWidth="1.5"/><rect x="35" y="10" width="10" height="20" fill="#e05454"/><line x1="40" y1="6" x2="40" y2="10" stroke="#e05454" strokeWidth="1.5"/><rect x="60" y="14" width="10" height="14" fill="#1D9E75"/><line x1="65" y1="10" x2="65" y2="14" stroke="#1D9E75" strokeWidth="1.5"/><rect x="85" y="8" width="10" height="22" fill="#1D9E75"/><line x1="90" y1="4" x2="90" y2="8" stroke="#1D9E75" strokeWidth="1.5"/></>
                  ) : (
                    <><rect x="10" y="14" width="10" height="14" fill="none" stroke="#1D9E75" strokeWidth="1.5"/><line x1="15" y1="8" x2="15" y2="14" stroke="#1D9E75" strokeWidth="1.5"/><rect x="35" y="10" width="10" height="20" fill="#e05454"/><line x1="40" y1="6" x2="40" y2="10" stroke="#e05454" strokeWidth="1.5"/><rect x="60" y="14" width="10" height="14" fill="none" stroke="#1D9E75" strokeWidth="1.5"/><line x1="65" y1="10" x2="65" y2="14" stroke="#1D9E75" strokeWidth="1.5"/><rect x="85" y="8" width="10" height="22" fill="none" stroke="#1D9E75" strokeWidth="1.5"/><line x1="90" y1="4" x2="90" y2="8" stroke="#1D9E75" strokeWidth="1.5"/></>
                  )}
                </svg>
                <div style={{ fontSize: 12, fontWeight: 500 }}>{c}</div>
              </button>
            ))}
          </div>
        </Row>

        <Row label="Show ticker strip" hint="The scrolling market ticker on the dashboard." compact>
          <Toggle on={true} onChange={() => {}} />
        </Row>
        <Row label="Reduce motion" hint="Disable chart animations and entrance fades." compact>
          <Toggle on={false} onChange={() => {}} />
        </Row>
      </Card>
    </div>
  )
}

/* ══════════════════════════ SECTION: NOTIFICATIONS ══════════════════════════ */
function NotificationsSection() {
  const [email, setEmail] = useState(true)
  const [push, setPush] = useState(true)
  const [wa, setWa] = useState(false)

  const rows = [
    ['Morning brief',        'Pre-market plan with watchlist and yesterday\'s themes.', '07:30',    true, true, false],
    ['End-of-day debrief',   'Auto-generated summary of your trading day at the close.','15:45',    true, true, false],
    ['Trade-rule violation', 'When a logged trade breaks one of your behavioral rules.','Instant',  true, true, true],
    ['Daily loss limit',     'When you hit your daily loss limit set in Risk Rules.',   'Instant',  true, true, true],
    ['Weekly performance',   'W/L, win rate, drawdown — every Saturday morning.',      'Sat 09:00',true, false,false],
    ['Product updates',      'New features and improvements to GraphNova.',             'Monthly',  true, false,false],
  ]

  return (
    <div>
      <Card eyebrow="01 / Channels" title="How you'd like to be reached">
        <Row label="Email" hint={`${JSON.parse(localStorage.getItem('user') || '{}').email || 'your@email.com'}`} compact><Toggle on={email} onChange={setEmail} /></Row>
        <Row label="Push (mobile)" hint="Requires the GraphNova iOS app." compact><Toggle on={push} onChange={setPush} /></Row>
        <Row label="WhatsApp" hint="Sent via verified business account." compact><Toggle on={wa} onChange={setWa} /></Row>
        <Row label="Telegram bot" hint="@graphnova_bot — connect by typing /connect" compact>
          <button className="st-btn ghost sm"><Ic.Plug /> Connect</button>
        </Row>
      </Card>

      <Card eyebrow="02 / What to send" title="Per-type controls" flush>
        <table className="st-tbl">
          <thead>
            <tr>
              <th style={{ width: '44%' }}>Notification</th>
              <th>When</th>
              <th style={{ width: 60, textAlign: 'center' }}>Email</th>
              <th style={{ width: 60, textAlign: 'center' }}>Push</th>
              <th style={{ width: 70, textAlign: 'center' }}>WhatsApp</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="st-tbl-row">
                <td>
                  <div style={{ fontWeight: 500 }}>{r[0]}</div>
                  <div style={{ color: 'var(--ds-text-sec)', marginTop: 2, fontSize: 12 }}>{r[1]}</div>
                </td>
                <td style={{ color: 'var(--ds-text-sec)', fontFamily: 'var(--ds-mono)', fontSize: 11.5 }}>{r[2]}</td>
                <td style={{ textAlign: 'center' }}><Toggle on={r[3]} onChange={() => {}} /></td>
                <td style={{ textAlign: 'center' }}><Toggle on={r[4]} onChange={() => {}} /></td>
                <td style={{ textAlign: 'center' }}><Toggle on={r[5]} onChange={() => {}} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card eyebrow="03 / Quiet hours" title="Don't ping me outside market hours">
        <Row label="Quiet hours" hint="Push and WhatsApp are silenced during these hours. Email still arrives.">
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <input className="st-input" defaultValue="18:00" style={{ maxWidth: 100 }} />
            <span style={{ color: 'var(--ds-text-sec)' }}>→</span>
            <input className="st-input" defaultValue="07:00" style={{ maxWidth: 100 }} />
          </div>
        </Row>
        <Row label="Mute on weekends" hint="Markets closed — no point pinging." compact>
          <Toggle on={true} onChange={() => {}} />
        </Row>
      </Card>
    </div>
  )
}

/* ══════════════════════════ SECTION: DATA ══════════════════════════ */
function DataSection({ username, showToast, navigate }) {
  const [deleteConfirm, setDeleteConfirm] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [showDeleteBox, setShowDeleteBox] = useState(false)

  const deleteAccount = async () => {
    if (deleteConfirm !== username) return
    setDeleting(true)
    try {
      await api.delete('/settings/account')
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      localStorage.removeItem('activeJournalId')
      navigate('/login')
    } catch {
      showToast('Failed to delete account', 'error')
      setDeleting(false)
    }
  }

  return (
    <div>
      <Card eyebrow="01 / Export" title="Take your data with you"
        sub="Everything you've logged stays yours. Exports are clean CSV/JSON — nothing proprietary.">
        <Row label="Trades" hint="Every fill with notes, R-multiple and tags.">
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="st-btn"><Ic.Download /> CSV</button>
            <button className="st-btn ghost"><Ic.Download /> JSON</button>
            <button className="st-btn ghost"><Ic.Download /> Excel</button>
          </div>
        </Row>
        <Row label="Journal entries" hint="Every screenshot, note and debrief in a zip.">
          <button className="st-btn"><Ic.Download /> Download archive (12.4 MB)</button>
        </Row>
        <Row label="Full account export" hint="Profile, settings, trades, journal — one zip. Ready in ~3 min.">
          <button className="st-btn"><Ic.Download /> Request export</button>
          <span className="st-help" style={{ fontFamily: 'var(--ds-mono)' }}>Last export: 14 Apr 2026 · 18.2 MB</span>
        </Row>
      </Card>

      <Card eyebrow="02 / Import" title="Bring trades in"
        sub="Drop a broker statement to backfill historical trades. Supports Zerodha tradebook, Upstox export, and our CSV schema.">
        <div style={{
          padding: '28px 20px', borderRadius: 8,
          border: '1.5px dashed var(--ds-border-strong)', background: 'var(--ds-surface-2)',
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, textAlign: 'center',
        }}>
          <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'rgba(29,158,117,.1)', color: 'var(--ds-green)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Ic.Upload />
          </div>
          <div style={{ fontSize: 14, fontWeight: 500 }}>Drop a CSV here, or browse your computer</div>
          <div style={{ fontSize: 11.5, color: 'var(--ds-text-sec)', fontFamily: 'var(--ds-mono)' }}>CSV, XLSX, JSON · up to 25 MB</div>
          <button className="st-btn" style={{ marginTop: 4 }}>Choose file</button>
        </div>
      </Card>

      <Card eyebrow="03 / Danger zone" title="Permanent actions">
        <div className="st-danger">
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
            <div style={{ width: 36, height: 36, borderRadius: 8, background: 'rgba(220,60,60,.12)', color: 'var(--ds-red)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Ic.Risk />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 14, fontWeight: 600 }}>Delete account</div>
              <div style={{ fontSize: 12.5, color: 'var(--ds-text-sec)', marginTop: 4, lineHeight: 1.55 }}>
                Permanently deletes your profile, trades, journal entries and connected brokers. There is no undo.
              </div>
              {!showDeleteBox ? (
                <button className="st-btn danger" style={{ marginTop: 12 }} onClick={() => setShowDeleteBox(true)}>
                  <Ic.Trash /> Delete my account
                </button>
              ) : (
                <div style={{ marginTop: 12 }}>
                  <div style={{ fontSize: 12.5, color: 'var(--ds-text-sec)', marginBottom: 8 }}>
                    Type <strong style={{ color: 'var(--ds-text)', fontFamily: 'var(--ds-mono)' }}>{username}</strong> to confirm:
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input className="st-input" value={deleteConfirm} onChange={e => setDeleteConfirm(e.target.value)} placeholder={username} style={{ maxWidth: 220, fontFamily: 'var(--ds-mono)' }} />
                    <button className="st-btn danger" onClick={deleteAccount}
                      disabled={deleteConfirm !== username || deleting}
                      style={{ opacity: deleteConfirm !== username ? .5 : 1 }}>
                      {deleting ? 'Deleting…' : 'Confirm'}
                    </button>
                    <button className="st-btn ghost" onClick={() => { setShowDeleteBox(false); setDeleteConfirm('') }}>Cancel</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="st-danger">
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
            <div style={{ width: 36, height: 36, borderRadius: 8, background: 'rgba(220,60,60,.12)', color: 'var(--ds-red)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Ic.Trash />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 14, fontWeight: 600 }}>Wipe trade history</div>
              <div style={{ fontSize: 12.5, color: 'var(--ds-text-sec)', marginTop: 4, lineHeight: 1.55 }}>
                Keep the account but reset all trades, journal entries and analytics. Useful when starting fresh with a new strategy.
              </div>
              <button className="st-btn danger" style={{ marginTop: 12 }}>Wipe trades</button>
            </div>
          </div>
        </div>
      </Card>
    </div>
  )
}

/* ── Trader card live stats (isolated so a fetch error can't crash the page) ── */
function TraderStatRow() {
  const [s, setS] = useState(null)
  useEffect(() => {
    api.get('/stats').then(r => setS(r.data)).catch(() => {})
  }, [])
  const fmtPnl = (n) => n == null ? '—' : (n >= 0 ? '+₹' : '−₹') + Math.abs(Math.round(n)).toLocaleString('en-IN')
  const items = s ? [
    { l: 'Net P&L',       v: fmtPnl(s.total_pnl),                                up: s.total_pnl > 0 },
    { l: 'Win Rate',      v: s.win_rate != null ? Math.round(s.win_rate) + '%' : '—', up: false },
    { l: 'Trades',        v: s.total_trades != null ? String(s.total_trades) : '—',   up: false },
    { l: 'Profit Factor', v: s.profit_factor != null ? s.profit_factor.toFixed(1) + '×' : '—', up: s.profit_factor > 1 },
  ] : [
    { l: 'Net P&L', v: '…', up: false }, { l: 'Win Rate', v: '…', up: false },
    { l: 'Trades',  v: '…', up: false }, { l: 'Profit Factor', v: '…', up: false },
  ]
  return (
    <>
      {items.map(({ l, v, up }) => (
        <div key={l} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <span style={{ fontSize: 9.5, color: 'var(--ds-text-sec)', textTransform: 'uppercase', letterSpacing: '.1em', fontFamily: 'var(--ds-mono)' }}>{l}</span>
          <span style={{ fontSize: 17, fontWeight: 700, letterSpacing: '-.02em', color: up ? 'var(--ds-green)' : 'var(--ds-text)' }}>{v}</span>
        </div>
      ))}
    </>
  )
}

/* ══════════════════════════════ MAIN ══════════════════════════════════ */
export default function SettingsPage() {
  injectStStyles()

  const navigate   = useNavigate()
  const storedUser = JSON.parse(localStorage.getItem('user') || '{}')
  const isGoogle   = !storedUser.has_password

  // Section routing
  const [section, setSection] = useState('profile')

  // Profile state (editable fields)
  const PROFILE_INIT = {
    firstName: storedUser.username?.split('.')?.[0] || 'Trader',
    lastName:  storedUser.username?.split('.')?.[1] || '',
    bio:       'Multi-asset discretionary trader. EMA pullbacks on equities, opening drives on index options.',
    location:  'Mumbai, IN',
    timezone:  'Asia/Kolkata (GMT+5:30)',
    markets:   ['Equity', 'Options'],
    style:     'Day',
    experience:'2y',
    tradingSince: 'March 2024',
    publicProfile: true,
    showPnl:   false,
  }
  const [profile,      setProfile]      = useState(PROFILE_INIT)
  const [profileSaved, setProfileSaved] = useState(PROFILE_INIT)

  // Username
  const [username,       setUsername]       = useState(storedUser.username || '')
  const [usernameSaving, setUsernameSaving] = useState(false)
  const [usernameErr,    setUsernameErr]    = useState('')

  // Capital
  const [capital,       setCapital]       = useState('')
  const [capitalSaving, setCapitalSaving] = useState(false)

  // Password
  const [curPwd,    setCurPwd]    = useState('')
  const [newPwd,    setNewPwd]    = useState('')
  const [confirmPwd,setConfirmPwd]= useState('')
  const [pwdSaving, setPwdSaving] = useState(false)
  const [pwdErr,    setPwdErr]    = useState('')

  const [toast, setToast] = useState(null)
  const showToast = (msg, type = 'success') => setToast({ msg, type })

  useEffect(() => {
    api.get('/settings').then(r => setCapital(r.data.initial_capital || '')).catch(() => {})
  }, [])

  // Profile dirty check (for save bar)
  const profileDirty = JSON.stringify(profile) !== JSON.stringify(profileSaved)

  // ── Save username ──────────────────────────────────────────────────
  const saveUsername = async () => {
    setUsernameErr('')
    setUsernameSaving(true)
    try {
      const { data } = await api.put('/settings/profile', { username })
      const stored = JSON.parse(localStorage.getItem('user') || '{}')
      localStorage.setItem('user', JSON.stringify({ ...stored, username: data.username }))
      showToast('Username updated')
    } catch (e) {
      setUsernameErr(e.response?.data?.detail || 'Failed to update username')
    } finally {
      setUsernameSaving(false)
    }
  }

  // ── Save capital ───────────────────────────────────────────────────
  const saveCapital = async () => {
    setCapitalSaving(true)
    try {
      await api.put('/settings', { initial_capital: parseFloat(capital) || 0 })
      showToast('Capital updated')
    } catch {
      showToast('Failed to update capital', 'error')
    } finally {
      setCapitalSaving(false)
    }
  }

  // ── Change password ────────────────────────────────────────────────
  const changePassword = async () => {
    setPwdErr('')
    if (newPwd !== confirmPwd) { setPwdErr("New passwords don't match"); return }
    if (newPwd.length < 8) { setPwdErr('New password must be at least 8 characters'); return }
    setPwdSaving(true)
    try {
      await api.put('/settings/password', { current_password: curPwd, new_password: newPwd })
      setCurPwd(''); setNewPwd(''); setConfirmPwd('')
      showToast('Password changed')
    } catch (e) {
      setPwdErr(e.response?.data?.detail || 'Failed to change password')
    } finally {
      setPwdSaving(false)
    }
  }

  const renderSection = () => {
    switch (section) {
      case 'profile':
        return <ProfileSection profile={profile} setProfile={setProfile} />
      case 'security':
        return (
          <div>
            {/* Username in security tab */}
            <Card eyebrow="00 / Identity" title="Username">
              <Row label="Username" hint="Your public handle on GraphNova.">
                <div style={{ display: 'flex', gap: 8 }}>
                  <input className="st-input" value={username} onChange={e => { setUsername(e.target.value); setUsernameErr('') }} placeholder="your_username" />
                  <button className="st-btn primary" onClick={saveUsername} disabled={usernameSaving || username === storedUser.username || username.length < 3}>
                    {usernameSaving ? 'Saving…' : 'Save'}
                  </button>
                </div>
                {usernameErr && <span className="st-help bad">{usernameErr}</span>}
              </Row>
            </Card>
            <SecuritySection
              isGoogle={isGoogle}
              username={username}
              email={storedUser.email || ''}
              curPwd={curPwd} setCurPwd={setCurPwd}
              newPwd={newPwd} setNewPwd={v => { setNewPwd(v); setPwdErr('') }}
              confirmPwd={confirmPwd} setConfirmPwd={v => { setConfirmPwd(v); setPwdErr('') }}
              pwdSaving={pwdSaving} pwdErr={pwdErr}
              changePassword={changePassword}
            />
          </div>
        )
      case 'billing':
        return <BillingSection user={storedUser} />
      case 'trading':
        return <TradingPrefsSection capital={capital} setCapital={setCapital} saveCapital={saveCapital} capitalSaving={capitalSaving} />
      case 'risk':
        return <RiskSection />
      case 'connections':
        return <ConnectionsSection />
      case 'appearance':
        return <AppearanceSection />
      case 'notifications':
        return <NotificationsSection />
      case 'data':
        return <DataSection username={storedUser.username} showToast={showToast} navigate={navigate} />
      default:
        return null
    }
  }

  return (
    <div className="st-layout" style={{ display: 'grid', gridTemplateColumns: '220px 1fr', gap: 28, alignItems: 'start' }}>
      {toast && <Toast msg={toast.msg} type={toast.type} onDone={() => setToast(null)} />}

      <SubNav active={section} onChange={s => { setSection(s); window.scrollTo({ top: 0, behavior: 'smooth' }) }} />

      <div style={{ minWidth: 0 }}>
        <SectionHeader section={section} />
        {renderSection()}

        {/* Sticky save bar — only when profile fields changed */}
        <div className={'st-save-bar' + (profileDirty ? '' : ' hidden')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#d29922', flexShrink: 0 }} />
            <span style={{ fontSize: 13 }}>You have unsaved changes</span>
            <span style={{ fontSize: 11.5, color: 'var(--ds-text-sec)', fontFamily: 'var(--ds-mono)' }}>
              {Object.keys(profile).filter(k => JSON.stringify(profile[k]) !== JSON.stringify(profileSaved[k])).length} field(s) modified
            </span>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="st-btn ghost" onClick={() => setProfile(profileSaved)}>Discard</button>
            <button className="st-btn primary" onClick={() => { setProfileSaved(profile); showToast('Profile saved') }}>
              <Ic.Check /> Save changes
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
