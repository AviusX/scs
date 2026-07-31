"use client";

import Image from "next/image";
import { useRef, useState, useTransition } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  addArtworkImageAction,
  deleteArtworkImageAction,
  reorderArtworkImagesAction,
  updateArtworkImageAltAction,
} from "@/lib/studio/artwork-image-actions";
import { resolveImageUrl } from "@/lib/images/resolve";
import type { StudioArtworkImage } from "@/lib/studio/types";

const BUCKET = "artwork-images";

interface ArtworkImageManagerProps {
  artworkId: string;
  images: StudioArtworkImage[];
}

export function ArtworkImageManager({ artworkId, images }: ArtworkImageManagerProps) {
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [, startReorder] = useTransition();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const sorted = [...images].sort((a, b) => a.position - b.position);

  async function handleUpload(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploadError(null);
    setUploading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      for (const file of Array.from(files)) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const path = `artworks/${artworkId}/${Date.now()}-${safeName}`;
        const { error: uploadErr } = await supabase.storage.from(BUCKET).upload(path, file, {
          cacheControl: "3600",
          upsert: false,
        });
        if (uploadErr) {
          setUploadError(`Could not upload "${file.name}": ${uploadErr.message}`);
          continue;
        }
        const { data: publicUrlData } = supabase.storage.from(BUCKET).getPublicUrl(path);
        const result = await addArtworkImageAction({
          artworkId,
          storagePath: path,
          publicUrl: publicUrlData.publicUrl,
          alt: file.name.replace(/\.[^.]+$/, ""),
        });
        if (result.error) {
          setUploadError(result.error);
        }
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Something went wrong while uploading.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function moveImage(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= sorted.length) return;
    const reordered = [...sorted];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(target, 0, moved);
    const orderedIds = reordered.map((img) => img.id);
    startReorder(async () => {
      await reorderArtworkImagesAction(artworkId, orderedIds);
    });
  }

  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="kicker">Images</p>
        <label className="cursor-pointer rounded-full border border-border-strong px-5 py-2.5 text-xs tracking-[0.1em] text-ink uppercase transition-colors hover:border-accent">
          {uploading ? "Uploading…" : "Upload images"}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            disabled={uploading}
            className="hidden"
            onChange={(e) => handleUpload(e.target.files)}
          />
        </label>
      </div>

      {uploadError && <p className="text-sm text-danger">{uploadError}</p>}

      {sorted.length === 0 ? (
        <p className="text-sm text-ink-muted">No images yet. Upload the first one above.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sorted.map((image, index) => (
            <ArtworkImageCard
              key={image.id}
              image={image}
              isFirst={index === 0}
              isLast={index === sorted.length - 1}
              onMoveUp={() => moveImage(index, -1)}
              onMoveDown={() => moveImage(index, 1)}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function ArtworkImageCard({
  image,
  isFirst,
  isLast,
  onMoveUp,
  onMoveDown,
}: {
  image: StudioArtworkImage;
  isFirst: boolean;
  isLast: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
}) {
  const [alt, setAlt] = useState(image.alt);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const url = resolveImageUrl({
    storageProvider: image.storageProvider,
    storagePath: image.storagePath,
    publicUrl: image.publicUrl,
  });

  function saveAlt() {
    setError(null);
    startTransition(async () => {
      const result = await updateArtworkImageAltAction(image.id, alt);
      if (result.error) setError(result.error);
    });
  }

  function remove() {
    if (typeof window !== "undefined" && !window.confirm("Delete this image? This cannot be undone.")) return;
    setError(null);
    startTransition(async () => {
      const result = await deleteArtworkImageAction(image.id);
      if (result.error) setError(result.error);
    });
  }

  return (
    <div className="flex flex-col gap-3 rounded-md border border-border bg-surface p-4">
      <div className="relative aspect-square overflow-hidden rounded-sm bg-background-deep">
        {url && <Image src={url} alt={image.alt} fill sizes="240px" className="object-cover" />}
      </div>
      <input
        value={alt}
        onChange={(e) => setAlt(e.target.value)}
        placeholder="Alt text"
        className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
      />
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onMoveUp}
            disabled={isFirst}
            className="text-ink-faint uppercase tracking-[0.1em] transition-colors hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
          >
            Up
          </button>
          <button
            type="button"
            onClick={onMoveDown}
            disabled={isLast}
            className="text-ink-faint uppercase tracking-[0.1em] transition-colors hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
          >
            Down
          </button>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={saveAlt}
            disabled={pending}
            className="text-accent-deep uppercase tracking-[0.1em] transition-colors hover:text-primary-deep disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? "Saving…" : "Save"}
          </button>
          <button
            type="button"
            onClick={remove}
            disabled={pending}
            className="text-ink-faint uppercase tracking-[0.1em] transition-colors hover:text-danger disabled:cursor-not-allowed disabled:opacity-60"
          >
            Delete
          </button>
        </div>
      </div>
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}
