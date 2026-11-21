import type { Metadata } from "next";
import { AdditionLesson } from "@/modules/hydrocarbons/addition/AdditionLesson";

export const metadata: Metadata = {
  title: "9.4 Addition to alkenes · Chemistry Visualizer",
};

export default function Page() {
  return <AdditionLesson />;
}
