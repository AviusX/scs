"use client";

import { useActionState, useMemo, useState, useTransition } from "react";
import { upsertArtworkAction, type ArtworkActionState } from "@/lib/studio/artwork-actions";
import { createTagQuickAction } from "@/lib/studio/tag-actions";
import { slugify } from "@/lib/studio/slug";
import { minorToMajorUnits } from "@/lib/pricing/format";
import { Field, inputClass, textareaClass, selectClass, checkboxRowClass } from "@/components/studio/form-controls";
import type { StudioArtworkDetail, StudioCategory, StudioRegion, StudioTag } from "@/lib/studio/types";

/**
 * Kept as a client-local literal (mirroring lib/studio/validation.ts) rather
 * than importing from validation.ts, which pulls db/schema.ts — and with it
 * drizzle-orm — into this "use client" bundle.
 */
const EDITABLE_ARTWORK_STATUSES = ["available", "sold"] as const;

interface ArtworkFormProps {
  categories: StudioCategory[];
  tags: StudioTag[];
  regions: StudioRegion[];
  artwork: StudioArtworkDetail | null;
}

const initialState: ArtworkActionState = {};

interface PricePayloadEntry {
  regionId: string;
  amountMajor: number | null;
}

export function ArtworkForm({ categories, tags, regions, artwork }: ArtworkFormProps) {
  const isEdit = Boolean(artwork);
  const [state, formAction, pending] = useActionState(upsertArtworkAction, initialState);

  const [title, setTitle] = useState(artwork?.title ?? "");
  const [slug, setSlug] = useState(artwork?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(isEdit);

  const [availableTags, setAvailableTags] = useState<StudioTag[]>(tags);
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>(artwork?.tagIds ?? []);
  const [newTagName, setNewTagName] = useState("");
  const [tagError, setTagError] = useState<string | null>(null);
  const [tagPending, startTagTransition] = useTransition();

  const [prices, setPrices] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const price of artwork?.prices ?? []) {
      initial[price.regionId] = String(minorToMajorUnits(price.amountMinor, price.currency));
    }
    return initial;
  });

  const isReserved = artwork?.status === "reserved";

  function onTitleChange(value: string) {
    setTitle(value);
    if (!slugTouched) setSlug(slugify(value));
  }

  function onAddTag() {
    const name = newTagName.trim();
    if (!name) return;
    setTagError(null);
    startTagTransition(async () => {
      const result = await createTagQuickAction(name);
      if (result.error || !result.tag) {
        setTagError(result.error ?? "Could not create the tag.");
        return;
      }
      const created = result.tag;
      setAvailableTags((prev) => [...prev, created]);
      setSelectedTagIds((prev) => [...prev, created.id]);
      setNewTagName("");
    });
  }

  function toggleTag(id: string) {
    setSelectedTagIds((prev) => (prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]));
  }

  const pricesPayload = useMemo<PricePayloadEntry[]>(
    () =>
      regions.map((region) => {
        const raw = prices[region.id];
        const amount = raw && raw.trim() !== "" ? Number(raw) : null;
        return { regionId: region.id, amountMajor: amount !== null && !Number.isNaN(amount) ? amount : null };
      }),
    [prices, regions],
  );

  return (
    <form action={formAction} className="flex flex-col gap-10">
      {artwork && <input type="hidden" name="id" value={artwork.id} />}
      <input type="hidden" name="currentStatus" value={artwork?.status ?? "available"} />
      <input type="hidden" name="tagIds" value={JSON.stringify(selectedTagIds)} />
      <input type="hidden" name="prices" value={JSON.stringify(pricesPayload)} />

      <section className="grid gap-6 sm:grid-cols-2">
        <Field label="Title">
          <input
            name="title"
            required
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            className={inputClass}
          />
        </Field>
        <Field label="Slug" hint="Used in the public URL — lowercase, hyphenated.">
          <input
            name="slug"
            required
            value={slug}
            onChange={(e) => {
              setSlug(slugify(e.target.value));
              setSlugTouched(true);
            }}
            className={inputClass}
          />
        </Field>
      </section>

      <section className="grid gap-6 sm:grid-cols-3">
        <Field label="Category">
          <select name="categoryId" defaultValue={artwork?.categoryId ?? ""} required className={selectClass}>
            <option value="" disabled>
              Choose a category
            </option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Medium">
          <input name="medium" defaultValue={artwork?.medium ?? ""} placeholder="Acrylic on MDF" className={inputClass} />
        </Field>
        <Field label="Dimensions">
          <input name="dimensions" defaultValue={artwork?.dimensions ?? ""} placeholder="20 inches" className={inputClass} />
        </Field>
        <Field label="Year">
          <input name="year" type="number" defaultValue={artwork?.year ?? ""} className={inputClass} />
        </Field>
        <Field label="Status">
          {isReserved ? (
            <div className={`${inputClass} flex items-center text-ink-muted`}>
              Reserved
              {artwork?.reservedUntil ? ` until ${new Date(artwork.reservedUntil).toLocaleString()}` : ""} — managed
              automatically
            </div>
          ) : (
            <select name="status" defaultValue={artwork?.status ?? "available"} className={selectClass}>
              {EDITABLE_ARTWORK_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status === "available" ? "Available" : "Sold"}
                </option>
              ))}
            </select>
          )}
        </Field>
        <div className="flex flex-col justify-center gap-3">
          <label className={checkboxRowClass}>
            <input type="checkbox" name="isPublished" defaultChecked={artwork?.isPublished ?? false} />
            Published
          </label>
          <label className={checkboxRowClass}>
            <input type="checkbox" name="isFeatured" defaultChecked={artwork?.isFeatured ?? false} />
            Featured
          </label>
        </div>
      </section>

      <section className="flex flex-col gap-6">
        <Field label="Description">
          <textarea name="description" defaultValue={artwork?.description ?? ""} className={textareaClass} />
        </Field>
        <Field label="Story" hint="Shown as the artist's note on the artwork page.">
          <textarea name="story" defaultValue={artwork?.story ?? ""} className={`${textareaClass} min-h-40`} />
        </Field>
      </section>

      <section className="flex flex-col gap-4">
        <p className="kicker">Tags</p>
        <div className="flex flex-wrap gap-2">
          {availableTags.map((tag) => {
            const active = selectedTagIds.includes(tag.id);
            return (
              <button
                key={tag.id}
                type="button"
                onClick={() => toggleTag(tag.id)}
                className={`rounded-full border px-3.5 py-1.5 text-xs transition-colors ${
                  active
                    ? "border-accent bg-accent-soft/50 text-accent-deep"
                    : "border-border text-ink-muted hover:border-accent"
                }`}
              >
                {tag.name}
              </button>
            );
          })}
          {availableTags.length === 0 && <p className="text-sm text-ink-faint">No tags yet — add one below.</p>}
        </div>
        <div className="flex items-center gap-3">
          <input
            value={newTagName}
            onChange={(e) => setNewTagName(e.target.value)}
            placeholder="New tag name"
            className={`${inputClass} max-w-xs`}
          />
          <button
            type="button"
            onClick={onAddTag}
            disabled={tagPending || !newTagName.trim()}
            className="rounded-full border border-border-strong px-4 py-2 text-xs tracking-[0.1em] text-ink uppercase transition-colors hover:border-accent disabled:cursor-not-allowed disabled:opacity-60"
          >
            {tagPending ? "Adding…" : "Add tag"}
          </button>
        </div>
        {tagError && <p className="text-sm text-danger">{tagError}</p>}
      </section>

      <section className="flex flex-col gap-4">
        <p className="kicker">Prices by region</p>
        <p className="text-sm text-ink-muted">Leave a region blank to hide this piece from that region&apos;s pricing.</p>
        <div className="overflow-hidden rounded-md border border-border">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-background-deep text-[0.65rem] tracking-[0.14em] text-ink-faint uppercase">
              <tr>
                <th className="px-5 py-3">Region</th>
                <th className="px-5 py-3">Currency</th>
                <th className="px-5 py-3">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {regions.map((region) => (
                <tr key={region.id}>
                  <td className="px-5 py-3 text-ink">
                    {region.name} <span className="text-ink-faint">({region.code})</span>
                  </td>
                  <td className="px-5 py-3 text-ink-muted uppercase">{region.currency}</td>
                  <td className="px-5 py-3">
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={prices[region.id] ?? ""}
                      onChange={(e) => setPrices((prev) => ({ ...prev, [region.id]: e.target.value }))}
                      placeholder="—"
                      className={`${inputClass} w-32`}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {state.error && <p className="text-sm text-danger">{state.error}</p>}
      {state.success && <p className="text-sm text-success">Saved.</p>}

      <div>
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-primary px-8 py-3.5 text-sm font-medium tracking-wide text-on-primary transition-colors hover:bg-primary-deep disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? "Saving…" : isEdit ? "Save changes" : "Create artwork"}
        </button>
      </div>
    </form>
  );
}
