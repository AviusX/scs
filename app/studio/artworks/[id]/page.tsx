import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/session";
import {
  getArtworkForStudio,
  getCategoriesForStudio,
  getRegionsForStudio,
  getTagsForStudio,
} from "@/lib/studio/queries";
import { StudioPageHeader } from "@/components/studio/page-header";
import { ArtworkForm } from "@/components/studio/artwork-form";
import { ArtworkImageManager } from "@/components/studio/artwork-image-manager";

type Params = Promise<{ id: string }>;

export default function EditArtworkPage({ params }: { params: Params }) {
  return (
    <div className="mx-auto w-full max-w-4xl px-6 pt-36 pb-24 sm:px-8">
      <Suspense fallback={<p className="kicker">Loading…</p>}>
        <EditArtworkContent params={params} />
      </Suspense>
    </div>
  );
}

async function EditArtworkContent({ params }: { params: Params }) {
  await requireAdmin();
  const { id } = await params;
  const [artwork, categories, tags, regions] = await Promise.all([
    getArtworkForStudio(id),
    getCategoriesForStudio(),
    getTagsForStudio(),
    getRegionsForStudio(),
  ]);
  if (!artwork) notFound();

  return (
    <div className="flex flex-col gap-14">
      <StudioPageHeader kicker="Artist Studio" title={artwork.title} description="Edit this original and manage its images." />
      <ArtworkForm categories={categories} tags={tags} regions={regions} artwork={artwork} />
      <div className="hairline-gold" />
      <ArtworkImageManager artworkId={artwork.id} images={artwork.images} />
    </div>
  );
}
