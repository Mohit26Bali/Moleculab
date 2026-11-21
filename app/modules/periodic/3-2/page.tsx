import type { Metadata } from "next";
import { ModernTableLesson } from "@/modules/periodic/modern-table/ModernTableLesson";

export const metadata: Metadata = {
  title: "3.2 The modern table · Chemistry Visualizer",
};

export default function Page() {
  return <ModernTableLesson />;
}
