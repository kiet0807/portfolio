import { oceanAmbience } from '../audio/oceanAmbience';

/**
 * Tactile Blown-Glass UI Synthesizer built directly on top of `oceanAmbience`'s shared AudioContext.
 * Zero external assets, zero duplicate AudioContexts.
 * Generates:
 *  - Delicate blown-glass hover & click harmonics (pentatonic crystal scale)
 *  - Tactile Click-and-Hold charge swell & Jet Propulsion Surge shimmer
 */
class LabAudioEngine {
  private holdOsc: OscillatorNode | null = null;
  private holdGain: GainNode | null = null;
  private lastHoverAt = 0;

  public setEnabled(next: boolean): void {
    oceanAmbience.setEnabled(next);
    if (!next) {
      this.stopHoldSwell(false);
    }
  }

  public playHoverChime(stepIndex = 0): void {
    if (!oceanAmbience.isEnabled()) return;
    const bus = oceanAmbience.getSharedBus();
    if (!bus || bus.ctx.state !== 'running') return;

    const nowMs = performance.now();
    if (nowMs - this.lastHoverAt < 95) return;
    this.lastHoverAt = nowMs;

    const { ctx, masterGain } = bus;
    const scale = [1046.5, 1174.66, 1318.51, 1567.98, 1760.0];
    const baseFreq = scale[Math.abs(stepIndex) % scale.length];
    const t = ctx.currentTime;

    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();
    const overGain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, t);

    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(baseFreq * 2.756, t);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.022, t + 0.009);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);

    overGain.gain.setValueAtTime(0.0001, t);
    overGain.gain.linearRampToValueAtTime(0.007, t + 0.006);
    overGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);

    osc.connect(gain);
    overtone.connect(overGain);
    gain.connect(masterGain);
    overGain.connect(masterGain);

    osc.start(t);
    overtone.start(t);
    osc.stop(t + 0.27);
    overtone.stop(t + 0.15);
  }

  public playClickChime(freq = 659.25): void {
    if (!oceanAmbience.isEnabled()) return;
    const bus = oceanAmbience.getSharedBus();
    if (!bus) return;
    if (bus.ctx.state !== 'running') {
      oceanAmbience.unlockAndPlay();
      return;
    }

    const { ctx, masterGain } = bus;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.18, t + 0.14);

    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(freq * 2.0, t);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.036, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);

    const hGain = ctx.createGain();
    hGain.gain.setValueAtTime(0.24, t);

    osc.connect(gain);
    harmonic.connect(hGain);
    hGain.connect(gain);
    gain.connect(masterGain);

    osc.start(t);
    harmonic.start(t);
    osc.stop(t + 0.24);
    harmonic.stop(t + 0.24);
  }

  public startHoldSwell(): void {
    if (!oceanAmbience.isEnabled()) return;
    const bus = oceanAmbience.getSharedBus();
    if (!bus || bus.ctx.state !== 'running') return;

    this.stopHoldSwell(false);

    const { ctx, masterGain } = bus;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(196, t);
    osc.frequency.exponentialRampToValueAtTime(349.23, t + 1.3);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(580, t);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.032, t + 0.55);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 5.5);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    osc.start(t);
    osc.stop(t + 5.6);

    this.holdOsc = osc;
    this.holdGain = gain;
  }

  public stopHoldSwell(playReleaseBurst = false): void {
    const bus = oceanAmbience.getSharedBus();
    if (this.holdOsc && this.holdGain && bus) {
      const t = bus.ctx.currentTime;
      const osc = this.holdOsc;
      const gain = this.holdGain;
      this.holdOsc = null;
      this.holdGain = null;

      try {
        gain.gain.cancelScheduledValues(t);
        gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), t);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
        osc.stop(t + 0.22);
      } catch {
        // already stopped
      }
    }

    if (playReleaseBurst && oceanAmbience.isEnabled()) {
      this.playClickChime(523.25);
      window.setTimeout(() => this.playHoverChime(3), 85);
    }
  }
}

export const audioEngine = new LabAudioEngine();
