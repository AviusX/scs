"use client";

import { useActionState, useEffect, useRef } from "react";
import {
  createCategoryAction,
  deleteCategoryAction,
  updateCategoryAction,
  type CategoryActionState,
} from "@/lib/studio/category-actions";
import { DeleteButton } from "@/components/studio/delete-button";
import { inputClass } from "@/components/studio/form-controls";
import type { StudioCategory } from "@/lib/studio/types";

const initialState: CategoryActionState = {};

export function CategoryRow({ category }: { category: StudioCategory }) {
  const [state, formAction, pending] = useActionState(updateCategoryAction, initialState);

  return (
    <form
      action={formAction}
      className="grid grid-cols-1 gap-3 border-b border-border py-5 sm:grid-cols-[1fr_1fr_2fr_auto] sm:items-center sm:gap-4"
    >
      <input type="hidden" name="id" value={category.id} />
      <input name="name" defaultValue={category.name} required className={inputClass} placeholder="Name" />
      <input name="slug" defaultValue={category.slug} required className={inputClass} placeholder="slug" />
      <input
        name="description"
        defaultValue={category.description ?? ""}
        className={inputClass}
        placeholder="Description"
      />
      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className="text-xs tracking-[0.12em] text-accent-deep uppercase transition-colors hover:text-primary-deep disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save"}
        </button>
        <DeleteButton id={category.id} action={deleteCategoryAction} confirmLabel={`Delete "${category.name}"?`} />
      </div>
      {state.error && <p className="text-sm text-danger sm:col-span-4">{state.error}</p>}
    </form>
  );
}

export function NewCategoryForm() {
  const [state, formAction, pending] = useActionState(createCategoryAction, initialState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.success) formRef.current?.reset();
  }, [state]);

  return (
    <form
      ref={formRef}
      action={formAction}
      className="grid grid-cols-1 gap-3 rounded-md border border-dashed border-border-strong p-5 sm:grid-cols-[1fr_1fr_2fr_auto] sm:items-center sm:gap-4"
    >
      <input name="name" required className={inputClass} placeholder="New category name" />
      <input name="slug" className={inputClass} placeholder="slug (optional)" />
      <input name="description" className={inputClass} placeholder="Description (optional)" />
      <button
        type="submit"
        disabled={pending}
        className="rounded-full bg-primary px-5 py-2.5 text-xs tracking-[0.1em] text-on-primary uppercase transition-colors hover:bg-primary-deep disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Adding…" : "Add"}
      </button>
      {state.error && <p className="text-sm text-danger sm:col-span-4">{state.error}</p>}
    </form>
  );
}
