import type { Metadata } from "next";
import WorldMonitorDashboard from "./WorldMonitorDashboard";

export const metadata: Metadata = {
  title: "World Monitor preview",
  description: "An editable World Monitor-inspired dashboard layout.",
};

export default function WorldMonitorPage() {
  return <WorldMonitorDashboard />;
}
