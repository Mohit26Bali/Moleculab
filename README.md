# Moleculab

An interactive visualizer for **CBSE Class XI Chemistry** (NCERT order). Each lesson starts from a real bench reaction, and shows it at three levels side by side: **what you see** in the flask, **the particles**, and **how we write it** (formulas, equations, working).

It is a personal learning project: a static website with no accounts, no server data and no tracking.

## What it has

All nine Class XI units are built: **69 lessons** and **9 toolboxes**. Class XII has started: Unit 1 (Solutions), lessons 1.1–1.2.

| Unit | Lessons |
|---|---|
| 1 Some Basic Concepts of Chemistry | 9 |
| 2 Structure of Atom | 7 |
| 3 Classification of Elements and Periodicity | 6 |
| 4 Chemical Bonding and Molecular Structure | 7 |
| 5 Thermodynamics | 7 |
| 6 Equilibrium | 10 |
| 7 Redox Reactions | 7 |
| 8 Organic Chemistry: Some Basic Principles and Techniques | 8 |
| 9 Hydrocarbons | 8 |

**Every lesson has the same steps:**

1. **Observe:** run a bench experiment.
2. **Predict:** four rounds, each committing to a prediction and then watching what happens.
3. **Find the pattern.**
4. **Check yourself:** exam-style MCQ and assertion–reason questions.
5. **Free bench:** try your own inputs.

**Each unit's toolbox** puts that unit's calculators on one page for revision. Some examples:

- **Units 1–3:** molar mass with working, significant figures, Bohr levels, quantum numbers, an element property lookup, and Slater's Z_eff.
- **Units 4–5:** Lewis structures and VSEPR shapes in 3D, molecular-orbital diagrams, a Hess's-law solver, and ΔG against T.
- **Units 6–7:** pH of any mixture, Ksp with a common ion, a half-reaction balancer, and redox titrations.
- **Units 8–9:** SMILES → IUPAC name and drawings, isomer counts, Carius and Kjeldahl analysis, an alkene addition machine, aromaticity, and a route finder.

**The calculations are worked out, not looked up.** Equations are balanced by exact linear algebra. pH comes from solving the charge balance exactly, with no "x is small" shortcut. Organic products are made by editing the molecule graph, then named by a rule-based IUPAC namer.

## Tech stack

- [Next.js 16](https://nextjs.org) (App Router; every page is prerendered as static HTML) with React 19 and TypeScript
- Tailwind CSS 4
- [Motion](https://motion.dev) for animation; drawings are hand-written SVG (no canvas or WebGL libraries)
- Vitest for the logic tests

## Requirements

- Node.js 20 or newer (developed on Node 22) and npm
- No environment variables, API keys or database are needed

## Install and run

```bash
npm install
npm run dev          # development server at http://localhost:3000
```

Production build:

```bash
npm run build
npm start            # serves the build at http://localhost:3000
```

Other scripts:

| Command | What it does |
|---|---|
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | Type-check |
| `npm test` | Vitest (see *Tests* below) |
| `npm run verify:data` | Cross-checks periodic data against an online reference (needs network; see *Tests*) |
| `npm run facts` | Collects every `FLAG:` comment (a fact still to verify) into `docs/facts-to-verify.md` |
| `npm run facts:check` | Cross-checks data tables against Wikidata and searches the NCERT textbook text for each `FLAG:`, writing `docs/facts-review.md`. The checker script and the NCERT PDFs are kept locally (set `NCERT_BOOKS` to the PDF folder); needs the network and `pdftotext` |

### Environment variables

None. `.env.example` is included only to say so.

## Project structure

```
app/                 routes: the home page and app/modules/<unit>/<lesson | toolbox>
modules/<unit>/      one folder per lesson (Lesson.tsx, lessonScript.ts, Scenes.tsx) and toolbox/
chem-engine/<unit>/  the chemistry: pure TypeScript functions, no React
chem-data/           reference data (atomic masses, radii, ΔfH°, S°, Ka, Ksp, E°, …) with sources
components/          shared drawings (chem/), the lesson layout (lesson/), home page, toolbox layout
lib/                 formatting helpers and the lesson list (lib/lessons.ts)
constants/           theme colours for SVG drawings
scripts/             the FLAG collector
```

## Tests

The test files (about 1,560 tests in 80 files under `**/__tests__/`) are kept out of this repository on purpose. `npm test` passes with no tests found in a fresh clone. They cover:

- every engine module;
- a reference suite that checks the engine against independent values (CODATA constants, IUPAC atomic masses, NIST ionisation energies, standard thermodynamic data, NCERT worked examples);
- a bad-input suite.

Browser testing was done separately with Playwright, against the production build in Microsoft Edge. Every route was loaded and every lesson walked through. The checks covered console errors and failed requests, broken links, sideways scrolling at 390 px, keyboard focus, and hostile input in every text field.

## Deployment

The site is fully static, so it can go on any Node host (`npm run build && npm start`) or a platform such as Vercel with default settings.

`next.config.ts` sends these security headers on every route:

- a Content-Security-Policy that allows only same-origin resources;
- `X-Frame-Options: DENY`;
- `X-Content-Type-Options: nosniff`;
- a Referrer-Policy;
- a Permissions-Policy turning off camera, microphone and location.

Serve it over HTTPS; the host handles that.

## Known limitations

- **What has been checked against NCERT.** Every numeric data table the app uses was compared value by value with the NCERT Class XI textbook (Reprint 2026-27), including its appendices: Ka, Kb, Ksp, E°, radii, electronegativities, electron gain enthalpies, dipole moments, work functions, bond lengths and enthalpies, ΔfH° and S°, and alkane boiling points. All 597 lesson questions (287 check-yourself questions and 310 prediction rounds) were worked through and their marked answers confirmed. The app now follows NCERT's figures. The exceptions are explained in the code: ethanol's ΔcH° (−1367, because NCERT's rounded −1368 would break its own Hess cycle) and ethane's melting point (NCERT prints 101 K; measured 90.4 K).
- **Descriptive facts checked too.** Every colour, observation and reaction condition in the code was checked against NCERT XI and XII, the NCERT Class XI *Laboratory Manual* (flame tests, halide tests), or standard data (NIST, CIAAW 2024, CRC) where NCERT gives none. That check corrected a few values: leftover bond data in two hydrocarbon tables, Zr’s atomic weight, krypton’s Z_eff, gallium’s melting point in °C, and MgO’s lattice enthalpy. Model and animation numbers are labelled illustrative in the code.
- **Where NCERT is inconsistent, the page says so.** NCERT gives three different values for the ammonia K_c at 500 K, and an N₂O₄ Kp at 298 K (0.98) that its own thermodynamic data don’t support (≈ 0.15); lesson 6.3 and the Unit 6 toolbox explain this. Its answer to the cyanamide problem (Ex. 5.8) treats the solid as a gas (−743.9 instead of −741.5 kJ mol⁻¹); lesson 5.2 notes it.
- **Textbook values, not always the latest data.** Where NCERT prints an older value, the app uses NCERT's. Examples: Ksp(CaF₂) 5.3 × 10⁻⁹, against about 3.5 × 10⁻¹¹ in modern tables; E°(Au³⁺/Au) +1.40 V, against +1.50 V.
- **Simplified models, stated on the pages.** Ideal gases and dilute solutions are assumed, with concentrations in place of activities. ΔH and ΔS are taken as independent of temperature, and the calorimeter's own heat capacity is ignored. Animations and simulated readings are illustrative, not measured data.
- **Limited chemistry scope.**
  - The SMILES reader handles a subset (C, N, O, S and halogens; no stereo, no aromatic lower-case atoms) and molecules up to 30 heavy atoms.
  - The IUPAC namer does not name nitrogen or sulfur compounds.
  - The Lewis and VSEPR tools work on one central atom, or simple chains, from a built-in list.
  - Several benches offer fixed lists rather than any compound.
- **Class XII in progress.** Unit 1 (Solutions) has lessons 1.1–1.2; the engine for the whole unit (concentration, Henry, Raoult, colligative properties, van 't Hoff factor) is built and checked against every NCERT worked example. Units 2–10 are not started.
- **Accessibility is partly checked.** Keyboard focus is visible on all controls, and there's no sideways scroll on phones. A few deliberately dimmed items fall below WCAG contrast: "not lit" elements in the periodic-table views (2.1:1) and small labels on heat-map cells (3–3.7:1). Some interactions are drag-first, though they have keyboard equivalents. No screen-reader audit has been done.
- **No offline mode, saved progress or accounts.** Lesson state resets on reload.

## Possible improvements

| Priority | Improvement | Why |
|---|---|---|
| High | Publish the test suite (or a CI job that runs it) | Contributors can't currently check their changes |
| Medium | Raise the contrast of "not lit" table cells and heat-map labels | Meets WCAG AA without changing the layout |
| Medium | A screen-reader pass over the SVG scenes and the drag interactions | Only keyboard focus has been checked so far |
| Medium | Save lesson progress in the browser | Long lessons restart on reload |
| Medium | Wider SMILES support (aromatic atoms, stereo) and N/S naming | Units 8–9 benches would accept more molecules |
| Medium | The rest of Class XII Unit 1 (lessons 1.3–1.7 and its toolbox), then Units 2–10 | The next part of the syllabus; the plan is in the local notes |
| Low | Show modern data values beside NCERT's where they differ | Makes the textbook-versus-data-book gap visible |
| Low | Use NCERT's six H₂/I₂/HI experiments (Table 6.2) in lesson 6.2 instead of illustrative mixtures | The lesson would match the book row for row |

## Licence

No licence has been chosen yet; all rights reserved by the author until one is added.
