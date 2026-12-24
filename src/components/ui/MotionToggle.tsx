import { Pause, Play } from 'lucide-react';
import { setMotionPaused, useMotionPaused } from '../../lib/motion';
import { useLabStore } from '../../store/useLabStore';

/** Pauses and resumes everything that moves by itself. Styled by the toolbar it sits in. */
export function MotionToggle({
  className,
  iconClassName,
  showLabel = false,
}: {
  className: string;
  iconClassName: string;
  showLabel?: boolean;
}) {
  const lang = useLabStore((s) => s.lang);
  const paused = useMotionPaused();
  const label = paused
    ? lang === 'en'
      ? 'Resume motion'
      : 'Bật lại chuyển động'
    : lang === 'en'
      ? 'Pause motion'
      : 'Tạm dừng chuyển động';

  return (
    <button
      type="button"
      data-no-hold="true"
      data-motion-toggle="true"
      onClick={() => setMotionPaused(!paused)}
      aria-label={label}
      title={label}
      className={className}
    >
      {paused ? <Play className={iconClassName} /> : <Pause className={iconClassName} />}
      {showLabel ? <span>{label}</span> : null}
    </button>
  );
}
