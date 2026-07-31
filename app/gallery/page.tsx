import type { Metadata } from "next";
import { Suspense } from "react";
import { getCategories, searchArtworks } from "@/lib/data/public";
import { resolveVisitorRegion, SELECTABLE_REGIONS } from "@/lib/pricing/region";
import { currencySymbol, toMinorUnits } from "@/lib/pricing/format";
import { GalleryFilters } from "@/components/gallery/gallery-filters";
import { GalleryGrid } from "@/components/gallery/gallery-grid";
import { TextReveal } from "@/components/motion/reveal";

export const metadata: Metadata = {
  title: "Gallery — Original Mandala Paintings for Sale",
  description:
    "Browse one-of-a-kind mandala originals by Roohi Ek Ardaas: Ornate, Traditional, Dot, and Thematic mandalas. Each painted once, shipped worldwide, shipping included.",
  alternates: { canonical: "/gallery" },
};

type GallerySearchParams = Promise<{
  q?: string;
  category?: string;
  min?: string;
  max?: string;
}>;

async function GalleryContent({ searchParams }: { searchParams: GallerySearchParams }) {
  const [params, region] = await Promise.all([searchParams, resolveVisitorRegion()]);
  const currency =
    SELECTABLE_REGIONS.find((r) => r.code === region)?.currency ?? "usd";

  const min = params.min ? Number(params.min) : undefined;
  const max = params.max ? Number(params.max) : undefined;

  const [works, categories] = await Promise.all([
    searchArtworks({
      query: params.q,
      categorySlug: params.category,
      regionCode: region,
      minMinor:
        min !== undefined && Number.isFinite(min) ? toMinorUnits(min, currency) : undefined,
      maxMinor:
        max !== undefined && Number.isFinite(max) ? toMinorUnits(max, currency) : undefined,
    }),
    getCategories(),
  ]);

  return (
    <>
      <div className="mb-14">
        <GalleryFilters categories={categories} currencySymbol={currencySymbol(currency)} />
      </div>
      <p className="mb-8 text-[0.68rem] tracking-[0.24em] text-ink-faint uppercase">
        {works.length} original{works.length === 1 ? "" : "s"}
      </p>
      <GalleryGrid works={works} />
    </>
  );
}

function GallerySkeleton() {
  return (
    <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="animate-pulse">
          <div className="aspect-square rounded-md bg-background-deep" />
          <div className="mt-4 h-5 w-2/3 rounded-sm bg-background-deep" />
          <div className="mt-2 h-3 w-1/3 rounded-sm bg-background-deep" />
        </div>
      ))}
    </div>
  );
}

export default function GalleryPage({ searchParams }: { searchParams: GallerySearchParams }) {
  return (
    <section className="bg-background pt-36 pb-28 sm:pt-44">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <p className="kicker">The gallery</p>
        <TextReveal
          as="h1"
          className="font-display mt-4 max-w-3xl text-5xl leading-[1.05] text-ink sm:text-6xl"
        >
          One-of-a-kind originals
        </TextReveal>
        <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-muted">
          Every mandala here exists exactly once. When a circle finds its home,
          it is never painted again.
        </p>

        <div className="hairline-gold mt-12 mb-12" />

        <Suspense fallback={<GallerySkeleton />}>
          <GalleryContent searchParams={searchParams} />
        </Suspense>
      </div>
    </section>
  );
}
