import type { Metadata } from "next";
import { Toolbox } from "@/modules/structure/toolbox/Toolbox";

export const metadata: Metadata = {
  title: "Unit 2 Toolbox · Chemistry Visualizer",
};

export default function Page() {
  return <Toolbox />;
}
