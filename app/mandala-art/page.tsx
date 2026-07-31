import type { Metadata } from "next";
import { MandalaAnatomy } from "@/components/mandala-art/mandala-anatomy";
import { StyleGuide } from "@/components/mandala-art/style-guide";
import { ProcessSection } from "@/components/mandala-art/process-section";
import { ArtIntro } from "@/components/mandala-art/art-intro";
import { FinalCta } from "@/components/home/final-cta";

export const metadata: Metadata = {
  title: "About Mandala Art — Sacred Geometry, Dot Work & Thematic Mandalas",
  description:
    "What is a mandala? Explore the sacred circle — its meaning, anatomy, and the four styles Roohi Ek Ardaas paints: Ornate, Traditional, Dot, and her signature Thematic mandalas.",
  alternates: { canonical: "/mandala-art" },
};

export default function MandalaArtPage() {
  return (
    <>
      <ArtIntro />
      <section className="bg-background pb-10">
        <MandalaAnatomy />
      </section>
      <StyleGuide />
      <ProcessSection />
      <FinalCta />
    </>
  );
}
