const SUPERSCRIPT: Record<string, string> = {
  "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹",
};

/** 3.7e-4 → "3.70×10⁻⁴" — the notation students write in CBSE answers. */
export function sci(value: number, digits = 2): string {
  if (!Number.isFinite(value)) return "∞";
  if (value === 0) return "0";
  let exponent = Math.floor(Math.log10(Math.abs(value)));
  let mantissa = (value / 10 ** exponent).toFixed(digits);
  if (Math.abs(Number(mantissa)) >= 10) {
    exponent += 1;
    mantissa = (value / 10 ** exponent).toFixed(digits);
  }
  if (exponent === 0) return mantissa;
  const sup = String(exponent).split("").map((c) => SUPERSCRIPT[c]).join("");
  return `${mantissa}×10${sup}`;
}

/** Concentration in mol L⁻¹ shown in mM, which reads better at this scale. */
export function mM(valueMolar: number, digits = 2): string {
  return (valueMolar * 1000).toFixed(digits);
}
