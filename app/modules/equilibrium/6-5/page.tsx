import type { Metadata } from "next";
import { LeChatelierLesson } from "@/modules/equilibrium/le-chatelier/LeChatelierLesson";

export const metadata: Metadata = {
  title: "6.5 Le Chatelier's Principle · Chemistry Visualizer",
};

export default function Page() {
  return <LeChatelierLesson />;
}
