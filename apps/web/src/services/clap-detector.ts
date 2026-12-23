import { audioLevelRef } from './audio-level.js';

export type ClapMode = 'double' | 'single';

export interface ClapDetectorOptions {
  mode?: ClapMode;
  threshold?: number; // 0.15 .. 0.85 normalized peak
  onClapDetected: (count: number) => void;
  onTrigger: () => void;
  onError: (message: string) => void;
  onActiveChange: (active: boolean) => void;
}

/**
 * Pure transient clap matcher helper (easy to unit-test without AudioContext).
 */
export function isClapImpulse(
  peak: number,
  rms: number,
  baseline: number,
  threshold = 0.38
): boolean {
  const spikeRatio = peak / Math.max(baseline, 0.015);
  const crestFactor = peak / Math.max(rms, 0.01);
  // Claps are loud, sharp, high crest-factor impulses unlike steady vowels/hum
  return peak >= threshold && spikeRatio >= 2.8 && crestFactor >= 2.1;
}

export class ClapDetector {
  private audioCtx: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private rafId: number | null = null;
  private active = false;
  private mode: ClapMode;
  private threshold: number;
  private baseline = 0.04;
  private lastClapAt = 0;
  private pendingClapAt = 0;
  private pendingTimer: number | null = null;

  constructor(private readonly options: ClapDetectorOptions) {
    this.mode = options.mode ?? 'double';
    this.threshold = options.threshold ?? 0.38;
  }

  setMode(mode: ClapMode): void {
    this.mode = mode;
    this.pendingClapAt = 0;
  }

  setThreshold(threshold: number): void {
    this.threshold = Math.min(0.85, Math.max(0.15, threshold));
  }

  async start(): Promise<boolean> {
    if (
      typeof window === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof AudioContext === 'undefined'
    ) {
      this.options.onError(
        'Clap detection requires microphone + Web Audio API (use Chrome or Edge on localhost).'
      );
      return false;
    }

    try {
      // Disable aggressive noise suppression/AGC so crisp hand claps aren't flattened
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false
        }
      });
      this.audioCtx = new AudioContext();
      await this.audioCtx.resume();

      const source = this.audioCtx.createMediaStreamSource(this.stream);
      const analyser = this.audioCtx.createAnalyser();
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = 0.2;
      source.connect(analyser);

      const timeData = new Float32Array(analyser.fftSize);
      this.active = true;
      this.baseline = 0.04;
      this.lastClapAt = 0;
      this.pendingClapAt = 0;
      this.options.onActiveChange(true);

      const tick = () => {
        if (!this.active) return;
        analyser.getFloatTimeDomainData(timeData);

        let peak = 0;
        let sumSq = 0;
        for (let i = 0; i < timeData.length; i += 1) {
          const sample = Math.abs(timeData[i] ?? 0);
          if (sample > peak) peak = sample;
          sumSq += sample * sample;
        }
        const rms = Math.sqrt(sumSq / timeData.length);

        // Reflect mic impulse energy on the 3D Arc Core & HUD waveform
        if (!audioLevelRef.speaking) {
          audioLevelRef.level = Math.max(audioLevelRef.level * 0.85, Math.min(1, peak * 1.4));
        }

        const now = performance.now();
        const cooldownOk = now - this.lastClapAt > 150;

        if (
          cooldownOk &&
          !audioLevelRef.speaking &&
          isClapImpulse(peak, rms, this.baseline, this.threshold)
        ) {
          this.lastClapAt = now;

          if (this.mode === 'single') {
            this.options.onClapDetected(1);
            this.options.onTrigger();
          } else {
            const delta = now - this.pendingClapAt;
            if (this.pendingClapAt > 0 && delta >= 170 && delta <= 950) {
              this.pendingClapAt = 0;
              if (this.pendingTimer !== null) {
                window.clearTimeout(this.pendingTimer);
                this.pendingTimer = null;
              }
              this.options.onClapDetected(2);
              this.options.onTrigger();
            } else {
              this.pendingClapAt = now;
              this.options.onClapDetected(1);
              if (this.pendingTimer !== null) window.clearTimeout(this.pendingTimer);
              this.pendingTimer = window.setTimeout(() => {
                this.pendingClapAt = 0;
                this.pendingTimer = null;
              }, 980);
            }
          }
        } else {
          // Smoothly track ambient room floor
          this.baseline = this.baseline * 0.96 + peak * 0.04;
        }

        this.rafId = requestAnimationFrame(tick);
      };

      this.rafId = requestAnimationFrame(tick);
      return true;
    } catch {
      this.options.onError(
        'Microphone permission denied for clap detection. Allow mic access in Chrome/Edge settings.'
      );
      this.stop();
      return false;
    }
  }

  stop(): void {
    this.active = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.pendingTimer !== null) {
      window.clearTimeout(this.pendingTimer);
      this.pendingTimer = null;
    }
    this.stream?.getTracks().forEach(t => t.stop());
    this.stream = null;
    void this.audioCtx?.close();
    this.audioCtx = null;
    this.pendingClapAt = 0;
    this.options.onActiveChange(false);
  }
}
