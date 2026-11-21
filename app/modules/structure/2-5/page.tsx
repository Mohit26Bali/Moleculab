import type { Metadata } from "next";
import { WavesLesson } from "@/modules/structure/waves/WavesLesson";

export const metadata: Metadata = {
  title: "2.5 Matter Waves and Uncertainty · Chemistry Visualizer",
};

export default function Page() {
  return <WavesLesson />;
}
