import type { Metadata } from "next";
import { ParticlesLesson } from "@/modules/structure/particles/ParticlesLesson";

export const metadata: Metadata = {
  title: "2.1 Finding the Particles · Chemistry Visualizer",
};

export default function Page() {
  return <ParticlesLesson />;
}
