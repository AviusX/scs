import { Suspense } from "react";
import type { Metadata } from "next";
import { TestimonialsHero } from "@/components/testimonials/testimonials-hero";
import { TestimonialsWall } from "@/components/testimonials/testimonials-wall";
import { TestimonialsCta } from "@/components/testimonials/testimonials-cta";
import { getTestimonials } from "@/lib/data/public";

export const metadata: Metadata = {
  title: "Testimonials",
  description:
    "What collectors feel after bringing home an original mandala painting by Ruby Bhatnagar, Roohi Ek Ardaas.",
  alternates: { canonical: "/testimonials" },
};

async function TestimonialsSection() {
  const testimonials = await getTestimonials();
  return <TestimonialsWall testimonials={testimonials} />;
}

export default function TestimonialsPage() {
  return (
    <>
      <TestimonialsHero />
      <Suspense fallback={<div className="min-h-[40vh] bg-background" />}>
        <TestimonialsSection />
      </Suspense>
      <TestimonialsCta />
    </>
  );
}
