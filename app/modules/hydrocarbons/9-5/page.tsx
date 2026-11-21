import type { Metadata } from "next";
import { AlkynesLesson } from "@/modules/hydrocarbons/alkynes/AlkynesLesson";

export const metadata: Metadata = {
  title: "9.5 Alkynes · Chemistry Visualizer",
};

export default function Page() {
  return <AlkynesLesson />;
}
