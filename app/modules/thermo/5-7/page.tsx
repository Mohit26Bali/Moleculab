import type { Metadata } from "next";
import { GibbsLesson } from "@/modules/thermo/gibbs/GibbsLesson";

export const metadata: Metadata = {
  title: "5.7 Gibbs energy: will it go? · Chemistry Visualizer",
};

export default function Page() {
  return <GibbsLesson />;
}
