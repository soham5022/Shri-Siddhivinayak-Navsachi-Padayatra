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
