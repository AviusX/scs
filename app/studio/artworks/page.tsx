import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { requireAdmin } from "@/lib/auth/session";
import { getArtworksListForStudio } from "@/lib/studio/queries";
import { deleteArtworkAction } from "@/lib/studio/artwork-actions";
import { StudioPageHeader } from "@/components/studio/page-header";
import { ArtworkStatusBadge } from "@/components/studio/status-badge";
import { DeleteButton } from "@/components/studio/delete-button";

export default function StudioArtworksPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-6 pt-36 pb-24 sm:px-8">
      <Suspense fallback={<p className="kicker">Loading artworks…</p>}>
        <ArtworksList />
      </Suspense>
    </div>
  );
}

async function ArtworksList() {
  await requireAdmin();
  const artworks = await getArtworksListForStudio();

  return (
    <div className="flex flex-col gap-8">
      <StudioPageHeader
        kicker="Artist Studio"
        title="Artworks"
        description={`${artworks.length} original${artworks.length === 1 ? "" : "s"} in the collection.`}
      >
        <Link
          href="/studio/artworks/new"
          className="rounded-full bg-primary px-6 py-3 text-sm font-medium tracking-wide text-on-primary transition-colors hover:bg-primary-deep"
        >
          New artwork
        </Link>
      </StudioPageHeader>

      <div className="overflow-hidden rounded-md border border-border">
        {artworks.length === 0 ? (
          <p className="p-8 text-sm text-ink-muted">No artworks yet. Create your first one.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-background-deep text-[0.65rem] tracking-[0.14em] text-ink-faint uppercase">
              <tr>
                <th className="px-5 py-3">Artwork</th>
                <th className="px-5 py-3">Category</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Published</th>
                <th className="px-5 py-3">Featured</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {artworks.map((artwork) => (
                <tr key={artwork.id}>
                  <td className="px-5 py-3">
                    <Link href={`/studio/artworks/${artwork.id}`} className="group flex items-center gap-3">
                      <span className="relative block size-12 shrink-0 overflow-hidden rounded-sm bg-background-deep">
                        {artwork.thumbnailUrl && (
                          <Image src={artwork.thumbnailUrl} alt="" fill sizes="48px" className="object-cover" />
                        )}
                      </span>
                      <span className="font-display text-base text-ink transition-colors group-hover:text-accent-deep">
                        {artwork.title}
                      </span>
                    </Link>
                  </td>
                  <td className="px-5 py-3 text-ink-muted">{artwork.categoryName}</td>
                  <td className="px-5 py-3">
                    <ArtworkStatusBadge status={artwork.status} />
                  </td>
                  <td className="px-5 py-3 text-ink-muted">{artwork.isPublished ? "Yes" : "—"}</td>
                  <td className="px-5 py-3 text-ink-muted">{artwork.isFeatured ? "Yes" : "—"}</td>
                  <td className="px-5 py-3 text-right">
                    <div className="flex items-center justify-end gap-4">
                      <Link
                        href={`/studio/artworks/${artwork.id}`}
                        className="text-xs tracking-[0.12em] text-accent-deep uppercase transition-colors hover:text-primary-deep"
                      >
                        Edit
                      </Link>
                      <DeleteButton
                        id={artwork.id}
                        action={deleteArtworkAction}
                        confirmLabel={`Delete "${artwork.title}"? This cannot be undone.`}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
