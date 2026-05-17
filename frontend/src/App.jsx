import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { JournalProvider } from './context/JournalContext.jsx'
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

// Padding wrapper for pages that don't manage their own layout (non-Dashboard)
function PageLayout({ children }) {
  return (
    <div style={{ padding: '28px', maxWidth: 1200, width: '100%' }}>
      {children}
    </div>
  )
}

function ProtectedLayout() {
  const token = localStorage.getItem('token')
  if (!token) return <Navigate to="/" replace />
  return (
    <JournalProvider>
      <div className="app-sidebar-layout">
        <Sidebar />
        <div className="sidebar-content">
          <Routes>
            {/* Dashboard handles its own full-bleed layout (topbar + ticker + content) */}
            <Route path="/" element={<Dashboard />} />
            {/* Other pages get a standard padded wrapper */}
            <Route path="/trades"        element={<PastTrades />} />
            <Route path="/log"           element={<PageLayout><TradeLogger /></PageLayout>} />
            <Route path="/analytics"     element={<PageLayout><Analytics /></PageLayout>} />
            <Route path="/morning-brief" element={<PageLayout><MorningBrief /></PageLayout>} />
            <Route path="/debrief"       element={<PageLayout><Debrief /></PageLayout>} />
            <Route path="/setup"         element={<PageLayout><SetupWizard /></PageLayout>} />
          </Routes>
        </div>
      </div>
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
        <Route path="/app/*" element={<ProtectedLayout />} />
      </Routes>
    </BrowserRouter>
  )
}
