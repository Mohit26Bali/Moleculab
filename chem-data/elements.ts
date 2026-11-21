/** Elements 1–36 in order of atomic number (Unit 2's configuration writer). */
export const ELEMENTS_1_36 = [
  ["H", "Hydrogen"],
  ["He", "Helium"],
  ["Li", "Lithium"],
  ["Be", "Beryllium"],
  ["B", "Boron"],
  ["C", "Carbon"],
  ["N", "Nitrogen"],
  ["O", "Oxygen"],
  ["F", "Fluorine"],
  ["Ne", "Neon"],
  ["Na", "Sodium"],
  ["Mg", "Magnesium"],
  ["Al", "Aluminium"],
  ["Si", "Silicon"],
  ["P", "Phosphorus"],
  ["S", "Sulfur"],
  ["Cl", "Chlorine"],
  ["Ar", "Argon"],
  ["K", "Potassium"],
  ["Ca", "Calcium"],
  ["Sc", "Scandium"],
  ["Ti", "Titanium"],
  ["V", "Vanadium"],
  ["Cr", "Chromium"],
  ["Mn", "Manganese"],
  ["Fe", "Iron"],
  ["Co", "Cobalt"],
  ["Ni", "Nickel"],
  ["Cu", "Copper"],
  ["Zn", "Zinc"],
  ["Ga", "Gallium"],
  ["Ge", "Germanium"],
  ["As", "Arsenic"],
  ["Se", "Selenium"],
  ["Br", "Bromine"],
  ["Kr", "Krypton"],
] as const;

export function elementByZ(Z: number): { symbol: string; name: string } {
  const e = ELEMENTS_1_36[Z - 1];
  if (!e) throw new RangeError("Z must be 1 to 36");
  return { symbol: e[0], name: e[1] };
}
