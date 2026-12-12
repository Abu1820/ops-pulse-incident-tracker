import { describe, expect, it } from 'vitest';
import { computeDurationMinutes, validateStatusTransition } from '../src/utils/incidentWorkflow.js';

describe('incidentWorkflow utilities', () => {
  it('validates allowed and disallowed status transitions', () => {
    expect(validateStatusTransition('open', 'investigating')).toEqual({ valid: true });
    expect(validateStatusTransition('resolved', 'open').valid).toBe(false);
    expect(validateStatusTransition('resolved', 'investigating', '').valid).toBe(false);
    expect(validateStatusTransition('resolved', 'investigating', 'Error rate spiked again')).toEqual({
      valid: true,
    });
  });

  it('computes rounded duration minutes with a 1-minute floor', () => {
    const start = new Date('2026-12-12T10:00:00Z');
    const endShort = new Date('2026-12-12T10:00:20Z');
    const endLong = new Date('2026-12-12T10:42:10Z');
    expect(computeDurationMinutes(start, endShort)).toBe(1);
    expect(computeDurationMinutes(start, endLong)).toBe(42);
  });
});
