"use client";

import { useActionState } from "react";
import { signInAction, type SignInState } from "@/lib/auth/actions";

const initialState: SignInState = {};

export function LoginForm() {
  const [state, action, pending] = useActionState(signInAction, initialState);

  return (
    <form action={action} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <label htmlFor="email" className="text-xs tracking-[0.14em] text-ink-muted uppercase">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="you@example.com"
          className="rounded-md border border-border bg-surface px-4 py-3 text-ink placeholder:text-ink-faint focus:border-accent focus:outline-none"
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="password" className="text-xs tracking-[0.14em] text-ink-muted uppercase">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          placeholder="••••••••"
          className="rounded-md border border-border bg-surface px-4 py-3 text-ink placeholder:text-ink-faint focus:border-accent focus:outline-none"
        />
      </div>

      {state.error ? (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="mt-2 rounded-full bg-primary px-6 py-3 text-sm font-medium tracking-wide text-on-primary transition-colors hover:bg-primary-deep disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Entering…" : "Enter the Studio"}
      </button>
    </form>
  );
}
