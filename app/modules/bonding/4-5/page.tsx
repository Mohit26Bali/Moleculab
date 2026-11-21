import type { Metadata } from "next";
import { OverlapLesson } from "@/modules/bonding/overlap/OverlapLesson";

export const metadata: Metadata = {
  title: "4.5 Orbitals overlap · Chemistry Visualizer",
};

export default function Page() {
  return <OverlapLesson />;
}
