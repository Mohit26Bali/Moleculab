import type { Metadata } from "next";
import { UncertaintyLesson } from "@/modules/basic-concepts/uncertainty/UncertaintyLesson";

export const metadata: Metadata = {
  title: "1.3 How Sure Is a Measurement? · Chemistry Visualizer",
};

export default function Page() {
  return <UncertaintyLesson />;
}
