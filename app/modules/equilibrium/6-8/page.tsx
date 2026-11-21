import type { Metadata } from "next";
import { BufferLesson } from "@/modules/equilibrium/buffer/BufferLesson";

export const metadata: Metadata = {
  title: "6.8 Buffers · Chemistry Visualizer",
};

export default function Page() {
  return <BufferLesson />;
}
