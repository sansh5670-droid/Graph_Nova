import { useState, useEffect, useRef } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useJournal } from '../context/JournalContext.jsx'

const MARKET_ICONS = { stocks: '📈', options: '⚡', futures: '🔮', crypto: '₿', forex: '💱', other: '📊' }

function LogoIcon({ size = 32 }) {
  return (
    <svg width={size} height={size} viewBox="45 48 170 210" xmlns="http://www.w3.org/2000/svg">
      <line x1="68" y1="188" x2="68" y2="196" stroke="#9FE1CB" strokeWidth="2" strokeLinecap="round"/>
      <rect x="61" y="196" width="14" height="22" rx="2" fill="#9FE1CB" opacity="0.45"/>
      <line x1="68" y1="218" x2="68" y2="228" stroke="#9FE1CB" strokeWidth="2" strokeLinecap="round" opacity="0.45"/>
      <line x1="96" y1="170" x2="96" y2="178" stroke="#9FE1CB" strokeWidth="2" strokeLinecap="round" opacity="0.6"/>
      <rect x="89" y="178" width="14" height="40" rx="2" fill="#9FE1CB" opacity="0.6"/>
      <line x1="96" y1="218" x2="96" y2="230" stroke="#9FE1CB" strokeWidth="2" strokeLinecap="round" opacity="0.6"/>
      <line x1="124" y1="148" x2="124" y2="156" stroke="#5DCAA5" strokeWidth="2" strokeLinecap="round" opacity="0.75"/>
      <rect x="117" y="156" width="14" height="62" rx="2" fill="#5DCAA5" opacity="0.75"/>
      <line x1="124" y1="218" x2="124" y2="232" stroke="#5DCAA5" strokeWidth="2" strokeLinecap="round" opacity="0.75"/>
      <line x1="152" y1="122" x2="152" y2="130" stroke="#1D9E75" strokeWidth="2" strokeLinecap="round"/>
      <rect x="145" y="130" width="14" height="88" rx="2" fill="#1D9E75"/>
      <line x1="152" y1="218" x2="152" y2="234" stroke="#1D9E75" strokeWidth="2" strokeLinecap="round"/>
      <line x1="180" y1="90" x2="180" y2="98" stroke="#0F6E56" strokeWidth="2" strokeLinecap="round"/>
      <rect x="173" y="98" width="14" height="120" rx="2" fill="#0F6E56"/>
      <line x1="180" y1="218" x2="180" y2="238" stroke="#0F6E56" strokeWidth="2" strokeLinecap="round"/>
      <polyline points="68,186 96,168 124,146 152,120 180,88" fill="none" stroke="#0F6E56" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="4 4" opacity="0.35"/>
      <circle cx="180" cy="76" r="18" fill="#1D9E75" opacity="0.08"/>
      <circle cx="180" cy="76" r="8" fill="#0F6E56"/>
      <circle cx="180" cy="76" r="4" fill="#E1F5EE"/>
      <line x1="180" y1="54" x2="180" y2="63" stroke="#1D9E75" strokeWidth="2" strokeLinecap="round"/>
      <line x1="197" y1="59" x2="191" y2="65" stroke="#1D9E75" strokeWidth="2" strokeLinecap="round"/>
      <line x1="202" y1="76" x2="193" y2="76" stroke="#1D9E75" strokeWidth="2" strokeLinecap="round"/>
      <line x1="197" y1="93" x2="191" y2="87" stroke="#1D9E75" strokeWidth="2" strokeLinecap="round"/>
      <line x1="163" y1="59" x2="169" y2="65" stroke="#1D9E75" strokeWidth="2" strokeLinecap="round"/>
      <line x1="158" y1="76" x2="167" y2="76" stroke="#1D9E75" strokeWidth="2" strokeLinecap="round"/>
      <line x1="163" y1="93" x2="169" y2="87" stroke="#1D9E75" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  )
}

export default function Navbar() {
  const navigate = useNavigate()
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const { journals, activeJournal, switchJournal } = useJournal()
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const dropdownRef = useRef(null)

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    localStorage.removeItem('activeJournalId')
    navigate('/login')
  }

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false)
      }
    }
    if (dropdownOpen) document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [dropdownOpen])

  return (
    <nav className="navbar">
      <NavLink to="/app/" className="navbar-brand">
        <LogoIcon size={36} />
        <span style={{ fontSize: 15, fontWeight: 700, letterSpacing: '-0.3px' }}>
          <span style={{ color: '#0F6E56' }}>Graph</span><span style={{ color: '#1D9E75' }}>Nova</span>
        </span>
      </NavLink>

      <div className="navbar-nav">
        <NavLink to="/app/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>Dashboard</NavLink>
        <NavLink to="/app/log" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>Log Trade</NavLink>
        <NavLink to="/app/analytics" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>Analytics</NavLink>
        <NavLink to="/app/morning-brief" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>Morning Brief</NavLink>
        <NavLink to="/app/debrief" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>Debrief</NavLink>
      </div>

      {/* Journal switcher */}
      <div ref={dropdownRef} style={{ position: 'relative', marginLeft: 'auto', marginRight: 12 }}>
        <button
          onClick={() => setDropdownOpen(v => !v)}
          style={{
            display: 'flex', alignItems: 'center', gap: 7,
            padding: '5px 12px', borderRadius: 8,
            background: dropdownOpen ? 'var(--surface-raised)' : 'transparent',
            border: '1px solid var(--border)',
            cursor: 'pointer', fontSize: 13, fontWeight: 500,
            color: 'var(--text-primary)', transition: 'background 0.15s',
          }}
        >
          {activeJournal && (
            <span style={{
              width: 8, height: 8, borderRadius: '50%',
              background: activeJournal.color || '#1D9E75',
              flexShrink: 0, display: 'inline-block',
            }} />
          )}
          <span>
            {activeJournal
              ? `${MARKET_ICONS[activeJournal.market_type] || '📊'} ${activeJournal.name}`
              : 'Select journal'}
          </span>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.5, transform: dropdownOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }}>
            <polyline points="6 9 12 15 18 9"/>
          </svg>
        </button>

        {dropdownOpen && (
          <div style={{
            position: 'absolute', top: 'calc(100% + 6px)', right: 0,
            minWidth: 200, background: 'var(--surface)', border: '1px solid var(--border)',
            borderRadius: 10, boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
            zIndex: 1000, overflow: 'hidden',
          }}>
            {journals.length === 0 && (
              <div style={{ padding: '10px 14px', fontSize: 13, color: 'var(--text-muted)' }}>No journals yet</div>
            )}
            {journals.map(j => (
              <button
                key={j.id}
                onClick={() => { switchJournal(j); setDropdownOpen(false) }}
                style={{
                  display: 'flex', alignItems: 'center', gap: 9,
                  width: '100%', padding: '9px 14px', border: 'none',
                  background: activeJournal?.id === j.id ? 'var(--surface-raised)' : 'transparent',
                  cursor: 'pointer', fontSize: 13, color: 'var(--text-primary)', textAlign: 'left',
                  transition: 'background 0.1s',
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-raised)'}
                onMouseLeave={e => e.currentTarget.style.background = activeJournal?.id === j.id ? 'var(--surface-raised)' : 'transparent'}
              >
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: j.color || '#1D9E75', flexShrink: 0, display: 'inline-block' }} />
                <span style={{ flex: 1 }}>{MARKET_ICONS[j.market_type] || '📊'} {j.name}</span>
                {activeJournal?.id === j.id && (
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#1D9E75" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                )}
              </button>
            ))}
            <div style={{ borderTop: '1px solid var(--border)' }}>
              <button
                onClick={() => { setDropdownOpen(false); navigate('/app/setup') }}
                style={{
                  display: 'flex', alignItems: 'center', gap: 7,
                  width: '100%', padding: '9px 14px', border: 'none',
                  background: 'transparent', cursor: 'pointer',
                  fontSize: 13, color: 'var(--green)', textAlign: 'left',
                  transition: 'background 0.1s',
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-raised)'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              >
                <span style={{ fontSize: 14 }}>＋</span> New journal
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="navbar-right">
        <span className="navbar-user">@{user.username}</span>
        <button className="btn btn-secondary btn-sm" onClick={logout}>Sign out</button>
      </div>
    </nav>
  )
}
