import type { Metadata } from "next";
import { AtomicMassLesson } from "@/modules/basic-concepts/atomic-mass/AtomicMassLesson";

export const metadata: Metadata = {
  title: "1.5 How Much Does an Atom Weigh? · Chemistry Visualizer",
};

export default function Page() {
  return <AtomicMassLesson />;
}
