import { HYDROLYSING_SALTS, INDICATORS, KA_CARBONIC, KW_298, UNIVERSAL_STOPS, solution, type IndicatorId } from "@/chem-data/acidBase";

/**
 * Exact pH of a mixture from the charge balance, solved by bisection on pH.
 * No "x is small" approximations, so it stays right where the textbook
 * formulas fail (very dilute acids, very weak acids).
 */

/** A weak acid HA with its conjugate base A⁻ (from a sodium salt). */
export interface WeakAcidPart {
  Ka: number;
  /** HA added, mol L⁻¹. */
  acid: number;
  /** Na⁺A⁻ added, mol L⁻¹. */
  salt: number;
}

/** A weak base B with its conjugate acid BH⁺ (from a chloride salt). */
export interface WeakBasePart {
  Kb: number;
  base: number;
  salt: number;
}

/** A two-step acid H₂A (total C over H₂A, HA⁻, A²⁻) with `sodium` mol L⁻¹ of Na⁺ (2C for Na₂A, C for NaHA). */
export interface DiproticPart {
  Ka1: number;
  Ka2: number;
  total: number;
  sodium: number;
}

export interface Mixture {
  /** H⁺ from strong acids, mol L⁻¹ (with its anion, e.g. Cl⁻). */
  strongAcid?: number;
  /** OH⁻ from strong bases, mol L⁻¹ (with its cation, e.g. Na⁺). */
  strongBase?: number;
  weakAcids?: WeakAcidPart[];
  weakBases?: WeakBasePart[];
  diprotic?: DiproticPart[];
  Kw?: number;
}

export interface PHResult {
  pH: number;
  pOH: number;
  H: number;
  OH: number;
  /** [A⁻] for each weak acid and [BH⁺] for each weak base, in order. */
  ionised: number[];
}

/** Net positive charge minus negative charge at a given [H⁺]: rises with [H⁺]. */
function chargeBalance(m: Mixture, h: number): number {
  const Kw = m.Kw ?? KW_298;
  let pos = h + (m.strongBase ?? 0);
  let neg = Kw / h + (m.strongAcid ?? 0);
  for (const a of m.weakAcids ?? []) {
    pos += a.salt;
    neg += ((a.acid + a.salt) * a.Ka) / (a.Ka + h);
  }
  for (const b of m.weakBases ?? []) {
    const Ka = Kw / b.Kb;
    neg += b.salt;
    pos += ((b.base + b.salt) * h) / (h + Ka);
  }
  for (const d of m.diprotic ?? []) {
    const D = h * h + d.Ka1 * h + d.Ka1 * d.Ka2;
    pos += d.sodium;
    neg += (d.total * (d.Ka1 * h + 2 * d.Ka1 * d.Ka2)) / D;
  }
  return pos - neg;
}

export function solvePH(m: Mixture): PHResult {
  const Kw = m.Kw ?? KW_298;
  let lo = -1;
  let hi = 15;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (chargeBalance(m, 10 ** -mid) > 0) lo = mid;
    else hi = mid;
  }
  const pH = (lo + hi) / 2;
  const H = 10 ** -pH;
  const OH = Kw / H;
  const ionised = [...(m.weakAcids ?? []).map((a) => ((a.acid + a.salt) * a.Ka) / (a.Ka + H)), ...(m.weakBases ?? []).map((b) => ((b.base + b.salt) * H) / (H + Kw / b.Kb))];
  return { pH, pOH: -Math.log10(OH), H, OH, ionised };
}

export const pH = (H: number) => -Math.log10(H);
export const pOH = (OH: number) => -Math.log10(OH);
/** pH of neutral water: [H⁺] = [OH⁻] = √Kw. */
export const neutralPH = (Kw = KW_298) => -Math.log10(Math.sqrt(Kw));

/** The textbook shortcut for a strong acid, pH = −log C (wrong when C is near 10⁻⁷ or below). */
export const naiveStrongAcidPH = (C: number) => -Math.log10(C);

/** Fraction of a weak acid ionised, exactly (from solvePH) and by the shortcut α ≈ √(Ka/C). */
export function alpha(C: number, Ka: number): { exact: number; approx: number } {
  const r = solvePH({ weakAcids: [{ Ka, acid: C, salt: 0 }] });
  return { exact: r.ionised[0] / C, approx: Math.sqrt(Ka / C) };
}

/** A mixture from named solutions (each at its concentration after mixing). */
export function mixtureOf(parts: { id: string; C: number }[], Kw = KW_298): Mixture {
  const m: Mixture = { strongAcid: 0, strongBase: 0, weakAcids: [], weakBases: [], Kw };
  for (const { id, C } of parts) {
    const s = solution(id);
    if (s.kind === "strongAcid") m.strongAcid! += C * (s.n ?? 1);
    else if (s.kind === "strongBase") m.strongBase! += C * (s.n ?? 1);
    else if (s.kind === "weakAcid") m.weakAcids!.push({ Ka: s.Ka!, acid: C, salt: 0 });
    else if (s.kind === "weakAcidSalt") m.weakAcids!.push({ Ka: s.Ka!, acid: 0, salt: C });
    else if (s.kind === "weakBase") m.weakBases!.push({ Kb: s.Kb!, base: C, salt: 0 });
    else if (s.kind === "weakBaseSalt") m.weakBases!.push({ Kb: s.Kb!, base: 0, salt: C });
  }
  return m;
}

/** Universal indicator colour at a pH, interpolated (see the flagged stops). */
export function universalIndicator(pHValue: number): { colour: string; name: string } {
  const p = Math.min(UNIVERSAL_STOPS[UNIVERSAL_STOPS.length - 1].pH, Math.max(UNIVERSAL_STOPS[0].pH, pHValue));
  let i = 0;
  while (i < UNIVERSAL_STOPS.length - 2 && UNIVERSAL_STOPS[i + 1].pH < p) i++;
  const a = UNIVERSAL_STOPS[i];
  const b = UNIVERSAL_STOPS[i + 1];
  const f = (p - a.pH) / (b.pH - a.pH);
  const rgb = a.rgb.map((v, k) => Math.round(v + (b.rgb[k] - v) * f));
  const hex = `#${rgb.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
  return { colour: hex, name: f < 0.5 ? a.name : b.name };
}

export type WeakKind = "acid" | "base";

/**
 * A weak acid HA (or weak base B) at concentration C, with S of its salt
 * (NaA, or BH⁺Cl⁻) added. Exact pH from solvePH beside the textbook
 * shortcuts: pH = ½(pKa − log C) alone, pH = pKa + log(S/C) with the salt
 * (bases likewise, for pOH).
 */
export function weakSolution(kind: WeakKind, K: number, C: number, S = 0, Kw = KW_298) {
  const r = solvePH(kind === "acid" ? { weakAcids: [{ Ka: K, acid: C, salt: S }], Kw } : { weakBases: [{ Kb: K, base: C, salt: S }], Kw });
  const pKw = -Math.log10(Kw);
  const pK = -Math.log10(K);
  const shortcutP = S > 0 ? pK + Math.log10(S / C) : 0.5 * (pK - Math.log10(C));
  const approxPH = kind === "acid" ? shortcutP : pKw - shortcutP;
  /** Fraction of the weak acid (base) itself that ionised: its own H⁺ (OH⁻) beyond water's. */
  const own = kind === "acid" ? r.H - r.OH : r.OH - r.H;
  const alphaExact = S > 0 ? (kind === "acid" ? r.H : r.OH) / C : own / C;
  const alphaApprox = S > 0 ? K / S : Math.sqrt(K / C);
  return { ...r, approxPH, alphaExact, alphaApprox };
}

/** Colour of a two-colour indicator (or universal indicator) at a pH. Returns null for colourless. */
export function indicatorColour(id: IndicatorId, pHValue: number): { colour: string | null; name: string; fraction: number } {
  if (id === "universal") {
    const u = universalIndicator(pHValue);
    return { ...u, fraction: 1 };
  }
  const { pKIn } = INDICATORS[id];
  const f = 1 / (1 + 10 ** (pKIn - pHValue));
  if (id === "methylOrange") {
    const red = [220, 38, 38];
    const yellow = [250, 204, 21];
    const rgb = red.map((v, k) => Math.round(v + (yellow[k] - v) * f));
    return { colour: `rgb(${rgb.join(",")})`, name: f < 0.25 ? "red" : f < 0.75 ? "orange" : "yellow", fraction: f };
  }
  return { colour: f < 0.03 ? null : `rgba(236,72,153,${f.toFixed(3)})`, name: f < 0.03 ? "colourless" : f < 0.5 ? "pale pink" : "pink", fraction: f };
}

/** The mixture a dissolved salt makes: its anion as a weak base, its cation as a weak acid, or both. */
export function saltMixture(id: string, C: number, Kw = KW_298): Mixture {
  const s = HYDROLYSING_SALTS.find((x) => x.id === id);
  if (!s) throw new Error(`unknown salt ${id}`);
  if (s.carbonate) return { diprotic: [{ Ka1: KA_CARBONIC[0], Ka2: KA_CARBONIC[1], total: C, sodium: s.carbonate * C }], Kw };
  const m: Mixture = { weakAcids: [], weakBases: [], Kw };
  // Na⁺ (from the weak-acid salt) and Cl⁻ (from the weak-base salt) cancel in the charge balance when both are present.
  if (s.acid.Ka !== null) m.weakAcids!.push({ Ka: s.acid.Ka, acid: 0, salt: C });
  if (s.base.Kb !== null) m.weakBases!.push({ Kb: s.base.Kb, base: 0, salt: C });
  return m;
}

/**
 * Exact pH of a salt solution, with the textbook formula beside it:
 * weak-acid anion 7 + ½(pKa + log C); weak-base cation 7 − ½(pKb + log C);
 * both 7 + ½(pKa − pKb); NaHCO₃ ½(pKa1 + pKa2). (At 298 K.)
 */
export function saltPH(id: string, C: number) {
  const s = HYDROLYSING_SALTS.find((x) => x.id === id)!;
  const r = solvePH(saltMixture(id, C));
  const pKa = s.acid.Ka === null ? null : -Math.log10(s.acid.Ka);
  const pKb = s.base.Kb === null ? null : -Math.log10(s.base.Kb);
  let shortcut = 7;
  let formula = "pH = 7 (no hydrolysis)";
  if (s.carbonate === 1) {
    shortcut = 0.5 * (-Math.log10(KA_CARBONIC[0]) - Math.log10(KA_CARBONIC[1]));
    formula = "pH = ½(pKa1 + pKa2)";
  } else if (pKa !== null && pKb !== null) {
    shortcut = 7 + 0.5 * (pKa - pKb);
    formula = "pH = 7 + ½(pKa − pKb)";
  } else if (pKa !== null) {
    shortcut = 7 + 0.5 * (pKa + Math.log10(C));
    formula = s.carbonate === 2 ? "pH = 7 + ½(pKa2 + log C)" : "pH = 7 + ½(pKa + log C)";
  } else if (pKb !== null) {
    shortcut = 7 - 0.5 * (pKb + Math.log10(C));
    formula = "pH = 7 − ½(pKb + log C)";
  }
  const kind: "neutral" | "basic" | "acidic" = Math.abs(r.pH - 7) < 0.5 ? "neutral" : r.pH > 7 ? "basic" : "acidic";
  return { ...r, shortcut, formula, kind, salt: s };
}
