import type { Metadata } from "next";
import { TypesLesson } from "@/modules/redox/types/TypesLesson";

export const metadata: Metadata = {
  title: "7.4 Types of redox reaction · Chemistry Visualizer",
};

export default function Page() {
  return <TypesLesson />;
}
