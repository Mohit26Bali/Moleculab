import type { Metadata } from "next";
import { MOLesson } from "@/modules/bonding/mo/MOLesson";

export const metadata: Metadata = {
  title: "4.6 Molecular orbitals · Chemistry Visualizer",
};

export default function Page() {
  return <MOLesson />;
}
