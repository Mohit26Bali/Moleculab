import type { Metadata } from "next";
import { ElectronGainLesson } from "@/modules/periodic/electron-gain/ElectronGainLesson";

export const metadata: Metadata = {
  title: "3.5 Taking an electron on; sharing it · Chemistry Visualizer",
};

export default function Page() {
  return <ElectronGainLesson />;
}
