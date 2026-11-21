import type { Metadata } from "next";
import { FirstLawLesson } from "@/modules/thermo/firstLaw/FirstLawLesson";

export const metadata: Metadata = {
  title: "5.2 The first law: work, heat and ΔU · Chemistry Visualizer",
};

export default function Page() {
  return <FirstLawLesson />;
}
