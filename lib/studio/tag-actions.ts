"use server";

import { updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { tagFieldsSchema } from "@/lib/studio/validation";
import { slugify } from "@/lib/studio/slug";
import { friendlyDbError } from "@/lib/studio/db-errors";

export interface TagActionState {
  error?: string;
  success?: boolean;
}

function parseTagForm(formData: FormData) {
  const name = String(formData.get("name") ?? "");
  const rawSlug = String(formData.get("slug") ?? "").trim();
  return tagFieldsSchema.safeParse({ name, slug: rawSlug || slugify(name) });
}

export async function createTagAction(
  _prevState: TagActionState,
  formData: FormData,
): Promise<TagActionState> {
  await requireAdmin();

  const parsed = parseTagForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form and try again." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("tags")
    .insert({ name: parsed.data.name, slug: parsed.data.slug });
  if (error) {
    return { error: friendlyDbError(error, { conflict: "A tag with that name or slug already exists." }) };
  }

  updateTag("artworks");
  return { success: true };
}

export async function updateTagAction(
  _prevState: TagActionState,
  formData: FormData,
): Promise<TagActionState> {
  await requireAdmin();

  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "Missing tag id." };

  const parsed = parseTagForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form and try again." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("tags")
    .update({ name: parsed.data.name, slug: parsed.data.slug })
    .eq("id", id);
  if (error) {
    return { error: friendlyDbError(error, { conflict: "A tag with that name or slug already exists." }) };
  }

  updateTag("artworks");
  return { success: true };
}

export async function deleteTagAction(id: string): Promise<{ error?: string }> {
  await requireAdmin();
  if (!id) return { error: "Missing tag id." };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("tags").delete().eq("id", id);
  if (error) {
    return { error: friendlyDbError(error, {}) };
  }

  updateTag("artworks");
  return {};
}

/**
 * Imperative variant used by the artwork form's inline "create new tag"
 * control — called directly (not via <form action>) so the main artwork
 * form isn't submitted just to mint a tag.
 */
export async function createTagQuickAction(
  name: string,
): Promise<{ error?: string; tag?: { id: string; slug: string; name: string } }> {
  await requireAdmin();

  const parsed = tagFieldsSchema.safeParse({ name, slug: slugify(name) });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please enter a valid tag name." };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("tags")
    .insert({ name: parsed.data.name, slug: parsed.data.slug })
    .select("id, slug, name")
    .single();
  if (error) {
    return { error: friendlyDbError(error, { conflict: "A tag with that name already exists." }) };
  }

  return { tag: data };
}
