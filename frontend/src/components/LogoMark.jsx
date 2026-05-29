/* Shared logo component — used in Sidebar, Navbar, Login, LandingPage */
export default function LogoMark({ size = 26 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="50 50 160 195"
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      {/* Baseline */}
      <line x1="50" y1="242" x2="202" y2="242" stroke="#1D9E75" strokeWidth="1.2" strokeLinecap="round" opacity="0.2"/>

      {/* Candle 1 — lightest */}
      <line x1="68" y1="188" x2="68" y2="196" stroke="#9FE1CB" strokeWidth="2" strokeLinecap="round"/>
      <rect x="61" y="196" width="14" height="22" rx="2" fill="#9FE1CB" opacity="0.45"/>
      <line x1="68" y1="218" x2="68" y2="228" stroke="#9FE1CB" strokeWidth="2" strokeLinecap="round" opacity="0.45"/>

      {/* Candle 2 */}
      <line x1="96" y1="170" x2="96" y2="178" stroke="#9FE1CB" strokeWidth="2" strokeLinecap="round" opacity="0.6"/>
      <rect x="89" y="178" width="14" height="40" rx="2" fill="#9FE1CB" opacity="0.6"/>
      <line x1="96" y1="218" x2="96" y2="230" stroke="#9FE1CB" strokeWidth="2" strokeLinecap="round" opacity="0.6"/>

      {/* Candle 3 */}
      <line x1="124" y1="148" x2="124" y2="156" stroke="#5DCAA5" strokeWidth="2" strokeLinecap="round" opacity="0.75"/>
      <rect x="117" y="156" width="14" height="62" rx="2" fill="#5DCAA5" opacity="0.75"/>
      <line x1="124" y1="218" x2="124" y2="232" stroke="#5DCAA5" strokeWidth="2" strokeLinecap="round" opacity="0.75"/>

      {/* Candle 4 */}
      <line x1="152" y1="122" x2="152" y2="130" stroke="#1D9E75" strokeWidth="2" strokeLinecap="round"/>
      <rect x="145" y="130" width="14" height="88" rx="2" fill="#1D9E75"/>
      <line x1="152" y1="218" x2="152" y2="234" stroke="#1D9E75" strokeWidth="2" strokeLinecap="round"/>

      {/* Candle 5 — darkest */}
      <line x1="180" y1="90" x2="180" y2="98" stroke="#0F6E56" strokeWidth="2" strokeLinecap="round"/>
      <rect x="173" y="98" width="14" height="120" rx="2" fill="#0F6E56"/>
      <line x1="180" y1="218" x2="180" y2="238" stroke="#0F6E56" strokeWidth="2" strokeLinecap="round"/>

      {/* Dashed trend line */}
      <polyline points="68,186 96,168 124,146 152,120 180,88" fill="none" stroke="#0F6E56" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="4 4" opacity="0.4"/>

      {/* Nova burst */}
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
