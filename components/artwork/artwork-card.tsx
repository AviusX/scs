import Image from "next/image";
import type { ArtworkListItem } from "@/lib/data/types";
import { resolveImageUrl } from "@/lib/images/resolve";
import { formatPrice } from "@/lib/pricing/format";
import { TransitionLink } from "@/components/motion/page-transition";

interface ArtworkCardProps {
  artwork: ArtworkListItem;
  /** Pass true for above-the-fold cards */
  priority?: boolean;
  sizes?: string;
}

export function ArtworkCard({
  artwork,
  priority = false,
  sizes = "(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 30vw",
}: ArtworkCardProps) {
  const url = resolveImageUrl(artwork.image);
  const sold = artwork.status === "sold";

  return (
    <TransitionLink
      href={`/gallery/${artwork.slug}`}
      data-cursor-label="View"
      className="group block"
    >
      <div className="relative overflow-hidden rounded-md bg-background-deep">
        {/* Gold frame line that draws in on hover */}
        <span className="pointer-events-none absolute inset-3 z-10 rounded-sm border border-accent/0 transition-all duration-500 ease-out group-hover:border-accent/70" />

        <div className="relative aspect-square">
          {url ? (
            <Image
              src={url}
              alt={artwork.image?.alt || artwork.title}
              fill
              sizes={sizes}
              priority={priority}
              className={`object-cover transition-transform duration-700 ease-[var(--ease-bloom)] group-hover:scale-[1.045] ${
                sold ? "opacity-80 saturate-[0.75]" : ""
              }`}
            />
          ) : (
            <div className="flex size-full items-center justify-center text-ink-faint">
              <span className="font-display text-lg italic">{artwork.title}</span>
            </div>
          )}
        </div>

        {sold && (
          <span className="absolute top-5 right-5 z-10 rounded-full bg-primary/90 px-3.5 py-1.5 text-[0.62rem] font-semibold tracking-[0.22em] text-on-primary uppercase backdrop-blur-sm">
            Found a home
          </span>
        )}
      </div>

      <div className="mt-4 flex items-baseline justify-between gap-3 px-0.5">
        <div className="min-w-0">
          <h3 className="font-display truncate text-lg text-ink transition-colors duration-300 group-hover:text-accent-deep">
            {artwork.title}
          </h3>
          <p className="mt-0.5 text-[0.68rem] tracking-[0.22em] text-ink-faint uppercase">
            {artwork.categoryName}
          </p>
        </div>
        {artwork.price && (
          <p className={`shrink-0 text-sm ${sold ? "text-ink-faint line-through" : "text-ink-muted"}`}>
            {formatPrice(artwork.price.amountMinor, artwork.price.currency)}
          </p>
        )}
      </div>
    </TransitionLink>
  );
}
