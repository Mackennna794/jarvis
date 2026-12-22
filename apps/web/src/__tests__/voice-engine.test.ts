import { describe, expect, it } from 'vitest';
import { matchesWakePhrase } from '@jarvis/shared';
import { stripWakePhrase } from '../services/voice-engine.js';

describe('Voice wake phrase detection', () => {
  it('matches "Hi J.A.R.V.I.S." variants', () => {
    expect(matchesWakePhrase('Hi Jarvis')).toBe(true);
    expect(matchesWakePhrase('hey jarvis open telemetry')).toBe(true);
    expect(matchesWakePhrase('Hello, JARVIS!')).toBe(true);
    expect(matchesWakePhrase('good morning')).toBe(false);
  });

  it('strips wake phrase to extract trailing command', () => {
    expect(stripWakePhrase('Hi J.A.R.V.I.S., open reverse engineering')).toBe(
      'open reverse engineering'
    );
    expect(stripWakePhrase('Hi Jarvis')).toBe('');
  });
});
