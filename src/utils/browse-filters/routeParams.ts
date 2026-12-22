/** A route parameter as Expo Router hands it over: repeated parameters arrive as an array. */
export type RouteParam = string | string[];

/**
 * Safely extracts a single string from a route parameter that may be string, string[], or undefined.
 * Rule: Returns a trimmed string if a string is provided; if an array is received from Expo Router,
 * scans in order and returns the first trimmed, non-empty string element, skipping non-strings;
 * otherwise returns undefined.
 */
export function toSingleString(val: unknown): string | undefined {
  if (typeof val === 'string') {
    const trimmed = val.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }
  if (Array.isArray(val)) {
    for (const item of val) {
      if (typeof item !== 'string') continue;
      const trimmed = item.trim();
      if (trimmed.length > 0) return trimmed;
    }
  }
  return undefined;
}

/**
 * Safely parses a positive integer ID from a route parameter.
 * Rule: Accepts single positive whole numbers; for repeated parameters (arrays),
 * evaluates the first element; invalid formats return undefined.
 */
export function toPositiveInteger(val: unknown): number | undefined {
  const first = Array.isArray(val) ? val[0] : val;
  const str = toSingleString(first);
  if (!str || !/^\d+$/.test(str)) return undefined;
  const num = Number(str);
  return num > 0 ? num : undefined;
}

/** Reads a search text route parameter: percent-decoded when possible, trimmed, empty when absent. */
export function decodeSearchParam(search?: unknown): string {
  const str = toSingleString(search);
  if (!str) return '';
  try {
    return decodeURIComponent(str).trim();
  } catch {
    return str.trim();
  }
}
