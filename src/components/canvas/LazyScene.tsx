import { Component, lazy, Suspense, type ReactNode } from 'react';
import { SceneFallback } from './SceneFallback';

const Scene = lazy(() => import('./Scene').then((module) => ({ default: module.Scene })));

/** Keeps the page readable when the 3D chunk itself cannot be downloaded. */
class SceneChunkBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? <SceneFallback /> : this.props.children;
  }
}

/** The 3D stage, downloaded after the text so Three.js never holds the page back. */
export function LazyScene() {
  return (
    <SceneChunkBoundary>
      <Suspense fallback={<SceneFallback final={false} />}>
        <Scene />
      </Suspense>
    </SceneChunkBoundary>
  );
}
