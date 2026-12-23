import React from 'react';

interface MotifProps {
  className?: string;
}

/**
 * Minimalist Maharashtrian Kalash & Lotus Emblem for headers and dividers.
 */
export const SacredKalashCrest: React.FC<MotifProps> = ({ className = 'w-8 h-8' }) => (
  <svg
    viewBox="0 0 48 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <circle cx="24" cy="24" r="22" stroke="#C9A24D" strokeWidth="1.2" strokeOpacity="0.65" />
    <circle cx="24" cy="24" r="18.5" stroke="#C9A24D" strokeWidth="0.7" strokeDasharray="2 3" strokeOpacity="0.7" />
    {/* Flame / Diya tip */}
    <path
      d="M24 9.5C22.4 12.6 21.8 14.8 24 17.2C26.2 14.8 25.6 12.6 24 9.5Z"
      fill="#E87524"
    />
    {/* Mango leaves / Kalash rim */}
    <path
      d="M16.5 19.5C19.5 17.8 28.5 17.8 31.5 19.5C29 21 26.8 21.6 24 21.6C21.2 21.6 19 21 16.5 19.5Z"
      fill="#C9A24D"
    />
    {/* Sacred Pot */}
    <path
      d="M18.2 23.2C14.8 26.2 14.6 32.5 18 36.2C19.8 38.1 21.9 39 24 39C26.1 39 28.2 38.1 30 36.2C33.4 32.5 33.2 26.2 29.8 23.2H18.2Z"
      stroke="#C9A24D"
      strokeWidth="1.5"
      fill="#E87524"
      fillOpacity="0.14"
    />
    {/* Tilak mark */}
    <circle cx="24" cy="29.5" r="1.5" fill="#E87524" />
    <path d="M20.5 33.5H27.5" stroke="#C9A24D" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);

/**
 * Architectural temple arch ornament divider.
 */
export const TempleDivider: React.FC<{ variant?: 'light' | 'dark'; className?: string }> = ({
  variant = 'light',
  className = '',
}) => {
  const lineColor = variant === 'dark' ? 'bg-[#C9A24D]/40' : 'bg-[#C9A24D]/55';
  const strokeColor = '#C9A24D';
  const centerFill = variant === 'dark' ? '#E87524' : '#650E1B';

  return (
    <div className={`flex items-center justify-center gap-3 ${className}`} aria-hidden="true">
      <span className={`h-px w-12 sm:w-20 ${lineColor}`} />
      <svg width="32" height="16" viewBox="0 0 32 16" fill="none">
        <path
          d="M2 8H9M23 8H30"
          stroke={strokeColor}
          strokeWidth="1"
          strokeLinecap="round"
        />
        <path
          d="M16 1.5L21 8L16 14.5L11 8L16 1.5Z"
          stroke={strokeColor}
          strokeWidth="1.2"
        />
        <circle cx="16" cy="8" r="2.2" fill={centerFill} />
      </svg>
      <span className={`h-px w-12 sm:w-20 ${lineColor}`} />
    </div>
  );
};

/**
 * Subtle traditional scalloped Toran top border strip inspired by Maharashtrian doorways.
 */
export const ToranBorder: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`w-full overflow-hidden leading-none select-none ${className}`} aria-hidden="true">
    <svg
      className="w-full h-3.5 text-[#C9A24D]/45"
      preserveAspectRatio="none"
      viewBox="0 0 1200 18"
      fill="none"
    >
      <defs>
        <pattern id="toran-scallop" width="40" height="18" patternUnits="userSpaceOnUse">
          <path
            d="M0 1 Q20 16 40 1"
            stroke="currentColor"
            strokeWidth="1.2"
            fill="none"
          />
          <circle cx="20" cy="11.5" r="2" fill="#E87524" fillOpacity="0.55" />
          <circle cx="0" cy="2" r="1.2" fill="currentColor" />
          <circle cx="40" cy="2" r="1.2" fill="currentColor" />
        </pattern>
      </defs>
      <rect width="1200" height="18" fill="url(#toran-scallop)" />
    </svg>
  </div>
);

/**
 * Traditional Sacred Footprints (Paduka) motif for the Padayatra route connector.
 */
export const PadukaMotif: React.FC<MotifProps> = ({ className = 'w-7 h-7' }) => (
  <svg
    viewBox="0 0 36 36"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Left footprint */}
    <path
      d="M11.5 11C9.5 11 8.5 13 8.8 16.5C9.1 19.2 10 21.8 10 24C10 25.4 10.9 26.5 12.2 26.5C13.5 26.5 14.3 25.3 14.3 23.6C14.3 21.2 15 18.8 15 16.2C15 13.1 13.7 11 11.5 11Z"
      stroke="currentColor"
      strokeWidth="1.4"
      fill="currentColor"
      fillOpacity="0.16"
    />
    <circle cx="10.2" cy="8.5" r="0.9" fill="currentColor" />
    <circle cx="12.2" cy="8.1" r="1" fill="currentColor" />
    <circle cx="14.1" cy="8.8" r="0.8" fill="currentColor" />
    {/* Right footprint */}
    <path
      d="M24.5 12.5C22.3 12.5 21 14.6 21 17.7C21 20.3 21.7 22.7 21.7 25.1C21.7 26.8 22.5 28 23.8 28C25.1 28 26 26.9 26 25.5C26 23.3 26.9 20.7 27.2 18C27.5 14.5 26.5 12.5 24.5 12.5Z"
      stroke="currentColor"
      strokeWidth="1.4"
      fill="currentColor"
      fillOpacity="0.16"
    />
    <circle cx="21.9" cy="10.3" r="0.8" fill="currentColor" />
    <circle cx="23.8" cy="9.6" r="1" fill="currentColor" />
    <circle cx="25.8" cy="10" r="0.9" fill="currentColor" />
  </svg>
);

export const LotusMedallion: React.FC<{ className?: string }> = ({ className = 'w-12 h-12' }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <circle cx="32" cy="32" r="29" stroke="#D4AF37" strokeWidth="1.25" strokeOpacity="0.5" />
    <circle cx="32" cy="32" r="24" stroke="#F58220" strokeWidth="0.9" strokeDasharray="3 3" strokeOpacity="0.65" />
    <path
      d="M32 14C36 22 40 28 32 42C24 28 28 22 32 14Z"
      fill="#D4AF37"
      fillOpacity="0.22"
      stroke="#D4AF37"
      strokeWidth="1.4"
    />
    <path
      d="M32 42C22 38 15 31 14 22C22 23 28 29 32 42Z"
      fill="#F58220"
      fillOpacity="0.18"
      stroke="#D4AF37"
      strokeWidth="1.2"
    />
    <path
      d="M32 42C42 38 49 31 50 22C42 23 36 29 32 42Z"
      fill="#F58220"
      fillOpacity="0.18"
      stroke="#D4AF37"
      strokeWidth="1.2"
    />
    <path
      d="M21 44C26 42 38 42 43 44C39 48 25 48 21 44Z"
      fill="#D4AF37"
      fillOpacity="0.45"
    />
    <circle cx="32" cy="11" r="1.8" fill="#F58220" />
  </svg>
);

export const TwentyOneEditionCrest: React.FC<{
  className?: string;
  label?: string;
  subLabel?: string;
  lang?: 'mr' | 'en';
}> = ({ className = 'w-32 h-32', label, subLabel, lang }) => {
  const isMarathi = lang ? lang === 'mr' : label ? /[\u0966-\u096F]/.test(label) : true;
  const centerNumeral = label ?? (isMarathi ? '२१' : '21');
  const resolvedSubLabel = subLabel ?? (isMarathi ? 'वर्ष २१ वे' : '21st Edition');
  const uid = React.useId().replace(/:/g, '');

  return (
    <svg
      viewBox="0 0 220 220"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label={resolvedSubLabel}
    >
      <defs>
        <linearGradient id={`gold-rim-${uid}`} x1="20" y1="20" x2="200" y2="200" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E6C667" />
          <stop offset="50%" stopColor="#D4AF37" />
          <stop offset="100%" stopColor="#A68425" />
        </linearGradient>
        <path id={`bottom-arc-${uid}`} d="M 48 134 A 66 66 0 0 0 172 134" />
      </defs>

      {/* Outer antique gold scalloped lotus petals */}
      <g stroke={`url(#gold-rim-${uid})`} strokeWidth="1.2" opacity="0.62">
        {Array.from({ length: 16 }).map((_, idx) => (
          <path
            key={idx}
            d="M110 8 Q116 18 110 28 Q104 18 110 8Z"
            fill="#D4AF37"
            fillOpacity={idx % 2 === 0 ? '0.24' : '0.1'}
            transform={`rotate(${idx * 22.5} 110 110)`}
          />
        ))}
      </g>

      {/* Royal Maroon sanctuary disc */}
      <circle cx="110" cy="110" r="84" fill="#450609" />
      <circle cx="110" cy="110" r="84" stroke={`url(#gold-rim-${uid})`} strokeWidth="2.4" />
      <circle
        cx="110"
        cy="110"
        r="77"
        stroke="#F58220"
        strokeWidth="1"
        strokeDasharray="3 4"
        strokeOpacity="0.82"
      />
      <circle cx="110" cy="110" r="70" stroke="#D4AF37" strokeWidth="1.5" />
      <circle cx="110" cy="110" r="56" stroke="#D4AF37" strokeWidth="0.7" strokeOpacity="0.45" />

      {/* Crown sacred lotus & tilak diya apex */}
      <path
        d="M110 22C115 31 118 38 110 47C102 38 105 31 110 22Z"
        fill="#F58220"
        stroke="#FFF5DF"
        strokeOpacity="0.5"
        strokeWidth="0.8"
      />
      <path
        d="M110 47C100 44 92 38 92 31C99 32 106 37 110 47Z"
        fill="#D4AF37"
        fillOpacity="0.75"
      />
      <path
        d="M110 47C120 44 128 38 128 31C121 32 114 37 110 47Z"
        fill="#D4AF37"
        fillOpacity="0.75"
      />

      {/* Symmetrical flanking traditional kalash scrollwork */}
      <circle cx="48" cy="110" r="2.2" fill="#D4AF37" />
      <circle cx="172" cy="110" r="2.2" fill="#D4AF37" />
      <path d="M56 110H68M152 110H164" stroke="#D4AF37" strokeWidth="1" strokeOpacity="0.65" />

      {/* Prominent 21 Numeral */}
      <text
        x="110"
        y="120"
        textAnchor="middle"
        fill="#FFF5DF"
        fontSize="56"
        fontWeight="700"
        fontFamily="'Cormorant Garamond', 'Noto Serif Devanagari', Georgia, serif"
      >
        {centerNumeral}
      </text>

      {/* Horizontal subtle antique gold ribbon */}
      <rect
        x="44"
        y="132"
        width="132"
        height="28"
        rx="2"
        fill="#650E1B"
        stroke="#D4AF37"
        strokeWidth="1.2"
      />
      <text
        x="110"
        y="151"
        textAnchor="middle"
        fill="#FFF5DF"
        fontSize={isMarathi ? '14.5' : '13'}
        fontWeight="700"
        letterSpacing={isMarathi ? '0.6' : '1.4'}
        fontFamily="'Noto Sans Devanagari', 'Inter', sans-serif"
      >
        {resolvedSubLabel}
      </text>

      {/* Bottom triple kalash finial dots */}
      <circle cx="110" cy="176" r="3" fill="#F58220" />
      <circle cx="96" cy="173" r="1.6" fill="#D4AF37" />
      <circle cx="124" cy="173" r="1.6" fill="#D4AF37" />
    </svg>
  );
};

export const TempleCornerOrnament: React.FC<{ className?: string }> = ({
  className = 'w-10 h-10 text-[#D4AF37]',
}) => (
  <svg
    viewBox="0 0 48 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M4 44V16C4 9.37258 9.37258 4 16 4H44"
      stroke="currentColor"
      strokeWidth="1.5"
    />
    <path
      d="M10 44V18C10 13.5817 13.5817 10 18 10H44"
      stroke="currentColor"
      strokeWidth="0.9"
      strokeOpacity="0.6"
    />
    <circle cx="16" cy="16" r="2.2" fill="#F58220" />
    <path d="M4 16L10 10" stroke="currentColor" strokeWidth="1" strokeOpacity="0.7" />
  </svg>
);

export const SacredDivider = TempleDivider;
export const SacredOmCrest = SacredKalashCrest;
