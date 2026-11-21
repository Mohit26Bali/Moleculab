import type { Metadata } from "next";
import { PreparationLesson } from "@/modules/hydrocarbons/preparation/PreparationLesson";

export const metadata: Metadata = {
  title: "9.8 Making hydrocarbons · Chemistry Visualizer",
};

export default function Page() {
  return <PreparationLesson />;
}
