import type { Metadata } from "next";
import { Toolbox } from "@/modules/redox/toolbox/Toolbox";

export const metadata: Metadata = {
  title: "Unit 7 Toolbox · Chemistry Visualizer",
};

export default function Page() {
  return <Toolbox />;
}
