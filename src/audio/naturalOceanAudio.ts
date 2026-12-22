/**
 * Serene Real-Music Deep-Ocean Spatial Audio Engine (`naturalOceanAudio.ts`).
 *
 * ZERO continuous oscillators (`0` OscillatorNodes anywhere!), ZERO high-Q resonance,
 * ZERO Highshelf hiss, ZERO DynamicsCompressor floor pumping!
 *
 * Uses 100% REAL Public Domain / CC-BY recordings served from `/audio/`:
 *  1. Primary Instrumental Music (~80% lead):
 *     `/audio/ambient-meditation.mp3` — *Meditation Impromptu 01* by Kevin MacLeod (CC-BY 3.0, 212.8s Stereo),
 *     folded into a seamless 6.0s equal-power crossfade loop through a gentle warm ~3200Hz Lowpass (`Q = 0.5`).
 *  2. Subtle Underwater Environment (~10% breath):
 *     `/audio/underwater-current.mp3` — Seamless 4.0s equal-power crossfade loop through soft 1400Hz Lowpass.
 *  3. Synced Humpback Whale Song (~18% warm blend):
 *     `/audio/humpback-whale-song.mp3` (+ `.ogg` fallback) — ZERO random timers, 100% locked to
 *     `DeepSeaWhalePod.tsx` (`passProgress` 0.08 & 0.48, StereoPanner -0.7 <-> +0.7, fade-out > 0.90).
 */

export type OceanAudioStatus = 'idle' | 'awaiting-gesture' | 'playing' | 'muted';

type StatusListener = (status: OceanAudioStatus) => void;

const FADE_IN_SECONDS = 1.2;
const FADE_OUT_SECONDS = 0.6;
const MASTER_HEADROOM = 0.9;

const MUSIC_URL = '/audio/ambient-meditation.mp3';
const UNDERWATER_URL = '/audio/underwater-current.mp3';
const WHALE_URLS = ['/audio/humpback-whale-song.mp3', '/audio/humpback-whale-song.ogg'];

const MUSIC_BASE_GAIN = 0.8;
const MUSIC_DUCK_GAIN = 0.72; // Gentle -10% breathing room when whales softly sing
const WATER_BASE_GAIN = 0.1;
const WHALE_BASE_GAIN = 0.18;

/**
 * Mobile / iOS Safari uses streaming `<audio>` (`< 2 MB` RAM, deferred until first user gesture)
 * instead of decoding 212s stereo MP3s into ~230 MB of uncompressed Float32 PCM buffers on mount,
 * preventing iOS WebKit Jetsam ("A problem repeatedly occurred") tab crashes on iPhone/iPad.
 */
function shouldUseStreamingMobileAudio(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIOS =
    /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  return isIOS || isAndroid || window.innerWidth < 768;
}

interface NaturalAudioDiagnostics {
  musicStatus: number | null;
  underwaterStatus: number | null;
  whaleStatus: number | null;
  musicLoaded: boolean;
  underwaterLoaded: boolean;
  whaleLoaded: boolean;
  oscillatorCount: number;
  musicLowpassHz: number;
  audioState: OceanAudioStatus;
  contextState: string;
  whalePan: number;
  whalePassIndex: number;
  whaleCue1Fired: boolean;
  whaleCue2Fired: boolean;
}

declare global {
  interface Window {
    __NATURAL_AUDIO_STATE__?: NaturalAudioDiagnostics;
  }
}

class NaturalOceanAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private oceanGain: GainNode | null = null;

  // Lightweight streaming audio element used on iOS / Mobile (< 2 MB RAM vs ~230 MB PCM decode)
  private mobileStreamingMode = false;
  private streamAudioEl: HTMLAudioElement | null = null;
  private streamFadeRaf: number | null = null;

  // Decoded real recordings
  private musicBuffer: AudioBuffer | null = null;
  private underwaterBuffer: AudioBuffer | null = null;
  private whaleBuffer: AudioBuffer | null = null;
  private assetsLoadingPromise: Promise<void> | null = null;

  private musicHttpStatus: number | null = null;
  private underwaterHttpStatus: number | null = null;
  private whaleHttpStatus: number | null = null;

  // Layer 1: Primary Instrumental Ambient Piano/Pad (~80% lead)
  private musicFilter: BiquadFilterNode | null = null;
  private musicGain: GainNode | null = null;
  private musicSource: AudioBufferSourceNode | null = null;

  // Layer 2: Subtle Underwater Ocean Bed (~10% breath)
  private waterFilter: BiquadFilterNode | null = null;
  private waterSource: AudioBufferSourceNode | null = null;

  // Layer 3: Synced Subtle Whale Song (~18% warm spatial blend)
  private whalePanner: StereoPannerNode | null = null;
  private whaleCallGain: GainNode | null = null;
  private whaleVoiceSources: AudioBufferSourceNode[] = [];
  private whaleVoiceGains: GainNode[] = [];

  // 100%-locked whale sync state (zero setInterval/setTimeout)
  private trackedPassIndex = -1;
  private cue1Fired = false;
  private cue2Fired = false;
  private whaleDuckUntilCtxTime = 0;
  private lastPanValue = 0;

  private activeSources: AudioBufferSourceNode[] = [];
  private cleanupNodes: AudioNode[] = [];
  private stopTimeout: number | null = null;
  private visibilitySuspendTimeout: number | null = null;
  private idleInitTimer: number | null = null;
  private idleInitHandle: number | null = null;

  // Tap-Only gesture tracking (< 10px movement) so scroll swipes NEVER trigger AudioContext unlock!
  private gestureStartX = 0;
  private gestureStartY = 0;
  private gestureMoved = false;
  private gestureActive = false;

  private enabled = true;
  private volume = 0.78;
  private status: OceanAudioStatus = 'idle';
  private graphBuilt = false;
  private unlockListenersAttached = false;
  private visibilityListenerAttached = false;
  private pausedByVisibility = false;
  private listeners = new Set<StatusListener>();

  public subscribe(listener: StatusListener): () => void {
    this.listeners.add(listener);
    listener(this.status);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getStatus(): OceanAudioStatus {
    return this.status;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public getVolume(): number {
    return this.volume;
  }

  private syncDiagnostics(): void {
    if (typeof window === 'undefined') return;
    const lpHz = this.musicFilter ? Math.round(this.musicFilter.frequency.value) : 3200;
    const ctxState = this.ctx?.state ?? 'uninitialized';
    const panRounded = Math.round(this.lastPanValue * 1000) / 1000;
    const diag = window.__NATURAL_AUDIO_STATE__;
    if (!diag) {
      window.__NATURAL_AUDIO_STATE__ = {
        musicStatus: this.musicHttpStatus,
        underwaterStatus: this.underwaterHttpStatus,
        whaleStatus: this.whaleHttpStatus,
        musicLoaded: Boolean(this.musicBuffer),
        underwaterLoaded: Boolean(this.underwaterBuffer),
        whaleLoaded: Boolean(this.whaleBuffer),
        oscillatorCount: 0,
        musicLowpassHz: lpHz,
        audioState: this.status,
        contextState: ctxState,
        whalePan: panRounded,
        whalePassIndex: this.trackedPassIndex,
        whaleCue1Fired: this.cue1Fired,
        whaleCue2Fired: this.cue2Fired,
      };
      return;
    }
    diag.musicStatus = this.musicHttpStatus;
    diag.underwaterStatus = this.underwaterHttpStatus;
    diag.whaleStatus = this.whaleHttpStatus;
    diag.musicLoaded = Boolean(this.musicBuffer);
    diag.underwaterLoaded = Boolean(this.underwaterBuffer);
    diag.whaleLoaded = Boolean(this.whaleBuffer);
    diag.oscillatorCount = 0;
    diag.musicLowpassHz = lpHz;
    diag.audioState = this.status;
    diag.contextState = ctxState;
    diag.whalePan = panRounded;
    diag.whalePassIndex = this.trackedPassIndex;
    diag.whaleCue1Fired = this.cue1Fired;
    diag.whaleCue2Fired = this.cue2Fired;
  }

  private setStatus(next: OceanAudioStatus): void {
    if (this.status !== next) {
      this.status = next;
      this.listeners.forEach((fn) => fn(next));
    }
    this.syncDiagnostics();
  }

  private targetGainValue(): number {
    return Math.max(0.0001, this.volume * MASTER_HEADROOM);
  }

  public getSharedBus(): { ctx: AudioContext; masterGain: GainNode } | null {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return null;
    return { ctx, masterGain: this.masterGain };
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

      try {
        const ctx = new AudioCtx();
        // Pure transparent Master Gain directly into destination (ZERO compressor floor pumping!)
        const master = ctx.createGain();
        master.gain.setValueAtTime(0.0001, ctx.currentTime);
        master.connect(ctx.destination);

        ctx.onstatechange = () => {
          this.syncStatusFromContext();
        };

        this.ctx = ctx;
        this.masterGain = master;
      } catch {
        return null;
      }
    }

    return this.ctx;
  }

  private syncStatusFromContext(): void {
    if (!this.enabled) {
      this.setStatus('muted');
      return;
    }
    if (this.ctx && this.ctx.state === 'running') {
      this.detachUnlockListeners();
      if (!this.graphBuilt) {
        this.buildAudioGraph(this.ctx);
      } else {
        this.startMusicAndWaterLoopsIfReady(this.ctx);
      }
      if (this.masterGain && this.masterGain.gain.value < 0.05) {
        this.rampUp(FADE_IN_SECONDS);
      }
      this.setStatus('playing');
    } else {
      this.attachUnlockListeners();
      this.setStatus('awaiting-gesture');
    }
  }

  /**
   * Equal-power cosine/sine crossfade loop fold — eliminates clicks & gaps on seamless looping.
   */
  private createSeamlessLoopBuffer(
    ctx: AudioContext,
    raw: AudioBuffer,
    crossfadeSec: number
  ): AudioBuffer {
    const sr = raw.sampleRate;
    const rawLen = raw.length;
    const fadeSamples = Math.min(Math.floor(sr * crossfadeSec), Math.floor(rawLen * 0.2));
    if (fadeSamples < 256 || rawLen <= fadeSamples * 2) return raw;

    const outLen = rawLen - fadeSamples;
    const channels = raw.numberOfChannels;
    const out = ctx.createBuffer(channels, outLen, sr);

    for (let ch = 0; ch < channels; ch++) {
      const src = raw.getChannelData(ch);
      const dst = out.getChannelData(ch);

      for (let i = 0; i < fadeSamples; i++) {
        const theta = (i / fadeSamples) * Math.PI * 0.5;
        dst[i] = src[i] * Math.sin(theta) + src[outLen + i] * Math.cos(theta);
      }
      for (let i = fadeSamples; i < outLen; i++) {
        dst[i] = src[i];
      }
    }

    return out;
  }

  /**
   * Warm 4.2s soft underwater space impulse response for subtle whale depth.
   */
  private createOceanSpaceImpulse(ctx: AudioContext, durationSec = 4.2): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const attack = Math.min(1, i / (ctx.sampleRate * 0.04));
        const decay = Math.pow(1 - t, 2.5);
        const white = Math.random() * 2 - 1;
        const coeff = 0.16 - t * 0.11;
        lp += (white - lp) * Math.max(0.03, coeff);
        data[i] = lp * attack * decay * 0.78;
      }
    }

    return impulse;
  }

  private async fetchAndDecode(
    ctx: AudioContext,
    url: string,
    kind: 'music' | 'underwater' | 'whale'
  ): Promise<AudioBuffer | null> {
    try {
      const res = await fetch(url, { cache: 'force-cache' });
      if (kind === 'music') this.musicHttpStatus = res.status;
      else if (kind === 'underwater') this.underwaterHttpStatus = res.status;
      else this.whaleHttpStatus = res.status;

      if (!res.ok) return null;
      const arrayBuf = await res.arrayBuffer();
      return await ctx.decodeAudioData(arrayBuf);
    } catch {
      return null;
    }
  }

  private preloadNaturalRecordings(ctx: AudioContext): Promise<void> {
    if (this.musicBuffer && this.underwaterBuffer && this.whaleBuffer) {
      return Promise.resolve();
    }
    if (this.assetsLoadingPromise) return this.assetsLoadingPromise;

    this.assetsLoadingPromise = (async () => {
      const loadMusic = async () => {
        if (this.musicBuffer) return;
        const raw = await this.fetchAndDecode(ctx, MUSIC_URL, 'music');
        if (raw) {
          this.musicBuffer = this.createSeamlessLoopBuffer(ctx, raw, 6.0);
          // Start music immediately once decoded — don't wait for other tracks!
          if (this.graphBuilt && this.enabled && this.ctx) {
            this.startMusicAndWaterLoopsIfReady(this.ctx);
          }
          this.syncDiagnostics();
        }
      };

      const loadWater = async () => {
        if (this.underwaterBuffer) return;
        const raw = await this.fetchAndDecode(ctx, UNDERWATER_URL, 'underwater');
        if (raw) {
          this.underwaterBuffer = this.createSeamlessLoopBuffer(ctx, raw, 4.0);
          if (this.graphBuilt && this.enabled && this.ctx) {
            this.startMusicAndWaterLoopsIfReady(this.ctx);
          }
          this.syncDiagnostics();
        }
      };

      const loadWhale = async () => {
        if (this.whaleBuffer) return;
        for (const url of WHALE_URLS) {
          const decoded = await this.fetchAndDecode(ctx, url, 'whale');
          if (decoded) {
            this.whaleBuffer = decoded;
            this.syncDiagnostics();
            break;
          }
        }
      };

      await Promise.all([loadMusic(), loadWater(), loadWhale()]);
      this.assetsLoadingPromise = null;
      this.syncDiagnostics();

      if (this.graphBuilt && this.enabled && this.ctx) {
        this.startMusicAndWaterLoopsIfReady(this.ctx);
      }
    })();

    return this.assetsLoadingPromise;
  }

  private startMusicAndWaterLoopsIfReady(ctx: AudioContext): void {
    const now = ctx.currentTime;

    if (this.musicBuffer && !this.musicSource && this.musicFilter) {
      const musicSrc = ctx.createBufferSource();
      musicSrc.buffer = this.musicBuffer;
      musicSrc.loop = true;
      musicSrc.connect(this.musicFilter);
      musicSrc.start(now);
      this.musicSource = musicSrc;
      this.activeSources.push(musicSrc);
    }

    if (this.underwaterBuffer && !this.waterSource && this.waterFilter) {
      const waterSrc = ctx.createBufferSource();
      waterSrc.buffer = this.underwaterBuffer;
      waterSrc.loop = true;
      waterSrc.connect(this.waterFilter);
      waterSrc.start(now);
      this.waterSource = waterSrc;
      this.activeSources.push(waterSrc);
    }
  }

  private buildAudioGraph(ctx: AudioContext): void {
    if (!this.masterGain || this.graphBuilt) return;

    const now = ctx.currentTime;
    const oceanGain = ctx.createGain();
    oceanGain.gain.setValueAtTime(0.0001, now);
    oceanGain.connect(this.masterGain);
    this.oceanGain = oceanGain;
    this.cleanupNodes.push(oceanGain);

    // -----------------------------------------------------------------------
    // Layer 1 — Primary Instrumental Ambient Piano/Pad (~80% Lead Presence)
    // Gentle warm ~3200Hz Lowpass (Q = 0.5, zero harshness, zero synthetic hum!)
    // -----------------------------------------------------------------------
    const musicFilter = ctx.createBiquadFilter();
    musicFilter.type = 'lowpass';
    musicFilter.frequency.setValueAtTime(3200, now);
    musicFilter.Q.setValueAtTime(0.5, now);
    this.musicFilter = musicFilter;

    const musicGain = ctx.createGain();
    musicGain.gain.setValueAtTime(MUSIC_BASE_GAIN, now);
    this.musicGain = musicGain;

    musicFilter.connect(musicGain);
    musicGain.connect(oceanGain);
    this.cleanupNodes.push(musicFilter, musicGain);

    // -----------------------------------------------------------------------
    // Layer 2 — Whisper-Subtle Real Underwater Atmosphere (~10% Background Breath)
    // -----------------------------------------------------------------------
    const waterFilter = ctx.createBiquadFilter();
    waterFilter.type = 'lowpass';
    waterFilter.frequency.setValueAtTime(1400, now);
    waterFilter.Q.setValueAtTime(0.5, now);
    this.waterFilter = waterFilter;

    const waterGain = ctx.createGain();
    waterGain.gain.setValueAtTime(WATER_BASE_GAIN, now);

    waterFilter.connect(waterGain);
    waterGain.connect(oceanGain);
    this.cleanupNodes.push(waterFilter, waterGain);

    // -----------------------------------------------------------------------
    // Layer 3 — Subtle Synced Real Whale Song (~18% Warm Spatial Blend)
    // Soft lowpass + StereoPanner + subtle 4.2s ocean reverb so whales melt gently into the music
    // -----------------------------------------------------------------------
    const whaleCallGain = ctx.createGain();
    whaleCallGain.gain.setValueAtTime(0.0001, now);
    this.whaleCallGain = whaleCallGain;

    const whaleHp = ctx.createBiquadFilter();
    whaleHp.type = 'highpass';
    whaleHp.frequency.setValueAtTime(75, now);
    whaleHp.Q.setValueAtTime(0.5, now);

    const whaleWarmLp = ctx.createBiquadFilter();
    whaleWarmLp.type = 'lowpass';
    whaleWarmLp.frequency.setValueAtTime(2200, now);
    whaleWarmLp.Q.setValueAtTime(0.5, now);

    const whalePanner = ctx.createStereoPanner();
    whalePanner.pan.setValueAtTime(0, now);
    this.whalePanner = whalePanner;

    const whaleDryGain = ctx.createGain();
    whaleDryGain.gain.setValueAtTime(0.68, now);

    const whaleWetSend = ctx.createGain();
    whaleWetSend.gain.setValueAtTime(0.32, now);

    const whaleReverb = ctx.createConvolver();
    whaleReverb.buffer = this.createOceanSpaceImpulse(ctx, 4.2);

    const whaleReverbLp = ctx.createBiquadFilter();
    whaleReverbLp.type = 'lowpass';
    whaleReverbLp.frequency.setValueAtTime(1800, now);
    whaleReverbLp.Q.setValueAtTime(0.5, now);

    whaleCallGain.connect(whaleHp);
    whaleHp.connect(whaleWarmLp);
    whaleWarmLp.connect(whalePanner);
    whalePanner.connect(whaleDryGain);
    whaleDryGain.connect(oceanGain);
    whalePanner.connect(whaleWetSend);
    whaleWetSend.connect(whaleReverb);
    whaleReverb.connect(whaleReverbLp);
    whaleReverbLp.connect(oceanGain);

    this.cleanupNodes.push(
      whaleCallGain,
      whaleHp,
      whaleWarmLp,
      whalePanner,
      whaleDryGain,
      whaleWetSend,
      whaleReverb,
      whaleReverbLp
    );

    this.graphBuilt = true;
    this.startMusicAndWaterLoopsIfReady(ctx);
    void this.preloadNaturalRecordings(ctx);
  }

  private stopAllWhaleVoices(fadeSec = 0.6): void {
    const ctx = this.ctx;
    const sources = this.whaleVoiceSources;
    const gains = this.whaleVoiceGains;
    this.whaleVoiceSources = [];
    this.whaleVoiceGains = [];

    if (!ctx) return;
    const now = ctx.currentTime;

    gains.forEach((g) => {
      try {
        g.gain.cancelScheduledValues(now);
        g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec);
      } catch {
        // already closed
      }
    });

    sources.forEach((src) => {
      try {
        src.stop(now + fadeSec + 0.06);
      } catch {
        // already stopped
      }
    });

    this.whaleDuckUntilCtxTime = 0;
  }

  private scheduleRealWhalePhrase(options: {
    delaySec: number;
    offsetSec: number;
    durationSec: number;
    playbackRate: number;
    peakGain: number;
    fadeInSec: number;
    fadeOutSec: number;
  }): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || !this.whaleBuffer || !this.whaleCallGain) return;

    const startAt = ctx.currentTime + Math.max(0, options.delaySec);
    const endAt = startAt + options.durationSec;

    const src = ctx.createBufferSource();
    src.buffer = this.whaleBuffer;
    src.loop = true;
    src.playbackRate.setValueAtTime(options.playbackRate, startAt);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, startAt);
    env.gain.linearRampToValueAtTime(options.peakGain, startAt + options.fadeInSec);
    env.gain.setValueAtTime(
      options.peakGain,
      Math.max(startAt + options.fadeInSec, endAt - options.fadeOutSec)
    );
    env.gain.exponentialRampToValueAtTime(0.0001, endAt);

    src.connect(env);
    env.connect(this.whaleCallGain);

    const safeOffset = options.offsetSec % Math.max(1, this.whaleBuffer.duration - 2);
    src.start(startAt, safeOffset);
    src.stop(endAt + 0.08);

    this.whaleVoiceSources.push(src);
    this.whaleVoiceGains.push(env);

    src.onended = () => {
      const idx = this.whaleVoiceSources.indexOf(src);
      if (idx >= 0) {
        this.whaleVoiceSources.splice(idx, 1);
        this.whaleVoiceGains.splice(idx, 1);
      }
      try {
        src.disconnect();
        env.disconnect();
      } catch {
        // already disconnected
      }
    };

    this.whaleDuckUntilCtxTime = Math.max(this.whaleDuckUntilCtxTime, endAt - 0.5);
  }

  private updateGentleMusicBreath(ctx: AudioContext): void {
    if (!this.musicGain) return;
    const now = ctx.currentTime;
    const whalesSinging = now < this.whaleDuckUntilCtxTime;
    const targetMusic = whalesSinging ? MUSIC_DUCK_GAIN : MUSIC_BASE_GAIN;
    this.musicGain.gain.setTargetAtTime(targetMusic, now, whalesSinging ? 0.5 : 0.85);
  }

  private teardownAudioGraph(): void {
    this.stopAllWhaleVoices(0.2);
    this.trackedPassIndex = -1;
    this.cue1Fired = false;
    this.cue2Fired = false;

    this.activeSources.forEach((src) => {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // already stopped
      }
    });
    this.activeSources = [];

    this.cleanupNodes.forEach((node) => {
      try {
        node.disconnect();
      } catch {
        // already disconnected
      }
    });
    this.cleanupNodes = [];

    this.oceanGain = null;
    this.musicFilter = null;
    this.musicGain = null;
    this.musicSource = null;
    this.waterFilter = null;
    this.waterSource = null;
    this.whalePanner = null;
    this.whaleCallGain = null;
    this.graphBuilt = false;
  }

  private rampUp(fadeSeconds = FADE_IN_SECONDS): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain) return;

    if (this.stopTimeout !== null) {
      window.clearTimeout(this.stopTimeout);
      this.stopTimeout = null;
    }

    if (!this.graphBuilt) {
      this.buildAudioGraph(ctx);
    } else {
      this.startMusicAndWaterLoopsIfReady(ctx);
    }

    const now = ctx.currentTime;
    const targetMaster = this.targetGainValue();
    const startFromSilence = this.status !== 'playing' || this.masterGain.gain.value < 0.01;

    // Smooth 1.2s fade-in from 0 (`0.0001`) -> targetMaster when unlocking or resuming from mute
    this.masterGain.gain.cancelScheduledValues(now);
    const currentMaster = startFromSilence ? 0.0001 : Math.max(0.001, this.masterGain.gain.value);
    this.masterGain.gain.setValueAtTime(currentMaster, now);
    this.masterGain.gain.linearRampToValueAtTime(targetMaster, now + fadeSeconds);

    if (this.oceanGain) {
      this.oceanGain.gain.cancelScheduledValues(now);
      const currentOcean = startFromSilence ? 0.0001 : Math.max(0.001, this.oceanGain.gain.value);
      this.oceanGain.gain.setValueAtTime(currentOcean, now);
      this.oceanGain.gain.linearRampToValueAtTime(1.0, now + fadeSeconds);
    }
  }

  private rampDownAndStop(fadeSeconds = FADE_OUT_SECONDS): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain) return;

    if (this.stopTimeout !== null) {
      window.clearTimeout(this.stopTimeout);
      this.stopTimeout = null;
    }

    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
    this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + fadeSeconds);

    if (this.oceanGain) {
      this.oceanGain.gain.cancelScheduledValues(now);
      this.oceanGain.gain.setValueAtTime(Math.max(0.0001, this.oceanGain.gain.value), now);
      this.oceanGain.gain.exponentialRampToValueAtTime(0.0001, now + fadeSeconds);
    }

    this.stopTimeout = window.setTimeout(() => {
      this.stopTimeout = null;
      if (!this.enabled) {
        if (this.streamAudioEl) {
      try {
        this.streamAudioEl.pause();
        this.streamAudioEl.src = '';
      } catch {
        // ignore cleanup errors
      }
      this.streamAudioEl = null;
    }
    this.teardownAudioGraph();
      }
    }, Math.round(fadeSeconds * 1000) + 90);
  }

  private handleGestureStart = (event: PointerEvent | TouchEvent): void => {
    let x: number;
    let y: number;
    if ('touches' in event) {
      if (event.touches.length === 0) return;
      x = event.touches[0].clientX;
      y = event.touches[0].clientY;
    } else {
      x = event.clientX;
      y = event.clientY;
    }
    this.gestureStartX = x;
    this.gestureStartY = y;
    this.gestureMoved = false;
    this.gestureActive = true;
  };

  private handleGestureMove = (event: PointerEvent | TouchEvent): void => {
    if (!this.gestureActive || this.gestureMoved) return;
    let x: number;
    let y: number;
    if ('touches' in event) {
      if (event.touches.length === 0) return;
      x = event.touches[0].clientX;
      y = event.touches[0].clientY;
    } else {
      x = event.clientX;
      y = event.clientY;
    }
    if (Math.hypot(x - this.gestureStartX, y - this.gestureStartY) >= 10) {
      this.gestureMoved = true;
    }
  };

  private handleGestureCancel = (): void => {
    this.gestureMoved = true;
    this.gestureActive = false;
  };

  private handleTapUnlock = (event: PointerEvent | TouchEvent | MouseEvent): void => {
    if (!this.enabled) {
      this.detachUnlockListeners();
      return;
    }

    // Never unlock audio during or at the end of a scroll swipe (`>= 10px` displacement)!
    if (this.gestureMoved) {
      this.gestureActive = false;
      return;
    }

    if (this.gestureActive) {
      let endX = this.gestureStartX;
      let endY = this.gestureStartY;
      if ('changedTouches' in event) {
        if (event.changedTouches.length > 0) {
          endX = event.changedTouches[0].clientX;
          endY = event.changedTouches[0].clientY;
        }
      } else {
        endX = event.clientX;
        endY = event.clientY;
      }
      this.gestureActive = false;
      if (Math.hypot(endX - this.gestureStartX, endY - this.gestureStartY) >= 10) {
        this.gestureMoved = true;
        return;
      }
    }

    const target = event.target as HTMLElement | null;
    if (target && target.closest('[data-audio-toggle="true"]')) {
      return;
    }
    this.unlockAndPlay(FADE_IN_SECONDS);
  };

  private handleKeyUnlock = (event: KeyboardEvent): void => {
    if (!this.enabled) {
      this.detachUnlockListeners();
      return;
    }
    if (event.key === 'Shift' || event.key === 'Control' || event.key === 'Alt' || event.key === 'Meta') {
      return;
    }
    const target = event.target as HTMLElement | null;
    if (target && target.closest('[data-audio-toggle="true"]')) {
      return;
    }
    this.unlockAndPlay(FADE_IN_SECONDS);
  };

  private attachUnlockListeners(): void {
    if (typeof window === 'undefined' || this.unlockListenersAttached) return;
    this.unlockListenersAttached = true;

    // Tap-Only Non-Blocking Audio Unlock: passive scalar tracking on start/move; unlock ONLY on stationary tap (< 10px)
    window.addEventListener('pointerdown', this.handleGestureStart, { capture: true, passive: true });
    window.addEventListener('pointermove', this.handleGestureMove, { capture: true, passive: true });
    window.addEventListener('pointercancel', this.handleGestureCancel, { capture: true, passive: true });
    window.addEventListener('pointerup', this.handleTapUnlock, { capture: true, passive: true });
    window.addEventListener('touchstart', this.handleGestureStart, { capture: true, passive: true });
    window.addEventListener('touchmove', this.handleGestureMove, { capture: true, passive: true });
    window.addEventListener('touchcancel', this.handleGestureCancel, { capture: true, passive: true });
    window.addEventListener('touchend', this.handleTapUnlock, { capture: true, passive: true });
    window.addEventListener('click', this.handleTapUnlock, { capture: true, passive: true });
    window.addEventListener('keydown', this.handleKeyUnlock, { capture: true });
  }

  private detachUnlockListeners(): void {
    if (typeof window === 'undefined' || !this.unlockListenersAttached) return;
    this.unlockListenersAttached = false;
    this.gestureActive = false;
    this.gestureMoved = false;

    window.removeEventListener('pointerdown', this.handleGestureStart, { capture: true });
    window.removeEventListener('pointermove', this.handleGestureMove, { capture: true });
    window.removeEventListener('pointercancel', this.handleGestureCancel, { capture: true });
    window.removeEventListener('pointerup', this.handleTapUnlock, { capture: true });
    window.removeEventListener('touchstart', this.handleGestureStart, { capture: true });
    window.removeEventListener('touchmove', this.handleGestureMove, { capture: true });
    window.removeEventListener('touchcancel', this.handleGestureCancel, { capture: true });
    window.removeEventListener('touchend', this.handleTapUnlock, { capture: true });
    window.removeEventListener('click', this.handleTapUnlock, { capture: true });
    window.removeEventListener('keydown', this.handleKeyUnlock, { capture: true });
  }

  private cancelStreamFade(): void {
    if (this.streamFadeRaf !== null && typeof window !== 'undefined') {
      window.cancelAnimationFrame(this.streamFadeRaf);
      this.streamFadeRaf = null;
    }
  }

  private ensureStreamAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.streamAudioEl) {
      const el = new Audio(MUSIC_URL);
      el.loop = true;
      el.preload = 'none';
      el.volume = 0;
      this.streamAudioEl = el;
    }
    return this.streamAudioEl;
  }

  private playStreamAudio(fadeSeconds = FADE_IN_SECONDS): void {
    const el = this.ensureStreamAudio();
    if (!el || !this.enabled) return;
    this.cancelStreamFade();
    const targetVol = Math.max(0, Math.min(1, this.volume * 0.72));
    const startFromZero = el.paused || this.status !== 'playing';
    if (startFromZero) {
      el.volume = 0;
    }
    void el
      .play()
      .then(() => {
        if (!this.enabled) {
          el.pause();
          return;
        }
        this.detachUnlockListeners();
        this.setStatus('playing');
        if (fadeSeconds <= 0.05) {
          el.volume = targetVol;
          return;
        }
        const startVol = el.volume;
        const startAt = performance.now();
        const durationMs = fadeSeconds * 1000;
        const step = (now: number) => {
          if (!this.enabled || !this.streamAudioEl || this.streamAudioEl.paused) {
            this.streamFadeRaf = null;
            return;
          }
          const t = Math.min(1, (now - startAt) / durationMs);
          const goal = Math.max(0, Math.min(1, this.volume * 0.72));
          this.streamAudioEl.volume = startVol + (goal - startVol) * t;
          if (t < 1) {
            this.streamFadeRaf = window.requestAnimationFrame(step);
          } else {
            this.streamFadeRaf = null;
          }
        };
        this.streamFadeRaf = window.requestAnimationFrame(step);
      })
      .catch(() => {
        if (this.enabled) {
          this.setStatus('awaiting-gesture');
          this.attachUnlockListeners();
        }
      });
  }

  private handleVisibilityChange = (): void => {
    if (typeof document === 'undefined') return;

    if (this.mobileStreamingMode) {
      const el = this.streamAudioEl;
      if (!el) return;
      if (document.hidden) {
        if (this.enabled && !el.paused) {
          this.pausedByVisibility = true;
          el.pause();
        }
      } else if (this.pausedByVisibility && this.enabled) {
        this.pausedByVisibility = false;
        this.playStreamAudio();
      }
      return;
    }

    const ctx = this.ctx;
    if (!ctx) return;

    if (this.visibilitySuspendTimeout !== null) {
      window.clearTimeout(this.visibilitySuspendTimeout);
      this.visibilitySuspendTimeout = null;
    }

    if (document.hidden) {
      if (this.enabled && ctx.state === 'running' && this.masterGain) {
        this.pausedByVisibility = true;
        const now = ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
        this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.28);
        this.visibilitySuspendTimeout = window.setTimeout(() => {
          this.visibilitySuspendTimeout = null;
          if (document.hidden && this.ctx && this.ctx.state === 'running') {
            void this.ctx.suspend().catch(() => {
              // ignore browser suspend restrictions
            });
          }
        }, 300);
      }
      return;
    }

    // Returning to active tab: resume cleanly & fade gently back in if audio is enabled
    if (this.pausedByVisibility && this.enabled) {
      this.pausedByVisibility = false;
      if (ctx.state === 'suspended') {
        void ctx
          .resume()
          .then(() => {
            if (this.enabled && !document.hidden && ctx.state === 'running') {
              this.rampUp(0.85);
              this.setStatus('playing');
            }
          })
          .catch(() => {
            // fallback cleanly to gesture unlock if needed
          });
      } else if (ctx.state === 'running') {
        this.rampUp(0.85);
      }
    }
  };

  private attachVisibilityListener(): void {
    if (typeof document === 'undefined' || this.visibilityListenerAttached) return;
    this.visibilityListenerAttached = true;
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
  }

  private detachVisibilityListener(): void {
    if (typeof document === 'undefined' || !this.visibilityListenerAttached) return;
    this.visibilityListenerAttached = false;
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
  }

  private cancelIdleInit(): void {
    if (typeof window === 'undefined') return;
    if (this.idleInitTimer !== null) {
      window.clearTimeout(this.idleInitTimer);
      this.idleInitTimer = null;
    }
    if (this.idleInitHandle !== null) {
      const win = window as Window & { cancelIdleCallback?: (id: number) => void };
      if (typeof win.cancelIdleCallback === 'function') {
        win.cancelIdleCallback(this.idleInitHandle);
      }
      this.idleInitHandle = null;
    }
  }

  public init(defaultEnabled = true, initialVolume = 0.78): void {
    this.cancelIdleInit();
    this.enabled = defaultEnabled;
    this.volume = Math.max(0, Math.min(1, initialVolume));
    this.mobileStreamingMode = shouldUseStreamingMobileAudio();
    this.attachVisibilityListener();

    if (!defaultEnabled) {
      this.detachUnlockListeners();
      this.setStatus('muted');
      return;
    }

    this.setStatus('awaiting-gesture');
    this.attachUnlockListeners();

    if (typeof window === 'undefined') return;

    // Defer AudioContext / HTMLAudioElement preparation to idle time after First Paint (0ms render cost!)
    const prepareIdleAudio = () => {
      this.idleInitHandle = null;
      this.idleInitTimer = null;
      if (!this.enabled) return;

      if (this.mobileStreamingMode) {
        // Lightweight <audio preload="none"> element pre-allocated in idle time (< 1 KB RAM, 0 PCM decode!)
        this.ensureStreamAudio();
        return;
      }

      const ctx = this.ensureContext();
      if (!ctx) {
        this.setStatus('muted');
        return;
      }

      // Pre-build silent graph (`oceanGain = 0.0001`) & preload buffers during idle time
      this.buildAudioGraph(ctx);
      void this.preloadNaturalRecordings(ctx);
      if (ctx.state === 'running' && this.status !== 'playing') {
        void ctx.suspend().catch(() => {
          // ignore suspend restrictions
        });
      }
    };

    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    };
    this.idleInitTimer = window.setTimeout(() => {
      this.idleInitTimer = null;
      if (typeof win.requestIdleCallback === 'function') {
        this.idleInitHandle = win.requestIdleCallback(prepareIdleAudio, { timeout: 700 });
      } else {
        prepareIdleAudio();
      }
    }, 300);
  }

  public unlockAndPlay(fadeSeconds = FADE_IN_SECONDS): void {
    if (!this.enabled) return;
    if (this.mobileStreamingMode) {
      this.playStreamAudio(fadeSeconds);
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.buildAudioGraph(ctx);
    void this.preloadNaturalRecordings(ctx);

    if (ctx.state === 'running') {
      this.detachUnlockListeners();
      this.startMusicAndWaterLoopsIfReady(ctx);
      if (this.status !== 'playing') {
        this.rampUp(fadeSeconds);
      }
      this.setStatus('playing');
      return;
    }

    void ctx
      .resume()
      .then(() => {
        if (!this.enabled) return;
        if (ctx.state === 'running') {
          this.detachUnlockListeners();
          this.startMusicAndWaterLoopsIfReady(ctx);
          this.rampUp(fadeSeconds);
          this.setStatus('playing');
        }
      })
      .catch(() => {
        // Keep unlock listeners active until a valid browser activation gesture arrives
      });
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    if (this.mobileStreamingMode) {
      if (next) {
        this.playStreamAudio(FADE_IN_SECONDS);
      } else {
        this.cancelStreamFade();
        this.detachUnlockListeners();
        this.streamAudioEl?.pause();
        this.setStatus('muted');
      }
      return;
    }
    if (next) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      void this.preloadNaturalRecordings(ctx);

      if (ctx.state === 'running') {
        this.detachUnlockListeners();
        this.rampUp(FADE_IN_SECONDS);
        this.setStatus('playing');
      } else {
        this.buildAudioGraph(ctx);
        this.setStatus('awaiting-gesture');
        this.attachUnlockListeners();
        void ctx
          .resume()
          .then(() => {
            if (!this.enabled) return;
            if (ctx.state === 'running') {
              this.detachUnlockListeners();
              this.rampUp(FADE_IN_SECONDS);
              this.setStatus('playing');
            }
          })
          .catch(() => {
            // Stay in awaiting-gesture until next interaction
          });
      }
    } else {
      this.detachUnlockListeners();
      this.rampDownAndStop(FADE_OUT_SECONDS);
      this.setStatus('muted');
    }
  }

  public setVolume(nextVolume: number): void {
    this.volume = Math.max(0, Math.min(1, nextVolume));
    if (this.mobileStreamingMode) {
      if (this.streamAudioEl) {
        this.streamAudioEl.volume = Math.max(0, Math.min(1, this.volume * 0.72));
      }
      if (this.enabled && this.streamAudioEl?.paused) {
        this.playStreamAudio();
      }
      return;
    }
    if (!this.enabled) return;

    const ctx = this.ctx;
    if (!ctx || !this.masterGain) return;

    if (ctx.state !== 'running') {
      this.unlockAndPlay(0.8);
      return;
    }

    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(this.targetGainValue(), now, 0.08);
  }

  /**
   * Subtle warm lowpass breathing (~3050Hz -> 3450Hz) synced gently with Jellyfish contraction strokes
   * (zero oscillators — pure musical filter warmth!).
   */
  public updateJellyfishPulse(pulseNorm: number, holdNorm = 0, jetBurst = 0): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || !this.enabled || !this.musicFilter) return;

    const now = ctx.currentTime;
    const pulse = Math.max(0, Math.min(1, pulseNorm));
    const hold = Math.max(0, Math.min(1, holdNorm));
    const jet = Math.max(0, Math.min(1, jetBurst));

    const targetCutoff = 3100 + pulse * 320 + jet * 220 - hold * 380;
    this.musicFilter.frequency.setTargetAtTime(targetCutoff, now, 0.48);
  }

  public setAquaticMotion(energy: number): void {
    this.updateJellyfishPulse(energy, 0, 0);
  }

  /**
   * Kept as a gentle no-op hook so shoal motion never adds hiss or disrupts the serene piano soundtrack.
   */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- Keep the existing signature for the intentionally silent shoal hook.
  public updateShoalMotion(_energy: number, _panX: number, _scatterSpike = 0): void {
    // Intentionally calm — keeps the ambient piano music pure and fatigue-free.
  }

  /**
   * 100%-LOCKED Gentle Whale Harmony driven directly by `DeepSeaWhalePod.tsx` (~18% soft presence).
   * Zero random timers: completely silent whenever Mother & Calf are offscreen.
   */
  public syncWhalePass(
    passProgress: number,
    direction: 1 | -1,
    active: boolean,
    passIndex: number
  ): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || !this.enabled) return;

    const now = ctx.currentTime;

    if (!active || passIndex < 0) {
      if (this.whaleVoiceSources.length > 0) {
        this.stopAllWhaleVoices(0.6);
      }
      if (this.whaleCallGain) {
        this.whaleCallGain.gain.setTargetAtTime(0.0001, now, 0.35);
      }
      this.whaleDuckUntilCtxTime = 0;
      this.updateGentleMusicBreath(ctx);
      this.syncDiagnostics();
      return;
    }

    const p = Math.max(0, Math.min(1, passProgress));

    if (passIndex !== this.trackedPassIndex) {
      this.trackedPassIndex = passIndex;
      this.cue1Fired = false;
      this.cue2Fired = false;
      this.stopAllWhaleVoices(0.45);
    }

    // Continuous Stereo Pan tracking `-0.7 -> +0.7` (L->R) or `+0.7 -> -0.7` (R->L)
    const targetPan = direction > 0 ? -0.7 + p * 1.4 : 0.7 - p * 1.4;
    this.lastPanValue = Math.max(-0.7, Math.min(0.7, targetPan));
    if (this.whalePanner) {
      this.whalePanner.pan.setTargetAtTime(this.lastPanValue, now, 0.18);
    }

    let passEnvelope = 1.0;
    if (p < 0.08) {
      passEnvelope = Math.max(0.001, p / 0.08);
    } else if (p > 0.9) {
      passEnvelope = Math.max(0.0001, (1 - p) / 0.1);
    }
    if (this.whaleCallGain) {
      this.whaleCallGain.gain.setTargetAtTime(WHALE_BASE_GAIN * passEnvelope, now, 0.35);
    }

    // Cue 1 (`passProgress >= 0.08`): Gentle deep Mother Whale call melting softly into the piano music
    if (!this.cue1Fired && p >= 0.08 && p < 0.84 && this.whaleBuffer) {
      this.cue1Fired = true;
      this.scheduleRealWhalePhrase({
        delaySec: 0,
        offsetSec: (passIndex * 8.4) % 22.0,
        durationSec: 8.2,
        playbackRate: 0.92,
        peakGain: 0.92,
        fadeInSec: 1.8,
        fadeOutSec: 1.8,
      });
    }

    // Cue 2 (`passProgress >= 0.48`): Second warm center phrase + soft higher Baby Calf echo
    if (!this.cue2Fired && p >= 0.48 && p < 0.85 && this.whaleBuffer) {
      this.cue2Fired = true;
      this.scheduleRealWhalePhrase({
        delaySec: 0,
        offsetSec: (passIndex * 8.4 + 13.5) % 24.0,
        durationSec: 7.0,
        playbackRate: 1.02,
        peakGain: 0.96,
        fadeInSec: 1.3,
        fadeOutSec: 1.7,
      });
      this.scheduleRealWhalePhrase({
        delaySec: 1.1,
        offsetSec: (passIndex * 6.2 + 4.8) % 26.0,
        durationSec: 5.0,
        playbackRate: 1.42,
        peakGain: 0.36,
        fadeInSec: 1.0,
        fadeOutSec: 1.5,
      });
    }

    if (p > 0.92 && this.whaleVoiceSources.length > 0) {
      this.stopAllWhaleVoices(0.65);
    }

    this.updateGentleMusicBreath(ctx);
    this.syncDiagnostics();
  }

  public dispose(): void {
    this.cancelIdleInit();
    this.detachUnlockListeners();
    this.detachVisibilityListener();
    this.pausedByVisibility = false;
    if (this.visibilitySuspendTimeout !== null) {
      window.clearTimeout(this.visibilitySuspendTimeout);
      this.visibilitySuspendTimeout = null;
    }
    if (this.stopTimeout !== null) {
      window.clearTimeout(this.stopTimeout);
      this.stopTimeout = null;
    }
    if (this.streamAudioEl) {
      try {
        this.streamAudioEl.pause();
        this.streamAudioEl.src = '';
      } catch {
        // ignore cleanup errors
      }
      this.streamAudioEl = null;
    }
    this.teardownAudioGraph();
  }
}

export const naturalOceanAudio = new NaturalOceanAudioEngine();
