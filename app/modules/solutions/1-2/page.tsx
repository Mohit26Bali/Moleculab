import type { Metadata } from "next";
import { SolubilityLesson } from "@/modules/solutions/solubility/SolubilityLesson";

export const metadata: Metadata = {
  title: "XII 1.2 How much will dissolve? · Chemistry Visualizer",
};

export default function Page() {
  return <SolubilityLesson />;
}
