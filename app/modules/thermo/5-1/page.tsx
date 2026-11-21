import type { Metadata } from "next";
import { SystemsLesson } from "@/modules/thermo/systems/SystemsLesson";

export const metadata: Metadata = {
  title: "5.1 Systems and state functions · Chemistry Visualizer",
};

export default function Page() {
  return <SystemsLesson />;
}
