import type { Metadata } from "next";
import { OxidationReductionLesson } from "@/modules/redox/oxidation-reduction/OxidationReductionLesson";

export const metadata: Metadata = {
  title: "7.1 Oxidation and reduction · Chemistry Visualizer",
};

export default function Page() {
  return <OxidationReductionLesson />;
}
