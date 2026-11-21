import type { Metadata } from "next";
import { Toolbox } from "@/modules/equilibrium/toolbox/Toolbox";

export const metadata: Metadata = {
  title: "Unit 6 Toolbox · Chemistry Visualizer",
};

export default function Page() {
  return <Toolbox />;
}
