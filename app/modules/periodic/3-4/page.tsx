import type { Metadata } from "next";
import { IonisationLesson } from "@/modules/periodic/ionisation/IonisationLesson";

export const metadata: Metadata = {
  title: "3.4 Pulling an electron off · Chemistry Visualizer",
};

export default function Page() {
  return <IonisationLesson />;
}
