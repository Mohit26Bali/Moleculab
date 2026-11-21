import type { Metadata } from "next";
import { IsomerismLesson } from "@/modules/organic/isomerism/IsomerismLesson";

export const metadata: Metadata = {
  title: "8.3 Isomerism · Chemistry Visualizer",
};

export default function Page() {
  return <IsomerismLesson />;
}
