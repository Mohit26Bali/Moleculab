import type { Metadata } from "next";
import { Toolbox } from "@/modules/hydrocarbons/toolbox/Toolbox";

export const metadata: Metadata = {
  title: "Unit 9 Toolbox · Chemistry Visualizer",
};

export default function Page() {
  return <Toolbox />;
}
