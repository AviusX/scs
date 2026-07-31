"use server";

import { updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { categoryFieldsSchema } from "@/lib/studio/validation";
import { slugify } from "@/lib/studio/slug";
import { friendlyDbError } from "@/lib/studio/db-errors";

export interface CategoryActionState {
  error?: string;
  success?: boolean;
}

function parseCategoryForm(formData: FormData) {
  const name = String(formData.get("name") ?? "");
  const rawSlug = String(formData.get("slug") ?? "").trim();
  return categoryFieldsSchema.safeParse({
    name,
    slug: rawSlug || slugify(name),
    description: formData.get("description") ?? "",
  });
}

export async function createCategoryAction(
  _prevState: CategoryActionState,
  formData: FormData,
): Promise<CategoryActionState> {
  await requireAdmin();

  const parsed = parseCategoryForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form and try again." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("categories").insert({
    name: parsed.data.name,
    slug: parsed.data.slug,
    description: parsed.data.description || null,
  });
  if (error) {
    return {
      error: friendlyDbError(error, {
        conflict: "A category with that name or slug already exists.",
      }),
    };
  }

  updateTag("categories");
  return { success: true };
}

export async function updateCategoryAction(
  _prevState: CategoryActionState,
  formData: FormData,
): Promise<CategoryActionState> {
  await requireAdmin();

  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "Missing category id." };

  const parsed = parseCategoryForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form and try again." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("categories")
    .update({
      name: parsed.data.name,
      slug: parsed.data.slug,
      description: parsed.data.description || null,
    })
    .eq("id", id);
  if (error) {
    return {
      error: friendlyDbError(error, {
        conflict: "A category with that name or slug already exists.",
      }),
    };
  }

  updateTag("categories");
  updateTag("artworks");
  return { success: true };
}

export async function deleteCategoryAction(id: string): Promise<{ error?: string }> {
  await requireAdmin();
  if (!id) return { error: "Missing category id." };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("categories").delete().eq("id", id);
  if (error) {
    return {
      error: friendlyDbError(error, {
        restrict: "This category still has artworks in it. Move or delete those artworks first.",
      }),
    };
  }

  updateTag("categories");
  return {};
}
