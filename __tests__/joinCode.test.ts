import {
  generateJoinCode,
  isValidJoinCode,
  JOIN_CODE_CHARS,
  JOIN_CODE_LENGTH,
  JOIN_CODE_REGEX,
} from '../lib/joinCode';

// ─── constants ────────────────────────────────────────────────────────────────

describe('join code constants', () => {
  test('LENGTH is 6', () => expect(JOIN_CODE_LENGTH).toBe(6));
  test('CHARS contains only uppercase letters and digits', () => {
    expect(JOIN_CODE_CHARS).toMatch(/^[A-Z0-9]+$/);
  });
  test('CHARS contains all 26 uppercase letters', () => {
    for (let c = 65; c <= 90; c++) {
      expect(JOIN_CODE_CHARS).toContain(String.fromCharCode(c));
    }
  });
  test('CHARS contains all 10 digits', () => {
    for (let d = 0; d <= 9; d++) {
      expect(JOIN_CODE_CHARS).toContain(String(d));
    }
  });
  test('CHARS has exactly 36 characters (26 letters + 10 digits)', () => {
    expect(JOIN_CODE_CHARS.length).toBe(36);
  });
  test('REGEX matches a valid code', () => {
    expect(JOIN_CODE_REGEX.test('ABC123')).toBe(true);
  });
  test('REGEX rejects lowercase', () => {
    expect(JOIN_CODE_REGEX.test('abc123')).toBe(false);
  });
  test('REGEX rejects wrong length', () => {
    expect(JOIN_CODE_REGEX.test('ABC12')).toBe(false);
    expect(JOIN_CODE_REGEX.test('ABC1234')).toBe(false);
  });
  test('REGEX rejects special characters', () => {
    expect(JOIN_CODE_REGEX.test('AB!@#1')).toBe(false);
  });
});

// ─── generateJoinCode ─────────────────────────────────────────────────────────

describe('generateJoinCode — output format', () => {
  test('returns a string of length 6', () => {
    expect(generateJoinCode()).toHaveLength(6);
  });

  test('only uppercase letters and digits', () => {
    const code = generateJoinCode();
    expect(code).toMatch(/^[A-Z0-9]{6}$/);
  });

  test('no lowercase characters', () => {
    for (let i = 0; i < 50; i++) {
      expect(generateJoinCode()).not.toMatch(/[a-z]/);
    }
  });

  test('no special characters', () => {
    for (let i = 0; i < 50; i++) {
      expect(generateJoinCode()).not.toMatch(/[^A-Z0-9]/);
    }
  });

  test('always produces the correct length', () => {
    for (let i = 0; i < 100; i++) {
      expect(generateJoinCode()).toHaveLength(6);
    }
  });

  test('every character comes from the allowed alphabet', () => {
    for (let i = 0; i < 100; i++) {
      const code = generateJoinCode();
      for (const ch of code) {
        expect(JOIN_CODE_CHARS).toContain(ch);
      }
    }
  });
});

// ─── generateJoinCode — uniqueness (statistical) ──────────────────────────────

describe('generateJoinCode — statistical uniqueness', () => {
  test('generates distinct codes across 1000 calls (collision rate < 0.5%)', () => {
    const codes = new Set<string>();
    for (let i = 0; i < 1000; i++) codes.add(generateJoinCode());
    // The pool is 36^6 = 2,176,782,336 — collision probability is negligible
    expect(codes.size).toBeGreaterThan(990);
  });

  test('two consecutive calls rarely return the same code', () => {
    let sameCount = 0;
    for (let i = 0; i < 500; i++) {
      if (generateJoinCode() === generateJoinCode()) sameCount++;
    }
    // Probability per pair ≈ 1/2.17B — expect 0 collisions in 500 pairs
    expect(sameCount).toBe(0);
  });
});

// ─── isValidJoinCode ─────────────────────────────────────────────────────────

describe('isValidJoinCode', () => {
  test('returns true for valid generated codes', () => {
    for (let i = 0; i < 50; i++) {
      expect(isValidJoinCode(generateJoinCode())).toBe(true);
    }
  });

  test('returns true for known-valid literals', () => {
    expect(isValidJoinCode('ABC123')).toBe(true);
    expect(isValidJoinCode('ZZZZZZ')).toBe(true);
    expect(isValidJoinCode('000000')).toBe(true);
    expect(isValidJoinCode('A1B2C3')).toBe(true);
  });

  test('returns false for lowercase', () => {
    expect(isValidJoinCode('abc123')).toBe(false);
    expect(isValidJoinCode('Abc123')).toBe(false);
  });

  test('returns false for too short', () => {
    expect(isValidJoinCode('AB12')).toBe(false);
    expect(isValidJoinCode('')).toBe(false);
    expect(isValidJoinCode('ABCDE')).toBe(false);
  });

  test('returns false for too long', () => {
    expect(isValidJoinCode('ABCDEFG')).toBe(false);
    expect(isValidJoinCode('ABC1234')).toBe(false);
  });

  test('returns false for special characters', () => {
    expect(isValidJoinCode('AB!@#1')).toBe(false);
    expect(isValidJoinCode('AB CD1')).toBe(false);
    expect(isValidJoinCode('AB-CD1')).toBe(false);
  });

  test('returns false for spaces', () => {
    expect(isValidJoinCode(' ABC12')).toBe(false);
    expect(isValidJoinCode('ABC12 ')).toBe(false);
  });
});
