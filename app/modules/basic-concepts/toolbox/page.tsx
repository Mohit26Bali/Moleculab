import type { Metadata } from "next";
import { Toolbox } from "@/modules/basic-concepts/toolbox/Toolbox";

export const metadata: Metadata = {
  title: "Unit 1 Toolbox · Chemistry Visualizer",
};

export default function Page() {
  return <Toolbox />;
}
