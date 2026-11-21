import type { Metadata } from "next";
import { Toolbox } from "@/modules/thermo/toolbox/Toolbox";

export const metadata: Metadata = {
  title: "Unit 5 Toolbox · Chemistry Visualizer",
};

export default function Page() {
  return <Toolbox />;
}
