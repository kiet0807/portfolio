import { useId } from 'react';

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
  const uid = useId().replace(/:/g, '');
  const haloId = `kai-orb-halo-${uid}`;
  const coreId = `kai-orb-core-${uid}`;

  const colorClass = tone === 'light' ? 'text-white' : 'text-pearl-ink';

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
        <radialGradient id={haloId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.62" />
          <stop offset="45%" stopColor="#0EA5E9" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#0EA5E9" stopOpacity="0" />
        </radialGradient>

        <radialGradient id={coreId} cx="46%" cy="52%" r="54%" fx="44%" fy="50%">
          <stop offset="0%" stopColor="#9B8CFF" />
          <stop offset="48%" stopColor="#6D83FF" />
          <stop offset="84%" stopColor="#19D8FF" />
          <stop offset="100%" stopColor="#5CEEFF" />
        </radialGradient>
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
        stroke="#67F3FF"
        strokeWidth="2.5"
      />
    </svg>
  );
}
