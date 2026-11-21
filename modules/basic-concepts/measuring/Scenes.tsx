"use client";

import { motion } from "motion/react";
import { MATERIALS, type Material } from "@/chem-data/materials";
import { ABSOLUTE_ZERO_C, celsiusToFahrenheit, celsiusToKelvin } from "@/chem-engine/basic-concepts/measurement";
import { LabBalance, PAN_Y } from "@/components/chem/LabBalance";
import { QUANTITY_COLOR } from "@/constants/theme";
import { round3 } from "@/lib/round";

// ── The instruments ──

function Icon({ id }: { id: string }) {
  if (id === "balance")
    return (
      <svg viewBox="0 0 60 50" className="h-12 w-14" aria-hidden>
        <ellipse cx={30} cy={16} rx={20} ry={3} fill="#6c6f76" />
        <rect x={8} y={22} width={44} height={20} rx={3} fill="#33363b" />
        <rect x={16} y={27} width={28} height={9} rx={2} fill="#0b1222" />
      </svg>
    );
  if (id === "cylinder")
    return (
      <svg viewBox="0 0 60 50" className="h-12 w-14" aria-hidden>
        <rect x={24} y={22} width={12} height={22} fill="#7dd3fc" opacity={0.4} />
        <path d="M24 4 L24 44 L36 44 L36 4" fill="none" stroke="#d0d1d4" strokeWidth={2} />
        <rect x={18} y={44} width={24} height={4} fill="#6c6f76" />
      </svg>
    );
  return (
    <svg viewBox="0 0 60 50" className="h-12 w-14" aria-hidden>
      <rect x={27} y={4} width={6} height={36} rx={3} fill="#0e0f11" stroke="#6c6f76" />
      <rect x={28.5} y={20} width={3} height={22} fill="#ef4444" />
      <circle cx={30} cy={43} r={5} fill="#ef4444" />
    </svg>
  );
}

export function InstrumentsSee({ items, selected, visited, onSelect }: { items: readonly { id: string; name: string }[]; selected: string; visited: Set<string>; onSelect: (id: string) => void }) {
  return (
    <div className="flex flex-wrap justify-center gap-3">
      {items.map((it) => (
        <button
          key={it.id}
          type="button"
          onClick={() => onSelect(it.id)}
          aria-pressed={selected === it.id}
          className={`flex flex-col items-center rounded-lg border px-3 py-1 text-xs ${selected === it.id ? "border-accent bg-accent/15" : "border-panel-border hover:border-accent"}`}
        >
          <Icon id={it.id} />
          <span>{it.name}</span>
          <span className="text-[10px] text-foreground-muted">{visited.has(it.id) ? "✓ used" : "tap to use"}</span>
        </button>
      ))}
    </div>
  );
}

// ── Cubes on balances ──

function Cube({ size, look, x = 110 }: { size: number; look: string; x?: number }) {
  const s = round3(size);
  return (
    <g>
      <rect x={round3(x - s / 2)} y={round3(PAN_Y - s)} width={s} height={s} fill={look} stroke="#0e0f11" />
      <path d={`M${round3(x - s / 2)} ${round3(PAN_Y - s)} l8 -6 h${s} v${s} l-8 6`} fill={look} opacity={0.6} stroke="#0e0f11" />
    </g>
  );
}

export function CubeBalance({ m, massG, on, label }: { m: Material; massG: number; on: boolean; label: string }) {
  return (
    <LabBalance readingG={on ? massG : 0} label={label}>
      {on && <Cube size={40} look={m.look} />}
    </LabBalance>
  );
}

/** One cubic centimetre of each material, with its mass. */
export function UnitCubes({ materials, shown }: { materials: Material[]; shown: boolean }) {
  return (
    <div className="flex flex-wrap items-end justify-center gap-6">
      {materials.map((m) => (
        <figure key={m.id} className="flex flex-col items-center gap-1">
          <svg viewBox="0 0 70 70" className="h-20 w-20" aria-hidden>
            <rect x={15} y={20} width={36} height={36} fill={m.look} stroke="#0e0f11" />
            <path d="M15 20 l8 -8 h36 v36 l-8 8" fill={m.look} opacity={0.6} stroke="#0e0f11" />
          </svg>
          <figcaption className="text-center text-xs">
            1 cm³ of {m.name.toLowerCase()}
            <br />
            <span className="font-mono">{shown ? `${m.density.toFixed(2)} g` : "? g"}</span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

/** A piece of iron on the balance, drawn to scale by volume. */
export function PieceBalance({ m, massG, volumeCm3, label }: { m: Material; massG: number; volumeCm3: number; label: string }) {
  const size = Math.max(4, 11 * Math.cbrt(volumeCm3) * 0.55);
  return (
    <LabBalance readingG={massG} label={label}>
      <Cube size={size} look={m.look} />
    </LabBalance>
  );
}

export function PiecesTable({ pieces }: { pieces: { name: string; massG: number; volumeCm3: number; density: number }[] }) {
  return (
    <table className="w-full text-left font-mono text-xs">
      <thead className="font-sans text-foreground-muted">
        <tr>
          <th className="py-1 font-normal">Piece</th>
          <th className="py-1 font-normal">m (g)</th>
          <th className="py-1 font-normal">V (cm³)</th>
          <th className="py-1 font-normal">d = m ÷ V</th>
        </tr>
      </thead>
      <tbody>
        {pieces.map((p) => (
          <motion.tr key={p.name} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="border-t border-panel-border">
            <td className="py-1 font-sans">{p.name}</td>
            <td>{p.massG.toFixed(2)}</td>
            <td>{p.volumeCm3.toFixed(2)}</td>
            <td className="text-green-400">{p.density.toFixed(2)}</td>
          </motion.tr>
        ))}
      </tbody>
    </table>
  );
}

// ── Three temperature scales ──

const T_TOP = 20;
const T_BOT = 250;
const C_HI = 110;
const C_LO = -290;
const yC = (c: number) => round3(T_TOP + ((C_HI - c) / (C_HI - C_LO)) * (T_BOT - T_TOP));

/** A thermometer against three scales side by side: °C, K and °F, with absolute zero marked. */
export function ThreeScales({ tempC }: { tempC: number }) {
  const marks = [100, 0, -100, -200, ABSOLUTE_ZERO_C];
  return (
    <figure className="flex flex-col items-center">
      <svg viewBox="0 0 300 280" className="w-full max-w-sm" role="img" aria-label={`Thermometer at ${tempC} °C = ${celsiusToKelvin(tempC).toFixed(2)} K = ${celsiusToFahrenheit(tempC).toFixed(0)} °F`}>
        <rect x={140} y={T_TOP - 6} width={12} height={yC(ABSOLUTE_ZERO_C) - T_TOP + 8} rx={6} fill="#0e0f11" stroke="#6c6f76" />
        <motion.rect x={143} width={6} initial={false} animate={{ y: yC(tempC), height: yC(ABSOLUTE_ZERO_C) - yC(tempC) }} transition={{ duration: 1.5 }} fill="#ef4444" />
        {[
          { x: 60, title: "°C", f: (c: number) => (c === ABSOLUTE_ZERO_C ? c.toFixed(2) : c.toFixed(0)) },
          { x: 200, title: "K", f: (c: number) => celsiusToKelvin(c).toFixed(2) },
          { x: 265, title: "°F", f: (c: number) => celsiusToFahrenheit(c).toFixed(c === ABSOLUTE_ZERO_C ? 2 : 0) },
        ].map((sc) => (
          <g key={sc.title}>
            <text x={sc.x} y={12} fontSize={11} textAnchor="middle" fill="#e5e5e7" fontWeight={700}>
              {sc.title}
            </text>
            {marks.map((c) => (
              <text key={c} x={sc.x} y={yC(c) + 3} fontSize={9} textAnchor="middle" fill={c === ABSOLUTE_ZERO_C ? QUANTITY_COLOR.Q : "#9a9ca3"}>
                {sc.f(c)}
              </text>
            ))}
          </g>
        ))}
        {marks.map((c) => (
          <line key={c} x1={90} x2={180} y1={yC(c)} y2={yC(c)} stroke={c === ABSOLUTE_ZERO_C ? QUANTITY_COLOR.Q : "#33363b"} strokeDasharray="3 3" />
        ))}
        <text x={60} y={yC(ABSOLUTE_ZERO_C) + 16} fontSize={9} textAnchor="middle" fill={QUANTITY_COLOR.Q}>
          absolute zero: nothing below it
        </text>
        <motion.g initial={false} animate={{ y: yC(tempC) }} transition={{ duration: 1.5 }}>
          <circle cx={160} cy={0} r={4} fill="#fbbf24" />
          <text x={8} y={4} fontSize={10} fill="#fbbf24" fontFamily="var(--font-geist-mono), monospace">
            {tempC} °C
          </text>
        </motion.g>
      </svg>
    </figure>
  );
}

// ── Property tests ──

export function PropertyResults({ items, shown }: { items: { id: string; label: string; kind: string; test: string }[]; shown: boolean }) {
  return (
    <ul className="w-full space-y-1.5 text-xs">
      {items.map((p) => (
        <li key={p.id} className="rounded border border-panel-border px-2 py-1.5">
          <div className="font-semibold">{p.label}</div>
          {shown && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className={p.kind === "chemical" ? "text-orange-400" : "text-green-400"}>
              {p.test} → {p.kind}
            </motion.div>
          )}
        </li>
      ))}
    </ul>
  );
}

// ── Displacement ──

const CY = { left: 100, right: 150, top: 30, base: 260, capacity: 50 };
const yML = (ml: number) => round3(CY.base - (ml / CY.capacity) * (CY.base - CY.top));

/** A 50 mL measuring cylinder with water; a solid can be lowered in. */
export function DisplacementCylinder({ levelML, solid }: { levelML: number; solid?: { look: string; volumeCm3: number } }) {
  const y = yML(levelML);
  const size = solid ? round3(Math.min(40, 9 * Math.cbrt(solid.volumeCm3))) : 0;
  return (
    <figure className="flex flex-col items-center">
      <svg viewBox="0 0 220 290" className="w-full max-w-52" role="img" aria-label={`Measuring cylinder reading ${levelML.toFixed(1)} mL${solid ? " with the solid inside" : ""}`}>
        <motion.rect x={CY.left + 2} width={CY.right - CY.left - 4} initial={false} animate={{ y, height: CY.base - y }} transition={{ duration: 1 }} fill="#7dd3fc" opacity={0.3} />
        <motion.path initial={false} animate={{ d: `M${CY.left} ${round3(y - 3)} Q125 ${round3(y + 3)} ${CY.right} ${round3(y - 3)}` }} transition={{ duration: 1 }} stroke="#7dd3fc" strokeWidth={1.5} fill="none" />
        {solid && <motion.rect x={round3(125 - size / 2)} width={size} height={size} rx={2} fill={solid.look} stroke="#0e0f11" initial={{ y: 0 }} animate={{ y: CY.base - size - 1 }} transition={{ duration: 1 }} />}
        <path d={`M${CY.left} ${CY.top - 10} L${CY.left} ${CY.base} L${CY.right} ${CY.base} L${CY.right} ${CY.top - 10}`} fill="none" stroke="#d0d1d4" strokeWidth={2.2} />
        <rect x={CY.left - 18} y={CY.base} width={CY.right - CY.left + 36} height={7} rx={2} fill="#6c6f76" />
        {Array.from({ length: CY.capacity + 1 }, (_, ml) => (
          <g key={ml}>
            <line x1={CY.right} x2={CY.right - (ml % 5 === 0 ? 10 : 5)} y1={yML(ml)} y2={yML(ml)} stroke="#e5e5e7" strokeWidth={ml % 5 === 0 ? 1.2 : 0.6} />
            {ml % 10 === 0 && (
              <text x={CY.right + 5} y={yML(ml) + 3} fontSize={9} fill="#9a9ca3">
                {ml}
              </text>
            )}
          </g>
        ))}
        <text x={CY.right + 5} y={y + 3} fontSize={10} fill="#7dd3fc">
          ← {levelML.toFixed(1)} mL
        </text>
      </svg>
    </figure>
  );
}

/** Known densities on a log scale, with the measured value marked. */
export function DensityStrip({ measured }: { measured?: number }) {
  const x = (d: number) => round3(20 + ((Math.log10(d) - Math.log10(0.3)) / (Math.log10(30) - Math.log10(0.3))) * 280);
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 320 100" className="w-full max-w-md" role="img" aria-label={`Density scale${measured ? `; measured ${measured.toFixed(2)} g cm⁻³` : ""}`}>
        <line x1={20} x2={300} y1={50} y2={50} stroke="#6c6f76" />
        {MATERIALS.map((m, i) => (
          <g key={m.id}>
            <circle cx={x(m.density)} cy={50} r={4} fill={m.look} stroke="#0e0f11" />
            <line x1={x(m.density)} x2={x(m.density)} y1={54} y2={62 + (i % 3) * 11} stroke="#33363b" />
            <text x={x(m.density)} y={70 + (i % 3) * 11} fontSize={8} textAnchor="middle" fill="#9a9ca3">
              {m.name} {m.density}
            </text>
          </g>
        ))}
        <line x1={x(1)} x2={x(1)} y1={38} y2={62} stroke="#7dd3fc" strokeDasharray="2 2" />
        <text x={x(1)} y={34} fontSize={8} textAnchor="middle" fill="#7dd3fc">
          water 1.00 (floats above, sinks below)
        </text>
        {measured !== undefined && (
          <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <path d={`M${x(measured)} 46 l-5 -10 h10 Z`} fill="#fbbf24" />
            <text x={x(measured)} y={22} fontSize={9} textAnchor="middle" fill="#fbbf24">
              yours: {measured.toFixed(2)}
            </text>
          </motion.g>
        )}
      </svg>
      <figcaption className="text-center text-[11px] text-foreground-muted">Densities in g cm⁻³ (log scale)</figcaption>
    </figure>
  );
}

// ── Pattern ──

export function SITable({ rows }: { rows: readonly { quantity: string; symbol: string; unit: string; unitSymbol: string }[] }) {
  return (
    <table className="w-full text-left text-xs">
      <thead className="text-foreground-muted">
        <tr>
          <th className="py-1 font-normal">Base quantity</th>
          <th className="py-1 font-normal">Symbol</th>
          <th className="py-1 font-normal">SI unit</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.quantity} className="border-t border-panel-border">
            <td className="py-1">{r.quantity}</td>
            <td className="font-mono">{r.symbol}</td>
            <td>
              {r.unit} (<span className="font-mono">{r.unitSymbol}</span>)
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function MassWeight({ kg, gEarth, gMoon }: { kg: number; gEarth: number; gMoon: number }) {
  const rows = [
    { place: "Earth", g: gEarth },
    { place: "Moon", g: gMoon },
  ];
  return (
    <div className="grid w-full grid-cols-2 gap-3 text-center text-xs">
      {rows.map((r) => (
        <div key={r.place} className="rounded-lg border border-panel-border p-2">
          <div className="font-semibold">{r.place}</div>
          <div className="mt-1">
            mass <span className="font-mono">{kg} kg</span>
          </div>
          <div>
            weight <span className="font-mono">{(kg * r.g).toFixed(0)} N</span>
          </div>
          <div className="text-[10px] text-foreground-muted">W = m × g, g = {r.g} m s⁻²</div>
        </div>
      ))}
      <p className="col-span-2 text-[11px] text-foreground-muted">A balance compares masses, so it reads the same anywhere; a spring scale measures weight.</p>
    </div>
  );
}
