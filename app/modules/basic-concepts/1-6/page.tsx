import type { Metadata } from "next";
import { MoleLesson } from "@/modules/basic-concepts/mole/MoleLesson";

export const metadata: Metadata = {
  title: "1.6 The Mole · Chemistry Visualizer",
};

export default function Page() {
  return <MoleLesson />;
}
