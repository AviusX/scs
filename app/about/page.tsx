import type { Metadata } from "next";
import { AboutHero } from "@/components/about/about-hero";
import { JourneySection } from "@/components/about/journey-section";
import { MotivationSection } from "@/components/about/motivation-section";
import { ExhibitionsSection } from "@/components/about/exhibitions-section";
import { AboutCta } from "@/components/about/about-cta";

export const metadata: Metadata = {
  title: "The Artist",
  description:
    "Meet Ruby Bhatnagar, painting as Roohi Ek Ardaas — a self-taught mandala artist whose sacred geometry debuted at Sacred Circles, Gaiety Theatre, Shimla.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <>
      <AboutHero />
      <JourneySection />
      <MotivationSection />
      <ExhibitionsSection />
      <AboutCta />
    </>
  );
}
