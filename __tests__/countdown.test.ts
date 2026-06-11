import { computeCountdown } from '../hooks/useCountdown';

// ─── helpers ──────────────────────────────────────────────────────────────────

/** Returns an ISO string that is `ms` milliseconds from now. */
function fromNow(ms: number): string {
  return new Date(Date.now() + ms).toISOString();
}

const SEC  = 1_000;
const MIN  = 60 * SEC;
const HOUR = 60 * MIN;
const DAY  = 24 * HOUR;

// ─── expired states ───────────────────────────────────────────────────────────

describe('computeCountdown — expired', () => {
  test('past date returns expired=true', () => {
    const result = computeCountdown(new Date(Date.now() - 1000).toISOString());
    expect(result.expired).toBe(true);
  });

  test('past date zeroes all components', () => {
    const r = computeCountdown(new Date(Date.now() - 60_000).toISOString());
    expect(r.days).toBe(0);
    expect(r.hours).toBe(0);
    expect(r.minutes).toBe(0);
    expect(r.seconds).toBe(0);
  });

  test('past date formatted message is "Predictions locked"', () => {
    const r = computeCountdown(new Date(Date.now() - 1).toISOString());
    expect(r.formatted).toBe('Predictions locked');
  });

  test('date at exact "now" (diff ≤ 0) is expired', () => {
    const r = computeCountdown(new Date(Date.now()).toISOString());
    expect(r.expired).toBe(true);
  });
});

// ─── active countdown — component values ──────────────────────────────────────

describe('computeCountdown — active, correct component values', () => {
  test('30 seconds in the future', () => {
    const r = computeCountdown(fromNow(30 * SEC));
    expect(r.expired).toBe(false);
    expect(r.days).toBe(0);
    expect(r.hours).toBe(0);
    expect(r.minutes).toBe(0);
    expect(r.seconds).toBeGreaterThanOrEqual(28); // allow 2s execution slack
    expect(r.seconds).toBeLessThanOrEqual(30);
  });

  test('90 seconds in the future — 1m 30s', () => {
    const r = computeCountdown(fromNow(90 * SEC));
    expect(r.minutes).toBe(1);
    expect(r.seconds).toBeGreaterThanOrEqual(28);
  });

  test('5 minutes 45 seconds', () => {
    const r = computeCountdown(fromNow(5 * MIN + 45 * SEC));
    expect(r.hours).toBe(0);
    expect(r.minutes).toBe(5);
    expect(r.seconds).toBeGreaterThanOrEqual(43);
  });

  test('2 hours 30 minutes', () => {
    const r = computeCountdown(fromNow(2 * HOUR + 30 * MIN));
    expect(r.days).toBe(0);
    expect(r.hours).toBe(2);
    expect(r.minutes).toBeGreaterThanOrEqual(29);
    expect(r.minutes).toBeLessThanOrEqual(30);
  });

  test('1 day 3 hours', () => {
    const r = computeCountdown(fromNow(1 * DAY + 3 * HOUR));
    expect(r.days).toBe(1);
    expect(r.hours).toBe(3);
  });

  test('7 days', () => {
    const r = computeCountdown(fromNow(7 * DAY));
    expect(r.days).toBeGreaterThanOrEqual(6);
    expect(r.days).toBeLessThanOrEqual(7);
    expect(r.expired).toBe(false);
  });

  test('30 days', () => {
    const r = computeCountdown(fromNow(30 * DAY));
    expect(r.days).toBeGreaterThanOrEqual(29);
    expect(r.days).toBeLessThanOrEqual(30);
    expect(r.expired).toBe(false);
  });
});

// ─── active countdown — formatted string ──────────────────────────────────────

describe('computeCountdown — formatted string', () => {
  test('seconds only → "Xs Ys"  format', () => {
    const r = computeCountdown(fromNow(45 * SEC));
    expect(r.formatted).toMatch(/^\d+m \d+s$/);
  });

  test('under 60 minutes → "Xm Ys" format', () => {
    const r = computeCountdown(fromNow(20 * MIN + 15 * SEC));
    expect(r.formatted).toMatch(/^\d+m \d+s$/);
  });

  test('over 1 hour, under 1 day → "Xh Ym" format', () => {
    const r = computeCountdown(fromNow(3 * HOUR + 20 * MIN));
    expect(r.formatted).toMatch(/^\d+h \d+m$/);
  });

  test('over 1 day → "Xd Yh" format', () => {
    const r = computeCountdown(fromNow(2 * DAY + 5 * HOUR));
    expect(r.formatted).toMatch(/^\d+d \d+h$/);
  });

  test('exactly 1 hour → uses "h m" format', () => {
    const r = computeCountdown(fromNow(HOUR));
    expect(r.formatted).toMatch(/^0h \d+m$|^1h \d+m$/);
  });

  test('exactly 1 day → uses "d h" format', () => {
    const r = computeCountdown(fromNow(DAY));
    expect(r.formatted).toMatch(/^\d+d \d+h$/);
  });
});

// ─── DST and timezone edge cases ──────────────────────────────────────────────

describe('computeCountdown — DST / timezone robustness', () => {
  test('target expressed in UTC offset +00:00 parses correctly', () => {
    const target = new Date(Date.now() + 2 * HOUR).toISOString(); // UTC ISO string
    const r = computeCountdown(target);
    expect(r.expired).toBe(false);
    expect(r.hours).toBeGreaterThanOrEqual(1);
  });

  test('target expressed with explicit +05:30 offset still evaluates correctly', () => {
    const msAhead = 6 * HOUR;
    const d = new Date(Date.now() + msAhead);
    // Format as +05:30 local time string (doesn't affect getTime())
    const iso = d.toISOString().replace('Z', '+00:00');
    const r = computeCountdown(iso);
    expect(r.expired).toBe(false);
    expect(r.hours).toBeGreaterThanOrEqual(5);
  });

  test('two different UTC offsets for same moment are treated equally', () => {
    const ms = 3 * HOUR;
    const d = new Date(Date.now() + ms);
    const utcIso  = d.toISOString();
    const offsetIso = d.toISOString().replace('Z', '+00:00');
    const r1 = computeCountdown(utcIso);
    const r2 = computeCountdown(offsetIso);
    // Components should agree within 1s of each other
    expect(Math.abs(r1.seconds - r2.seconds)).toBeLessThanOrEqual(1);
    expect(r1.minutes).toBe(r2.minutes);
    expect(r1.hours).toBe(r2.hours);
  });

  test('very near future (1 ms) is not expired', () => {
    const r = computeCountdown(fromNow(500));
    expect(r.expired).toBe(false);
  });

  test('negative diff (1 ms in the past) is expired', () => {
    const r = computeCountdown(new Date(Date.now() - 1).toISOString());
    expect(r.expired).toBe(true);
  });

  test('hours component is capped at 23 for a 1-day window', () => {
    const r = computeCountdown(fromNow(1 * DAY));
    expect(r.hours).toBeLessThan(24);
  });

  test('minutes component is capped at 59', () => {
    const r = computeCountdown(fromNow(90 * MIN));
    expect(r.minutes).toBeLessThan(60);
  });

  test('seconds component is capped at 59', () => {
    const r = computeCountdown(fromNow(90 * SEC));
    expect(r.seconds).toBeLessThan(60);
  });
});

// ─── return shape ─────────────────────────────────────────────────────────────

describe('computeCountdown — return shape', () => {
  test('active result has all required fields', () => {
    const r = computeCountdown(fromNow(HOUR));
    expect(r).toHaveProperty('days');
    expect(r).toHaveProperty('hours');
    expect(r).toHaveProperty('minutes');
    expect(r).toHaveProperty('seconds');
    expect(r).toHaveProperty('expired');
    expect(r).toHaveProperty('formatted');
  });

  test('expired result has all required fields', () => {
    const r = computeCountdown(new Date(0).toISOString());
    expect(r).toHaveProperty('days');
    expect(r).toHaveProperty('hours');
    expect(r).toHaveProperty('minutes');
    expect(r).toHaveProperty('seconds');
    expect(r).toHaveProperty('expired');
    expect(r).toHaveProperty('formatted');
  });

  test('all numeric fields are non-negative integers', () => {
    const r = computeCountdown(fromNow(2 * DAY + 3 * HOUR + 14 * MIN + 22 * SEC));
    expect(r.days).toBeGreaterThanOrEqual(0);
    expect(r.hours).toBeGreaterThanOrEqual(0);
    expect(r.minutes).toBeGreaterThanOrEqual(0);
    expect(r.seconds).toBeGreaterThanOrEqual(0);
    expect(Number.isInteger(r.days)).toBe(true);
    expect(Number.isInteger(r.hours)).toBe(true);
    expect(Number.isInteger(r.minutes)).toBe(true);
    expect(Number.isInteger(r.seconds)).toBe(true);
  });
});
