import { describe, expect, it } from 'vitest';
import { isClapImpulse } from '../services/clap-detector.js';

describe('ClapDetector transient matching', () => {
  it('detects sharp high-crest clap impulses', () => {
    expect(isClapImpulse(0.72, 0.14, 0.04, 0.38)).toBe(true);
  });

  it('ignores quiet room noise and steady speech', () => {
    expect(isClapImpulse(0.18, 0.08, 0.04, 0.38)).toBe(false);
    expect(isClapImpulse(0.5, 0.35, 0.04, 0.38)).toBe(false); // low crest factor = steady tone
  });
});
