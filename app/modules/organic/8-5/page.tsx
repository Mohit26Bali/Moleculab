import type { Metadata } from "next";
import { MechanismsLesson } from "@/modules/organic/mechanisms/MechanismsLesson";

export const metadata: Metadata = {
  title: "8.5 Reaction mechanisms · Chemistry Visualizer",
};

export default function Page() {
  return <MechanismsLesson />;
}
