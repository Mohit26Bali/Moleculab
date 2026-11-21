import type { Metadata } from "next";
import { LawsLesson } from "@/modules/basic-concepts/laws/LawsLesson";

export const metadata: Metadata = {
  title: "1.4 Laws of Chemical Combination · Chemistry Visualizer",
};

export default function Page() {
  return <LawsLesson />;
}
