import type { Metadata } from "next";
import { EffectsLesson } from "@/modules/organic/effects/EffectsLesson";

export const metadata: Metadata = {
  title: "8.4 Electronic effects · Chemistry Visualizer",
};

export default function Page() {
  return <EffectsLesson />;
}
