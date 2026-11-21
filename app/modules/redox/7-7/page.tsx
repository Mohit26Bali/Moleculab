import type { Metadata } from "next";
import { CellsLesson } from "@/modules/redox/cells/CellsLesson";

export const metadata: Metadata = {
  title: "7.7 Redox reactions and electrode processes · Chemistry Visualizer",
};

export default function Page() {
  return <CellsLesson />;
}
