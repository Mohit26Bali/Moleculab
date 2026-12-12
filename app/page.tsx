import Link from "next/link";
import { LESSONS } from "@/lib/lessons";
import { PeriodicExplorer } from "@/components/home/PeriodicExplorer";
import { LessonList } from "@/components/home/LessonList";

const lessonCount = LESSONS.filter((l) => !l.href.endsWith("/toolbox")).length;
const unitCount = new Set(LESSONS.map((l) => l.unit)).size;

export default function Home() {
  return (
    <main className="relative flex flex-1 flex-col">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-168"
        style={{ background: "radial-gradient(60rem 28rem at 50% -6rem, color-mix(in srgb, var(--accent) 26%, transparent), transparent 70%)" }}
      />

      <section className="relative mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 pt-10 pb-16 sm:px-6 lg:pt-14">
        <div className="flex max-w-3xl flex-col gap-4">
          <p className="text-xs font-semibold tracking-widest text-foreground-muted uppercase">CBSE Chemistry · Class XI–XII</p>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            Chemistry, from the flask{" "}
            <span className="bg-linear-to-r from-reactant to-product bg-clip-text text-transparent">down to the electron</span>
          </h1>
          <p className="text-foreground-muted sm:text-lg">
            Every lesson shows one experiment three ways at once (what you see on the bench, what the particles are doing, and how we
            write it) and asks you to predict before it shows you.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/modules/basic-concepts/1-1" className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground shadow-lg shadow-accent/30 transition hover:brightness-110">
              Start with lesson 1.1
            </Link>
            <a href="#lessons" className="rounded-lg border border-panel-border px-4 py-2 text-sm font-semibold transition hover:border-accent">
              Browse lessons
            </a>
            <span className="text-xs text-foreground-muted">
              {lessonCount} lessons · {unitCount} units · predict → observe → explain
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-panel-border bg-background/60 p-3 shadow-2xl shadow-black/30 backdrop-blur sm:p-5">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4">
            <h2 className="font-semibold">All 118 elements</h2>
            <p className="text-xs text-foreground-muted">Point at an element (or tap it) to see its electrons. Arrow keys move along the table.</p>
          </div>
          <PeriodicExplorer />
        </div>
      </section>

      <section id="lessons" className="relative mx-auto w-full max-w-6xl scroll-mt-6 px-4 pb-24 sm:px-6">
        <h2 className="mb-2 text-2xl font-bold">Lessons</h2>
        <p className="mb-6 text-sm text-foreground-muted">Pick a unit. The page opens on the unit you last studied.</p>
        <LessonList />
      </section>
    </main>
  );
}
