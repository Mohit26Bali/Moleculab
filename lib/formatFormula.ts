const SUB = "₀₁₂₃₄₅₆₇₈₉";
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";

/**
 * "CuSO4·5H2O" → "CuSO₄·5H₂O", "SO4^2-" → "SO₄²⁻". Digits after a letter or a
 * closing bracket become subscripts; a hydrate's leading count stays full size.
 */
export function formatFormula(formula: string): string {
  let charge = "";
  let body = formula.replace(/\.|\*/g, "·");
  const m = body.match(/^(.*?)(?:\^|\s+)(\d*)([+-])$/);
  if (m) {
    body = m[1];
    charge = [...m[2]].map((d) => SUP[Number(d)]).join("") + (m[3] === "+" ? "⁺" : "⁻");
  }
  const subbed = body.replace(/([A-Za-z)\]])(\d+)/g, (_, prev: string, digits: string) => prev + [...digits].map((d) => SUB[Number(d)]).join(""));
  return subbed + charge;
}
