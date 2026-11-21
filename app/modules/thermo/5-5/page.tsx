import type { Metadata } from "next";
import { EnthalpiesLesson } from "@/modules/thermo/enthalpies/EnthalpiesLesson";

export const metadata: Metadata = {
  title: "5.5 A family of enthalpies · Chemistry Visualizer",
};

export default function Page() {
  return <EnthalpiesLesson />;
}
