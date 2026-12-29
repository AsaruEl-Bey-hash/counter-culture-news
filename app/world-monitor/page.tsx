import type { Metadata } from "next";
import WorldMonitorDashboard from "./WorldMonitorDashboard";

export const metadata: Metadata = {
  title: "Counter Culture Monitor",
  description: "A world news dashboard preview with sample data.",
};

export default function WorldMonitorPage() {
  return <WorldMonitorDashboard />;
}
