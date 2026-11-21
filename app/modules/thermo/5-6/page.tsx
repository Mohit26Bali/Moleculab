import type { Metadata } from "next";
import { EntropyLesson } from "@/modules/thermo/entropy/EntropyLesson";

export const metadata: Metadata = {
  title: "5.6 Entropy: why cold packs work · Chemistry Visualizer",
};

export default function Page() {
  return <EntropyLesson />;
}
