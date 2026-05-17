import { useState, useEffect, useRef } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useJournal } from '../context/JournalContext.jsx'
import { useTheme } from '../hooks/useTheme.js'

const MARKET_ICONS = { stocks: '📈', options: '⚡', futures: '🔮', crypto: '₿', forex: '💱', other: '📊' }

/* ── LogoMark (5 ascending candles + nova burst) ─────────────── */
function LogoMark({ size = 26 }) {
  return (
    <svg width={size} height={size} viewBox="50 50 160 195" aria-hidden="true" style={{ display: 'block', flexShrink: 0 }}>
      <line x1="50" y1="242" x2="202" y2="242" stroke="#1D9E75" strokeWidth="1.2" strokeLinecap="round" opacity="0.2" />
      <line x1="68" y1="188" x2="68" y2="196" stroke="#9FE1CB" strokeWidth="2" strokeLinecap="round" />
      <rect x="61" y="196" width="14" height="22" rx="2" fill="#9FE1CB" opacity="0.45" />
      <line x1="68" y1="218" x2="68" y2="228" stroke="#9FE1CB" strokeWidth="2" strokeLinecap="round" opacity="0.45" />
      <line x1="96" y1="170" x2="96" y2="178" stroke="#9FE1CB" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
      <rect x="89" y="178" width="14" height="40" rx="2" fill="#9FE1CB" opacity="0.6" />
      <line x1="96" y1="218" x2="96" y2="230" stroke="#9FE1CB" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
      <line x1="124" y1="148" x2="124" y2="156" stroke="#5DCAA5" strokeWidth="2" strokeLinecap="round" opacity="0.75" />
      <rect x="117" y="156" width="14" height="62" rx="2" fill="#5DCAA5" opacity="0.75" />
      <line x1="124" y1="218" x2="124" y2="232" stroke="#5DCAA5" strokeWidth="2" strokeLinecap="round" opacity="0.75" />
      <line x1="152" y1="122" x2="152" y2="130" stroke="#1D9E75" strokeWidth="2" strokeLinecap="round" />
      <rect x="145" y="130" width="14" height="88" rx="2" fill="#1D9E75" />
      <line x1="152" y1="218" x2="152" y2="234" stroke="#1D9E75" strokeWidth="2" strokeLinecap="round" />
      <line x1="180" y1="90" x2="180" y2="98" stroke="#0F6E56" strokeWidth="2" strokeLinecap="round" />
      <rect x="173" y="98" width="14" height="120" rx="2" fill="#0F6E56" />
      <line x1="180" y1="218" x2="180" y2="238" stroke="#0F6E56" strokeWidth="2" strokeLinecap="round" />
      <polyline points="68,186 96,168 124,146 152,120 180,88" fill="none" stroke="#0F6E56" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="4 4" opacity="0.4" />
      <circle cx="180" cy="76" r="18" fill="#1D9E75" opacity="0.08" />
      <circle cx="180" cy="76" r="8" fill="#0F6E56" />
      <circle cx="180" cy="76" r="4" fill="#E1F5EE" />
      <line x1="180" y1="54" x2="180" y2="63" stroke="#1D9E75" strokeWidth="2" strokeLinecap="round" />
      <line x1="197" y1="59" x2="191" y2="65" stroke="#1D9E75" strokeWidth="2" strokeLinecap="round" />
      <line x1="202" y1="76" x2="193" y2="76" stroke="#1D9E75" strokeWidth="2" strokeLinecap="round" />
      <line x1="197" y1="93" x2="191" y2="87" stroke="#1D9E75" strokeWidth="2" strokeLinecap="round" />
      <line x1="163" y1="59" x2="169" y2="65" stroke="#1D9E75" strokeWidth="2" strokeLinecap="round" />
      <line x1="158" y1="76" x2="167" y2="76" stroke="#1D9E75" strokeWidth="2" strokeLinecap="round" />
      <line x1="163" y1="93" x2="169" y2="87" stroke="#1D9E75" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

/* ── Nav Icons ───────────────────────────────────────────────── */
const Icons = {
  Dashboard: (p) => (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" {...p}>
      <rect x="2" y="2" width="5" height="6" rx="1" />
      <rect x="9" y="2" width="5" height="4" rx="1" />
      <rect x="2" y="10" width="5" height="4" rx="1" />
      <rect x="9" y="8" width="5" height="6" rx="1" />
    </svg>
  ),
  PastTrades: (p) => (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" {...p}>
      <path d="M2 4h12M2 8h8M2 12h5" strokeLinecap="round" />
    </svg>
  ),
  Analytics: (p) => (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" {...p}>
      <path d="M2 13h12M4 10v3M7 6v7M10 8v5M13 3v10" strokeLinecap="round" />
    </svg>
  ),
  Morning: (p) => (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" {...p}>
      <circle cx="8" cy="10" r="3" />
      <path d="M8 3v1.5M3.5 5.5l1 1M12.5 5.5l-1 1M1.5 10H3M13 10h1.5" strokeLinecap="round" />
    </svg>
  ),
  Debrief: (p) => (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" {...p}>
      <path d="M3 3h7l3 3v7a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" />
      <path d="M5 8h6M5 11h4" strokeLinecap="round" />
    </svg>
  ),
}

/* ── Theme Switch (sliding pill) ─────────────────────────────── */
function ThemeSwitch({ theme, onToggle }) {
  const isDark = theme === 'dark'
  return (
    <button
      onClick={onToggle}
      aria-label="Toggle theme"
      style={{
        position: 'relative',
        width: 44,
        height: 22,
        borderRadius: 999,
        border: '1px solid var(--sb-border)',
        background: isDark ? '#1f1f1f' : '#d4d4d4',
        cursor: 'pointer',
        padding: 0,
        display: 'inline-flex',
        alignItems: 'center',
        flexShrink: 0,
        transition: 'background 0.18s, border-color 0.18s',
      }}
    >
      <span style={{
        position: 'absolute', left: 6, top: '50%', transform: 'translateY(-50%)',
        fontSize: 10, lineHeight: 1, pointerEvents: 'none',
        color: isDark ? '#333' : 'var(--sb-text-secondary)',
      }}>☀</span>
      <span style={{
        position: 'absolute', right: 6, top: '50%', transform: 'translateY(-50%)',
        fontSize: 10, lineHeight: 1, pointerEvents: 'none',
        color: isDark ? 'var(--sb-text-secondary)' : '#aaa',
      }}>☾</span>
      <span style={{
        position: 'absolute',
        top: 2,
        left: isDark ? 22 : 2,
        width: 16,
        height: 16,
        borderRadius: '50%',
        background: isDark ? '#f0f0f0' : '#ffffff',
        boxShadow: '0 0 0 1px rgba(0,0,0,0.08)',
        transition: 'left 0.22s cubic-bezier(.4,.1,.2,1)',
      }} />
    </button>
  )
}

/* ── Main Sidebar ────────────────────────────────────────────── */
export default function Sidebar() {
  const navigate = useNavigate()
  const { journals, activeJournal, switchJournal } = useJournal()
  const { theme, toggle } = useTheme()
  const [journalOpen, setJournalOpen] = useState(false)
  const journalRef = useRef(null)

  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const initial = (user.username || 'U')[0].toUpperCase()

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    localStorage.removeItem('activeJournalId')
    navigate('/login')
  }

  // Close journal dropdown on outside click
  useEffect(() => {
    function handleClick(e) {
      if (journalRef.current && !journalRef.current.contains(e.target)) {
        setJournalOpen(false)
      }
    }
    if (journalOpen) document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [journalOpen])

  const NAV = [
    { label: 'Dashboard',     path: '/app/',              Icon: Icons.Dashboard, end: true },
    { label: 'Past Trades',   path: '/app/trades',        Icon: Icons.PastTrades },
    { label: 'Analytics',     path: '/app/analytics',     Icon: Icons.Analytics },
    { label: 'Morning Brief', path: '/app/morning-brief', Icon: Icons.Morning },
    { label: 'Debrief',       path: '/app/debrief',       Icon: Icons.Debrief },
  ]

  return (
    <aside className="gn-sidebar">
      {/* Brand */}
      <div className="gn-sidebar-brand">
        <LogoMark size={26} />
        <span className="gn-sidebar-brand-text">GraphNova</span>
      </div>

      {/* Section label */}
      <div className="gn-sidebar-section-label">Workspace</div>

      {/* Nav items */}
      <nav className="gn-sidebar-nav">
        {NAV.map(({ label, path, Icon, end }) => (
          <NavLink
            key={path}
            to={path}
            end={end}
            className={({ isActive }) => `gn-nav-item${isActive ? ' active' : ''}`}
          >
            {({ isActive }) => (
              <>
                {isActive && <span className="gn-nav-accent" />}
                <span className="gn-nav-icon"><Icon /></span>
                <span>{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Journal switcher */}
      {journals.length > 0 && (
        <>
          <div className="gn-sidebar-section-label" style={{ marginTop: 20 }}>Journals</div>
          <div ref={journalRef} style={{ position: 'relative' }}>
            <button
              className="gn-journal-switcher"
              onClick={() => setJournalOpen(v => !v)}
            >
              {activeJournal && (
                <span style={{
                  width: 7, height: 7, borderRadius: '50%',
                  background: activeJournal.color || 'var(--sb-green)',
                  flexShrink: 0,
                }} />
              )}
              <span style={{ flex: 1, textAlign: 'left', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {activeJournal
                  ? `${MARKET_ICONS[activeJournal.market_type] || '📊'} ${activeJournal.name}`
                  : 'Select journal'}
              </span>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
                style={{ opacity: 0.5, flexShrink: 0, transform: journalOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }}>
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>

            {journalOpen && (
              <div className="gn-journal-dropdown">
                {journals.map(j => (
                  <button
                    key={j.id}
                    className={`gn-journal-item${activeJournal?.id === j.id ? ' active' : ''}`}
                    onClick={() => { switchJournal(j); setJournalOpen(false) }}
                  >
                    <span style={{ width: 7, height: 7, borderRadius: '50%', background: j.color || 'var(--sb-green)', flexShrink: 0 }} />
                    <span style={{ flex: 1 }}>{MARKET_ICONS[j.market_type] || '📊'} {j.name}</span>
                    {activeJournal?.id === j.id && (
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--sb-green)" strokeWidth="2.5">
                        <polyline points="20 6 9 17 4 12" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </button>
                ))}
                <div style={{ borderTop: '1px solid var(--sb-border)' }}>
                  <button
                    className="gn-journal-new"
                    onClick={() => { setJournalOpen(false); navigate('/app/setup') }}
                  >
                    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                      <path d="M8 2v12M2 8h12" />
                    </svg>
                    New journal
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* Spacer */}
      <div style={{ flex: 1 }} />

      {/* Live market status */}
      <div className="gn-market-status">
        <span className="gn-live-dot" />
        <span>MARKET OPEN · NSE</span>
      </div>

      {/* Theme switch row */}
      <div className="gn-sidebar-theme-row">
        <span style={{ fontSize: 12, color: 'var(--sb-text-secondary)' }}>
          {theme === 'dark' ? 'Dark' : 'Light'} mode
        </span>
        <ThemeSwitch theme={theme} onToggle={toggle} />
      </div>

      {/* User card */}
      <div className="gn-sidebar-user">
        <div className="gn-user-avatar">{initial}</div>
        <div style={{ flex: 1, overflow: 'hidden' }}>
          <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--sb-text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {user.username || 'trader'}
          </div>
          <button
            onClick={logout}
            style={{
              background: 'none', border: 'none', padding: 0, cursor: 'pointer',
              fontSize: 11, color: 'var(--sb-text-secondary)',
            }}
          >
            Sign out
          </button>
        </div>
      </div>
    </aside>
  )
}
