import { useId } from 'react';
import { useLabStore } from '../../store/useLabStore';

export interface KaiLogoProps {
  className?: string;
  /** Render adaptive currentColor or force pure white (e.g. inside dark CinematicIntro) */
  tone?: 'auto' | 'light';
  /** Disable subtle halo breathing when static branding is preferred */
  animated?: boolean;
  /** Accessible label for screen readers; omit when decorative inside a labeled button */
  ariaLabel?: string;
}

/**
 * Pure Inline Vector `<KaiLogo />` built directly from the official `logo-kai.svg` geometry
 * (`viewBox="0 0 780 480"`, transparent background, collision-free `useId()` gradients).
 */
export function KaiLogo({
  className = 'h-6 w-auto',
  tone = 'auto',
  animated = true,
  ariaLabel,
}: KaiLogoProps) {
  const theme = useLabStore((s) => s.theme);
  const uid = useId().replace(/:/g, '');
  const haloId = `kai-orb-halo-${uid}`;
  const coreId = `kai-orb-core-${uid}`;

  const isDarkWorld = tone === 'light' || theme === 'dark';
  const colorClass = tone === 'light' ? 'text-[#F8FAFC]' : 'text-pearl-ink';

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 780 480"
      fill="none"
      className={`select-none ${colorClass} ${className}`}
      role={ariaLabel ? 'img' : undefined}
      aria-label={ariaLabel}
      aria-hidden={ariaLabel ? undefined : true}
    >
      <defs>
        {isDarkWorld ? (
          <>
            <radialGradient id={haloId} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.62" />
              <stop offset="48%" stopColor="#2563EB" stopOpacity="0.26" />
              <stop offset="100%" stopColor="#1D4ED8" stopOpacity="0" />
            </radialGradient>

            <radialGradient id={coreId} cx="45%" cy="46%" r="56%" fx="43%" fy="44%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="42%" stopColor="#BAE6FD" />
              <stop offset="78%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#2563EB" />
            </radialGradient>
          </>
        ) : (
          <>
            <radialGradient id={haloId} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.58" />
              <stop offset="48%" stopColor="#1D4ED8" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#1D4ED8" stopOpacity="0" />
            </radialGradient>

            <radialGradient id={coreId} cx="46%" cy="52%" r="54%" fx="44%" fy="50%">
              <stop offset="0%" stopColor="#DBEAFE" />
              <stop offset="44%" stopColor="#3B82F6" />
              <stop offset="82%" stopColor="#1D4ED8" />
              <stop offset="100%" stopColor="#1E3A8A" />
            </radialGradient>
          </>
        )}
      </defs>

      <path d="M74 92H142V266L28 376L74 304V92Z" fill="currentColor" />
      <path
        d="M74 352L238 194H322L208 304L326 442H240L160 348L142 366V442H74V352Z"
        fill="currentColor"
      />
      <path
        fillRule="evenodd"
        d="M524 194H592V442H524V410A118 128 0 1 1 524 226V194ZM458 254A62 64 0 1 0 458 382A62 64 0 1 0 458 254Z"
        fill="currentColor"
      />
      <path d="M650 194H718V442H650V194Z" fill="currentColor" />

      <circle
        cx="684"
        cy="118"
        r="88"
        fill={`url(#${haloId})`}
        className={animated ? 'kai-orb-halo' : undefined}
      />
      <circle
        cx="684"
        cy="118"
        r="43"
        fill={`url(#${coreId})`}
        stroke={isDarkWorld ? '#E0F2FE' : '#93C5FD'}
        strokeWidth="2.5"
      />
    </svg>
  );
}
