import type { Metadata } from "next";
import { SubstitutionLesson } from "@/modules/hydrocarbons/substitution/SubstitutionLesson";

export const metadata: Metadata = {
  title: "9.7 Electrophilic substitution · Chemistry Visualizer",
};

export default function Page() {
  return <SubstitutionLesson />;
}
