import type { Metadata } from "next";
import { MeasuringLesson } from "@/modules/basic-concepts/measuring/MeasuringLesson";

export const metadata: Metadata = {
  title: "1.2 Measuring Matter · Chemistry Visualizer",
};

export default function Page() {
  return <MeasuringLesson />;
}
