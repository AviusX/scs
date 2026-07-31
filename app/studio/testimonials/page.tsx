import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/session";
import { getTestimonialsForStudio } from "@/lib/studio/queries";
import { StudioPageHeader } from "@/components/studio/page-header";
import { NewTestimonialForm, TestimonialRow } from "@/components/studio/testimonial-list";

export default function StudioTestimonialsPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-6 pt-36 pb-24 sm:px-8">
      <Suspense fallback={<p className="kicker">Loading…</p>}>
        <TestimonialsContent />
      </Suspense>
    </div>
  );
}

async function TestimonialsContent() {
  await requireAdmin();
  const testimonials = await getTestimonialsForStudio();

  return (
    <div className="flex flex-col gap-8">
      <StudioPageHeader kicker="Artist Studio" title="Testimonials" description="Curate the voices collectors read." />
      <div className="flex flex-col gap-6">
        <div className="flex flex-col">
          {testimonials.length === 0 ? (
            <p className="py-6 text-sm text-ink-muted">No testimonials yet — add the first one below.</p>
          ) : (
            testimonials.map((testimonial) => <TestimonialRow key={testimonial.id} testimonial={testimonial} />)
          )}
        </div>
        <NewTestimonialForm />
      </div>
    </div>
  );
}
