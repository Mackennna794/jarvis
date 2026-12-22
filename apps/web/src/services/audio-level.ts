/**
 * Transient mutable audio energy bus read at 60fps by Three.js useFrame
 * and the HUD waveform canvas without triggering React re-renders.
 */
export interface AudioTelemetryRef {
  level: number; // normalized 0..1 RMS energy
  peak: number;
  speaking: boolean;
}

export const audioLevelRef: AudioTelemetryRef = {
  level: 0,
  peak: 0,
  speaking: false
};
