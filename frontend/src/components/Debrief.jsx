import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api.js'
import TradeLogger from './TradeLogger.jsx'

/* ── CSS injection ─────────────────────────────────────────────────────────── */
let _dbInj = false
function injectDbStyles() {
  if (_dbInj) return; _dbInj = true
  const s = document.createElement('style'); s.id = 'db-styles'
  s.textContent = `
    .db-card{background:var(--ds-surface);border:1px solid var(--ds-border);border-radius:10px;overflow:hidden;margin-bottom:18px;}
    .db-card-h{padding:14px 18px 12px;display:flex;align-items:flex-start;justify-content:space-between;gap:12px;border-bottom:1px solid var(--ds-border);}
    .db-card-eyebrow{font-size:10px;font-weight:700;color:var(--ds-text-muted);text-transform:uppercase;letter-spacing:.14em;font-family:var(--ds-mono);}
    .db-card-title{font-size:14.5px;font-weight:600;letter-spacing:-.01em;margin-top:4px;color:var(--ds-text);}
    .db-card-sub{font-size:12px;color:var(--ds-text-sec);margin-top:3px;}
    .db-card-body{padding:14px 18px 18px;}

    .db-btn{display:inline-flex;align-items:center;gap:7px;border:1px solid var(--ds-border);background:var(--ds-surface);color:var(--ds-text);border-radius:6px;padding:7px 12px;font-size:12px;font-weight:500;cursor:pointer;transition:all .12s;letter-spacing:-.01em;font-family:inherit;}
    .db-btn:hover{background:var(--ds-surface-2);border-color:var(--ds-border-strong);}
    .db-btn.primary{background:var(--ds-green);border-color:var(--ds-green);color:#fff;}
    .db-btn.primary:hover{filter:brightness(1.1);}
    .db-btn.ghost{border-color:var(--ds-border);background:transparent;color:var(--ds-text-sec);}
    .db-btn.ghost:hover{color:var(--ds-text);background:var(--ds-surface-2);}
    .db-btn.sm{padding:5px 9px;font-size:11px;}
    .db-btn:disabled{opacity:.45;cursor:not-allowed;}

    .db-seg{display:inline-flex;padding:2px;background:var(--ds-surface-2);border:1px solid var(--ds-border);border-radius:6px;gap:2px;}
    .db-seg button{border:none;background:transparent;color:var(--ds-text-sec);font-size:11.5px;font-weight:500;padding:5px 10px;border-radius:4px;cursor:pointer;font-family:var(--ds-mono);letter-spacing:.02em;transition:background .12s,color .12s;}
    .db-seg button:hover{color:var(--ds-text);}
    .db-seg button.on{background:var(--ds-surface);color:var(--ds-text);box-shadow:0 1px 2px rgba(0,0,0,.35);}

    .db-kpi{background:var(--ds-surface-2);border:1px solid var(--ds-border);border-radius:8px;padding:12px 14px;display:flex;flex-direction:column;gap:4px;min-width:0;}
    .db-kpi .l{font-family:var(--ds-mono);font-size:10px;font-weight:600;color:var(--ds-text-sec);text-transform:uppercase;letter-spacing:.1em;}
    .db-kpi .v{font-size:22px;font-weight:600;letter-spacing:-.02em;font-variant-numeric:tabular-nums;color:var(--ds-text);}
    .db-kpi .v.up{color:var(--ds-green);}
    .db-kpi .v.dn{color:var(--ds-red);}
    .db-kpi .s{font-size:11px;color:var(--ds-text-sec);margin-top:2px;font-family:var(--ds-mono);}

    .db-trade{border:1px solid var(--ds-border);border-radius:8px;background:var(--ds-surface);margin-bottom:8px;transition:border-color .12s,background .12s;overflow:hidden;}
    .db-trade:hover{border-color:var(--ds-border-strong);background:var(--ds-surface-2);}
    .db-trade.expanded{background:var(--ds-surface-2);}
    .db-trade.win{border-left:3px solid var(--ds-green);}
    .db-trade.loss{border-left:3px solid var(--ds-red);}
    .db-trade-head{display:grid;grid-template-columns:56px 1fr auto auto auto;gap:12px;align-items:center;padding:12px 14px;cursor:pointer;user-select:none;}
    .db-trade .time{font-family:var(--ds-mono);font-size:11px;color:var(--ds-text-sec);letter-spacing:.02em;}
    .db-trade .sym{font-size:13.5px;font-weight:600;letter-spacing:-.01em;color:var(--ds-text);}
    .db-trade .setup{font-size:11.5px;color:var(--ds-text-sec);margin-top:2px;}
    .db-trade .r-val{font-family:var(--ds-mono);font-size:12.5px;font-weight:600;letter-spacing:.02em;}
    .db-trade .pnl-val{font-family:var(--ds-mono);font-size:13px;font-weight:600;min-width:80px;text-align:right;}
    .db-trade .pnl-val.up{color:var(--ds-green);}
    .db-trade .pnl-val.dn{color:var(--ds-red);}
    .db-trade-body{border-top:1px solid var(--ds-border);padding:14px 16px;display:grid;grid-template-columns:130px 1fr;gap:16px;}

    .db-verdict{display:inline-flex;align-items:center;gap:5px;font-family:var(--ds-mono);font-size:10.5px;font-weight:600;padding:2px 8px;border-radius:999px;line-height:1.6;text-transform:uppercase;letter-spacing:.06em;}
    .db-verdict.good{background:rgba(29,158,117,.12);color:var(--ds-green);border:1px solid rgba(29,158,117,.35);}
    .db-verdict.learn{background:rgba(210,153,34,.12);color:#d29922;border:1px solid rgba(210,153,34,.35);}
    .db-verdict.bad{background:rgba(248,81,73,.10);color:var(--ds-red);border:1px solid rgba(248,81,73,.35);}

    .db-coach-line{display:flex;gap:10px;padding:10px 12px;border-radius:6px;margin-bottom:8px;background:var(--ds-surface-2);border:1px solid var(--ds-border);font-size:12.5px;line-height:1.55;}
    .db-coach-line.good{background:rgba(29,158,117,.08);border-color:rgba(29,158,117,.3);}
    .db-coach-line.warn{background:rgba(210,153,34,.08);border-color:rgba(210,153,34,.3);}
    .db-coach-line.bad{background:rgba(248,81,73,.07);border-color:rgba(248,81,73,.3);}
    .db-coach-line .ico{flex:none;width:18px;height:18px;display:grid;place-items:center;margin-top:1px;border-radius:50%;background:var(--ds-surface);}
    .db-coach-line.good .ico{color:var(--ds-green);}
    .db-coach-line.warn .ico{color:#d29922;}
    .db-coach-line.bad .ico{color:var(--ds-red);}
    .db-coach-line strong{font-weight:600;color:var(--ds-text);}

    .db-rule{display:flex;align-items:center;gap:11px;padding:10px 0;border-bottom:1px solid var(--ds-border);}
    .db-rule:last-child{border-bottom:none;}
    .db-rule .icon-box{flex:none;width:22px;height:22px;border-radius:6px;display:grid;place-items:center;}
    .db-rule.kept .icon-box{background:rgba(29,158,117,.1);color:var(--ds-green);}
    .db-rule.broke .icon-box{background:rgba(248,81,73,.08);color:var(--ds-red);}
    .db-rule.partial .icon-box{background:rgba(210,153,34,.1);color:#d29922;}
    .db-rule .label{flex:1;font-size:13px;color:var(--ds-text);}
    .db-rule .meta{font-family:var(--ds-mono);font-size:10.5px;color:var(--ds-text-sec);text-transform:uppercase;letter-spacing:.08em;}

    .db-prompt{display:flex;flex-direction:column;gap:4px;padding:10px 12px;border:1px solid var(--ds-border);border-radius:6px;background:var(--ds-surface-2);cursor:pointer;transition:border-color .12s,background .12s;}
    .db-prompt:hover{border-color:var(--ds-border-strong);}
    .db-prompt.sel{border-color:var(--ds-green)!important;background:rgba(29,158,117,.07);}
    .db-prompt .q{font-family:'Newsreader',Georgia,serif;font-style:italic;font-size:13.5px;line-height:1.45;color:var(--ds-text);}
    .db-prompt .a{font-family:var(--ds-mono);font-size:10px;color:var(--ds-text-sec);text-transform:uppercase;letter-spacing:.08em;}

    textarea.db-field{width:100%;background:var(--ds-surface-2);border:1px solid var(--ds-border);border-radius:6px;padding:10px 12px;color:var(--ds-text);font-size:13px;line-height:1.55;outline:none;resize:vertical;min-height:90px;transition:border-color .12s;font-family:inherit;}
    textarea.db-field:focus{border-color:var(--ds-green);}

    .db-divider{height:1px;background:var(--ds-border);margin:12px 0;}
    .db-badge{display:inline-flex;align-items:center;gap:5px;font-family:var(--ds-mono);font-size:10.5px;font-weight:600;padding:2px 7px;border-radius:4px;line-height:1.5;text-transform:uppercase;letter-spacing:.06em;}
    .db-badge.muted{background:var(--ds-surface-2);color:var(--ds-text-sec);border:1px solid var(--ds-border);}
    .db-badge.live{background:rgba(29,158,117,.08);color:var(--ds-green);border:1px solid rgba(29,158,117,.3);}
    .db-badge.warn{background:rgba(210,153,34,.1);color:#d29922;border:1px solid rgba(210,153,34,.3);}

    .db-use-row{display:flex;align-items:center;justify-content:space-between;padding:7px 0;border-bottom:1px dashed var(--ds-border);font-size:12px;}
    .db-use-row:last-child{border-bottom:none;}
    .db-use-row .l{display:flex;align-items:center;gap:8px;color:var(--ds-text-sec);}
    .db-use-row .v{font-family:var(--ds-mono);color:var(--ds-text);}

    @keyframes dbFadeUp{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
    .db-reveal{animation:dbFadeUp .45s cubic-bezier(.2,.7,.2,1) both;}
    .db-reveal.d1{animation-delay:.04s}
    .db-reveal.d2{animation-delay:.08s}
    .db-reveal.d3{animation-delay:.12s}
    .db-reveal.d4{animation-delay:.16s}
    .db-reveal.d5{animation-delay:.20s}

    @media(max-width:900px){
      .db-layout-cols{grid-template-columns:1fr!important}
      .db-kpi-grid{grid-template-columns:repeat(3,1fr)!important}
    }
    @media(max-width:600px){
      .db-kpi-grid{grid-template-columns:repeat(2,1fr)!important}
      .db-trade-head{grid-template-columns:1fr auto!important}
      .db-trade-body{grid-template-columns:1fr!important}
    }
  `
  document.head.appendChild(s)
}

/* ── Icons ─────────────────────────────────────────────────────────────────── */
const Ic = {
  Check:   p => <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><polyline points="3 8 7 12 13 4"/></svg>,
  Cross:   p => <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" {...p}><path d="M4 4l8 8M12 4L4 12"/></svg>,
  Warn:    p => <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M8 2l6 12H2L8 2z"/><path d="M8 7v3"/><circle cx="8" cy="12" r="0.6" fill="currentColor" stroke="none"/></svg>,
  Spark:   p => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M8 1.5v3M8 11.5v3M1.5 8h3M11.5 8h3M3.5 3.5l2 2M10.5 10.5l2 2M3.5 12.5l2-2M10.5 5.5l2-2"/></svg>,
  Refresh: p => <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M13.5 5.5A6 6 0 0 0 3 5.5"/><polyline points="13.5 2.5 13.5 5.5 10.5 5.5"/><path d="M2.5 10.5A6 6 0 0 0 13 10.5"/><polyline points="2.5 13.5 2.5 10.5 5.5 10.5"/></svg>,
  Download:p => <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M8 2v9"/><polyline points="4.5 7.5 8 11 11.5 7.5"/><path d="M3 13h10"/></svg>,
  Share:   p => <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...p}><circle cx="4" cy="8" r="1.6"/><circle cx="12" cy="3.5" r="1.6"/><circle cx="12" cy="12.5" r="1.6"/><path d="M5.4 7.2l5.2-3M5.4 8.8l5.2 3"/></svg>,
  Arrow:   p => <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" {...p}><polyline points="4 2 7 5 4 8"/></svg>,
  Morning: p => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" {...p}><circle cx="8" cy="10" r="3"/><path d="M8 3v1.5M3.5 5.5l1 1M12.5 5.5l-1 1M1.5 10H3M13 10h1.5" strokeLinecap="round"/></svg>,
  Plus:    p => <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" {...p}><path d="M8 2v12M2 8h12"/></svg>,
  Chev:    p => <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" {...p}><polyline points="5 7 8 10 11 7"/></svg>,
}

/* ── Helpers ───────────────────────────────────────────────────────────────── */
function calcR(trade) {
  const ref = trade.entry_price * trade.quantity * 0.01
  if (!ref) return 0
  return Math.round((trade.pnl / ref) * 10) / 10
}

function getVerdict(trade) {
  const hasViolation = trade.rule_violation &&
    trade.rule_violation.toLowerCase() !== 'none' &&
    trade.rule_violation.trim() !== ''
  if (hasViolation) return 'learn'
  if (trade.pnl > 0) return 'good'
  if (trade.pnl < 0) return 'learn'
  return 'good'
}

function calcSession(trades) {
  if (!trades.length) return null
  const wins = trades.filter(t => t.pnl > 0)
  const losses = trades.filter(t => t.pnl < 0)
  const net = trades.reduce((s, t) => s + t.pnl, 0)
  const fees = trades.reduce((s, t) => s + (t.fees || 0), 0)
  const gross = net + fees
  const rVals = trades.map(calcR)
  const bestR = rVals.length ? Math.max(...rVals) : 0
  const worstR = rVals.length ? Math.min(...rVals) : 0
  const avgR = rVals.length ? rVals.reduce((a, b) => a + b, 0) / rVals.length : 0
  const bestTrade = trades.reduce((a, b) => a.pnl > b.pnl ? a : b, trades[0])
  const worstTrade = trades.reduce((a, b) => a.pnl < b.pnl ? a : b, trades[0])
  return {
    net: Math.round(net * 100) / 100,
    gross: Math.round(gross * 100) / 100,
    fees: Math.round(fees * 100) / 100,
    count: trades.length,
    wins: wins.length,
    losses: losses.length,
    winRate: Math.round((wins.length / trades.length) * 100),
    bestR: Math.round(bestR * 10) / 10,
    worstR: Math.round(worstR * 10) / 10,
    avgR: Math.round(avgR * 10) / 10,
    bestTrade,
    worstTrade,
  }
}

function fmtTime(isoStr) {
  if (!isoStr) return '—'
  try {
    return new Date(isoStr).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false })
  } catch { return '—' }
}

/* ── Mini price curve ──────────────────────────────────────────────────────── */
function MiniCurve({ up }) {
  const path = up
    ? 'M5 70 L20 62 L35 54 L50 42 L65 30 L82 18 L95 10'
    : 'M5 20 L20 28 L35 24 L50 40 L65 54 L80 66 L95 76'
  const col = up ? 'var(--ds-green)' : 'var(--ds-red)'
  return (
    <svg width="100%" height="100%" viewBox="0 0 100 90" preserveAspectRatio="none">
      <path d={path} fill="none" stroke={col} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      <circle cx="95" cy={up ? 10 : 76} r="2.5" fill={col}/>
    </svg>
  )
}

/* ── Hero ──────────────────────────────────────────────────────────────────── */
function Hero({ session, debrief }) {
  const isUp = session.net >= 0
  const today = new Date()
  const dateLabel = today.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  const headline = debrief
    ? (isUp
      ? `A ${session.winRate}% day. ${session.wins} of ${session.count} closed green.`
      : `${session.losses} of ${session.count} closed red. Review and reset.`)
    : `${session.count} trade${session.count !== 1 ? 's' : ''} logged today.`

  return (
    <div className="db-reveal db-hero-grid" style={{
      display: 'grid', gridTemplateColumns: '1fr auto', alignItems: 'flex-end',
      gap: 24, padding: '8px 0 24px', borderBottom: '1px solid var(--ds-border)', marginBottom: 24,
    }}>
      <div style={{ minWidth: 0 }}>
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: 6,
          fontSize: 10, color: 'var(--ds-green)', fontWeight: 700, fontFamily: 'var(--ds-mono)',
          textTransform: 'uppercase', letterSpacing: '.14em', marginBottom: 8,
          background: 'rgba(29,158,117,.1)', border: '1px solid rgba(29,158,117,.25)',
          padding: '3px 8px', borderRadius: 4,
        }}>
          <span style={{ width: 5, height: 5, borderRadius: '50%', background: 'var(--ds-green)', display: 'inline-block' }}/>
          End-of-day debrief
        </div>
        <h2 style={{ margin: 0, fontSize: 26, fontWeight: 600, letterSpacing: '-.02em',
          fontFamily: "'Newsreader', Georgia, serif", fontStyle: 'italic', lineHeight: 1.25, color: 'var(--ds-text)' }}>
          {headline}
        </h2>
        <div style={{ fontSize: 13, color: 'var(--ds-text-sec)', marginTop: 8,
          display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <span>{dateLabel}</span>
          <span style={{ color: 'var(--ds-text-muted)' }}>·</span>
          <span>Session closed</span>
          {session.wins > 0 && <>
            <span style={{ color: 'var(--ds-text-muted)' }}>·</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--ds-green)',
                display: 'inline-block', animation: 'dbPulse 1.6s ease-in-out infinite' }}/>
              {session.wins}-win session
            </span>
          </>}
        </div>
      </div>
      <div className="db-hero-right" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 2 }}>
        <span style={{ fontFamily: 'var(--ds-mono)', fontSize: 10, fontWeight: 600, color: 'var(--ds-text-sec)',
          textTransform: 'uppercase', letterSpacing: '.12em' }}>Net result</span>
        <span style={{ fontSize: 40, fontWeight: 700, letterSpacing: '-.03em',
          color: isUp ? 'var(--ds-green)' : 'var(--ds-red)', fontVariantNumeric: 'tabular-nums',
          textShadow: isUp ? '0 0 32px rgba(29,158,117,.3)' : '0 0 32px rgba(248,81,73,.2)' }}>
          {isUp ? '+' : '-'}₹{Math.abs(session.net).toLocaleString('en-IN')}
        </span>
        <span style={{ fontFamily: 'var(--ds-mono)', fontSize: 11, color: 'var(--ds-text-sec)' }}>
          {session.avgR >= 0 ? '+' : ''}{session.avgR}R avg · {session.wins}W / {session.losses}L
        </span>
      </div>
    </div>
  )
}

/* ── KPI strip ─────────────────────────────────────────────────────────────── */
function KpiStrip({ session }) {
  return (
    <div className="db-kpi-grid db-reveal d1" style={{
      display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 10, marginBottom: 20,
    }}>
      <div className="db-kpi">
        <span className="l">Gross P&amp;L</span>
        <span className={`v ${session.gross >= 0 ? 'up' : 'dn'}`}>
          {session.gross >= 0 ? '+' : '-'}₹{Math.abs(session.gross).toLocaleString('en-IN')}
        </span>
        <span className="s">Fees ₹{Math.abs(session.fees)}</span>
      </div>
      <div className="db-kpi">
        <span className="l">Trades</span>
        <span className="v">{session.count}</span>
        <span className="s">{session.wins}W · {session.losses}L</span>
      </div>
      <div className="db-kpi">
        <span className="l">Win rate</span>
        <span className="v">{session.winRate}%</span>
        <span className="s">Today</span>
      </div>
      <div className="db-kpi">
        <span className="l">Best R</span>
        <span className="v up">+{session.bestR}R</span>
        <span className="s" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {session.bestTrade?.instrument || '—'}
        </span>
      </div>
      <div className="db-kpi">
        <span className="l">Worst R</span>
        <span className={`v ${session.worstR < 0 ? 'dn' : ''}`}>
          {session.worstR >= 0 ? '+' : ''}{session.worstR}R
        </span>
        <span className="s" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {session.worstTrade?.instrument || '—'}
        </span>
      </div>
      <div className="db-kpi">
        <span className="l">Avg R</span>
        <span className={`v ${session.avgR >= 0 ? 'up' : 'dn'}`}>
          {session.avgR >= 0 ? '+' : ''}{session.avgR}R
        </span>
        <span className="s">{session.count} trade{session.count !== 1 ? 's' : ''}</span>
      </div>
    </div>
  )
}

/* ── Coach's read ──────────────────────────────────────────────────────────── */
function CoachCard({ debrief, generating, onGenerate, error }) {
  if (!debrief && !generating) {
    return (
      <div className="db-card db-reveal d2">
        <div className="db-card-h">
          <div>
            <div className="db-card-eyebrow">01 / The story of today</div>
            <div className="db-card-title">Coach's read</div>
            <div className="db-card-sub">AI analysis of your session · powered by Groq</div>
          </div>
        </div>
        <div className="db-card-body" style={{ textAlign: 'center', padding: '36px 24px' }}>
          {error ? (
            <div className="db-coach-line bad" style={{ textAlign: 'left', maxWidth: 400, margin: '0 auto 20px' }}>
              <span className="ico"><Ic.Warn /></span>
              <span>{error}</span>
            </div>
          ) : null}
          <div style={{ fontFamily: "'Newsreader', Georgia, serif", fontStyle: 'italic',
            fontSize: 15, color: 'var(--ds-text-sec)', marginBottom: 22, lineHeight: 1.65, maxWidth: 480, margin: '0 auto 22px' }}>
            Get an honest read of today's session — what worked, what to watch, and what to carry into tomorrow.
          </div>
          <button className="db-btn primary" onClick={onGenerate}
            style={{ gap: 8, padding: '9px 18px', fontSize: 13 }}>
            <Ic.Spark /> Generate Debrief
          </button>
        </div>
      </div>
    )
  }

  if (generating) {
    return (
      <div className="db-card db-reveal d2">
        <div className="db-card-h">
          <div>
            <div className="db-card-eyebrow">01 / The story of today</div>
            <div className="db-card-title">Coach's read</div>
            <div className="db-card-sub">Analyzing your session…</div>
          </div>
        </div>
        <div className="db-card-body" style={{ textAlign: 'center', padding: '36px 24px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
            <div style={{ display: 'flex', gap: 6 }}>
              {[0, 1, 2].map(i => (
                <div key={i} style={{
                  width: 7, height: 7, borderRadius: '50%', background: 'var(--ds-green)',
                  animation: `dbDot 1.2s ${i * 0.2}s ease-in-out infinite alternate`,
                }}/>
              ))}
            </div>
            <span style={{ fontFamily: 'var(--ds-mono)', fontSize: 11, color: 'var(--ds-text-sec)',
              textTransform: 'uppercase', letterSpacing: '.1em' }}>
              Reading your trades…
            </span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="db-card db-reveal d2">
      <div className="db-card-h">
        <div>
          <div className="db-card-eyebrow">01 / The story of today</div>
          <div className="db-card-title">Coach's read</div>
          <div className="db-card-sub">Generated just now · {debrief.trade_count} trades analyzed</div>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button className="db-btn ghost sm" title="Share"><Ic.Share /></button>
          <button className="db-btn ghost sm" title="Download"><Ic.Download /></button>
          <button className="db-btn ghost sm" onClick={onGenerate} title="Regenerate">
            <Ic.Refresh />
          </button>
        </div>
      </div>
      <div className="db-card-body" style={{ paddingTop: 10 }}>
        <div style={{ fontFamily: "'Newsreader', Georgia, serif", fontStyle: 'italic',
          fontSize: 16, lineHeight: 1.75, color: 'var(--ds-text)', maxWidth: 700, whiteSpace: 'pre-wrap' }}>
          {debrief.debrief}
        </div>

        <div className="db-divider"/>
        <div>
          <div className="db-coach-line good">
            <span className="ico"><Ic.Check /></span>
            <span>
              <strong>Logged:</strong> {debrief.trade_count} trade{debrief.trade_count !== 1 ? 's' : ''} captured today
              with a net result of {debrief.total_pnl >= 0 ? '+' : '-'}₹{Math.abs(debrief.total_pnl).toLocaleString('en-IN')}.
              Good discipline in keeping the record.
            </span>
          </div>
          {debrief.total_pnl < 0 && (
            <div className="db-coach-line warn" style={{ marginBottom: 0 }}>
              <span className="ico"><Ic.Warn /></span>
              <span>
                <strong>Red day:</strong> Review what drove the losses before tomorrow's session.
                Identify if it was execution, setup selection, or market conditions.
              </span>
            </div>
          )}
          {debrief.total_pnl >= 0 && (
            <div className="db-coach-line good" style={{ marginBottom: 0 }}>
              <span className="ico"><Ic.Spark /></span>
              <span>
                <strong>Green session:</strong> Note what you did well today — consistency compounds.
                Carry the discipline into tomorrow's Morning Brief.
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/* ── Trade replay ──────────────────────────────────────────────────────────── */
function TradeReplay({ trades }) {
  const [openId, setOpenId] = useState(null)
  const [seg, setSeg] = useState('all')

  const filtered = seg === 'all' ? trades
    : seg === 'wins' ? trades.filter(t => t.pnl > 0)
    : trades.filter(t => t.pnl <= 0)

  const wins = trades.filter(t => t.pnl > 0).length
  const losses = trades.filter(t => t.pnl <= 0).length
  const verdictLabel = { good: 'On plan', learn: 'Review', bad: 'Breach' }

  return (
    <div className="db-card db-reveal d3">
      <div className="db-card-h">
        <div>
          <div className="db-card-eyebrow">02 / Trade replay</div>
          <div className="db-card-title">All {trades.length}, with the receipts</div>
          <div className="db-card-sub">Click any trade to expand details and notes.</div>
        </div>
        <div className="db-seg">
          <button className={seg === 'all' ? 'on' : ''} onClick={() => setSeg('all')}>All {trades.length}</button>
          <button className={seg === 'wins' ? 'on' : ''} onClick={() => setSeg('wins')}>Wins {wins}</button>
          <button className={seg === 'losses' ? 'on' : ''} onClick={() => setSeg('losses')}>Losses {losses}</button>
        </div>
      </div>
      <div className="db-card-body" style={{ paddingTop: 8 }}>
        {filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '20px', color: 'var(--ds-text-sec)', fontSize: 13 }}>
            No trades in this filter.
          </div>
        ) : filtered.map(trade => {
          const isOpen = openId === trade.id
          const isUp = trade.pnl >= 0
          const verdict = getVerdict(trade)
          const r = calcR(trade)
          const time = fmtTime(trade.created_at)
          const hasViolation = trade.rule_violation &&
            trade.rule_violation.toLowerCase() !== 'none' &&
            trade.rule_violation.trim() !== ''

          return (
            <div key={trade.id} className={`db-trade${isOpen ? ' expanded' : ''} ${isUp ? 'win' : 'loss'}`}>
              <div className="db-trade-head" onClick={() => setOpenId(isOpen ? null : trade.id)}>
                <span className="time">{time}</span>
                <div style={{ minWidth: 0 }}>
                  <div className="sym">
                    {trade.instrument}
                    <span style={{ fontFamily: 'var(--ds-mono)', fontSize: 11, fontWeight: 500,
                      color: 'var(--ds-text-sec)', marginLeft: 6, textTransform: 'capitalize' }}>
                      {trade.direction}
                    </span>
                  </div>
                  <div className="setup">
                    {[trade.strategy, `${trade.quantity} units`, `${trade.entry_price} → ${trade.exit_price}`]
                      .filter(Boolean).join(' · ')}
                  </div>
                </div>
                <span className={`db-verdict ${verdict}`}>
                  {verdict === 'good' && <Ic.Check />}
                  {verdict === 'learn' && <Ic.Warn />}
                  {verdictLabel[verdict]}
                </span>
                <span className="r-val" style={{ color: r >= 0 ? 'var(--ds-green)' : 'var(--ds-red)' }}>
                  {r >= 0 ? '+' : ''}{r}R
                </span>
                <span className={`pnl-val ${isUp ? 'up' : 'dn'}`}>
                  {isUp ? '+' : '-'}₹{Math.abs(trade.pnl).toLocaleString('en-IN')}
                </span>
              </div>

              {isOpen && (
                <div className="db-trade-body">
                  <div style={{
                    background: `repeating-linear-gradient(135deg, var(--ds-border) 0 1px, transparent 1px 8px), var(--ds-surface-2)`,
                    border: '1px solid var(--ds-border)', borderRadius: 6, height: 88,
                    display: 'flex', alignItems: 'stretch', padding: 8,
                  }}>
                    <MiniCurve up={isUp} />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 0 }}>
                    {hasViolation && (
                      <div className="db-coach-line bad" style={{ margin: 0 }}>
                        <span className="ico"><Ic.Warn /></span>
                        <span><strong>Rule breach:</strong> {trade.rule_violation}</span>
                      </div>
                    )}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {trade.emotion && (
                        <span className="db-badge muted" style={{ textTransform: 'capitalize' }}>
                          {trade.emotion}
                        </span>
                      )}
                      {trade.trade_type && (
                        <span className="db-badge muted">{trade.trade_type}</span>
                      )}
                      {trade.outcome && (
                        <span className={`db-badge ${trade.outcome === 'win' ? 'live' : trade.outcome === 'loss' ? 'warn' : 'muted'}`}>
                          {trade.outcome}
                        </span>
                      )}
                    </div>
                    {trade.notes ? (
                      <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6, color: 'var(--ds-text)' }}>{trade.notes}</p>
                    ) : (
                      <p style={{ margin: 0, fontSize: 13, color: 'var(--ds-text-sec)', fontStyle: 'italic' }}>
                        No notes for this trade.
                      </p>
                    )}
                    <div style={{ fontFamily: 'var(--ds-mono)', fontSize: 11, color: 'var(--ds-text-sec)',
                      display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                      <span>Entry ₹{trade.entry_price.toLocaleString('en-IN')}</span>
                      <span>Exit ₹{trade.exit_price.toLocaleString('en-IN')}</span>
                      <span>Qty {trade.quantity}</span>
                      {trade.fees > 0 && <span>Fees ₹{trade.fees}</span>}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

/* ── Journal card ──────────────────────────────────────────────────────────── */
const PROMPTS = [
  'Which trade today best represents the trader you want to become — and why?',
  'What decision did you make today that future-you will thank you for?',
  "If you could change one thing about today's session, what would it be?",
]

function JournalCard() {
  const [text, setText] = useState('')
  const [picked, setPicked] = useState(0)
  const [saved, setSaved] = useState(false)

  const save = () => {
    if (!text.trim()) return
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  return (
    <div className="db-card db-reveal d4">
      <div className="db-card-h">
        <div>
          <div className="db-card-eyebrow">04 / Reflect</div>
          <div className="db-card-title">Write it down before you close the laptop</div>
          <div className="db-card-sub">Pick a prompt or write freely.</div>
        </div>
      </div>
      <div className="db-card-body" style={{ paddingTop: 8 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 12 }}>
          {PROMPTS.map((q, i) => (
            <div key={i} className={`db-prompt${picked === i ? ' sel' : ''}`} onClick={() => setPicked(i)}>
              <span className="a">Prompt 0{i + 1}</span>
              <span className="q">{q}</span>
            </div>
          ))}
        </div>
        <textarea
          className="db-field"
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder={picked >= 0 ? `In response to: "${PROMPTS[picked]}"` : "How did today go? Did you stick to your rules?"}
        />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 }}>
          <span style={{ fontFamily: 'var(--ds-mono)', fontSize: 11, color: 'var(--ds-text-sec)' }}>
            {text.length} chars
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="db-btn ghost" onClick={() => setText('')}>Clear</button>
            <button className="db-btn primary" onClick={save} disabled={!text.trim()}>
              <Ic.Check /> {saved ? 'Saved ✓' : 'Save entry'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ── Rules scorecard ───────────────────────────────────────────────────────── */
function RulesCard({ trades }) {
  const violations = trades
    .map(t => t.rule_violation)
    .filter(v => v && v.toLowerCase() !== 'none' && v.trim() !== '')

  const lossesWithNotes = trades.filter(t => t.pnl < 0 && t.notes)
  const totalLosses = trades.filter(t => t.pnl < 0).length
  const untagged = trades.filter(t => !t.strategy).length

  const rules = [
    {
      t: 'No rule violations',
      status: violations.length === 0 ? 'kept' : 'broke',
      meta: violations.length === 0 ? 'Clean' : `${violations.length} breach${violations.length > 1 ? 'es' : ''}`,
    },
    {
      t: 'All trades tagged with strategy',
      status: untagged === 0 ? 'kept' : untagged === trades.length ? 'broke' : 'partial',
      meta: untagged === 0 ? 'All tagged' : `${untagged} untagged`,
    },
    {
      t: 'Log notes on losses',
      status: totalLosses === 0 ? 'kept' : lossesWithNotes.length === totalLosses ? 'kept' : lossesWithNotes.length > 0 ? 'partial' : 'broke',
      meta: totalLosses === 0 ? 'No losses' : `${lossesWithNotes.length}/${totalLosses} noted`,
    },
    {
      t: 'Track emotions on every trade',
      status: trades.every(t => t.emotion) ? 'kept' : trades.some(t => t.emotion) ? 'partial' : 'broke',
      meta: trades.filter(t => t.emotion).length + `/${trades.length} tracked`,
    },
    {
      t: 'Closed all positions',
      status: 'kept',
      meta: `All ${trades.length} closed`,
    },
  ]

  const kept = rules.filter(r => r.status === 'kept').length

  return (
    <div className="db-card db-reveal d3">
      <div className="db-card-h">
        <div>
          <div className="db-card-eyebrow">03 / Discipline</div>
          <div className="db-card-title">Rules scorecard</div>
          <div className="db-card-sub">Auto-graded from your trades.</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
          <span style={{ fontFamily: 'var(--ds-mono)', fontSize: 22, fontWeight: 700,
            color: kept >= 4 ? 'var(--ds-green)' : kept >= 3 ? '#d29922' : 'var(--ds-red)' }}>
            {kept}
          </span>
          <span style={{ fontFamily: 'var(--ds-mono)', fontSize: 13, color: 'var(--ds-text-sec)' }}>
            / {rules.length}
          </span>
        </div>
      </div>
      <div className="db-card-body" style={{ paddingTop: 8 }}>
        <div style={{ height: 5, borderRadius: 4, background: 'var(--ds-surface-2)', marginBottom: 14, overflow: 'hidden' }}>
          <div style={{
            width: `${(kept / rules.length) * 100}%`, height: '100%',
            background: `linear-gradient(90deg, var(--ds-green), color-mix(in srgb, var(--ds-green) 70%, #fff))`,
            transition: 'width .4s ease',
          }}/>
        </div>
        {rules.map((r, i) => (
          <div key={i} className={`db-rule ${r.status}`}>
            <span className="icon-box">
              {r.status === 'kept' && <Ic.Check />}
              {r.status === 'broke' && <Ic.Cross />}
              {r.status === 'partial' && <Ic.Warn />}
            </span>
            <span className="label">{r.t}</span>
            <span className="meta">{r.meta}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ── Pattern analysis (right-rail) ────────────────────────────────────────── */
function PatternCard() {
  const [analyzing, setAnalyzing] = useState(false)
  const [analysis, setAnalysis] = useState(null)
  const [error, setError] = useState('')

  const run = async () => {
    setAnalyzing(true)
    setError('')
    try {
      const { data } = await api.post('/ai/analyze-patterns')
      setAnalysis(data.analysis)
    } catch (err) {
      setError(err.response?.data?.detail || 'Need at least 5 trades for pattern analysis.')
    } finally {
      setAnalyzing(false)
    }
  }

  return (
    <div className="db-card db-reveal d2">
      <div className="db-card-h">
        <div>
          <div className="db-card-eyebrow">Pattern Analysis</div>
          <div className="db-card-title">30-day patterns</div>
          <div className="db-card-sub">Across your last 50 trades</div>
        </div>
        <Ic.Spark style={{ color: 'var(--ds-text-sec)', flexShrink: 0, marginTop: 4 }}/>
      </div>
      <div className="db-card-body">
        {analysis ? (
          <div style={{ fontSize: 12.5, lineHeight: 1.65, whiteSpace: 'pre-wrap', color: 'var(--ds-text)' }}>
            {analysis}
          </div>
        ) : (
          <>
            {error && (
              <div className="db-coach-line warn" style={{ marginBottom: 12 }}>
                <span className="ico"><Ic.Warn /></span>
                <span>{error}</span>
              </div>
            )}
            <p style={{ fontSize: 12.5, color: 'var(--ds-text-sec)', lineHeight: 1.55, margin: '0 0 14px' }}>
              Best setups, psychological tendencies, and one concrete improvement — from your last 50 trades.
            </p>
            <button className="db-btn" style={{ width: '100%', justifyContent: 'center' }}
              onClick={run} disabled={analyzing}>
              <Ic.Spark />
              {analyzing ? 'Analyzing…' : 'Run Pattern Analysis'}
            </button>
          </>
        )}
      </div>
    </div>
  )
}

/* ── Tomorrow handoff ──────────────────────────────────────────────────────── */
function TomorrowCard() {
  const navigate = useNavigate()
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  const tomorrowLabel = tomorrow.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <div className="db-card db-reveal d4">
      <div className="db-card-h">
        <div>
          <div className="db-card-eyebrow">Tomorrow</div>
          <div className="db-card-title">{tomorrowLabel}</div>
        </div>
        <span className="db-badge live">Ready 06:30</span>
      </div>
      <div className="db-card-body" style={{ paddingTop: 6 }}>
        <p style={{ fontFamily: "'Newsreader', Georgia, serif", fontStyle: 'italic',
          margin: '0 0 14px', fontSize: 14, lineHeight: 1.6, color: 'var(--ds-text)' }}>
          Start fresh. Your morning plan is one click away.
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 0, marginBottom: 14 }}>
          {[
            { l: 'Market open', v: '09:15 IST' },
            { l: 'Morning Brief', v: 'Build your plan' },
            { l: 'Checklist', v: 'Pre-market routine' },
          ].map(({ l, v }) => (
            <div key={l} className="db-use-row">
              <span className="l">{l}</span>
              <span className="v">{v}</span>
            </div>
          ))}
        </div>
        <button className="db-btn primary" onClick={() => navigate('/app/morning-brief')}
          style={{ width: '100%', justifyContent: 'center', gap: 8 }}>
          <Ic.Morning /> Open Morning Brief
          <Ic.Arrow style={{ marginLeft: 'auto' }} />
        </button>
      </div>
    </div>
  )
}

/* ── Extra keyframes ───────────────────────────────────────────────────────── */
const _extraStyles = `
  @keyframes dbPulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.4;transform:scale(.85)}}
  @keyframes dbDot{from{opacity:.3;transform:translateY(0)}to{opacity:1;transform:translateY(-4px)}}
`

/* ── Main export ───────────────────────────────────────────────────────────── */
export default function Debrief() {
  injectDbStyles()

  if (!document.getElementById('db-extra-styles')) {
    const s = document.createElement('style')
    s.id = 'db-extra-styles'
    s.textContent = _extraStyles
    document.head.appendChild(s)
  }

  const navigate = useNavigate()
  const [trades, setTrades] = useState([])
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [debrief, setDebrief] = useState(null)
  const [debriefError, setDebriefError] = useState('')
  const [logTradeOpen, setLogTradeOpen] = useState(false)

  useEffect(() => {
    const today = new Date().toISOString().split('T')[0]
    api.get('/trades')
      .then(({ data }) => {
        setTrades(data.filter(t => t.date === today))
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  const session = trades.length ? calcSession(trades) : null

  const generateDebrief = async () => {
    setGenerating(true)
    setDebriefError('')
    try {
      const { data } = await api.post('/ai/debrief')
      setDebrief(data)
    } catch (err) {
      setDebriefError(err.response?.data?.detail || 'Failed to generate debrief')
    } finally {
      setGenerating(false)
    }
  }

  const today = new Date()
  const dateLabel = today.toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  })

  return (
    <div style={{ maxWidth: 1160 }}>
      {/* Page header */}
      <div className="db-header-row" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between',
        marginBottom: 28, paddingBottom: 20, borderBottom: '1px solid var(--ds-border)', gap: 16 }}>
        <div>
          <div style={{ fontFamily: 'var(--ds-mono)', fontSize: 10, fontWeight: 700, color: 'var(--ds-text-muted)',
            textTransform: 'uppercase', letterSpacing: '.14em', marginBottom: 6 }}>
            The edge
          </div>
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 600, letterSpacing: '-.3px', color: 'var(--ds-text)' }}>
            Debrief
          </h1>
          <div style={{ fontSize: 12.5, color: 'var(--ds-text-sec)', marginTop: 4 }}>
            {dateLabel} · Your honest read of today, before tomorrow gets here.
          </div>
        </div>
        <div className="db-header-actions" style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
          {!debrief && !generating && session && (
            <button className="db-btn primary" onClick={generateDebrief}
              style={{ gap: 8 }}>
              <Ic.Spark /> Generate Debrief
            </button>
          )}
          {debrief && (
            <button className="db-btn ghost" onClick={generateDebrief} disabled={generating}>
              <Ic.Refresh /> {generating ? 'Regenerating…' : 'Regenerate'}
            </button>
          )}
          <button className="db-btn ghost"><Ic.Share /> Share</button>
          <button className="db-btn ghost"><Ic.Download /> Export</button>
        </div>
      </div>

      {/* Loading */}
      {loading && (
        <div style={{ textAlign: 'center', padding: '64px 24px' }}>
          <div style={{ fontFamily: 'var(--ds-mono)', fontSize: 11, color: 'var(--ds-text-sec)',
            textTransform: 'uppercase', letterSpacing: '.12em' }}>
            Loading today's session…
          </div>
        </div>
      )}

      {/* Empty state */}
      {!loading && !session && (
        <div style={{ textAlign: 'center', padding: '64px 24px' }}>
          <div style={{ fontFamily: "'Newsreader', Georgia, serif", fontStyle: 'italic',
            fontSize: 22, color: 'var(--ds-text-sec)', marginBottom: 14 }}>
            No trades logged today.
          </div>
          <p style={{ color: 'var(--ds-text-sec)', fontSize: 13, marginBottom: 24, lineHeight: 1.6 }}>
            Log your trades throughout the session and come back here at the end of the day
            to generate your debrief.
          </p>
          <button className="db-btn primary" onClick={() => setLogTradeOpen(true)}
            style={{ gap: 8 }}>
            <Ic.Plus /> Log a Trade
          </button>
        </div>
      )}

      {/* Main layout */}
      {!loading && session && (
        <>
          <Hero session={session} debrief={debrief} />
          <KpiStrip session={session} />

          <div className="db-layout-cols" style={{
            display: 'grid', gridTemplateColumns: '1fr 300px', gap: 0,
          }}>
            {/* Left column */}
            <div style={{ minWidth: 0, paddingRight: 18 }}>
              <CoachCard
                debrief={debrief}
                generating={generating}
                onGenerate={generateDebrief}
                error={debriefError}
              />
              <TradeReplay trades={trades} />
              <JournalCard />
            </div>

            {/* Right column */}
            <div style={{ minWidth: 0 }}>
              <PatternCard />
              <RulesCard trades={trades} />
              <TomorrowCard />
            </div>
          </div>
        </>
      )}

      {/* Log Trade modal overlay */}
      {logTradeOpen && (
        <div
          onClick={() => setLogTradeOpen(false)}
          style={{
            position: 'fixed', inset: 0, zIndex: 1500,
            background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(4px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >
          <div onClick={e => e.stopPropagation()}>
            <TradeLogger onClose={() => {
              setLogTradeOpen(false)
              const today = new Date().toISOString().split('T')[0]
              api.get('/trades').then(({ data }) => setTrades(data.filter(t => t.date === today)))
            }} />
          </div>
        </div>
      )}
    </div>
  )
}
