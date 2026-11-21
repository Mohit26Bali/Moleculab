import type { Metadata } from "next";
import { HydrogenLesson } from "@/modules/bonding/hydrogen/HydrogenLesson";

export const metadata: Metadata = {
  title: "4.7 Hydrogen bonds · Chemistry Visualizer",
};

export default function Page() {
  return <HydrogenLesson />;
}
