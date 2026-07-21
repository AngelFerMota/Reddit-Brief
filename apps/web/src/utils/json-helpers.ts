/**
 * Parses a JSON-encoded keywords string from the API (e.g. '["AI","ml"]')
 * and returns a human-readable comma-separated string.
 */
export function parseKeywords(raw: string): string {
  if (!raw || raw === '[]') return '';
  try {
    const arr = JSON.parse(raw) as string[];
    return arr.join(', ');
  } catch {
    return raw;
  }
}

/**
 * Parses a JSON-encoded errors string from the API (e.g. '["err1","err2"]')
 * and returns a newline-separated string.
 */
export function parseErrors(raw: string): string {
  if (!raw || raw === '[]') return '';
  try {
    const arr = JSON.parse(raw) as string[];
    return arr.join('\n');
  } catch {
    return raw;
  }
}
