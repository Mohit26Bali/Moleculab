import type { Metadata } from "next";
import { Toolbox } from "@/modules/bonding/toolbox/Toolbox";

export const metadata: Metadata = {
  title: "Unit 4 Toolbox · Chemistry Visualizer",
};

export default function Page() {
  return <Toolbox />;
}
