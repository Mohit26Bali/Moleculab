import type { Metadata } from "next";
import { MatterLesson } from "@/modules/basic-concepts/matter/MatterLesson";

export const metadata: Metadata = {
  title: "1.1 What Matter Is Made Of · Chemistry Visualizer",
};

export default function Page() {
  return <MatterLesson />;
}
