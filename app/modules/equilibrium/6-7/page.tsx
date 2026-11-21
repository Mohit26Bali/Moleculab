import type { Metadata } from "next";
import { WeakLesson } from "@/modules/equilibrium/weak/WeakLesson";

export const metadata: Metadata = {
  title: "6.7 Weak acids and the common-ion effect · Chemistry Visualizer",
};

export default function Page() {
  return <WeakLesson />;
}
