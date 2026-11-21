import type { Metadata } from "next";
import { QuantitativeLesson } from "@/modules/organic/quantitative/QuantitativeLesson";

export const metadata: Metadata = {
  title: "8.8 Quantitative analysis · Chemistry Visualizer",
};

export default function Page() {
  return <QuantitativeLesson />;
}
