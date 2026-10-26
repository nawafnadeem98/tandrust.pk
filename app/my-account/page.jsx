import React from "react";
import PatientDashboard from "@/components/dashboard/PatientDashboard";

export const metadata = {
  title: "My Sehat Pakistan — Patient Dashboard | Sehat Pakistan",
  description: "Manage your doctor appointments, view lab reports, family dependants, and private settings.",
};

export default function MyAccountPage() {
  return <PatientDashboard />;
}
