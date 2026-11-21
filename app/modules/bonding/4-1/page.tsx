import type { Metadata } from "next";
import { IonicLesson } from "@/modules/bonding/ionic/IonicLesson";

export const metadata: Metadata = {
  title: "4.1 Why atoms bond · Chemistry Visualizer",
};

export default function Page() {
  return <IonicLesson />;
}
