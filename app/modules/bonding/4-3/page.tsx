import type { Metadata } from "next";
import { ShapesLesson } from "@/modules/bonding/shapes/ShapesLesson";

export const metadata: Metadata = {
  title: "4.3 The shapes of molecules · Chemistry Visualizer",
};

export default function Page() {
  return <ShapesLesson />;
}
