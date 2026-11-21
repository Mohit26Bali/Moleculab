import type { Metadata } from "next";
import { QKLesson } from "@/modules/equilibrium/qk/QKLesson";

export const metadata: Metadata = {
  title: "6.3 Kc, Kp and Q · Chemistry Visualizer",
};

export default function Page() {
  return <QKLesson />;
}
