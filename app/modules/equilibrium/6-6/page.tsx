import type { Metadata } from "next";
import { PHLesson } from "@/modules/equilibrium/ph/PHLesson";

export const metadata: Metadata = {
  title: "6.6 Acids, bases and pH · Chemistry Visualizer",
};

export default function Page() {
  return <PHLesson />;
}
