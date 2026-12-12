import type { Metadata } from "next";
import { ConcentrationLesson } from "@/modules/solutions/concentration/ConcentrationLesson";

export const metadata: Metadata = {
  title: "XII 1.1 Mixing, and measuring how much · Chemistry Visualizer",
};

export default function Page() {
  return <ConcentrationLesson />;
}
