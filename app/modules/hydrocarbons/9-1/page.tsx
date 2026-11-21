import type { Metadata } from "next";
import { ShapesLesson } from "@/modules/hydrocarbons/shapes/ShapesLesson";

export const metadata: Metadata = {
  title: "9.1 Alkanes and their shapes · Chemistry Visualizer",
};

export default function Page() {
  return <ShapesLesson />;
}
