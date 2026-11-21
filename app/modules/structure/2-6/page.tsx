import type { Metadata } from "next";
import { OrbitalsLesson } from "@/modules/structure/orbitals/OrbitalsLesson";

export const metadata: Metadata = {
  title: "2.6 Orbitals and Quantum Numbers · Chemistry Visualizer",
};

export default function Page() {
  return <OrbitalsLesson />;
}
