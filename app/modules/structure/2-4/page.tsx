import type { Metadata } from "next";
import { HydrogenLesson } from "@/modules/structure/hydrogen/HydrogenLesson";

export const metadata: Metadata = {
  title: "2.4 Hydrogen's Spectrum and Bohr's Model · Chemistry Visualizer",
};

export default function Page() {
  return <HydrogenLesson />;
}
