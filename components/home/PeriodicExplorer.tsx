"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import Link from "next/link";
import { LENS_COLOR } from "@/constants/theme";
import { coreNotation } from "@/chem-engine/structure/configuration";
import { ELEMENTS, configurationMeasured, element, groundState, massLabel, shellCounts, type Element } from "@/chem-engine/periodic/table";
import { ShellAtom } from "./ShellAtom";

type Lens = keyof typeof LENS_COLOR;

const LENSES: { id: Lens; label: string }[] = [
  { id: "block", label: "Block" },
  { id: "character", label: "Metal or not" },
  { id: "state", label: "State at 25 °C" },
];

const CATEGORY_LABEL: Record<string, string> = {
  s: "s-block",
  p: "p-block",
  d: "d-block",
  f: "f-block",
  metal: "Metal",
  metalloid: "Metalloid",
  "non-metal": "Non-metal",
  solid: "Solid",
  liquid: "Liquid",
  gas: "Gas",
  unknown: "Not measured",
};

const categoryOf = (e: Element, lens: Lens): string => e[lens];
const colourOf = (e: Element, lens: Lens) => (LENS_COLOR[lens] as Record<string, string>)[categoryOf(e, lens)];

const FILL_MS = 14000;
const CELL = new Map(ELEMENTS.map((e) => [`${e.row},${e.col}`, e.Z]));

/** The element in the nearest cell above or below (skipping the gap and empty cells), for arrow keys. */
function verticalNeighbour(Z: number, dir: 1 | -1): number {
  const { row, col } = element(Z);
  for (let r = row + dir; r >= 1 && r <= 10; r += dir) {
    const z = CELL.get(`${r},${col}`);
    if (z) return z;
  }
  return Z;
}

/**
 * The home page's periodic table. Hover (or tap) an element to see its shells and
 * configuration; switch lenses to recolour the table; or let it build itself, one
 * proton and one electron at a time, in order of Z.
 */
export function PeriodicExplorer() {
  const [lens, setLens] = useState<Lens>("block");
  const [focusCat, setFocusCat] = useState<string | null>(null);
  const [selected, setSelected] = useState(26);
  const [hovered, setHovered] = useState<number | null>(null);
  const [fill, setFill] = useState<number | null>(null);
  const tiles = useRef<(HTMLButtonElement | null)[]>([]);
  const raf = useRef(0);

  const shown = element(fill ?? hovered ?? selected);
  const config = useMemo(() => groundState(shown.Z), [shown.Z]);
  const shells = useMemo(() => shellCounts(config), [config]);

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of ELEMENTS) m.set(categoryOf(e, lens), (m.get(categoryOf(e, lens)) ?? 0) + 1);
    return m;
  }, [lens]);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  function startFill() {
    cancelAnimationFrame(raf.current);
    setHovered(null);
    const t0 = performance.now();
    const tick = (now: number) => {
      const Z = Math.min(118, Math.max(1, 1 + Math.floor(((now - t0) / FILL_MS) * 118)));
      setFill(Z);
      if (Z < 118) raf.current = requestAnimationFrame(tick);
      else {
        setSelected(118);
        setFill(null);
      }
    };
    raf.current = requestAnimationFrame(tick);
  }

  function stopFill() {
    cancelAnimationFrame(raf.current);
    if (fill) setSelected(fill);
    setFill(null);
  }

  function choose(Z: number) {
    if (fill !== null) stopFill();
    setSelected(Z);
  }

  function onKey(ev: KeyboardEvent, Z: number) {
    const next = { ArrowLeft: Math.max(1, Z - 1), ArrowRight: Math.min(118, Z + 1), ArrowUp: verticalNeighbour(Z, -1), ArrowDown: verticalNeighbour(Z, 1), Home: 1, End: 118 }[ev.key];
    if (next === undefined) return;
    ev.preventDefault();
    setHovered(null); // the keyboard takes over from a mouse still resting on the table
    choose(next);
    tiles.current[next - 1]?.focus();
  }

  const filling = fill !== null;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="radiogroup" aria-label="Colour the table by" className="flex rounded-lg border border-panel-border bg-panel/70 p-0.5 text-xs">
          {LENSES.map((l) => (
            <button
              key={l.id}
              role="radio"
              aria-checked={lens === l.id}
              onClick={() => {
                setLens(l.id);
                setFocusCat(null);
              }}
              className={`rounded-md px-2.5 py-1 transition ${lens === l.id ? "bg-accent text-accent-foreground" : "text-foreground-muted hover:text-foreground"}`}
            >
              {l.label}
            </button>
          ))}
        </div>
        <button
          onClick={filling ? stopFill : startFill}
          className="rounded-lg border border-panel-border bg-panel/70 px-3 py-1 text-xs font-semibold text-foreground transition hover:border-accent"
        >
          {filling ? "■ Stop" : "▶ Build it up, Z = 1 to 118"}
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5 text-[11px]" aria-label="Legend: choose a category to pick it out">
        {Object.entries(LENS_COLOR[lens]).map(([cat, c]) =>
          counts.get(cat) ? (
            <button
              key={cat}
              aria-pressed={focusCat === cat}
              onClick={() => setFocusCat(focusCat === cat ? null : cat)}
              className={`flex items-center gap-1.5 rounded-full border px-2 py-0.5 transition ${focusCat === cat ? "border-foreground text-foreground" : "border-panel-border text-foreground-muted hover:text-foreground"}`}
            >
              <span className="h-2 w-2 rounded-full" style={{ background: c }} />
              {CATEGORY_LABEL[cat]} <span className="opacity-60">{counts.get(cat)}</span>
            </button>
          ) : null,
        )}
      </div>

      <div
        role="group"
        aria-label="Periodic table: arrow keys move between elements"
        className="grid gap-0.5 sm:gap-1"
        style={{ gridTemplateColumns: "repeat(18, minmax(0, 1fr))" }}
        onPointerLeave={() => setHovered(null)}
      >
        {ELEMENTS.map((e) => {
          const c = colourOf(e, lens);
          const isShown = e.Z === shown.Z;
          const dim = (focusCat !== null && categoryOf(e, lens) !== focusCat) || (filling && e.Z > fill);
          const delay = `${e.col * 18}ms`;
          const style: CSSProperties = {
            gridRow: e.row,
            gridColumn: e.col,
            animationDelay: `${e.Z * 7}ms`,
            background: `color-mix(in srgb, ${c} ${isShown ? 45 : 18}%, transparent)`,
            borderColor: `color-mix(in srgb, ${c} ${isShown ? 100 : 45}%, transparent)`,
            opacity: dim ? 0.18 : 1,
            transition: `background-color 400ms ${delay}, border-color 400ms ${delay}, opacity 250ms, scale 150ms`,
          };
          return (
            <button
              key={e.Z}
              ref={(el) => {
                tiles.current[e.Z - 1] = el;
              }}
              tabIndex={e.Z === selected ? 0 : -1}
              aria-label={`${e.name}, ${e.symbol}, atomic number ${e.Z}`}
              aria-pressed={e.Z === selected}
              onPointerEnter={(ev) => ev.pointerType === "mouse" && !filling && setHovered(e.Z)}
              onClick={() => choose(e.Z)}
              onKeyDown={(ev) => onKey(ev, e.Z)}
              className={`tile-in relative flex aspect-square min-w-0 flex-col items-center justify-center rounded-[3px] border leading-none outline-none focus-visible:ring-2 focus-visible:ring-white sm:rounded-md ${isShown ? "z-10 scale-110 shadow-lg shadow-black/40" : "hover:scale-105"}`}
              style={style}
            >
              <span className="absolute top-0.75 left-1 hidden font-mono text-[8px] text-foreground-muted lg:block">{e.Z}</span>
              <span className="text-[7px] font-bold text-foreground sm:text-[11px] md:text-sm lg:text-base">{e.symbol}</span>
            </button>
          );
        })}
        <div aria-hidden className="h-1.5 sm:h-3" style={{ gridRow: 8, gridColumn: "1 / -1" }} />
        <span aria-hidden className="hidden self-center text-right text-[9px] text-foreground-muted md:block" style={{ gridRow: 9, gridColumn: "1 / 4" }}>
          4f · 58–71 →
        </span>
        <span aria-hidden className="hidden self-center text-right text-[9px] text-foreground-muted md:block" style={{ gridRow: 10, gridColumn: "1 / 4" }}>
          5f · 90–103 →
        </span>

        <ElementCard e={shown} config={coreNotation(config)} shells={shells} lens={lens} filling={filling} />
      </div>
    </div>
  );
}

function ElementCard({ e, config, shells, lens, filling }: { e: Element; config: string; shells: number[]; lens: Lens; filling: boolean }) {
  const c = colourOf(e, lens);
  const facts = [e.group ? `Group ${e.group}` : "f-block row", `Period ${e.period}`, `${e.block}-block`];
  const bulk = e.state === "unknown" ? "Too few atoms made to know its state" : `${CATEGORY_LABEL[e.state]} at 25 °C · ${CATEGORY_LABEL[e.character].toLowerCase()}`;
  return (
    <div
      className="col-span-full row-start-11 mt-3 flex min-w-0 items-center gap-3 rounded-xl border border-panel-border bg-panel/80 p-3 backdrop-blur md:col-start-3 md:col-end-13 md:row-start-1 md:row-end-4 md:mt-0 md:mb-2 md:p-2 lg:p-3"
      aria-live={filling ? "off" : "polite"}
    >
      <ShellAtom Z={e.Z} shells={shells} className="h-28 w-28 shrink-0 md:h-full md:max-h-36 md:w-auto" />
      <div className="flex min-w-0 flex-col gap-0.5">
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-bold md:text-2xl lg:text-4xl" style={{ color: c }}>
            {e.symbol}
          </span>
          <span className="truncate text-lg font-semibold lg:text-xl">{e.name}</span>
        </div>
        <p className="font-mono text-xs text-foreground-muted">
          Z = {e.Z} · {e.massNumberOnly ? "mass number" : "atomic mass"} {massLabel(e)}
          {e.massNumberOnly ? "" : " u"}
        </p>
        <p className="font-mono text-xs wrap-break-word lg:text-sm">
          {config}
          {!configurationMeasured(e.Z) && <span className="text-foreground-muted"> (predicted)</span>}
        </p>
        <p className="text-[11px] text-foreground-muted">
          {facts.join(" · ")} · shells {shells.join(", ")}
        </p>
        <p className="text-[11px] text-foreground-muted">
          {bulk}
          {e.Z <= 36 && (
            <>
              {" · "}
              <Link href="/modules/structure/2-7" className="text-accent hover:underline">
                fill its orbitals in 2.7 →
              </Link>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
