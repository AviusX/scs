import type { ArtworkDetail } from "@/lib/data/types";
import { resolveImageUrl } from "@/lib/images/resolve";

const SITE_NAME = "Sacred Circles of the Soul";

export function siteUrl(): string {
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}

/** The artist entity — referenced from the website and every artwork. */
export function personJsonLd() {
  return {
    "@type": "Person",
    "@id": `${siteUrl()}/#artist`,
    name: "Ruby Bhatnagar",
    alternateName: ["Roohi Ek Ardaas", "Roohi", "Neeta Bhatnagar"],
    jobTitle: "Mandala Artist",
    description:
      "Mandala artist painting one-of-a-kind sacred geometry originals — ornate, traditional, dot, and thematic mandalas.",
    url: `${siteUrl()}/about`,
    knowsAbout: ["Mandala art", "Sacred geometry", "Dot mandala", "Spiritual art"],
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${siteUrl()}/#website`,
        url: siteUrl(),
        name: SITE_NAME,
        description:
          "Original mandala paintings by Ruby Bhatnagar “Roohi Ek Ardaas”. One-of-a-kind sacred geometry originals available to collect.",
        publisher: { "@id": `${siteUrl()}/#artist` },
      },
      personJsonLd(),
    ],
  };
}

export function artworkJsonLd(artwork: ArtworkDetail) {
  const url = `${siteUrl()}/gallery/${artwork.slug}`;
  const images = artwork.images
    .map((img) => resolveImageUrl(img))
    .filter((src): src is string => Boolean(src));

  return {
    "@context": "https://schema.org",
    "@type": ["Product", "VisualArtwork"],
    "@id": `${url}#artwork`,
    url,
    name: artwork.title,
    description: artwork.description,
    ...(images.length > 0 ? { image: images } : {}),
    artform: "Painting",
    artMedium: artwork.medium ?? undefined,
    ...(artwork.dimensions ? { size: artwork.dimensions } : {}),
    ...(artwork.year ? { dateCreated: String(artwork.year) } : {}),
    creator: personJsonLd(),
    category: `${artwork.categoryName} Mandala`,
    ...(artwork.price
      ? {
          offers: {
            "@type": "Offer",
            url,
            price: (artwork.price.amountMinor / 100).toFixed(2),
            priceCurrency: artwork.price.currency.toUpperCase(),
            availability:
              artwork.status === "available"
                ? "https://schema.org/InStock"
                : artwork.status === "reserved"
                  ? "https://schema.org/LimitedAvailability"
                  : "https://schema.org/SoldOut",
            itemCondition: "https://schema.org/NewCondition",
            seller: { "@id": `${siteUrl()}/#artist` },
          },
        }
      : {}),
  };
}

export function breadcrumbJsonLd(
  crumbs: { name: string; path: string }[],
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: `${siteUrl()}${crumb.path}`,
    })),
  };
}

/** Renders a JSON-LD payload for a <script type="application/ld+json"> tag. */
export function jsonLdString(data: unknown): string {
  // '<' escaped to keep the inline script XSS-safe.
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
