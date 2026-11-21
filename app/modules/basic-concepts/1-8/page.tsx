import type { Metadata } from "next";
import { StoichiometryLesson } from "@/modules/basic-concepts/stoichiometry/StoichiometryLesson";

export const metadata: Metadata = {
  title: "1.8 Balancing and the Limiting Reagent · Chemistry Visualizer",
};

export default function Page() {
  return <StoichiometryLesson />;
}
