/**
 * Text that is equal exactly when two form states are. Nothing entered is written in three ways (`''`, `null`, missing),
 * and a field that was filled and emptied again has no change to lose.
 */
export function ltSerializeFormState(state: unknown): string {
  return JSON.stringify(normalize(state, new Set())) ?? '';
}

function normalize(value: unknown, parents: Set<object>): unknown {
  if (value === null || value === undefined || value === '') {
    return undefined;
  }
  if (typeof value === 'bigint') {
    return `${value}n`;
  }
  if (typeof value !== 'object') {
    return value;
  }
  if (value instanceof Date) {
    return `date:${value.getTime()}`;
  }
  // JSON knows neither files nor collections and would write all of them as `{}`.
  if (typeof Blob !== 'undefined' && value instanceof Blob) {
    const file = value as Blob & Partial<File>;
    return `file:${file.name}:${file.size}:${file.lastModified}:${file.type}`;
  }
  if (parents.has(value)) {
    return 'circular';
  }
  parents.add(value);
  let result: unknown;
  if (Array.isArray(value) || value instanceof Map || value instanceof Set) {
    // A placeholder keeps the position: `['a', '']` and `['a']` differ.
    result = [...(value as Iterable<unknown>)].map((entry) => normalize(entry, parents) ?? null);
  } else {
    const entries = Object.entries(value)
      .map(([key, entry]) => [key, normalize(entry, parents)] as const)
      .filter(([, entry]) => entry !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : 1));
    result = Object.fromEntries(entries);
  }
  parents.delete(value);
  return result;
}
