/**
 * SeasonalTheme — Removable December / Christmas atmosphere layer.
 * Toggle `SEASONAL_THEME_ENABLED` to `false` to cleanly disable all holiday accents
 * without affecting LORE's core layout or brand identity.
 */
export const SEASONAL_THEME_ENABLED = true;

export function SeasonalFairyGarland() {
  if (!SEASONAL_THEME_ENABLED) return null;

  return (
    <div
      className="w-full overflow-hidden pointer-events-none select-none"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 1200 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-5 sm:h-7 opacity-80"
        preserveAspectRatio="none"
      >
        <path
          d="M0 4 Q150 22 300 6 T600 8 T900 6 T1200 4"
          stroke="#A8B99A"
          strokeWidth="1.2"
          fill="none"
        />
        {[
          { x: 90, y: 12, c: '#D8B978' },
          { x: 210, y: 12, c: '#B85C64' },
          { x: 340, y: 10, c: '#D8B978' },
          { x: 480, y: 14, c: '#405D48' },
          { x: 610, y: 9, c: '#D8B978' },
          { x: 750, y: 14, c: '#B85C64' },
          { x: 890, y: 8, c: '#D8B978' },
          { x: 1040, y: 13, c: '#405D48' },
          { x: 1140, y: 9, c: '#D8B978' },
        ].map((bulb, idx) => (
          <g key={idx}>
            <circle cx={bulb.x} cy={bulb.y} r="6" fill={bulb.c} opacity="0.18" />
            <circle cx={bulb.x} cy={bulb.y} r="2.6" fill={bulb.c} />
          </g>
        ))}
      </svg>
    </div>
  );
}

export function SeasonalHeroIllustration() {
  if (!SEASONAL_THEME_ENABLED) return null;

  return (
    <div
      className="relative flex items-center justify-center select-none"
      aria-hidden="true"
    >
      {/* Original cosy library owl carrying a sealed letter, framed with subtle pine & stars */}
      <svg
        width="168"
        height="148"
        viewBox="0 0 168 148"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-36 h-32 sm:w-44 sm:h-36"
      >
        {/* Delicate background stars & snowflakes */}
        <path d="M24 26L25.5 30L29.5 31.5L25.5 33L24 37L22.5 33L18.5 31.5L22.5 30L24 26Z" fill="#D8B978" />
        <path d="M142 22L143.2 25.2L146.4 26.4L143.2 27.6L142 30.8L140.8 27.6L137.6 26.4L140.8 25.2L142 22Z" fill="#D8B978" />
        <circle cx="132" cy="52" r="2" fill="#A8B99A" />
        <circle cx="34" cy="64" r="1.8" fill="#B85C64" opacity="0.7" />

        {/* Small pine / Christmas tree silhouette on left */}
        <path d="M28 118L38 92L48 118H28Z" fill="#A8B99A" opacity="0.45" />
        <path d="M31 104L38 84L45 104H31Z" fill="#405D48" opacity="0.5" />
        <rect x="36.5" y="118" width="3" height="6" rx="1" fill="#8B7561" opacity="0.6" />

        {/* Perch branch with tiny holly berries */}
        <path d="M44 122C68 118 106 118 136 123" stroke="#8B7561" strokeWidth="3" strokeLinecap="round" />
        <circle cx="122" cy="117" r="2.5" fill="#B85C64" />
        <circle cx="127" cy="119" r="2.2" fill="#B85C64" />
        <path d="M115 117C117 112 122 112 123 116C119 117 117 118 115 117Z" fill="#405D48" />

        {/* Owl body */}
        <ellipse cx="86" cy="86" rx="25" ry="30" fill="#8B7561" />
        <ellipse cx="86" cy="92" rx="16" ry="20" fill="#FAF7EF" />
        {/* Subtle feather scallops */}
        <path d="M77 88Q81 92 85 88M87 88Q91 92 95 88M81 96Q86 100 91 96" stroke="#D8B978" strokeWidth="1.3" strokeLinecap="round" />

        {/* Wings */}
        <path d="M61 78C56 90 60 105 68 110C70 100 68 88 61 78Z" fill="#77624F" />
        <path d="M111 78C116 90 112 105 104 110C102 100 104 88 111 78Z" fill="#77624F" />

        {/* Owl head & cosy winter scarf */}
        <circle cx="86" cy="56" r="20" fill="#8B7561" />
        {/* Ear tufts */}
        <path d="M69 44L64 35L75 41Z" fill="#77624F" />
        <path d="M103 44L108 35L97 41Z" fill="#77624F" />
        {/* Eye discs */}
        <circle cx="78" cy="55" r="7.5" fill="#FFFDF8" />
        <circle cx="94" cy="55" r="7.5" fill="#FFFDF8" />
        <circle cx="78.5" cy="55" r="3.4" fill="#2B2B28" />
        <circle cx="93.5" cy="55" r="3.4" fill="#2B2B28" />
        <circle cx="79.5" cy="53.8" r="1.1" fill="#FFFDF8" />
        <circle cx="94.5" cy="53.8" r="1.1" fill="#FFFDF8" />

        {/* Beak */}
        <path d="M83 59L89 59L86 64Z" fill="#D8B978" />

        {/* Cosy cranberry scarf */}
        <path d="M68 71C76 76 96 76 104 71C103 76 96 79 86 79C76 79 69 76 68 71Z" fill="#B85C64" />
        <path d="M95 74L102 88L95 89L91 75Z" fill="#B85C64" />

        {/* Sealed letter held by the owl */}
        <rect x="74" y="65" width="24" height="16" rx="2" fill="#FFFDF8" stroke="#D8B978" strokeWidth="1.2" />
        <path d="M74 66L86 74L98 66" stroke="#D8B978" strokeWidth="1.2" strokeLinejoin="round" />
        <circle cx="86" cy="73" r="2.3" fill="#B85C64" />

        {/* Owl feet */}
        <path d="M77 115V120M80 115V120M92 115V120M95 115V120" stroke="#D8B978" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </div>
  );
}

export function SeasonalWreathBadge() {
  if (!SEASONAL_THEME_ENABLED) return null;

  return (
    <span
      className="inline-flex items-center gap-1.5 text-xs font-label uppercase tracking-wider text-cranberry bg-cranberry/10 px-2.5 py-0.5 rounded-full border border-cranberry/20"
      title="December Holiday Edition"
    >
      <span aria-hidden="true">❄</span>
      Winter Edition
    </span>
  );
}
