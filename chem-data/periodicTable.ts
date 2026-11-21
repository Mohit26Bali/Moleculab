/**
 * All 118 elements, by atomic number, with the two simple properties the home
 * page's periodic table can colour by. Names use NCERT's spellings
 * (aluminium, sulfur, caesium). Masses live in atomicMasses.ts.
 */

/** Symbol and name for Z = 1 … 118 (index = Z − 1). */
export const ELEMENT_NAMES: readonly (readonly [string, string])[] = (
  "H Hydrogen|He Helium|Li Lithium|Be Beryllium|B Boron|C Carbon|N Nitrogen|O Oxygen|F Fluorine|Ne Neon|" +
  "Na Sodium|Mg Magnesium|Al Aluminium|Si Silicon|P Phosphorus|S Sulfur|Cl Chlorine|Ar Argon|K Potassium|Ca Calcium|" +
  "Sc Scandium|Ti Titanium|V Vanadium|Cr Chromium|Mn Manganese|Fe Iron|Co Cobalt|Ni Nickel|Cu Copper|Zn Zinc|" +
  "Ga Gallium|Ge Germanium|As Arsenic|Se Selenium|Br Bromine|Kr Krypton|Rb Rubidium|Sr Strontium|Y Yttrium|Zr Zirconium|" +
  "Nb Niobium|Mo Molybdenum|Tc Technetium|Ru Ruthenium|Rh Rhodium|Pd Palladium|Ag Silver|Cd Cadmium|In Indium|Sn Tin|" +
  "Sb Antimony|Te Tellurium|I Iodine|Xe Xenon|Cs Caesium|Ba Barium|La Lanthanum|Ce Cerium|Pr Praseodymium|Nd Neodymium|" +
  "Pm Promethium|Sm Samarium|Eu Europium|Gd Gadolinium|Tb Terbium|Dy Dysprosium|Ho Holmium|Er Erbium|Tm Thulium|Yb Ytterbium|" +
  "Lu Lutetium|Hf Hafnium|Ta Tantalum|W Tungsten|Re Rhenium|Os Osmium|Ir Iridium|Pt Platinum|Au Gold|Hg Mercury|" +
  "Tl Thallium|Pb Lead|Bi Bismuth|Po Polonium|At Astatine|Rn Radon|Fr Francium|Ra Radium|Ac Actinium|Th Thorium|" +
  "Pa Protactinium|U Uranium|Np Neptunium|Pu Plutonium|Am Americium|Cm Curium|Bk Berkelium|Cf Californium|Es Einsteinium|Fm Fermium|" +
  "Md Mendelevium|No Nobelium|Lr Lawrencium|Rf Rutherfordium|Db Dubnium|Sg Seaborgium|Bh Bohrium|Hs Hassium|Mt Meitnerium|Ds Darmstadtium|" +
  "Rg Roentgenium|Cn Copernicium|Nh Nihonium|Fl Flerovium|Mc Moscovium|Lv Livermorium|Ts Tennessine|Og Oganesson"
)
  .split("|")
  .map((e) => {
    const [symbol, name] = e.split(" ");
    return [symbol, name] as const;
  });

/** Only a few atoms of Z ≥ 104 have ever been made, so bulk properties (state, metallic character) are unmeasured. */
export const FIRST_UNMEASURED_Z = 104;

/** Gases and liquids at 25 °C and 1 bar; every other element up to Z = 103 is a solid. */
export const GASES_25C = new Set(["H", "He", "N", "O", "F", "Ne", "Cl", "Ar", "Kr", "Xe", "Rn"]);
export const LIQUIDS_25C = new Set(["Br", "Hg"]);

/** Non-metals and metalloids (NCERT XI Ch. 3 §3.7); every other element up to Z = 103 is a metal. Po and At are borderline. */
export const NON_METALS = new Set(["H", "He", "C", "N", "O", "F", "Ne", "P", "S", "Cl", "Ar", "Se", "Br", "Kr", "I", "Xe", "Rn"]);
export const METALLOIDS = new Set(["B", "Si", "Ge", "As", "Sb", "Te"]);
