import type { Metadata } from "next";
import { Toolbox } from "@/modules/organic/toolbox/Toolbox";

export const metadata: Metadata = {
  title: "Unit 8 Toolbox · Chemistry Visualizer",
};

export default function Page() {
  return <Toolbox />;
}
