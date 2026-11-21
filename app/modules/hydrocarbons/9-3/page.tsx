import type { Metadata } from "next";
import { CisTransLesson } from "@/modules/hydrocarbons/cistrans/CisTransLesson";

export const metadata: Metadata = {
  title: "9.3 The double bond and cis/trans · Chemistry Visualizer",
};

export default function Page() {
  return <CisTransLesson />;
}
