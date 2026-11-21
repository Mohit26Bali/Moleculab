import type { Metadata } from "next";
import { AnalysisLesson } from "@/modules/organic/analysis/AnalysisLesson";

export const metadata: Metadata = {
  title: "8.7 Qualitative analysis · Chemistry Visualizer",
};

export default function Page() {
  return <AnalysisLesson />;
}
