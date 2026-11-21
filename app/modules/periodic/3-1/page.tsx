import type { Metadata } from "next";
import { HistoryLesson } from "@/modules/periodic/history/HistoryLesson";

export const metadata: Metadata = {
  title: "3.1 Sorting the elements · Chemistry Visualizer",
};

export default function Page() {
  return <HistoryLesson />;
}
