import type { Metadata } from "next";
import { ConfigurationLesson } from "@/modules/structure/configuration/ConfigurationLesson";

export const metadata: Metadata = {
  title: "2.7 Filling the Orbitals · Chemistry Visualizer",
};

export default function Page() {
  return <ConfigurationLesson />;
}
