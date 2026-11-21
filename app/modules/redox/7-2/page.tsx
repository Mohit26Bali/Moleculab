import type { Metadata } from "next";
import { DisplacementLesson } from "@/modules/redox/displacement/DisplacementLesson";

export const metadata: Metadata = {
  title: "7.2 Competitive electron transfer · Chemistry Visualizer",
};

export default function Page() {
  return <DisplacementLesson />;
}
