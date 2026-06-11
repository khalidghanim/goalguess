const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const CODE_LENGTH = 6;

/** Returns the character alphabet used for join codes. */
export const JOIN_CODE_CHARS = CHARS;

/** The fixed length of every generated join code. */
export const JOIN_CODE_LENGTH = CODE_LENGTH;

/** Regex that a valid join code must satisfy. */
export const JOIN_CODE_REGEX = /^[A-Z0-9]{6}$/;

/**
 * Generates a random 6-character alphanumeric join code.
 * Mirrors the logic of fn_generate_join_code() in PostgreSQL.
 * Uniqueness enforcement happens at the DB layer.
 */
export function generateJoinCode(): string {
  let code = '';
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += CHARS[Math.floor(Math.random() * CHARS.length)];
  }
  return code;
}

/** Returns true if `code` matches the expected join code format. */
export function isValidJoinCode(code: string): boolean {
  return JOIN_CODE_REGEX.test(code);
}
