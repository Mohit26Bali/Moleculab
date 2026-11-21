import type { Metadata } from "next";
import { RepresentingLesson } from "@/modules/organic/representing/RepresentingLesson";

export const metadata: Metadata = {
  title: "8.1 Representing organic molecules · Chemistry Visualizer",
};

export default function Page() {
  return <RepresentingLesson />;
}
