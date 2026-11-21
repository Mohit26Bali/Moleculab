import type { Metadata } from "next";
import { SizeLesson } from "@/modules/periodic/size/SizeLesson";

export const metadata: Metadata = {
  title: "3.3 How big is an atom? · Chemistry Visualizer",
};

export default function Page() {
  return <SizeLesson />;
}
