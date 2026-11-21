import type { Metadata } from "next";
import { LewisLesson } from "@/modules/bonding/lewis/LewisLesson";

export const metadata: Metadata = {
  title: "4.2 Drawing molecules · Chemistry Visualizer",
};

export default function Page() {
  return <LewisLesson />;
}
