import type { Metadata } from "next";
import { BenzeneLesson } from "@/modules/hydrocarbons/benzene/BenzeneLesson";

export const metadata: Metadata = {
  title: "9.6 Benzene and aromaticity · Chemistry Visualizer",
};

export default function Page() {
  return <BenzeneLesson />;
}
