import type { Metadata } from "next";
import { AlkanesLesson } from "@/modules/hydrocarbons/alkanes/AlkanesLesson";

export const metadata: Metadata = {
  title: "9.2 Reactions of alkanes · Chemistry Visualizer",
};

export default function Page() {
  return <AlkanesLesson />;
}
