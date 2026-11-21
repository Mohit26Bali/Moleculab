"use client";

import { useCallback, useEffect, useState } from "react";
import { substance, type Substance } from "@/chem-data/substances";
import { atomsPerUnit, molarMass } from "@/chem-engine/basic-concepts/formula";
import { gasVolumeL, molesFromMass, particlesFromMoles } from "@/chem-engine/basic-concepts/mole";

export interface Sample {
  substanceId: string;
  massG: number;
}

export type CountMode = "units" | "atoms";

/** Everything the three views need about one sample — all computed by the engine. */
export interface SampleReading {
  substance: Substance;
  massG: number;
  molarMass: number;
  moles: number;
  units: number;
  atomsPerUnit: number;
  atoms: number;
  /** Litres at STP, for gases only. */
  volumeL: number | null;
}

/** Each dot in the counting grid stands for 10^k particles; k keeps the busiest grid between 10 and 99 dots. */
export function scaleExponent(count: number): number {
  if (count < 100) return 0;
  return Math.floor(Math.log10(count)) - 1;
}

const ZOOM_STEP_MS = 110;

export function readingOf(sample: Sample): SampleReading {
  const s = substance(sample.substanceId);
  const M = molarMass(s.formula);
  const moles = molesFromMass(sample.massG, M);
  const units = particlesFromMoles(moles);
  const perUnit = atomsPerUnit(s.formula);
  return {
    substance: s,
    massG: sample.massG,
    molarMass: M,
    moles,
    units,
    atomsPerUnit: perUnit,
    atoms: units * perUnit,
    volumeL: s.state === "gas" ? gasVolumeL(moles) : null,
  };
}

/**
 * State for the mole lesson's bench: one or two samples, what the lens is
 * counting (particles or atoms), and the lens's zoom level. The zoom walks
 * one power of ten at a time toward its target, so a jump from 0 g to 12 g
 * plays as twenty-odd visible "zoom out ×10" steps rather than a cut.
 */
export function useMoleBench(initial: Sample[]) {
  const [samples, setSamplesState] = useState<Sample[]>(initial);
  const [countMode, setCountModeState] = useState<CountMode>("units");
  const [displayedK, setDisplayedK] = useState(0);
  const [pulseKey, setPulseKey] = useState(0);

  const readings = samples.map(readingOf);
  const counts = readings.map((r) => (countMode === "atoms" ? r.atoms : r.units));
  const targetK = scaleExponent(Math.max(0, ...counts));
  const zoomSettled = displayedK === targetK;

  useEffect(() => {
    if (displayedK === targetK) return;
    const t = setTimeout(() => setDisplayedK((k) => k + Math.sign(targetK - k)), ZOOM_STEP_MS);
    return () => clearTimeout(t);
  }, [displayedK, targetK]);

  const pulse = () => setPulseKey((k) => k + 1);

  const setSamples = useCallback((next: Sample[]) => {
    setSamplesState(next);
    pulse();
  }, []);

  const addMass = useCallback((index: number, grams: number) => {
    setSamplesState((prev) => prev.map((s, i) => (i === index ? { ...s, massG: Math.max(0, s.massG + grams) } : s)));
    pulse();
  }, []);

  const setCountMode = useCallback((mode: CountMode) => {
    setCountModeState(mode);
    pulse();
  }, []);

  const reset = useCallback((next: Sample[]) => {
    setSamplesState(next);
    setCountModeState("units");
    setDisplayedK(0);
    setPulseKey(0);
  }, []);

  return { samples, readings, counts, countMode, displayedK, targetK, zoomSettled, pulseKey, setSamples, addMass, setCountMode, reset };
}
