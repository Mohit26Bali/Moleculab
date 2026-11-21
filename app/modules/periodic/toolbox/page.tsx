import type { Metadata } from "next";
import { Toolbox } from "@/modules/periodic/toolbox/Toolbox";

export const metadata: Metadata = {
  title: "Unit 3 Toolbox · Chemistry Visualizer",
};

export default function Page() {
  return <Toolbox />;
}
