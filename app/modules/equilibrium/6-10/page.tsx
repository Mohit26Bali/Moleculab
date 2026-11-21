import type { Metadata } from "next";
import { SolubilityLesson } from "@/modules/equilibrium/solubility/SolubilityLesson";

export const metadata: Metadata = {
  title: "6.10 Solubility equilibria · Chemistry Visualizer",
};

export default function Page() {
  return <SolubilityLesson />;
}
