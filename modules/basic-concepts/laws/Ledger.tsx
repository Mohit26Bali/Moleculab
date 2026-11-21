"use client";

import { motion } from "motion/react";
import type { Equation } from "@/chem-engine/basic-concepts/balance";
import { gasVolumesFrom } from "@/chem-engine/basic-concepts/stoichiometry";
import { formatFormula } from "@/lib/formatFormula";
import { CANDLE_G, CRUCIBLE_G, EQ, MG_BURN, MG_G, PAIR, SEALED, WATER_SAMPLES, WAX_BURN, WAX_BURNED_G, type ExperimentId } from "./lessonScript";

function equationText(eq: Equation): string {
  const side = (ts: Equation["reactants"]) => ts.map((t) => `${t.coefficient > 1 ? t.coefficient : ""}${formatFormula(t.formula)}`).join(" + ");
  return `${side(eq.reactants)} → ${side(eq.products)}`;
}

const g = (x: number) => `${x.toFixed(3)} g`;

function Row({ label, value, note, strong }: { label: string; value: string; note?: string; strong?: boolean }) {
  return (
    <tr className="border-t border-panel-border/50">
      <td className="py-1 pr-3">{label}</td>
      <td className={`pr-3 font-mono ${strong ? "font-bold" : ""}`}>{value}</td>
      <td className="text-xs text-foreground-muted">{note}</td>
    </tr>
  );
}

/** The symbolic view: the balanced equation and the mass (or volume) bookkeeping for each experiment. */
export function Ledger({ id, done, gasEq, gasFirstVolume, open = true }: { id: ExperimentId; done: boolean; gasEq?: Equation; gasFirstVolume?: number; open?: boolean }) {
  let eq: Equation = EQ.mg;
  let rows: React.ReactNode = null;
  let summary = "";

  switch (id) {
    case "mg":
      eq = EQ.mg;
      rows = (
        <>
          <Row label="Magnesium" value={g(MG_G)} />
          <Row label="Oxygen taken from the air" value={done ? g(MG_BURN.O2) : "?"} note="not on the balance before" />
          <Row label="Magnesium oxide formed" value={done ? g(MG_BURN.MgO) : "?"} strong />
        </>
      );
      summary = done
        ? open
          ? `Balance: ${g(CRUCIBLE_G + MG_G)} → ${g(CRUCIBLE_G + MG_BURN.MgO)}. Mass of MgO = mass of Mg + mass of O₂.`
          : `Sealed: the O₂ was already inside, so the flask reads ${g(SEALED.mgFlask)} before and after. Mass of MgO = mass of Mg + mass of O₂.`
        : "";
      break;
    case "candle":
    case "sealed":
      eq = EQ.wax;
      rows = (
        <>
          <Row label="Wax burned" value={g(WAX_BURNED_G)} note="modelled as C₂₅H₅₂" />
          <Row label="Oxygen used" value={done ? g(WAX_BURN.O2) : "?"} />
          <Row label="Carbon dioxide formed" value={done ? g(WAX_BURN.CO2) : "?"} />
          <Row label="Water formed" value={done ? g(WAX_BURN.H2O) : "?"} />
        </>
      );
      summary = done
        ? id === "sealed"
          ? `Sealed: reactants ${g(WAX_BURNED_G + WAX_BURN.O2)} = products ${g(WAX_BURN.CO2 + WAX_BURN.H2O)}, all still on the balance (flasks read ${g(SEALED.mgFlask)} and ${g(SEALED.candleFlask)} throughout).`
          : `Open: the balance only ever held the candle, ${g(CANDLE_G)} → ${g(CANDLE_G - WAX_BURNED_G)}. Reactants ${g(WAX_BURNED_G + WAX_BURN.O2)} = products ${g(WAX_BURN.CO2 + WAX_BURN.H2O)}.`
        : "";
      break;
    case "water":
      eq = EQ.water;
      rows = WATER_SAMPLES.map((s) => (
        <Row key={s.label} label={`${s.label}, ${s.massG.toFixed(1)} g`} value={done ? `H ${g(s.h)} : O ${g(s.o)}` : "?"} note={done ? `ratio 1 : ${(s.o / s.h).toFixed(2)}` : undefined} />
      ));
      summary = done ? "Same ratio from both samples: 1 : 7.94 (= 2.016 : 15.999)." : "";
      break;
    case "pair":
      eq = EQ.water;
      rows = PAIR.map((p) => <Row key={p.formula} label={`${formatFormula(p.formula)}, ${g(p.sample)}`} value={done ? `H ${g(p.h)}, O ${g(p.o)}` : "?"} />);
      summary = done ? `Oxygen per 2.016 g of hydrogen: ${PAIR[0].o.toFixed(3)} : ${PAIR[1].o.toFixed(3)} = 1 : 2.` : "";
      break;
    default: {
      eq = gasEq ?? EQ.steam;
      const first = gasFirstVolume ?? 20;
      const v = gasVolumesFrom(eq, eq.reactants[0].formula, first);
      rows = [...eq.reactants, ...eq.products].map((t) => (
        <Row key={t.formula} label={formatFormula(t.formula)} value={done || eq.reactants.includes(t) ? `${v[t.formula]} mL` : "?"} note={`coefficient ${t.coefficient}`} />
      ));
      summary = done ? `Volumes ${[...eq.reactants, ...eq.products].map((t) => v[t.formula]).join(" : ")} match the coefficients ${[...eq.reactants, ...eq.products].map((t) => t.coefficient).join(" : ")}.` : "";
    }
  }

  return (
    <div className="space-y-2">
      <p className="font-mono text-lg">{equationText(eq)}</p>
      <table className="w-full text-left text-sm">
        <tbody>{rows}</tbody>
      </table>
      {summary && (
        <motion.p key={summary} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-sm">
          {summary}
        </motion.p>
      )}
    </div>
  );
}
