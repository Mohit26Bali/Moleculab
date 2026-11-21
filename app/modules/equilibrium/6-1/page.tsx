import type { Metadata } from "next";
import { PhysicalLesson } from "@/modules/equilibrium/physical/PhysicalLesson";

export const metadata: Metadata = {
  title: "6.1 Equilibrium in physical processes · Chemistry Visualizer",
};

export default function Page() {
  return <PhysicalLesson />;
}
