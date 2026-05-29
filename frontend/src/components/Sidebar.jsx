import { useState, useEffect, useRef } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useJournal } from '../context/JournalContext.jsx'
import { useSidebar } from '../context/SidebarContext.jsx'
import { useTheme } from '../hooks/useTheme.js'
import api from '../api.js'
import LogoMark from './LogoMark.jsx'

const MARKET_ICONS = { stocks: '📈', options: '⚡', futures: '🔮', crypto: '₿', forex: '💱', other: '📊' }

/* ── Nav Icons ───────────────────────────────────────────────── */
const Icons = {
  Dashboard: (p) => (
    <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" {...p}>
      <rect x="2" y="2" width="5" height="6" rx="1" />
      <rect x="9" y="2" width="5" height="4" rx="1" />
      <rect x="2" y="10" width="5" height="4" rx="1" />
      <rect x="9" y="8" width="5" height="6" rx="1" />
    </svg>
  ),
  PastTrades: (p) => (
    <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" {...p}>
      <path d="M2 4h12M2 8h8M2 12h5" strokeLinecap="round" />
    </svg>
  ),
  Analytics: (p) => (
    <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" {...p}>
      <path d="M2 13h12M4 10v3M7 6v7M10 8v5M13 3v10" strokeLinecap="round" />
    </svg>
  ),
  Morning: (p) => (
    <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" {...p}>
      <circle cx="8" cy="10" r="3" />
      <path d="M8 3v1.5M3.5 5.5l1 1M12.5 5.5l-1 1M1.5 10H3M13 10h1.5" strokeLinecap="round" />
    </svg>
  ),
  Debrief: (p) => (
    <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" {...p}>
      <path d="M3 3h7l3 3v7a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" />
      <path d="M5 8h6M5 11h4" strokeLinecap="round" />
    </svg>
  ),
  Calendar: (p) => (
    <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" {...p}>
      <rect x="2" y="3.5" width="12" height="11" rx="1.5" />
      <path d="M2 6.5h12" />
      <path d="M5 2v3M11 2v3" strokeLinecap="round" />
      <rect x="5" y="9" width="2" height="2" rx="0.3" fill="currentColor" stroke="none" />
    </svg>
  ),
  Journal: (p) => (
    <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" {...p}>
      <path d="M3 2.5h9a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V3.5a1 1 0 0 1 1-1z" />
      <path d="M5 2.5v11" />
      <path d="M8 6h3M8 9h3" strokeLinecap="round" />
    </svg>
  ),
  Checklist: (p) => (
    <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" {...p}>
      {/* clipboard body */}
      <rect x="3" y="3.5" width="10" height="11" rx="1.5" />
      {/* clip tab */}
      <path d="M6 3.5 L6 2.5 Q6 1.5 8 1.5 Q10 1.5 10 2.5 L10 3.5" strokeLinecap="round" strokeLinejoin="round" />
      {/* checkmark */}
      <path d="M5.5 9 L7.2 10.8 L11 6.5" strokeLinecap="round" strokeLinejoin="round" />
      {/* small line below */}
      <path d="M5.5 12.5 h4" strokeLinecap="round" />
    </svg>
  ),
  Strategies: (p) => (
    <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" {...p}>
      <circle cx="8" cy="8" r="6" />
      <circle cx="8" cy="8" r="3.5" />
      <circle cx="8" cy="8" r="1" fill="currentColor" stroke="none" />
    </svg>
  ),
  Referral: (p) => (
    <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" {...p}>
      <path d="M8 2v2M8 12v2M2 8h2M12 8h2" strokeLinecap="round"/>
      <path d="M4.1 4.1l1.4 1.4M10.5 10.5l1.4 1.4M4.1 11.9l1.4-1.4M10.5 5.5l1.4-1.4" strokeLinecap="round"/>
      <circle cx="8" cy="8" r="2.5"/>
    </svg>
  ),
  Pricing: (p) => (
    <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" {...p}>
      <path d="M2.5 10.5L10.5 2.5l3 3-8 8z" strokeLinecap="round" strokeLinejoin="round"/>
      <circle cx="7" cy="7" r="1.2" fill="currentColor" stroke="none"/>
      <path d="M2.5 13.5h11" strokeLinecap="round"/>
    </svg>
  ),
  Portfolios: (p) => (
    <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" {...p}>
      <rect x="1.5" y="5" width="5.5" height="9" rx="1.2"/>
      <rect x="9" y="2" width="5.5" height="12" rx="1.2"/>
      <rect x="1.5" y="1.5" width="5.5" height="2" rx="0.8"/>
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

/* ── Nudge dot component ─────────────────────────────────────── */
function NudgeDot({ color, pulse }) {
  return (
    <span style={{
      position: 'relative',
      width: 7, height: 7, borderRadius: '50%',
      background: color,
      flexShrink: 0,
      display: 'inline-block',
    }}>
      {pulse && (
        <span style={{
          position: 'absolute', inset: -2, borderRadius: '50%',
          background: color,
          opacity: 0.35,
          animation: 'nudge-ping 1.6s ease-in-out infinite',
        }} />
      )}
    </span>
  )
}

/* ── Hamburger Icon ──────────────────────────────────────────── */
function HamburgerIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <line x1="3" y1="5" x2="17" y2="5" />
      <line x1="3" y1="10" x2="17" y2="10" />
      <line x1="3" y1="15" x2="17" y2="15" />
    </svg>
  )
}

/* ── Close Icon ──────────────────────────────────────────────── */
function CloseIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <line x1="3" y1="3" x2="13" y2="13" />
      <line x1="13" y1="3" x2="3" y2="13" />
    </svg>
  )
}

/* ── Main Sidebar ────────────────────────────────────────────── */
export default function Sidebar() {
  const navigate = useNavigate()
  const { journals, activeJournal, switchJournal } = useJournal()
  const { theme, toggle } = useTheme()
  const [portfolioOpen, setPortfolioOpen] = useState(false)
  const portfolioRef = useRef(null)
  const { mobileOpen, setMobileOpen } = useSidebar()

  // ── Contextual nudges ────────────────────────────────────────
  const [nudges, setNudges] = useState({})

  useEffect(() => {
    // Inject pulse keyframe once
    if (!document.getElementById('nudge-ping-style')) {
      const s = document.createElement('style')
      s.id = 'nudge-ping-style'
      s.textContent = `
        @keyframes nudge-ping {
          0%,100% { transform: scale(1); opacity: 0.35; }
          50% { transform: scale(2.2); opacity: 0; }
        }
      `
      document.head.appendChild(s)
    }

    const compute = async () => {
      const now = new Date()
      const mins = now.getHours() * 60 + now.getMinutes()
      const result = {}

      // Morning Brief: orange pulsing dot if 8:00–15:30 and no plan saved today
      if (mins >= 8 * 60 && mins < 15 * 60 + 30) {
        try {
          await api.get('/ai/morning-brief')
          // Plan exists — no nudge
        } catch {
          // 404 or no plan → show nudge
          result['Morning Brief'] = { color: '#f59e0b', pulse: true, title: 'Plan not written yet' }
        }
      }

      // Debrief: green dot after 15:30 (market closed — time to debrief)
      if (mins >= 15 * 60 + 30) {
        result['Debrief'] = { color: 'var(--ds-green)', pulse: false, title: 'Market closed — debrief ready' }
      }

      setNudges(result)
    }

    compute()
    const id = setInterval(compute, 60_000) // refresh every minute
    return () => clearInterval(id)
  }, [])

  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const initial = (user.username || 'U')[0].toUpperCase()

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    localStorage.removeItem('activeJournalId')
    navigate('/login')
  }

  // Close portfolio dropdown on outside click
  useEffect(() => {
    function handleClick(e) {
      if (portfolioRef.current && !portfolioRef.current.contains(e.target)) {
        setPortfolioOpen(false)
      }
    }
    if (portfolioOpen) document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [portfolioOpen])

  const NAV_GROUPS = [
    {
      label: 'Workspace',
      items: [
        { label: 'Dashboard',   path: '/app/',              Icon: Icons.Dashboard,  end: true },
        { label: 'Trades',      path: '/app/trades',        Icon: Icons.PastTrades },
        { label: 'Analytics',   path: '/app/analytics',     Icon: Icons.Analytics },
        { label: 'Calendar',    path: '/app/calendar',      Icon: Icons.Calendar },
      ],
    },
    {
      label: 'Daily',
      items: [
        { label: 'Morning Brief', path: '/app/morning-brief', Icon: Icons.Morning },
        { label: 'Checklist',     path: '/app/checklist',     Icon: Icons.Checklist },
        { label: 'Debrief',       path: '/app/debrief',       Icon: Icons.Debrief },
        { label: 'Journal',       path: '/app/journal',       Icon: Icons.Journal },
      ],
    },
    {
      label: 'Tools',
      items: [
        { label: 'Strategies',  path: '/app/strategies',    Icon: Icons.Strategies },
        { label: 'Referral',    path: '/app/referral',      Icon: Icons.Referral   },
      ],
    },
  ]

  const Chevron = () => (
    <svg width="10" height="10" viewBox="0 0 10 10" fill="none"
      stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
      <polyline points="4 2 7 5 4 8" />
    </svg>
  )

  const activeColor = activeJournal?.color || 'var(--sb-green)'
  const activeMktIcon = MARKET_ICONS[activeJournal?.market_type] || '📊'

  // Close sidebar when navigating on mobile
  const closeMobile = () => setMobileOpen(false)

  return (
    <>
      {/* Backdrop */}
      {mobileOpen && (
        <div className="gn-mob-backdrop" onClick={closeMobile} aria-hidden="true" />
      )}

    <aside className={`gn-sidebar${mobileOpen ? ' gn-sidebar-open' : ''}`}>
      {/* Mobile close button */}
      <button
        className="gn-mob-close"
        onClick={closeMobile}
        aria-label="Close navigation"
      >
        <CloseIcon />
      </button>

      {/* Brand */}
      <div className="gn-sidebar-brand">
        <LogoMark size={26} />
        <span className="gn-sidebar-brand-text">
          <span className="gn-brand-graph">Graph</span>Nova
        </span>
      </div>

      {/* ── Portfolio switcher (under logo) ──────────────────── */}
      <div ref={portfolioRef} style={{ position: 'relative', marginBottom: 16 }}>
        <button
          onClick={() => setPortfolioOpen(v => !v)}
          style={{
            width: '100%', display: 'flex', alignItems: 'center', gap: 8,
            padding: '8px 10px', borderRadius: 8, cursor: 'pointer',
            background: portfolioOpen ? 'var(--sb-surface-2)' : 'rgba(255,255,255,0.03)',
            border: `1px solid ${portfolioOpen ? activeColor + '55' : 'var(--sb-border)'}`,
            transition: 'background 0.15s, border-color 0.15s',
          }}
          onMouseEnter={e => { e.currentTarget.style.background = 'var(--sb-surface-2)' }}
          onMouseLeave={e => { if (!portfolioOpen) e.currentTarget.style.background = 'rgba(255,255,255,0.03)' }}
        >
          {/* Color dot */}
          <span style={{
            width: 8, height: 8, borderRadius: '50%', flexShrink: 0,
            background: activeColor,
            boxShadow: `0 0 6px ${activeColor}88`,
          }} />
          {/* Icon + name */}
          <span style={{ fontSize: 13, flex: 1, textAlign: 'left', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--sb-text-primary)', fontWeight: 500 }}>
            {activeJournal
              ? <>{activeMktIcon} {activeJournal.name}</>
              : <span style={{ color: 'var(--sb-text-secondary)' }}>Select portfolio</span>}
          </span>
          {/* Chevron */}
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
            style={{ opacity: 0.4, flexShrink: 0, transform: portfolioOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s', color: 'var(--sb-text-secondary)' }}>
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>

        {/* Dropdown */}
        {portfolioOpen && (
          <div style={{
            position: 'absolute', top: 'calc(100% + 4px)', left: 0, right: 0, zIndex: 100,
            background: 'var(--sb-bg)', border: '1px solid var(--sb-border)',
            borderRadius: 9, overflow: 'hidden',
            boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
          }}>
            {journals.length === 0 && (
              <div style={{ padding: '12px 14px', fontSize: 12, color: 'var(--sb-text-secondary)' }}>No portfolios yet</div>
            )}
            {journals.map(j => {
              const isActive = activeJournal?.id === j.id
              return (
                <button key={j.id}
                  onClick={() => { switchJournal(j); setPortfolioOpen(false) }}
                  style={{
                    width: '100%', display: 'flex', alignItems: 'center', gap: 8,
                    padding: '9px 12px', background: isActive ? 'rgba(255,255,255,0.04)' : 'none',
                    border: 'none', cursor: 'pointer', transition: 'background 0.1s',
                    borderBottom: '1px solid var(--sb-border)',
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--sb-surface-2)'}
                  onMouseLeave={e => e.currentTarget.style.background = isActive ? 'rgba(255,255,255,0.04)' : 'none'}
                >
                  <span style={{ width: 7, height: 7, borderRadius: '50%', background: j.color || 'var(--sb-green)', flexShrink: 0 }} />
                  <span style={{ flex: 1, fontSize: 12, color: 'var(--sb-text-primary)', textAlign: 'left', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {MARKET_ICONS[j.market_type] || '📊'} {j.name}
                  </span>
                  {isActive && (
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="var(--sb-green)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  )}
                </button>
              )
            })}
            {/* Manage / New */}
            <button
              onClick={() => { setPortfolioOpen(false); navigate('/app/portfolios') }}
              style={{
                width: '100%', display: 'flex', alignItems: 'center', gap: 7,
                padding: '9px 12px', background: 'none', border: 'none',
                cursor: 'pointer', transition: 'background 0.1s',
              }}
              onMouseEnter={e => e.currentTarget.style.background = 'var(--sb-surface-2)'}
              onMouseLeave={e => e.currentTarget.style.background = 'none'}
            >
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="var(--sb-green)" strokeWidth="2" strokeLinecap="round">
                <path d="M8 2v12M2 8h12" />
              </svg>
              <span style={{ fontSize: 12, color: 'var(--sb-green)', fontWeight: 600 }}>Manage portfolios</span>
            </button>
          </div>
        )}
      </div>

      {/* Nav groups */}
      <nav className="gn-sidebar-nav" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        {NAV_GROUPS.map(group => (
          <div key={group.label} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <div className="gn-sidebar-section-label">{group.label}</div>
            {group.items.map(({ label, path, Icon, end }) => (
              <NavLink
                key={label}
                to={path}
                end={end}
                className={({ isActive }) => `gn-nav-item${isActive ? ' active' : ''}`}
                title={nudges[label]?.title}
                onClick={closeMobile}
              >
                {({ isActive }) => (
                  <>
                    {isActive && <span className="gn-nav-accent" />}
                    <span className="gn-nav-icon"><Icon /></span>
                    <span style={{ flex: 1 }}>{label}</span>
                    {nudges[label] && !isActive && (
                      <NudgeDot color={nudges[label].color} pulse={nudges[label].pulse} />
                    )}
                    <span className="gn-nav-chev"><Chevron /></span>
                  </>
                )}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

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
        {/* Settings gear */}
        <button
          onClick={() => navigate('/app/settings')}
          title="Settings"
          style={{
            background: 'none', border: 'none', padding: 4, cursor: 'pointer',
            color: 'var(--sb-text-secondary)', borderRadius: 6, flexShrink: 0,
            display: 'grid', placeItems: 'center',
            transition: 'color 0.15s, background 0.15s',
          }}
          onMouseEnter={e => { e.currentTarget.style.color = 'var(--sb-text-primary)'; e.currentTarget.style.background = 'var(--sb-surface-2)' }}
          onMouseLeave={e => { e.currentTarget.style.color = 'var(--sb-text-secondary)'; e.currentTarget.style.background = 'none' }}
        >
          <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
            <circle cx="8" cy="8" r="2.5" />
            <path d="M8 1.5v1.2M8 13.3v1.2M1.5 8h1.2M13.3 8h1.2M3.4 3.4l.85.85M11.75 11.75l.85.85M3.4 12.6l.85-.85M11.75 4.25l.85-.85" strokeLinecap="round"/>
          </svg>
        </button>
      </div>
    </aside>

    {/* ── Bottom nav bar — mobile only ────────────────────────── */}
    <nav className="gn-bottom-nav" aria-label="Bottom navigation">
      <NavLink to="/app/" end className={({ isActive }) => `gn-bn-item${isActive ? ' active' : ''}`} onClick={closeMobile}>
        <Icons.Dashboard />
        <span>Dashboard</span>
      </NavLink>
      <NavLink to="/app/trades" className={({ isActive }) => `gn-bn-item${isActive ? ' active' : ''}`} onClick={closeMobile}>
        <Icons.PastTrades />
        <span>Trades</span>
      </NavLink>
      <NavLink to="/app/morning-brief" className={({ isActive }) => `gn-bn-item${isActive ? ' active' : ''}`} onClick={closeMobile}>
        <Icons.Morning />
        <span>Brief</span>
      </NavLink>
      <NavLink to="/app/debrief" className={({ isActive }) => `gn-bn-item${isActive ? ' active' : ''}`} onClick={closeMobile}>
        <Icons.Debrief />
        <span>Debrief</span>
      </NavLink>
      <NavLink to="/app/analytics" className={({ isActive }) => `gn-bn-item${isActive ? ' active' : ''}`} onClick={closeMobile}>
        <Icons.Analytics />
        <span>Analytics</span>
      </NavLink>
    </nav>
    </>
  )
}
