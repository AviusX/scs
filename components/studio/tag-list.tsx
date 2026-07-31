"use client";

import { useActionState, useEffect, useRef } from "react";
import { createTagAction, deleteTagAction, updateTagAction, type TagActionState } from "@/lib/studio/tag-actions";
import { DeleteButton } from "@/components/studio/delete-button";
import { inputClass } from "@/components/studio/form-controls";
import type { StudioTag } from "@/lib/studio/types";

const initialState: TagActionState = {};

export function TagRow({ tag }: { tag: StudioTag }) {
  const [state, formAction, pending] = useActionState(updateTagAction, initialState);

  return (
    <form
      action={formAction}
      className="grid grid-cols-1 gap-3 border-b border-border py-4 sm:grid-cols-[1fr_1fr_auto] sm:items-center sm:gap-4"
    >
      <input type="hidden" name="id" value={tag.id} />
      <input name="name" defaultValue={tag.name} required className={inputClass} placeholder="Name" />
      <input name="slug" defaultValue={tag.slug} required className={inputClass} placeholder="slug" />
      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className="text-xs tracking-[0.12em] text-accent-deep uppercase transition-colors hover:text-primary-deep disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save"}
        </button>
        <DeleteButton id={tag.id} action={deleteTagAction} confirmLabel={`Delete tag "${tag.name}"?`} />
      </div>
      {state.error && <p className="text-sm text-danger sm:col-span-3">{state.error}</p>}
    </form>
  );
}

export function NewTagForm() {
  const [state, formAction, pending] = useActionState(createTagAction, initialState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.success) formRef.current?.reset();
  }, [state]);

  return (
    <form
      ref={formRef}
      action={formAction}
      className="grid grid-cols-1 gap-3 rounded-md border border-dashed border-border-strong p-5 sm:grid-cols-[1fr_1fr_auto] sm:items-center sm:gap-4"
    >
      <input name="name" required className={inputClass} placeholder="New tag name" />
      <input name="slug" className={inputClass} placeholder="slug (optional)" />
      <button
        type="submit"
        disabled={pending}
        className="rounded-full bg-primary px-5 py-2.5 text-xs tracking-[0.1em] text-on-primary uppercase transition-colors hover:bg-primary-deep disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Adding…" : "Add"}
      </button>
      {state.error && <p className="text-sm text-danger sm:col-span-3">{state.error}</p>}
    </form>
  );
}
