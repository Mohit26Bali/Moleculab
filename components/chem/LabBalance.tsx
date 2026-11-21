"use client";

import { useEffect, type ReactNode } from "react";
import { animate, motion, useMotionValue, useTransform } from "motion/react";

/** A number that tweens to its new value instead of jumping. */
export function AnimatedNumber({ value, digits, suffix = "" }: { value: number; digits: number; suffix?: string }) {
  const mv = useMotionValue(value);
  const text = useTransform(mv, (v) => `${v.toFixed(digits)}${suffix}`);
  useEffect(() => {
    const controls = animate(mv, value, { duration: 1.2, ease: "easeInOut" });
    return () => controls.stop();
  }, [mv, value]);
  return <motion.tspan>{text}</motion.tspan>;
}

/** The pan's surface, in this component's coordinates: draw apparatus so it rests on y = PAN_Y, centred on x = 110. */
export const PAN_Y = 128;

/**
 * A digital balance (220 × 210 drawing units). Whatever is passed as
 * `children` is drawn standing on the pan.
 */
export function LabBalance({ readingG, label, children }: { readingG: number; label: string; children?: ReactNode }) {
  return (
    <figure className="flex flex-col items-center">
      <svg viewBox="0 0 220 210" className="w-full max-w-60" role="img" aria-label={`${label}: balance reads ${readingG.toFixed(3)} grams`}>
        {children}
        <ellipse cx={110} cy={PAN_Y + 2} rx={80} ry={6} fill="#6c6f76" />
        <rect x={104} y={PAN_Y + 6} width={12} height={14} fill="#4b4e54" />
        <rect x={28} y={PAN_Y + 18} width={164} height={56} rx={8} fill="#33363b" stroke="#4b4e54" />
        <rect x={52} y={PAN_Y + 28} width={116} height={30} rx={4} fill="#0b1222" />
        <text x={110} y={PAN_Y + 49} textAnchor="middle" fontFamily="var(--font-geist-mono), monospace" fontSize={17} fill="#4ade80">
          <AnimatedNumber value={readingG} digits={3} suffix=" g" />
        </text>
      </svg>
      <figcaption className="text-center text-xs text-foreground-muted">{label}</figcaption>
    </figure>
  );
}
