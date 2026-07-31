import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/session";
import { getCategoriesForStudio } from "@/lib/studio/queries";
import { StudioPageHeader } from "@/components/studio/page-header";
import { CategoryRow, NewCategoryForm } from "@/components/studio/category-list";

export default function StudioCategoriesPage() {
  return (
    <div className="mx-auto w-full max-w-4xl px-6 pt-36 pb-24 sm:px-8">
      <Suspense fallback={<p className="kicker">Loading…</p>}>
        <CategoriesContent />
      </Suspense>
    </div>
  );
}

async function CategoriesContent() {
  await requireAdmin();
  const categories = await getCategoriesForStudio();

  return (
    <div className="flex flex-col gap-8">
      <StudioPageHeader
        kicker="Artist Studio"
        title="Categories"
        description="Organise the collection into browsable groups."
      />
      <div className="flex flex-col gap-6">
        <div className="flex flex-col">
          {categories.length === 0 ? (
            <p className="py-6 text-sm text-ink-muted">No categories yet — add the first one below.</p>
          ) : (
            categories.map((category) => <CategoryRow key={category.id} category={category} />)
          )}
        </div>
        <NewCategoryForm />
      </div>
    </div>
  );
}
