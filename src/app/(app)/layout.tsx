import type { ReactNode } from "react";
import { JourneyProvider } from "@/lib/journey";

export default function Layout({ children }: { children: ReactNode }) {
  return <JourneyProvider>{children}</JourneyProvider>;
}
