import type { Metadata } from "next";
import { TitrationLesson } from "@/modules/redox/titration/TitrationLesson";

export const metadata: Metadata = {
  title: "7.6 Redox titrations · Chemistry Visualizer",
};

export default function Page() {
  return <TitrationLesson />;
}
