import type { Metadata } from "next";
import { ValenceLesson } from "@/modules/periodic/valence/ValenceLesson";

export const metadata: Metadata = {
  title: "3.6 Valence and chemical behaviour · Chemistry Visualizer",
};

export default function Page() {
  return <ValenceLesson />;
}
