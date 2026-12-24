import { useEffect } from 'react';
import { useLabStore } from '../../store/useLabStore';

/**
 * The still backdrop shown while the 3D chunk loads, and in its place when WebGL is missing or
 * fails. `final` means no scene is coming, so the intro must stop waiting for one.
 */
export function SceneFallback({ final = true }: { final?: boolean }) {
  const theme = useLabStore((s) => s.theme);

  useEffect(() => {
    if (final) useLabStore.getState().setSceneReady(true);
  }, [final]);

  const background =
    theme === 'dark'
      ? 'radial-gradient(56% 50% at 80% 18%, rgba(37, 99, 235, 0.16) 0%, rgba(56, 189, 248, 0.09) 38%, transparent 72%), radial-gradient(54% 48% at 18% 86%, rgba(12, 25, 58, 0.24) 0%, transparent 74%), #050A18'
      : 'radial-gradient(circle at 20% 20%, #E0F2FE 0%, transparent 55%), radial-gradient(circle at 82% 28%, #EDE9FE 0%, transparent 52%), radial-gradient(circle at 52% 85%, #FCE7F3 0%, transparent 52%), #F8FAFF';

  return (
    <div
      className="canvas-viewport-fixed fixed inset-x-0 top-0 z-0 w-screen overflow-hidden"
      style={{ background }}
      aria-hidden="true"
    />
  );
}
