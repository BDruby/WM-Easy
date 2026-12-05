export interface NormalizedProductSpec {
  label: string;
  value: string;
}

function formatSpecValue(val: unknown, depth = 0): string {
  if (val === undefined || val === null) return '';
  if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
    return String(val).trim();
  }
  if (Array.isArray(val)) {
    return val
      .map((item) => formatSpecValue(item, depth + 1))
      .filter(Boolean)
      .join(', ');
  }
  if (typeof val === 'object') {
    if (depth > 3) return '';
    return Object.entries(val as Record<string, unknown>)
      .map(([k, v]) => {
        const formatted = formatSpecValue(v, depth + 1);
        return formatted ? `${k.trim()}: ${formatted}` : '';
      })
      .filter(Boolean)
      .join('; ');
  }
  return '';
}

/**
 * Normalizes Product.specs from any supported DB/API representation:
 * - JSON string (array or object)
 * - Array of { label?, key?, name?, value? }
 * - Plain key-value object Record<string, unknown> (flattening nested objects safely)
 */
export function parseProductSpecs(raw: unknown): NormalizedProductSpec[] {
  if (!raw) return [];

  let parsed: unknown = raw;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return [];
    }
  }

  if (Array.isArray(parsed)) {
    const result: NormalizedProductSpec[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      const label = String(obj.label ?? obj.key ?? obj.name ?? '').trim();
      const value = formatSpecValue(obj.value);
      if (label && value) {
        result.push({ label, value });
      }
    }
    return result;
  }

  if (parsed && typeof parsed === 'object') {
    const result: NormalizedProductSpec[] = [];
    for (const [key, val] of Object.entries(parsed as Record<string, unknown>)) {
      const label = String(key).trim();
      const value = formatSpecValue(val);
      if (label && value) {
        result.push({ label, value });
      }
    }
    return result;
  }

  return [];
}
