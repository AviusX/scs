import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/session";
import { getCategoriesForStudio, getRegionsForStudio, getTagsForStudio } from "@/lib/studio/queries";
import { StudioPageHeader } from "@/components/studio/page-header";
import { ArtworkForm } from "@/components/studio/artwork-form";

export default function NewArtworkPage() {
  return (
    <div className="mx-auto w-full max-w-4xl px-6 pt-36 pb-24 sm:px-8">
      <Suspense fallback={<p className="kicker">Loading…</p>}>
        <NewArtworkContent />
      </Suspense>
    </div>
  );
}

async function NewArtworkContent() {
  await requireAdmin();
  const [categories, tags, regions] = await Promise.all([
    getCategoriesForStudio(),
    getTagsForStudio(),
    getRegionsForStudio(),
  ]);

  return (
    <div className="flex flex-col gap-10">
      <StudioPageHeader kicker="Artist Studio" title="New artwork" description="Add a new original to the collection." />
      <ArtworkForm categories={categories} tags={tags} regions={regions} artwork={null} />
    </div>
  );
}
