import type { Metadata } from "next";
import { DynamicLesson } from "@/modules/equilibrium/dynamic/DynamicLesson";

export const metadata: Metadata = {
  title: "6.2 Dynamic equilibrium and K · Chemistry Visualizer",
};

export default function Page() {
  return <DynamicLesson />;
}
