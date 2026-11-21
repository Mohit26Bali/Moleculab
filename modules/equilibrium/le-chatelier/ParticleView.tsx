"use client";

import { useEffect, useRef, type RefObject } from "react";
import { solutionColor, speciesOf } from "@/chem-engine/equilibrium/thiocyanate";
import { ELEMENT_COLOR, QUANTITY_COLOR } from "@/constants/theme";
import type { SimEvent, SimRefState, SimSnapshot } from "./useThiocyanateEquilibrium";

const SIZE = 300;
const C = SIZE / 2;
const LENS_R = 140;
/** Particles drawn per mmol L⁻¹ — the lens shows a fixed small volume, so counts are proportional to concentration. */
const PER_MM = 12;

const MAX_SPEED = 60;
const JITTER = 220;
const BIND_DISTANCE = 11;
const FADE_S = 0.8;
const FLASH_S = 0.55;

type Kind = "fe" | "scn" | "cx";
type Mode = "free" | "binding" | "fading";

interface Particle {
  id: number;
  kind: Kind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  mode: Mode;
  partner: number | null;
  alpha: number;
  oxalate: boolean;
  /** Seconds before this ion may bind again — stops a just-split pair instantly re-forming. */
  lock: number;
}

interface Flash {
  x: number;
  y: number;
  age: number;
  colour: string;
}

function count(molar: number) {
  return Math.round(molar * 1000 * PER_MM);
}

/**
 * Particle-level view — a "zoom lens" into a fixed small volume of the flask.
 * It never invents its own chemistry: every frame it reconciles its particle
 * counts against the engine's concentrations, and animates the difference as
 * real events — ion pairs colliding into a complex (pink flash), complexes
 * breaking apart (cyan flash). At equilibrium it keeps doing both at matched
 * rates, which is what "dynamic" equilibrium means.
 */
export function ParticleView({ simRef, snapshot }: { simRef: RefObject<SimRefState>; snapshot: SimSnapshot }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = SIZE * dpr;
    canvas.height = SIZE * dpr;
    ctx.scale(dpr, dpr);

    let particles: Particle[] = [];
    let flashes: Flash[] = [];
    let nextId = 1;
    let lastEventId = 0;
    let generation = simRef.current.generation;
    let bindCooldown = 0;
    let splitCooldown = 0;
    let correctionCooldown = 0;
    let exchangeTimer = 1;
    let frameId: number;
    let last: number | null = null;

    const randomInLens = (margin = 14) => {
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * (LENS_R - margin);
      return { x: C + r * Math.cos(a), y: C + r * Math.sin(a) };
    };

    const spawn = (kind: Kind, at?: { x: number; y: number }, v?: { vx: number; vy: number }, alpha = 0): Particle => {
      const pos = at ?? randomInLens();
      const p: Particle = {
        id: nextId++,
        kind,
        x: pos.x,
        y: pos.y,
        vx: v?.vx ?? (Math.random() - 0.5) * 40,
        vy: v?.vy ?? (Math.random() - 0.5) * 40,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 2,
        mode: "free",
        partner: null,
        alpha,
        oxalate: false,
        lock: 0,
      };
      particles.push(p);
      return p;
    };

    const alive = (kind: Kind, mode?: Mode) => particles.filter((p) => p.kind === kind && p.mode !== "fading" && (!mode || p.mode === mode));
    const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];

    const startBind = (): boolean => {
      const fe = pick(alive("fe", "free").filter((p) => p.lock <= 0));
      const scns = alive("scn", "free").filter((p) => p.lock <= 0);
      if (!fe || scns.length === 0) return false;
      let best = scns[0];
      let bestD = Infinity;
      for (const s of scns) {
        const d = Math.hypot(s.x - fe.x, s.y - fe.y);
        if (d < bestD) {
          bestD = d;
          best = s;
        }
      }
      fe.mode = "binding";
      best.mode = "binding";
      fe.partner = best.id;
      best.partner = fe.id;
      return true;
    };

    const split = (): boolean => {
      const cx = pick(alive("cx"));
      if (!cx) return false;
      particles = particles.filter((p) => p !== cx);
      const a = Math.random() * Math.PI * 2;
      const kick = 55;
      spawn("fe", { x: cx.x, y: cx.y }, { vx: Math.cos(a) * kick, vy: Math.sin(a) * kick }, 1).lock = 1;
      spawn("scn", { x: cx.x, y: cx.y }, { vx: -Math.cos(a) * kick, vy: -Math.sin(a) * kick }, 1).lock = 1;
      flashes.push({ x: cx.x, y: cx.y, age: 0, colour: QUANTITY_COLOR.reactant });
      return true;
    };

    const fadeOut = (p: Particle, oxalate = false) => {
      if (p.partner !== null) {
        const partner = particles.find((q) => q.id === p.partner);
        if (partner) {
          partner.mode = "free";
          partner.partner = null;
        }
      }
      p.mode = "fading";
      p.partner = null;
      p.oxalate = oxalate;
    };

    const handleEvent = (ev: SimEvent) => {
      if (ev.kind === "mix") {
        // Each solution pours in from its own side, then the two diffuse into each other.
        const inHalf = (side: -1 | 1) => {
          let pos = randomInLens(20);
          while (Math.sign(pos.x - C) !== side) pos = randomInLens(20);
          return pos;
        };
        for (let i = 0; i < count(ev.after.feTotal); i++) {
          spawn("fe", inHalf(-1), { vx: 15 + Math.random() * 30, vy: (Math.random() - 0.5) * 40 }, 0);
        }
        for (let i = 0; i < count(ev.after.scnTotal); i++) {
          spawn("scn", inHalf(1), { vx: -15 - Math.random() * 30, vy: (Math.random() - 0.5) * 40 }, 0);
        }
        return;
      }
      if (ev.kind === "add-scn" || ev.kind === "add-fe") {
        const kind: Kind = ev.kind === "add-scn" ? "scn" : "fe";
        const added = ev.kind === "add-scn" ? ev.after.scnTotal - ev.before.scnTotal : ev.after.feTotal - ev.before.feTotal;
        for (let i = 0; i < count(added); i++) {
          spawn(kind, { x: C + (Math.random() - 0.5) * 60, y: C - LENS_R + 12 + Math.random() * 10 }, { vx: (Math.random() - 0.5) * 60, vy: 50 + Math.random() * 40 }, 0);
        }
        return;
      }
      if (ev.kind === "add-oxalate") {
        const removed = count(ev.before.feTotal - ev.after.feTotal);
        const free = alive("fe").sort(() => Math.random() - 0.5);
        free.slice(0, removed).forEach((p) => fadeOut(p, true));
        return;
      }
      if (ev.kind === "add-water") {
        const keep = ev.volumeBefore / ev.volumeAfter;
        for (const p of particles) if (p.mode !== "fading" && Math.random() > keep) fadeOut(p);
      }
    };

    const reconcile = (dt: number) => {
      const s = simRef.current.state;
      const tFeTot = count(s.feTotal);
      const tScnTot = count(s.scnTotal);
      const tCx = Math.min(count(s.complex), tFeTot, tScnTot);

      const cx = alive("cx").length;
      const feFree = alive("fe").length;
      const scnFree = alive("scn").length;
      const pending = alive("fe", "binding").length;

      // Quiet corrections for rounding drift in totals.
      correctionCooldown -= dt;
      if (correctionCooldown <= 0) {
        correctionCooldown = 0.3;
        if (feFree + cx < tFeTot) spawn("fe");
        else if (feFree + cx > tFeTot) {
          const p = pick(alive("fe", "free"));
          if (p) fadeOut(p);
        }
        if (scnFree + cx < tScnTot) spawn("scn");
        else if (scnFree + cx > tScnTot) {
          const p = pick(alive("scn", "free"));
          if (p) fadeOut(p);
        }
      }

      bindCooldown -= dt;
      splitCooldown -= dt;
      const effective = cx + pending;
      if (effective < tCx && bindCooldown <= 0) {
        if (startBind()) bindCooldown = 0.07;
      } else if (effective > tCx && splitCooldown <= 0) {
        if (pending > 0) {
          const p = pick(alive("fe", "binding"));
          if (p) {
            const partner = particles.find((q) => q.id === p.partner);
            p.mode = "free";
            p.partner = null;
            if (partner) {
              partner.mode = "free";
              partner.partner = null;
            }
          }
        } else if (split()) splitCooldown = 0.07;
      } else if (effective === tCx && pending === 0 && cx > 0) {
        // Dynamic equilibrium: one complex breaks apart while another pair combines.
        exchangeTimer -= dt;
        if (exchangeTimer <= 0 && alive("fe", "free").length > 0 && alive("scn", "free").length > 0) {
          split();
          startBind();
          exchangeTimer = Math.min(2.2, Math.max(0.6, 4 / cx));
        }
      }
    };

    const move = (dt: number) => {
      const merged: Particle[] = [];
      for (const p of particles) {
        p.lock -= dt;
        if (p.mode === "fading") {
          p.alpha -= dt / FADE_S;
          p.vx *= 0.95;
          p.vy *= 0.95;
        } else if (p.alpha < 1) {
          p.alpha = Math.min(1, p.alpha + dt * 2.5);
        }

        if (p.mode === "binding" && p.partner !== null) {
          const q = particles.find((o) => o.id === p.partner);
          if (!q || q.mode !== "binding") {
            p.mode = "free";
            p.partner = null;
          } else {
            const dx = q.x - p.x;
            const dy = q.y - p.y;
            const d = Math.hypot(dx, dy) || 1;
            p.vx += (dx / d) * 260 * dt;
            p.vy += (dy / d) * 260 * dt;
            if (d < BIND_DISTANCE && p.kind === "fe") merged.push(p, q);
          }
        } else {
          p.vx += (Math.random() - 0.5) * JITTER * dt;
          p.vy += (Math.random() - 0.5) * JITTER * dt;
        }

        const speed = Math.hypot(p.vx, p.vy);
        const cap = p.mode === "binding" ? MAX_SPEED * 2.2 : MAX_SPEED;
        if (speed > cap) {
          p.vx = (p.vx / speed) * cap;
          p.vy = (p.vy / speed) * cap;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.angle += p.spin * dt;

        const rx = p.x - C;
        const ry = p.y - C;
        const r = Math.hypot(rx, ry);
        const limit = LENS_R - (p.kind === "cx" ? 20 : 9);
        if (r > limit) {
          const nx = rx / r;
          const ny = ry / r;
          const dot = p.vx * nx + p.vy * ny;
          if (dot > 0) {
            p.vx -= 2 * dot * nx;
            p.vy -= 2 * dot * ny;
          }
          p.x = C + nx * limit;
          p.y = C + ny * limit;
        }
      }

      for (let i = 0; i < merged.length; i += 2) {
        const fe = merged[i];
        const scn = merged[i + 1];
        particles = particles.filter((p) => p !== fe && p !== scn);
        const mx = (fe.x + scn.x) / 2;
        const my = (fe.y + scn.y) / 2;
        const cx = spawn("cx", { x: mx, y: my }, { vx: (fe.vx + scn.vx) / 4, vy: (fe.vy + scn.vy) / 4 }, 1);
        cx.angle = Math.atan2(scn.y - fe.y, scn.x - fe.x);
        flashes.push({ x: mx, y: my, age: 0, colour: QUANTITY_COLOR.product });
      }

      particles = particles.filter((p) => p.mode !== "fading" || p.alpha > 0);
      flashes = flashes.filter((f) => (f.age += dt) < FLASH_S);
    };

    const drawScn = (x: number, y: number, angle: number) => {
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const at = (d: number) => [x + cos * d, y + sin * d] as const;
      const [sx, sy] = at(-6.5);
      const [nx, ny] = at(6.5);
      ctx.strokeStyle = "#d0d1d4";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(nx, ny);
      ctx.stroke();
      dot(sx, sy, 3.8, ELEMENT_COLOR.S);
      dot(x, y, 3, ELEMENT_COLOR.C);
      dot(nx, ny, 3.4, ELEMENT_COLOR.N);
    };

    const dot = (x: number, y: number, r: number, fill: string) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    };

    const drawFe = (x: number, y: number, charge: string) => {
      dot(x, y, 7, ELEMENT_COLOR.Fe);
      ctx.fillStyle = "#fff";
      ctx.font = "bold 7px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(charge, x + 5, y - 5);
    };

    const draw = () => {
      ctx.clearRect(0, 0, SIZE, SIZE);
      const sim = simRef.current;
      const [r, g, b] = solutionColor(speciesOf(sim.state));

      ctx.save();
      ctx.beginPath();
      ctx.arc(C, C, LENS_R, 0, Math.PI * 2);
      ctx.fillStyle = "#0b1222";
      ctx.fill();
      if (sim.mixed) {
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.1)`;
        ctx.fill();
      }
      ctx.clip();

      for (const p of particles) {
        ctx.globalAlpha = Math.max(0, p.alpha);
        if (p.kind === "fe") {
          drawFe(p.x, p.y, "3+");
          if (p.oxalate) {
            ctx.strokeStyle = "#e5e5e7";
            ctx.setLineDash([2, 2]);
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(p.x, p.y, 11, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
          }
        } else if (p.kind === "scn") {
          drawScn(p.x, p.y, p.angle);
        } else {
          const cos = Math.cos(p.angle);
          const sin = Math.sin(p.angle);
          const fx = p.x - cos * 8;
          const fy = p.y - sin * 8;
          ctx.strokeStyle = QUANTITY_COLOR.product;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 17, 0, Math.PI * 2);
          ctx.stroke();
          // N-bonded: Fe–N=C=S
          ctx.strokeStyle = "#d0d1d4";
          ctx.beginPath();
          ctx.moveTo(fx, fy);
          ctx.lineTo(p.x + cos * 15, p.y + sin * 15);
          ctx.stroke();
          dot(p.x + cos * 1.5, p.y + sin * 1.5, 3.4, ELEMENT_COLOR.N);
          dot(p.x + cos * 8, p.y + sin * 8, 3, ELEMENT_COLOR.C);
          dot(p.x + cos * 15, p.y + sin * 15, 3.8, ELEMENT_COLOR.S);
          drawFe(fx, fy, "2+");
        }
      }
      ctx.globalAlpha = 1;

      for (const f of flashes) {
        const t = f.age / FLASH_S;
        ctx.strokeStyle = f.colour;
        ctx.globalAlpha = 1 - t;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(f.x, f.y, 8 + t * 22, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      ctx.strokeStyle = "#f8fafc";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(C, C, LENS_R, 0, Math.PI * 2);
      ctx.stroke();

      if (!sim.mixed) {
        ctx.fillStyle = "#9a9ca3";
        ctx.font = "13px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("Mix the solutions to zoom in", C, C);
      }
    };

    const tick = (now: number) => {
      const dt = last === null ? 0 : Math.min(0.05, (now - last) / 1000);
      last = now;
      const sim = simRef.current;

      if (sim.generation !== generation) {
        generation = sim.generation;
        particles = [];
        flashes = [];
        lastEventId = 0;
      }
      if (sim.lastEvent && sim.lastEvent.id !== lastEventId) {
        lastEventId = sim.lastEvent.id;
        handleEvent(sim.lastEvent);
      }
      if (sim.mixed && dt > 0) {
        reconcile(dt);
        move(dt);
      }
      draw();
      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [simRef]);

  const sp = speciesOf(snapshot.state);

  return (
    <div className="flex h-full flex-col items-center gap-2">
      <canvas
        ref={canvasRef}
        style={{ width: SIZE, height: SIZE }}
        className="max-w-full"
        role="img"
        aria-label={`Particle view: about ${count(sp.fe)} Fe³⁺ ions, ${count(sp.scn)} SCN⁻ ions and ${count(sp.complex)} [Fe(SCN)]²⁺ complex ions in view`}
      />
      <div className="grid w-full grid-cols-3 gap-1 text-center text-[11px]">
        <Legend swatch={<Dot colour={ELEMENT_COLOR.Fe} />} label="Fe³⁺" value={count(sp.fe)} />
        <Legend
          swatch={
            <span className="inline-flex items-center gap-px">
              <Dot colour={ELEMENT_COLOR.S} small />
              <Dot colour={ELEMENT_COLOR.C} small />
              <Dot colour={ELEMENT_COLOR.N} small />
            </span>
          }
          label="SCN⁻"
          value={count(sp.scn)}
        />
        <Legend swatch={<span className="inline-block h-3 w-3 rounded-full border-2" style={{ borderColor: QUANTITY_COLOR.product }} />} label="[Fe(SCN)]²⁺" value={count(sp.complex)} />
      </div>
      <p className="text-[10px] leading-snug text-foreground-muted">
        <span style={{ color: QUANTITY_COLOR.product }}>Pink flash</span>: a complex forms.{" "}
        <span style={{ color: QUANTITY_COLOR.reactant }}>Cyan flash</span>: one breaks apart. The lens always shows the
        same small volume, so counts track concentration.
      </p>
    </div>
  );
}

function Dot({ colour, small }: { colour: string; small?: boolean }) {
  return <span className={`inline-block rounded-full ${small ? "h-1.5 w-1.5" : "h-3 w-3"}`} style={{ background: colour }} />;
}

function Legend({ swatch, label, value }: { swatch: React.ReactNode; label: string; value: number }) {
  return (
    <div className="flex items-center justify-center gap-1.5 rounded border border-panel-border px-1 py-0.5">
      {swatch}
      <span>{label}</span>
      <span className="font-mono text-foreground-muted">{value}</span>
    </div>
  );
}
