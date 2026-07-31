"use client";

import { useActionState, useEffect, useRef } from "react";
import {
  createTestimonialAction,
  deleteTestimonialAction,
  updateTestimonialAction,
  type TestimonialActionState,
} from "@/lib/studio/testimonial-actions";
import { DeleteButton } from "@/components/studio/delete-button";
import { checkboxRowClass, inputClass, textareaClass } from "@/components/studio/form-controls";
import type { StudioTestimonial } from "@/lib/studio/types";

const initialState: TestimonialActionState = {};
const RATINGS = [1, 2, 3, 4, 5];

export function TestimonialRow({ testimonial }: { testimonial: StudioTestimonial }) {
  const [state, formAction, pending] = useActionState(updateTestimonialAction, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-3 border-b border-border py-6">
      <input type="hidden" name="id" value={testimonial.id} />
      <div className="grid gap-3 sm:grid-cols-2">
        <input name="author" defaultValue={testimonial.author} required className={inputClass} placeholder="Author" />
        <input name="location" defaultValue={testimonial.location ?? ""} className={inputClass} placeholder="Location" />
      </div>
      <textarea name="quote" defaultValue={testimonial.quote} required className={textareaClass} placeholder="Quote" />
      <div className="flex flex-wrap items-center gap-5">
        <label className="flex items-center gap-2 text-sm text-ink-muted">
          Rating
          <select
            name="rating"
            defaultValue={testimonial.rating ? String(testimonial.rating) : ""}
            className={`${inputClass} w-auto`}
          >
            <option value="">None</option>
            {RATINGS.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm text-ink-muted">
          Position
          <input name="position" type="number" defaultValue={testimonial.position} className={`${inputClass} w-20`} />
        </label>
        <label className={checkboxRowClass}>
          <input type="checkbox" name="isPublished" defaultChecked={testimonial.isPublished} />
          Published
        </label>
        <button
          type="submit"
          disabled={pending}
          className="ml-auto text-xs tracking-[0.12em] text-accent-deep uppercase transition-colors hover:text-primary-deep disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save"}
        </button>
        <DeleteButton
          id={testimonial.id}
          action={deleteTestimonialAction}
          confirmLabel={`Delete the testimonial from ${testimonial.author}?`}
        />
      </div>
      {state.error && <p className="text-sm text-danger">{state.error}</p>}
    </form>
  );
}

export function NewTestimonialForm() {
  const [state, formAction, pending] = useActionState(createTestimonialAction, initialState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.success) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-3 rounded-md border border-dashed border-border-strong p-5">
      <p className="kicker">New testimonial</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <input name="author" required className={inputClass} placeholder="Author" />
        <input name="location" className={inputClass} placeholder="Location" />
      </div>
      <textarea name="quote" required className={textareaClass} placeholder="Quote" />
      <div className="flex flex-wrap items-center gap-5">
        <label className="flex items-center gap-2 text-sm text-ink-muted">
          Rating
          <select name="rating" defaultValue="" className={`${inputClass} w-auto`}>
            <option value="">None</option>
            {RATINGS.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm text-ink-muted">
          Position
          <input name="position" type="number" defaultValue={0} className={`${inputClass} w-20`} />
        </label>
        <label className={checkboxRowClass}>
          <input type="checkbox" name="isPublished" defaultChecked />
          Published
        </label>
        <button
          type="submit"
          disabled={pending}
          className="ml-auto rounded-full bg-primary px-5 py-2.5 text-xs tracking-[0.1em] text-on-primary uppercase transition-colors hover:bg-primary-deep disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? "Adding…" : "Add"}
        </button>
      </div>
      {state.error && <p className="text-sm text-danger">{state.error}</p>}
    </form>
  );
}
