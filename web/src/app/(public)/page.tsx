import type { Metadata } from "next";
import { LandingPage } from "@/components/marketing/landing-page";

export const metadata: Metadata = {
  description:
    "MedicalTrack is a shift-aware study planner for MBBS, BDS, house jobs, and postgraduate exams. It schedules around duties and keeps unfinished work.",
};

export default function Home() {
  return <LandingPage />;
}
