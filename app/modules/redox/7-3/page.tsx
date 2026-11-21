import type { Metadata } from "next";
import { OxidationNumberLesson } from "@/modules/redox/oxidation-number/OxidationNumberLesson";

export const metadata: Metadata = {
  title: "7.3 Oxidation number · Chemistry Visualizer",
};

export default function Page() {
  return <OxidationNumberLesson />;
}
