import type { Metadata } from "next";
import { PurificationLesson } from "@/modules/organic/purification/PurificationLesson";

export const metadata: Metadata = {
  title: "8.6 Purification · Chemistry Visualizer",
};

export default function Page() {
  return <PurificationLesson />;
}
