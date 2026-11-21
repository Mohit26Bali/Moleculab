import type { Metadata } from "next";
import { HydrolysisLesson } from "@/modules/equilibrium/hydrolysis/HydrolysisLesson";

export const metadata: Metadata = {
  title: "6.9 Hydrolysis of salts · Chemistry Visualizer",
};

export default function Page() {
  return <HydrolysisLesson />;
}
