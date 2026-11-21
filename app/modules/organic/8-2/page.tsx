import type { Metadata } from "next";
import { NamingLesson } from "@/modules/organic/naming/NamingLesson";

export const metadata: Metadata = {
  title: "8.2 Classification and IUPAC names · Chemistry Visualizer",
};

export default function Page() {
  return <NamingLesson />;
}
