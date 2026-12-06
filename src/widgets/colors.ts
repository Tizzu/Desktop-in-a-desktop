/** Colori: conversioni tra esadecimale, RGB e HSL. */
export type Rgb = [number, number, number];

/** "#abc", "abc", "#AABBCC"… → "#aabbcc"; null se non è un colore. */
export function parseHex(s: string): string | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s.trim());
  if (!m) return null;
  const h = m[1]!.toLowerCase();
  return '#' + (h.length === 3 ? [...h].map((c) => c + c).join('') : h);
}

export const hexToRgb = (hex: string): Rgb => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/** Tonalità (0–360), saturazione e luminosità (0–100), arrotondate. */
export function rgbToHsl([r0, g0, b0]: Rgb): [number, number, number] {
  const r = r0 / 255, g = g0 / 255, b = b0 / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  const l = (max + min) / 2;
  if (d === 0) return [0, 0, Math.round(l * 100)];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d + (g < b ? 6 : 0)) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [Math.round(h * 60) % 360, Math.round(s * 100), Math.round(l * 100)];
};

/** Testo scuro o chiaro, a seconda di quale si legge meglio sul colore. */
export function textOn(hex: string): '#1a1a1a' | '#ffffff' {
  const [r, g, b] = hexToRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6 ? '#1a1a1a' : '#ffffff';
}

export const formats = (hex: string) => {
  const rgb = hexToRgb(hex);
  const [h, s, l] = rgbToHsl(rgb);
  return { hex, rgb: `rgb(${rgb.join(', ')})`, hsl: `hsl(${h}, ${s}%, ${l}%)` };
};

export const MAX_SAVED = 16;
export const addSaved = (saved: string[], hex: string): string[] => [hex, ...saved.filter((c) => c !== hex)].slice(0, MAX_SAVED);
