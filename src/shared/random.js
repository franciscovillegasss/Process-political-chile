export function hash(text) {
  let value = 2166136261;
  for (const char of String(text)) value = Math.imul(value ^ char.codePointAt(0), 16777619) >>> 0;
  return value;
}

export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
