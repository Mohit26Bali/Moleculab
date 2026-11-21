"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  addFe,
  addScn,
  dilute,
  predictedShift,
  reactionQuotient,
  relax,
  removeFreeFe,
  speciesOf,
  type ThiocyanateState,
} from "@/chem-engine/equilibrium/thiocyanate";

export type StressKind = "add-scn" | "add-fe" | "add-oxalate" | "add-water";
export type EventKind = StressKind | "mix";

export interface SimEvent {
  id: number;
  kind: EventKind;
  /** Simulation time of the disturbance, in seconds. */
  t: number;
  /** State just before the disturbance. */
  before: ThiocyanateState;
  /** State immediately after it, before any shift — i.e. the "nothing shifted" state. */
  after: ThiocyanateState;
  volumeBefore: number;
  volumeAfter: number;
}

export interface HistoryPoint {
  t: number;
  fe: number;
  scn: number;
  complex: number;
}

export interface SimSnapshot {
  mixed: boolean;
  state: ThiocyanateState;
  volumeMl: number;
  t: number;
  history: HistoryPoint[];
}

/** Mutable simulation state, read every frame by the particle canvas too. */
export interface SimRefState extends SimSnapshot {
  lastEvent: SimEvent | null;
  /** Bumped on reset so the particle view knows to clear itself. */
  generation: number;
}

const mM = 1e-3;
const MIXED_FE = 2 * mM;
const MIXED_SCN = 2 * mM;
const MIXED_VOLUME_ML = 40;
const STRESS = { scn: 2 * mM, fe: 2 * mM, oxalateFraction: 0.6, waterMl: 20 } as const;
const MAX_TOTAL = 10 * mM;
const MAX_VOLUME_ML = 100;

const SUBSTEP_S = 1 / 240;
const MAX_FRAME_S = 0.05;
const HISTORY_EVERY_S = 0.1;
const HISTORY_WINDOW_S = 24;
const SNAPSHOT_EVERY_S = 1 / 15;

/** How long after a disturbance before we call the system "settled" (also needs Q ≈ K). */
export const SETTLE_MIN_S = 1.2;

function emptyState(): SimRefState {
  return { mixed: false, state: { feTotal: 0, scnTotal: 0, complex: 0 }, volumeMl: 0, t: 0, history: [], lastEvent: null, generation: 0 };
}

function toSnapshot(s: SimRefState): SimSnapshot {
  return { mixed: s.mixed, state: s.state, volumeMl: s.volumeMl, t: s.t, history: s.history.slice() };
}

export function isSettled(snapshot: SimSnapshot, event: SimEvent | undefined, nextEvent?: SimEvent): boolean {
  if (!event) return false;
  if (nextEvent) return true;
  return snapshot.t - event.t >= SETTLE_MIN_S && predictedShift(reactionQuotient(speciesOf(snapshot.state))) === "none";
}

/**
 * Runs the Fe³⁺/SCN⁻ equilibrium in animation time. All three lesson views
 * (flask, particles, symbols) read from this one state, so they can never
 * disagree with each other — the "three linked views" are three renderings
 * of the same numbers.
 */
export function useThiocyanateEquilibrium() {
  const simRef = useRef<SimRefState>(emptyState());
  const [snapshot, setSnapshot] = useState<SimSnapshot>(() => toSnapshot(emptyState()));
  const [events, setEvents] = useState<SimEvent[]>([]);
  const nextEventId = useRef(1);

  useEffect(() => {
    let frameId: number;
    let last: number | null = null;
    let historyTimer = 0;
    let snapshotTimer = 0;

    const tick = (now: number) => {
      const sim = simRef.current;
      const frame = last === null ? 0 : Math.min(MAX_FRAME_S, (now - last) / 1000);
      last = now;

      if (sim.mixed && frame > 0) {
        let remaining = frame;
        while (remaining > 1e-9) {
          const dt = Math.min(SUBSTEP_S, remaining);
          sim.state = relax(sim.state, dt);
          sim.t += dt;
          remaining -= dt;
        }
        historyTimer += frame;
        if (historyTimer >= HISTORY_EVERY_S) {
          historyTimer = 0;
          const sp = speciesOf(sim.state);
          sim.history.push({ t: sim.t, fe: sp.fe, scn: sp.scn, complex: sp.complex });
          while (sim.history.length > 0 && sim.history[0].t < sim.t - HISTORY_WINDOW_S) sim.history.shift();
        }
      }

      snapshotTimer += frame;
      if (snapshotTimer >= SNAPSHOT_EVERY_S) {
        snapshotTimer = 0;
        setSnapshot(toSnapshot(sim));
      }
      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, []);

  const recordEvent = useCallback((kind: EventKind, before: ThiocyanateState, volumeBefore: number) => {
    const sim = simRef.current;
    const event: SimEvent = {
      id: nextEventId.current++,
      kind,
      t: sim.t,
      before,
      after: sim.state,
      volumeBefore,
      volumeAfter: sim.volumeMl,
    };
    sim.lastEvent = event;
    setEvents((prev) => [...prev, event]);
    setSnapshot(toSnapshot(sim));
  }, []);

  const mix = useCallback(() => {
    const sim = simRef.current;
    if (sim.mixed) return;
    const before = sim.state;
    sim.mixed = true;
    sim.state = { feTotal: MIXED_FE, scnTotal: MIXED_SCN, complex: 0 };
    sim.volumeMl = MIXED_VOLUME_ML;
    recordEvent("mix", before, 0);
  }, [recordEvent]);

  const canApply = useCallback(
    (kind: StressKind): boolean => {
      if (!snapshot.mixed) return false;
      const { feTotal, scnTotal } = snapshot.state;
      switch (kind) {
        case "add-scn":
          return scnTotal + STRESS.scn <= MAX_TOTAL + 1e-12;
        case "add-fe":
          return feTotal + STRESS.fe <= MAX_TOTAL + 1e-12;
        case "add-oxalate":
          return speciesOf(snapshot.state).fe > 0.05 * mM;
        case "add-water":
          return snapshot.volumeMl + STRESS.waterMl <= MAX_VOLUME_ML;
      }
    },
    [snapshot],
  );

  const applyStress = useCallback(
    (kind: StressKind) => {
      const sim = simRef.current;
      if (!sim.mixed) return;
      const before = sim.state;
      const volumeBefore = sim.volumeMl;
      switch (kind) {
        case "add-scn":
          sim.state = addScn(sim.state, STRESS.scn);
          break;
        case "add-fe":
          sim.state = addFe(sim.state, STRESS.fe);
          break;
        case "add-oxalate":
          sim.state = removeFreeFe(sim.state, STRESS.oxalateFraction);
          break;
        case "add-water":
          sim.volumeMl = volumeBefore + STRESS.waterMl;
          sim.state = dilute(sim.state, volumeBefore, sim.volumeMl);
          break;
      }
      recordEvent(kind, before, volumeBefore);
    },
    [recordEvent],
  );

  const reset = useCallback(() => {
    const generation = simRef.current.generation + 1;
    simRef.current = { ...emptyState(), generation };
    setEvents([]);
    setSnapshot(toSnapshot(simRef.current));
  }, []);

  return { simRef, snapshot, events, mix, applyStress, canApply, reset };
}
