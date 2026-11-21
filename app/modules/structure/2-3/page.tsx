import type { Metadata } from "next";
import { LightLesson } from "@/modules/structure/light/LightLesson";

export const metadata: Metadata = {
  title: "2.3 Light: Waves and Packets · Chemistry Visualizer",
};

export default function Page() {
  return <LightLesson />;
}
