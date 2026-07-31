import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/session";
import { getTagsForStudio } from "@/lib/studio/queries";
import { StudioPageHeader } from "@/components/studio/page-header";
import { NewTagForm, TagRow } from "@/components/studio/tag-list";

export default function StudioTagsPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-6 pt-36 pb-24 sm:px-8">
      <Suspense fallback={<p className="kicker">Loading…</p>}>
        <TagsContent />
      </Suspense>
    </div>
  );
}

async function TagsContent() {
  await requireAdmin();
  const tags = await getTagsForStudio();

  return (
    <div className="flex flex-col gap-8">
      <StudioPageHeader kicker="Artist Studio" title="Tags" description="Keep the shared vocabulary tidy." />
      <div className="flex flex-col gap-6">
        <div className="flex flex-col">
          {tags.length === 0 ? (
            <p className="py-6 text-sm text-ink-muted">No tags yet — add the first one below.</p>
          ) : (
            tags.map((tag) => <TagRow key={tag.id} tag={tag} />)
          )}
        </div>
        <NewTagForm />
      </div>
    </div>
  );
}
