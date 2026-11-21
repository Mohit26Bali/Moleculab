import type { Metadata } from "next";
import { HeterogeneousLesson } from "@/modules/equilibrium/heterogeneous/HeterogeneousLesson";

export const metadata: Metadata = {
  title: "6.4 Heterogeneous equilibria · Chemistry Visualizer",
};

export default function Page() {
  return <HeterogeneousLesson />;
}
