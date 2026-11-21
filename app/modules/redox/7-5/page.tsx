import type { Metadata } from "next";
import { BalancingLesson } from "@/modules/redox/balancing/BalancingLesson";

export const metadata: Metadata = {
  title: "7.5 Balancing redox equations · Chemistry Visualizer",
};

export default function Page() {
  return <BalancingLesson />;
}
