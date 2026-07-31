import { Suspense } from "react";
import { Hero } from "@/components/home/hero";
import { FeaturedWorks } from "@/components/home/featured-works";
import { ArtistTeaser } from "@/components/home/artist-teaser";
import { StylesSection } from "@/components/home/styles-section";
import { TestimonialStrip } from "@/components/home/testimonial-strip";
import { FinalCta } from "@/components/home/final-cta";
import { getFeaturedArtworks, getTestimonials } from "@/lib/data/public";
import { resolveVisitorRegion } from "@/lib/pricing/region";

async function FeaturedWorksSection() {
  const region = await resolveVisitorRegion();
  const works = await getFeaturedArtworks(region);
  return <FeaturedWorks works={works} />;
}

async function TestimonialsSection() {
  const testimonials = await getTestimonials();
  return <TestimonialStrip testimonials={testimonials} />;
}

export default function Home() {
  return (
    <>
      <Hero />
      <Suspense fallback={<div className="min-h-svh" />}>
        <FeaturedWorksSection />
      </Suspense>
      <ArtistTeaser />
      <StylesSection />
      <Suspense fallback={null}>
        <TestimonialsSection />
      </Suspense>
      <FinalCta />
    </>
  );
}
