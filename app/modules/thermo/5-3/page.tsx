import type { Metadata } from "next";
import { CalorimetryLesson } from "@/modules/thermo/calorimetry/CalorimetryLesson";

export const metadata: Metadata = {
  title: "5.3 Measuring heat: calorimetry · Chemistry Visualizer",
};

export default function Page() {
  return <CalorimetryLesson />;
}
