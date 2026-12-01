interface LoreLogoProps {
  compact?: boolean;
}

export function LoreLogo({ compact = false }: LoreLogoProps) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      {/* Original open-book + guiding star emblem */}
      <svg
        width="34"
        height="34"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Soft parchment circle backing */}
        <circle cx="18" cy="18" r="17" fill="#FFFDF8" stroke="#D8B978" strokeWidth="1.25" />
        {/* Open book pages */}
        <path
          d="M8.5 23.5V12.5C11.5 11.5 15 12 18 14C21 12 24.5 11.5 27.5 12.5V23.5C24.5 22.5 21 23 18 25C15 23 11.5 22.5 8.5 23.5Z"
          fill="#FAF7EF"
          stroke="#405D48"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <line x1="18" y1="14" x2="18" y2="25" stroke="#405D48" strokeWidth="1.4" />
        {/* Guiding four-point star above book */}
        <path
          d="M18 5.5L19.1 8.4L22 9.5L19.1 10.6L18 13.5L16.9 10.6L14 9.5L16.9 8.4L18 5.5Z"
          fill="#D8B978"
        />
      </svg>

      <div className="flex flex-col leading-none">
        <span className="font-serif text-xl sm:text-2xl font-bold tracking-wide text-forest">
          LORE
        </span>
        {!compact && (
          <span className="font-label text-[10px] sm:text-[11px] tracking-wider uppercase text-secondary-text mt-0.5">
            A little more knowledge, every day.
          </span>
        )}
      </div>
    </div>
  );
}
