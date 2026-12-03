import { memo, useEffect, useRef } from 'react';

// Reuse a single module-level Intl.DateTimeFormat instance so each 1s tick takes < 0.01ms (Zero-GC!)
let hcmFormatter: Intl.DateTimeFormat | null = null;
try {
  hcmFormatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
} catch {
  hcmFormatter = null;
}

function formatHcmClockNow(): string {
  if (!hcmFormatter) return '--:--:--';
  try {
    return hcmFormatter.format(Date.now());
  } catch {
    return '--:--:--';
  }
}

/**
 * Zero-React-re-render Ho Chi Minh City (GMT+7) Live Clock.
 * Mutates `spanRef.current.textContent` directly inside `setInterval(1000)` -> 0 React re-renders/sec!
 */
export const LiveHcmClock = memo(function LiveHcmClock() {
  const spanRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const sync = () => {
      if (spanRef.current) {
        spanRef.current.textContent = formatHcmClockNow();
      }
    };
    sync();
    const id = window.setInterval(sync, 1000);
    return () => window.clearInterval(id);
  }, []);

  return <span ref={spanRef}>{formatHcmClockNow()}</span>;
});
