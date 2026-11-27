const UNICODE_FRACTIONS: Record<string, number> = {
  "¼": 0.25,
  "½": 0.5,
  "¾": 0.75,
  "⅓": 1 / 3,
  "⅔": 2 / 3,
  "⅛": 0.125,
  "⅜": 0.375,
  "⅝": 0.625,
  "⅞": 0.875,
};

const NICE_FRACTIONS: [number, string][] = [
  [0.125, "⅛"],
  [0.25, "¼"],
  [1 / 3, "⅓"],
  [0.375, "⅜"],
  [0.5, "½"],
  [0.625, "⅝"],
  [2 / 3, "⅔"],
  [0.75, "¾"],
  [0.875, "⅞"],
];

function parseNumber(token: string): number | null {
  if (UNICODE_FRACTIONS[token] !== undefined) return UNICODE_FRACTIONS[token];
  const mixedUnicode = token.match(/^(\d+)([¼½¾⅓⅔⅛⅜⅝⅞])$/);
  if (mixedUnicode) return +mixedUnicode[1] + UNICODE_FRACTIONS[mixedUnicode[2]];
  const frac = token.match(/^(\d+)\/(\d+)$/);
  if (frac) return +frac[2] === 0 ? null : +frac[1] / +frac[2];
  const n = Number(token);
  return Number.isFinite(n) ? n : null;
}

export function formatQuantity(n: number): string {
  if (n >= 10) return String(Math.round(n));
  const whole = Math.floor(n);
  const rest = n - whole;
  if (rest < 0.06) return String(whole);
  if (rest > 0.94) return String(whole + 1);
  let best = NICE_FRACTIONS[0];
  for (const f of NICE_FRACTIONS) {
    if (Math.abs(f[0] - rest) < Math.abs(best[0] - rest)) best = f;
  }
  if (Math.abs(best[0] - rest) > 0.07) return String(Math.round(n * 10) / 10);
  return whole ? `${whole}${best[1]}` : best[1];
}

/**
 * Scales the leading quantity of a free-text measure such as "1 1/2 cups",
 * "½ tsp", "2-3 cloves" or "400g". Text with no leading number is returned unchanged.
 */
export function scaleMeasure(measure: string, factor: number): string {
  if (!measure) return measure;
  // At 1x keep the text as written, except decimals like "0.5", which read better as "½".
  if (factor === 1 && !/^\s*\d*\.\d+/.test(measure)) return measure;
  const m = measure
    .trim()
    .match(/^(\d+\s+\d+\/\d+|\d+[¼½¾⅓⅔⅛⅜⅝⅞]|\d+\/\d+|\d*\.?\d+|[¼½¾⅓⅔⅛⅜⅝⅞])(\s*-\s*(\d*\.?\d+))?(.*)$/);
  if (!m) return measure;

  let first: number | null;
  if (m[1].includes(" ")) {
    const [w, f] = m[1].split(/\s+/);
    const fv = parseNumber(f);
    first = fv === null ? null : +w + fv;
  } else {
    first = parseNumber(m[1]);
  }
  if (first === null) return measure;

  const scaled = formatQuantity(first * factor);
  const range = m[3] ? `-${formatQuantity(+m[3] * factor)}` : "";
  return `${scaled}${range}${m[4]}`;
}
