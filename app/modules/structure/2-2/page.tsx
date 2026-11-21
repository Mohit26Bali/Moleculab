import type { Metadata } from "next";
import { NucleusLesson } from "@/modules/structure/nucleus/NucleusLesson";

export const metadata: Metadata = {
  title: "2.2 The Nuclear Atom · Chemistry Visualizer",
};

export default function Page() {
  return <NucleusLesson />;
}
