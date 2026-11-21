import type { Metadata } from "next";
import { ConcentrationLesson } from "@/modules/basic-concepts/concentration/ConcentrationLesson";

export const metadata: Metadata = {
  title: "1.9 Concentration and Standard Solutions · Chemistry Visualizer",
};

export default function Page() {
  return <ConcentrationLesson />;
}
