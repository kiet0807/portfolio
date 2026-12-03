import { FlowCreature } from './FlowCreature';

export interface HeroModelProps {
  isMobile: boolean;
}

/**
 * Modular 3D hero focal entity wrapper.
 * Renders the autonomous swimming "Aether Flow Spirit" (FlowCreature) and preserves
 * a clean boundary so external .glb creatures/models can be swapped in without touching Scene.tsx.
 */
export function HeroModel({ isMobile }: HeroModelProps) {
  return <FlowCreature isMobile={isMobile} />;
}
