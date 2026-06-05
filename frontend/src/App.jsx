import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { JournalProvider, useJournal } from './context/JournalContext.jsx'
import { SidebarProvider, useSidebar } from './context/SidebarContext.jsx'
import Login from './components/Login.jsx'
import Sidebar from './components/Sidebar.jsx'
import Dashboard from './components/Dashboard.jsx'
import PastTrades from './components/PastTrades.jsx'
import TradeLogger from './components/TradeLogger.jsx'
import Analytics from './components/Analytics.jsx'
import MorningBrief from './components/MorningBrief.jsx'
import Debrief from './components/Debrief.jsx'
import LandingPage from './components/LandingPage.jsx'
import SetupWizard from './components/SetupWizard.jsx'
import CalendarPage from './components/CalendarPage.jsx'
import Checklist from './components/Checklist.jsx'
import StrategiesPage from './components/StrategiesPage.jsx'
import ReferralPage from './components/ReferralPage.jsx'
import PricingPage from './components/PricingPage.jsx'
import PortfoliosPage from './components/PortfoliosPage.jsx'
import SettingsPage from './components/SettingsPage.jsx'
import OnboardingModal from './components/OnboardingModal.jsx'
import LegalPage from './components/LegalPage.jsx'

/* ── Mobile-only topbar for pages that don't have their own ──── */
const PAGE_TITLES = {
  '/log': 'Log Trade', '/analytics': 'Analytics',
  '/morning-brief': 'Morning Brief', '/debrief': 'Debrief',
  '/setup': 'Setup', '/calendar': 'Calendar',
  '/checklist': 'Checklist',
  '/strategies': 'Strategies', '/referral': 'Referral',
  '/portfolios': 'Portfolios', '/settings': 'Settings',
}

function MobileTopbar() {
  const { setMobileOpen } = useSidebar()
  const { pathname } = useLocation()
  const slug = pathname.replace('/app', '') || '/'
  const title = PAGE_TITLES[slug] ?? 'GraphNova'
  return (
    <div className="gn-mob-topbar">
      <button className="gn-mob-topbar-ham" onClick={() => setMobileOpen(true)} aria-label="Open navigation">
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <line x1="3" y1="5" x2="17" y2="5" />
          <line x1="3" y1="10" x2="17" y2="10" />
          <line x1="3" y1="15" x2="17" y2="15" />
        </svg>
      </button>
      <span className="gn-mob-topbar-title">{title}</span>
    </div>
  )
}

function PageLayout({ children }) {
  return (
    <>
      <MobileTopbar />
      <div className="gn-page" style={{ maxWidth: 1200 }}>
        {children}
      </div>
    </>
  )
}

/* ── Standalone pricing wrapper — redirects pro users to app ── */
function PricingRoute() {
  const token = localStorage.getItem('token')
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  // Not logged in → go to login
  if (!token) return <Navigate to="/login" replace />
  // Already pro → skip pricing entirely
  if (user.plan === 'pro') return <Navigate to="/app/" replace />
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', paddingTop: 40 }}>
      <PricingPage />
    </div>
  )
}

/* ── Blocks non-pro users; redirects to standalone /pricing ── */
function PlanGate({ children }) {
  const [plan,    setPlan]    = useState(() => JSON.parse(localStorage.getItem('user') || '{}').plan)
  const [checked, setChecked] = useState(false)

  useEffect(() => {
    // Re-verify plan from server on every mount — prevents localStorage tampering
    import('./api.js').then(m => m.default.get('/payment/status')).then(r => {
      const serverPlan = r.data.plan
      const stored = JSON.parse(localStorage.getItem('user') || '{}')
      localStorage.setItem('user', JSON.stringify({ ...stored, plan: serverPlan }))
      setPlan(serverPlan)
    }).catch(() => {
      // Network error — fall back to cached value
    }).finally(() => setChecked(true))
  }, [])

  if (!checked && plan === 'pro') return children   // optimistic: looks pro, don't flash
  if (!checked) return null                          // no cached plan → wait for server

  if (plan !== 'pro') return <Navigate to="/pricing" replace />
  return children
}

/* ── Onboarding gate — shows modal for users with no journals ── */
function OnboardingGate({ children }) {
  const { journals, loadingJournals } = useJournal()
  const [logTradeOpen, setLogTradeOpen] = useState(false)
  // Show if: journals loaded + none exist + user hasn't dismissed before
  const alreadyOnboarded = !!localStorage.getItem('gn_onboarded')
  const showOnboarding = !loadingJournals && journals.length === 0 && !alreadyOnboarded

  return (
    <>
      {children}
      {showOnboarding && (
        <OnboardingModal
          onClose={() => {
            localStorage.setItem('gn_onboarded', '1')
            // Force re-render by updating a key — the condition will re-evaluate
            window.dispatchEvent(new Event('gn-onboarded'))
          }}
          onOpenLogTrade={() => setLogTradeOpen(true)}
        />
      )}
      {logTradeOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1500, background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          onClick={() => setLogTradeOpen(false)}>
          <div onClick={e => e.stopPropagation()}>
            <TradeLogger onClose={() => setLogTradeOpen(false)} />
          </div>
        </div>
      )}
    </>
  )
}

function ProtectedLayout() {
  const token = localStorage.getItem('token')
  if (!token) return <Navigate to="/" replace />
  return (
    <JournalProvider>
      <SidebarProvider>
        <OnboardingGate>
          <div className="app-sidebar-layout">
            <Sidebar />
            <div className="sidebar-content">
              <Routes>
                <Route path="/*" element={
                  <PlanGate>
                    <Routes>
                      <Route path="/"              element={<Dashboard />} />
                      <Route path="/trades"        element={<PastTrades />} />
                      <Route path="/log"           element={<PageLayout><TradeLogger /></PageLayout>} />
                      <Route path="/analytics"     element={<PageLayout><Analytics /></PageLayout>} />
                      <Route path="/morning-brief" element={<PageLayout><MorningBrief /></PageLayout>} />
                      <Route path="/debrief"       element={<PageLayout><Debrief /></PageLayout>} />
                      <Route path="/setup"         element={<PageLayout><SetupWizard /></PageLayout>} />
                      <Route path="/calendar"      element={<><MobileTopbar /><CalendarPage /></>} />
                      <Route path="/checklist"     element={<><MobileTopbar /><Checklist /></>} />
                      <Route path="/strategies"    element={<><MobileTopbar /><StrategiesPage /></>} />
                      <Route path="/referral"      element={<><MobileTopbar /><ReferralPage /></>} />
                      <Route path="/portfolios"    element={<><MobileTopbar /><PortfoliosPage /></>} />
                      <Route path="/settings"      element={<PageLayout><SettingsPage /></PageLayout>} />
                    </Routes>
                  </PlanGate>
                } />
              </Routes>
            </div>
          </div>
        </OnboardingGate>
      </SidebarProvider>
    </JournalProvider>
  )
}

function PublicRoot() {
  const token = localStorage.getItem('token')
  if (token) return <Navigate to="/app" replace />
  return <LandingPage />
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<PublicRoot />} />
        <Route path="/login" element={<Login />} />
        <Route path="/pricing" element={<PricingRoute />} />
        <Route path="/privacy" element={<LegalPage />} />
        <Route path="/terms" element={<LegalPage />} />
        <Route path="/refund" element={<LegalPage />} />
        <Route path="/app/*" element={<ProtectedLayout />} />
      </Routes>
    </BrowserRouter>
  )
}
