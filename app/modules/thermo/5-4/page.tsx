import type { Metadata } from "next";
import { HessLesson } from "@/modules/thermo/hess/HessLesson";

export const metadata: Metadata = {
  title: "5.4 Hess's law · Chemistry Visualizer",
};

export default function Page() {
  return <HessLesson />;
}
