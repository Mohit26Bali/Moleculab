import type { Metadata } from "next";
import { FormulaLesson } from "@/modules/basic-concepts/formulas/FormulaLesson";

export const metadata: Metadata = {
  title: "1.7 From Percentages to Formulas · Chemistry Visualizer",
};

export default function Page() {
  return <FormulaLesson />;
}
