import type { Metadata } from "next";
import { ParametersLesson } from "@/modules/bonding/parameters/ParametersLesson";

export const metadata: Metadata = {
  title: "4.4 Bond parameters and polarity · Chemistry Visualizer",
};

export default function Page() {
  return <ParametersLesson />;
}
