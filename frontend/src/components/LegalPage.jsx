import { useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import LogoMark from './LogoMark.jsx'

const PAGES = {
  '/privacy': {
    title: 'Privacy Policy',
    updated: '5 June 2026',
  },
  '/terms': {
    title: 'Terms of Service',
    updated: '5 June 2026',
  },
  '/refund': {
    title: 'Refund & Cancellation Policy',
    updated: '5 June 2026',
  },
}

function Section({ title, children }) {
  return (
    <div style={{ marginBottom: 36 }}>
      <h2 style={{ fontSize: 17, fontWeight: 700, color: '#f0f1f2', marginBottom: 12, letterSpacing: '-0.01em' }}>
        {title}
      </h2>
      <div style={{ color: '#8a8f97', fontSize: 14, lineHeight: 1.75 }}>
        {children}
      </div>
    </div>
  )
}

function P({ children }) {
  return <p style={{ margin: '0 0 12px' }}>{children}</p>
}

function Ul({ items }) {
  return (
    <ul style={{ margin: '0 0 12px', paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 6 }}>
      {items.map((item, i) => <li key={i}>{item}</li>)}
    </ul>
  )
}

/* ── Privacy Policy ── */
function PrivacyContent() {
  return (
    <>
      <Section title="1. Who we are">
        <P>GraphNova ("we", "us", "our") is a trading journal and analytics platform operated by GraphNova Technologies, India. We can be reached at <a href="mailto:support@graphnova.co.in" style={{ color: '#1D9E75' }}>support@graphnova.co.in</a>.</P>
        <P>This policy applies to all users of graphnova.co.in and our mobile applications. By using GraphNova, you agree to the collection and use of information described here.</P>
      </Section>

      <Section title="2. What we collect">
        <P><strong style={{ color: '#f0f1f2' }}>Information you give us:</strong></P>
        <Ul items={[
          'Account details: email address, username, password (stored as a salted hash — we never store plain-text passwords)',
          'Trade data: instrument, entry/exit price, P&L, notes, setup tags, emotions you log',
          'Morning brief plans and end-of-day debrief entries',
          'Subscription and payment details (processed by Razorpay — we do not store card numbers)',
        ]} />
        <P><strong style={{ color: '#f0f1f2' }}>Information collected automatically:</strong></P>
        <Ul items={[
          'Device type, browser, and operating system',
          'IP address and approximate location (city level)',
          'Pages visited and features used (for product improvement)',
          'Authentication tokens stored in your browser\'s local storage',
        ]} />
      </Section>

      <Section title="3. How we use your data">
        <P>We use your information to:</P>
        <Ul items={[
          'Provide and improve the GraphNova service',
          'Generate AI-powered morning briefs and debriefs using Groq AI (your trading data is sent to Groq\'s API for processing — it is not used to train their models)',
          'Process payments through Razorpay',
          'Send product updates and important account notices (you can unsubscribe at any time)',
          'Detect fraud and ensure platform security',
          'Comply with applicable Indian laws',
        ]} />
        <P>We do <strong style={{ color: '#f0f1f2' }}>not</strong> sell your personal data to third parties. We do not use your trading data for any purpose other than delivering the service to you.</P>
      </Section>

      <Section title="4. Third-party services">
        <P>GraphNova uses the following third-party services that may process your data:</P>
        <Ul items={[
          'Razorpay — payment processing (India). Their privacy policy: razorpay.com/privacy',
          'Groq AI — AI inference for morning brief and debrief generation. Data sent is limited to your trading notes and journal entries',
          'Railway — backend hosting (Singapore region)',
          'Vercel — frontend hosting (global CDN)',
        ]} />
      </Section>

      <Section title="5. Data retention">
        <P>We retain your data for as long as your account is active. If you delete your account, all personal data and trade history is permanently deleted within 30 days. Some anonymised aggregate data (e.g. total trade counts) may be retained for internal analytics.</P>
      </Section>

      <Section title="6. Your rights (DPDPA 2023)">
        <P>Under India's Digital Personal Data Protection Act 2023, you have the right to:</P>
        <Ul items={[
          'Access the personal data we hold about you',
          'Correct inaccurate or incomplete data',
          'Erase your data (right to be forgotten)',
          'Withdraw consent for data processing',
          'Nominate someone to exercise rights on your behalf',
        ]} />
        <P>To exercise any of these rights, email us at <a href="mailto:support@graphnova.co.in" style={{ color: '#1D9E75' }}>support@graphnova.co.in</a>. We will respond within 30 days.</P>
      </Section>

      <Section title="7. Cookies">
        <P>GraphNova uses browser local storage (not traditional cookies) to store your authentication token and preferences. We do not use third-party advertising cookies.</P>
      </Section>

      <Section title="8. Security">
        <P>We use industry-standard measures to protect your data: HTTPS encryption in transit, hashed passwords, and access controls. No system is 100% secure — if you become aware of a security issue, please report it to <a href="mailto:support@graphnova.co.in" style={{ color: '#1D9E75' }}>support@graphnova.co.in</a>.</P>
      </Section>

      <Section title="9. Changes to this policy">
        <P>We may update this policy from time to time. We will notify you of significant changes via email or an in-app notice. Continued use of GraphNova after changes means you accept the updated policy.</P>
      </Section>

      <Section title="10. Contact">
        <P>Questions about this policy? Email <a href="mailto:support@graphnova.co.in" style={{ color: '#1D9E75' }}>support@graphnova.co.in</a>.</P>
      </Section>
    </>
  )
}

/* ── Terms of Service ── */
function TermsContent() {
  return (
    <>
      <Section title="1. Acceptance of terms">
        <P>By creating an account or using GraphNova, you agree to these Terms of Service. If you do not agree, please do not use the platform.</P>
        <P>These terms are governed by the laws of India. Any disputes shall be subject to the exclusive jurisdiction of courts in Bengaluru, Karnataka.</P>
      </Section>

      <Section title="2. Description of service">
        <P>GraphNova is a trading journal, analytics, and self-coaching platform for individual traders. It helps you log trades, analyse patterns, and build consistent trading habits.</P>
        <P><strong style={{ color: '#f0f1f2' }}>GraphNova is not a SEBI-registered investment advisor.</strong> We do not provide investment advice, recommendations to buy or sell any security, or financial planning services. All content is for educational and journaling purposes only.</P>
      </Section>

      <Section title="3. Accounts">
        <Ul items={[
          'You must be at least 18 years old to use GraphNova',
          'You are responsible for keeping your password secure',
          'You may not share your account or use it on behalf of a third party',
          'You are responsible for all activity that occurs under your account',
          'Accounts found to be shared or abused may be suspended without notice',
        ]} />
      </Section>

      <Section title="4. Subscription and payment">
        <P>GraphNova offers a Free plan and a Pro plan (₹399/month). Payment is processed by Razorpay.</P>
        <Ul items={[
          'Subscriptions renew automatically each month until cancelled',
          'Prices may change with 30 days\' advance notice',
          'Promotional or discount codes cannot be combined',
          'Pro features are available immediately upon successful payment',
        ]} />
        <P>See our <a href="/refund" style={{ color: '#1D9E75' }}>Refund & Cancellation Policy</a> for details on cancellations and refunds.</P>
      </Section>

      <Section title="5. Acceptable use">
        <P>You agree not to:</P>
        <Ul items={[
          'Use GraphNova for any unlawful purpose',
          'Attempt to reverse-engineer, scrape, or copy the platform',
          'Upload malicious code or attempt to disrupt the service',
          'Use the API in a way that exceeds reasonable usage or causes harm to other users',
          'Misrepresent your identity or create false accounts',
        ]} />
      </Section>

      <Section title="6. Intellectual property">
        <P>GraphNova and its content (code, design, AI-generated insights) are owned by GraphNova Technologies. Your trade data and journal entries remain your property. We claim no ownership over content you create.</P>
        <P>We grant you a limited, non-exclusive, non-transferable licence to use GraphNova for personal trading journaling purposes.</P>
      </Section>

      <Section title="7. Disclaimer of warranties">
        <P>GraphNova is provided "as is" without any warranty, express or implied. We do not guarantee that the service will be uninterrupted, error-free, or that AI-generated insights will be accurate. Past trading performance shown in analytics does not indicate future results.</P>
        <P><strong style={{ color: '#f0f1f2' }}>Nothing on GraphNova constitutes financial, investment, or trading advice.</strong> Always consult a SEBI-registered investment advisor before making investment decisions.</P>
      </Section>

      <Section title="8. Limitation of liability">
        <P>To the maximum extent permitted by Indian law, GraphNova's total liability for any claim arising from your use of the service shall not exceed the amount you paid in the 3 months preceding the claim. We are not liable for any indirect, incidental, or consequential damages including trading losses.</P>
      </Section>

      <Section title="9. Termination">
        <P>You may delete your account at any time from Settings → Data & Export → Delete account. We may suspend or terminate accounts that violate these terms, with or without notice.</P>
        <P>On termination, your data will be deleted as described in our Privacy Policy.</P>
      </Section>

      <Section title="10. Changes to terms">
        <P>We may update these terms. Significant changes will be communicated via email or in-app notice. Continued use after the effective date of changes constitutes acceptance.</P>
      </Section>

      <Section title="11. Contact">
        <P>For any questions about these terms, contact us at <a href="mailto:support@graphnova.co.in" style={{ color: '#1D9E75' }}>support@graphnova.co.in</a>.</P>
      </Section>
    </>
  )
}

/* ── Refund Policy ── */
function RefundContent() {
  return (
    <>
      <Section title="Overview">
        <P>We want you to be happy with GraphNova. This policy explains how cancellations and refunds work for our Pro subscription.</P>
      </Section>

      <Section title="1. Cancellation">
        <P>You can cancel your Pro subscription at any time from your account settings or by emailing <a href="mailto:support@graphnova.co.in" style={{ color: '#1D9E75' }}>support@graphnova.co.in</a>.</P>
        <Ul items={[
          'Cancellation takes effect at the end of the current billing period',
          'You retain full Pro access until the period ends',
          'After cancellation, your account moves to the Free plan — your data is preserved',
          'You can re-subscribe at any time',
        ]} />
      </Section>

      <Section title="2. Refunds">
        <P><strong style={{ color: '#f0f1f2' }}>Monthly subscriptions are non-refundable</strong> once the billing period has started, except in the cases below:</P>
        <Ul items={[
          'Duplicate payment: if you were charged twice for the same period, we will refund the extra charge within 7 business days',
          'Technical failure: if a payment was processed but Pro access was never activated due to a technical error on our side, we will refund in full',
          'Unauthorised charge: if you believe a charge was made without your authorisation, contact us immediately',
        ]} />
        <P>To request a refund for any of the above, email <a href="mailto:support@graphnova.co.in" style={{ color: '#1D9E75' }}>support@graphnova.co.in</a> with your registered email and payment details. We will investigate and respond within 5 business days.</P>
      </Section>

      <Section title="3. Free plan">
        <P>The Free plan is free of charge and has no subscription fees. There is nothing to cancel or refund on the Free plan.</P>
      </Section>

      <Section title="4. Discount codes">
        <P>Discount codes applied at checkout reduce the monthly price for the duration of the subscription. Codes cannot be applied retroactively to past charges. If your code was not applied correctly at checkout, contact us within 48 hours and we will resolve it.</P>
      </Section>

      <Section title="5. Refund processing">
        <P>Approved refunds are processed via Razorpay back to the original payment method. Depending on your bank, the credit may take 5–10 business days to appear.</P>
      </Section>

      <Section title="6. Consumer rights">
        <P>Nothing in this policy limits your rights under the Consumer Protection Act 2019 or the Consumer Protection (E-Commerce) Rules 2020.</P>
      </Section>

      <Section title="7. Contact">
        <P>Refund questions? Email <a href="mailto:support@graphnova.co.in" style={{ color: '#1D9E75' }}>support@graphnova.co.in</a> — we typically respond within one business day.</P>
      </Section>
    </>
  )
}

/* ── Main component ── */
export default function LegalPage() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const meta = PAGES[pathname] || PAGES['/privacy']

  useEffect(() => {
    window.scrollTo(0, 0)
    document.title = `${meta.title} — GraphNova`
    return () => { document.title = 'GraphNova — Trade Smarter. Log Better.' }
  }, [pathname])

  const navLinks = [
    { to: '/privacy', label: 'Privacy Policy' },
    { to: '/terms',   label: 'Terms of Service' },
    { to: '/refund',  label: 'Refund Policy' },
  ]

  return (
    <div style={{
      minHeight: '100vh',
      background: '#0d0e10',
      color: '#f0f1f2',
      fontFamily: "Inter, system-ui, -apple-system, sans-serif",
      WebkitFontSmoothing: 'antialiased',
    }}>
      {/* Header */}
      <div style={{
        borderBottom: '1px solid #1e2025',
        padding: '16px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky', top: 0, zIndex: 10,
        background: 'rgba(13,14,16,0.92)',
        backdropFilter: 'blur(12px)',
      }}>
        <button onClick={() => navigate('/')} style={{
          display: 'flex', alignItems: 'center', gap: 10,
          background: 'none', border: 'none', cursor: 'pointer', color: '#f0f1f2',
          fontSize: 15, fontWeight: 600,
        }}>
          <LogoMark size={26} />
          Graph<span style={{ color: '#5DCAA5' }}>Nova</span>
        </button>
        <button onClick={() => navigate(-1)} style={{
          background: 'none', border: '1px solid #25272b', borderRadius: 7,
          color: '#8a8f97', fontSize: 13, padding: '6px 14px', cursor: 'pointer',
          fontFamily: 'inherit',
        }}>← Back</button>
      </div>

      {/* Body */}
      <div style={{ maxWidth: 760, margin: '0 auto', padding: '48px 24px 80px' }}>

        {/* Page selector */}
        <div style={{
          display: 'flex', gap: 8, marginBottom: 40,
          borderBottom: '1px solid #1e2025', paddingBottom: 20,
          flexWrap: 'wrap',
        }}>
          {navLinks.map(link => (
            <button key={link.to} onClick={() => navigate(link.to)} style={{
              padding: '7px 16px', borderRadius: 7, fontSize: 13, fontWeight: 500,
              cursor: 'pointer', fontFamily: 'inherit', transition: 'all .12s',
              background: pathname === link.to ? 'rgba(29,158,117,0.1)' : 'transparent',
              border: `1px solid ${pathname === link.to ? 'rgba(29,158,117,0.4)' : '#25272b'}`,
              color: pathname === link.to ? '#1D9E75' : '#8a8f97',
            }}>{link.label}</button>
          ))}
        </div>

        {/* Title */}
        <h1 style={{ fontSize: 32, fontWeight: 800, letterSpacing: '-0.03em', marginBottom: 8, color: '#f0f1f2' }}>
          {meta.title}
        </h1>
        <p style={{ fontSize: 13, color: '#5b606a', marginBottom: 48, fontFamily: "'JetBrains Mono', monospace" }}>
          Last updated: {meta.updated}
        </p>

        {/* Content */}
        {pathname === '/privacy' && <PrivacyContent />}
        {pathname === '/terms'   && <TermsContent />}
        {pathname === '/refund'  && <RefundContent />}

        {/* Footer note */}
        <div style={{
          marginTop: 48, paddingTop: 24, borderTop: '1px solid #1e2025',
          fontSize: 12.5, color: '#5b606a', lineHeight: 1.6,
        }}>
          <strong style={{ color: '#8a8f97' }}>Important:</strong> GraphNova is not a SEBI-registered investment advisor. Nothing on this platform constitutes investment advice or a recommendation to buy or sell any security. Trading involves risk. Past performance does not guarantee future results. Always consult a qualified financial advisor before making investment decisions.
        </div>
      </div>

      {/* Mini footer */}
      <div style={{
        borderTop: '1px solid #1e2025', padding: '20px 24px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        flexWrap: 'wrap', gap: 12,
        fontSize: 12, color: '#5b606a',
      }}>
        <span>© 2026 GraphNova Technologies Pvt. Ltd.</span>
        <div style={{ display: 'flex', gap: 16 }}>
          {navLinks.map(l => (
            <button key={l.to} onClick={() => navigate(l.to)}
              style={{ background: 'none', border: 'none', color: '#5b606a', fontSize: 12, cursor: 'pointer', fontFamily: 'inherit' }}>
              {l.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
