import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getArtworkBySlug, searchArtworks } from "@/lib/data/public";
import { resolveVisitorRegion } from "@/lib/pricing/region";
import { ArtworkGallery } from "@/components/artwork/artwork-gallery";
import { PurchasePanel } from "@/components/artwork/purchase-panel";
import { ArtworkCard } from "@/components/artwork/artwork-card";
import { FadeUp } from "@/components/motion/reveal";
import { TransitionLink } from "@/components/motion/page-transition";
import { resolveImageUrl } from "@/lib/images/resolve";
import { artworkJsonLd, breadcrumbJsonLd, jsonLdString } from "@/lib/seo/jsonld";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const artwork = await getArtworkBySlug(slug);
  if (!artwork) return { title: "Artwork not found" };
  const image = resolveImageUrl(artwork.images[0] ?? null);
  return {
    title: `${artwork.title} — Original ${artwork.categoryName} Mandala`,
    description: artwork.description.slice(0, 160),
    alternates: { canonical: `/gallery/${artwork.slug}` },
    openGraph: {
      type: "website",
      title: `${artwork.title} — Original ${artwork.categoryName} Mandala`,
      description: artwork.description.slice(0, 160),
      ...(image ? { images: [{ url: image, alt: artwork.title }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: `${artwork.title} — Original ${artwork.categoryName} Mandala`,
      description: artwork.description.slice(0, 160),
      ...(image ? { images: [image] } : {}),
    },
  };
}

async function ArtworkContent({ params }: { params: Params }) {
  const [{ slug }, region] = await Promise.all([params, resolveVisitorRegion()]);
  const artwork = await getArtworkBySlug(slug, region);
  if (!artwork) notFound();

  const related = (
    await searchArtworks({ categorySlug: artwork.categorySlug, regionCode: region })
  )
    .filter((w) => w.id !== artwork.id)
    .slice(0, 3);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdString(artworkJsonLd(artwork)) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdString(
            breadcrumbJsonLd([
              { name: "Gallery", path: "/gallery" },
              { name: artwork.categoryName, path: `/gallery?category=${artwork.categorySlug}` },
              { name: artwork.title, path: `/gallery/${artwork.slug}` },
            ]),
          ),
        }}
      />
      <nav aria-label="Breadcrumb" className="mb-10 text-[0.68rem] tracking-[0.2em] text-ink-faint uppercase">
        <TransitionLink href="/gallery" className="transition-colors hover:text-accent-deep">
          Gallery
        </TransitionLink>
        <span className="mx-2.5">/</span>
        <TransitionLink
          href={`/gallery?category=${artwork.categorySlug}`}
          className="transition-colors hover:text-accent-deep"
        >
          {artwork.categoryName}
        </TransitionLink>
        <span className="mx-2.5">/</span>
        <span className="text-ink-muted">{artwork.title}</span>
      </nav>

      <div className="grid gap-12 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
        <FadeUp distance={24}>
          <ArtworkGallery images={artwork.images} title={artwork.title} />
        </FadeUp>

        <div className="lg:sticky lg:top-28 lg:self-start">
          <p className="kicker">{artwork.categoryName} mandala</p>
          <h1 className="font-display mt-3 text-4xl leading-tight text-ink sm:text-5xl">
            {artwork.title}
          </h1>

          <p className="mt-6 text-base leading-relaxed text-ink-muted">{artwork.description}</p>

          <dl className="mt-7 grid grid-cols-2 gap-x-6 gap-y-4 border-y border-border py-6 text-sm sm:grid-cols-3">
            {artwork.medium && (
              <div>
                <dt className="text-[0.62rem] tracking-[0.22em] text-ink-faint uppercase">Medium</dt>
                <dd className="mt-1 text-ink">{artwork.medium}</dd>
              </div>
            )}
            {artwork.dimensions && (
              <div>
                <dt className="text-[0.62rem] tracking-[0.22em] text-ink-faint uppercase">Size</dt>
                <dd className="mt-1 text-ink">{artwork.dimensions}</dd>
              </div>
            )}
            {artwork.year && (
              <div>
                <dt className="text-[0.62rem] tracking-[0.22em] text-ink-faint uppercase">Year</dt>
                <dd className="mt-1 text-ink">{artwork.year}</dd>
              </div>
            )}
          </dl>

          <div className="mt-8">
            <PurchasePanel artwork={artwork} />
          </div>

          {artwork.tags.length > 0 && (
            <div className="mt-8 flex flex-wrap gap-2">
              {artwork.tags.map((tag) => (
                <TransitionLink
                  key={tag.slug}
                  href={`/gallery?q=${encodeURIComponent(tag.name)}`}
                  className="rounded-full border border-border px-3.5 py-1.5 text-xs text-ink-muted transition-colors hover:border-accent hover:text-accent-deep"
                >
                  {tag.name}
                </TransitionLink>
              ))}
            </div>
          )}
        </div>
      </div>

      {artwork.story && (
        <FadeUp className="mx-auto mt-24 max-w-3xl text-center">
          <p className="kicker">The story within</p>
          <p className="font-display-italic mt-6 text-xl leading-relaxed text-ink sm:text-2xl">
            {artwork.story}
          </p>
        </FadeUp>
      )}

      {related.length > 0 && (
        <div className="mt-28">
          <div className="mb-10 flex items-end justify-between gap-6">
            <h2 className="font-display text-3xl text-ink">From the same circle</h2>
            <TransitionLink
              href={`/gallery?category=${artwork.categorySlug}`}
              className="group inline-flex items-center gap-3 text-sm font-medium tracking-[0.14em] text-accent-deep uppercase"
            >
              See all {artwork.categoryName}
              <span className="h-px w-8 bg-accent transition-all duration-400 group-hover:w-14" />
            </TransitionLink>
          </div>
          <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((work) => (
              <ArtworkCard key={work.id} artwork={work} />
            ))}
          </div>
        </div>
      )}
    </>
  );
}

function DetailSkeleton() {
  return (
    <div className="grid animate-pulse gap-12 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
      <div className="aspect-square rounded-md bg-background-deep" />
      <div className="space-y-5">
        <div className="h-4 w-32 rounded-sm bg-background-deep" />
        <div className="h-12 w-3/4 rounded-sm bg-background-deep" />
        <div className="h-24 rounded-sm bg-background-deep" />
        <div className="h-14 rounded-full bg-background-deep" />
      </div>
    </div>
  );
}

export default function ArtworkPage({ params }: { params: Params }) {
  return (
    <section className="bg-background pt-32 pb-28 sm:pt-36">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Suspense fallback={<DetailSkeleton />}>
          <ArtworkContent params={params} />
        </Suspense>
      </div>
    </section>
  );
}
