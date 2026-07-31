"use client";

import {
  createContext,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useRef,
} from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { gsap, prefersReducedMotion } from "@/lib/motion/gsap";

interface TransitionContextValue {
  navigate: (href: string, origin?: { x: number; y: number }) => void;
}

const TransitionContext = createContext<TransitionContextValue | null>(null);

/**
 * Radial page transitions: an indigo veil blooms out of the click point
 * (a circle — the mandala gesture), the route changes underneath it, and the
 * veil dissolves to reveal the new page.
 */
export function PageTransitionProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const veilRef = useRef<HTMLDivElement>(null);
  const pendingRef = useRef<string | null>(null);

  const navigate = useCallback(
    (href: string, origin?: { x: number; y: number }) => {
      // Runs in a click handler, so window is always available.
      if (href === window.location.pathname || pendingRef.current) return;
      const veil = veilRef.current;
      if (!veil || prefersReducedMotion()) {
        router.push(href);
        return;
      }

      pendingRef.current = href;
      const x = origin?.x ?? window.innerWidth / 2;
      const y = origin?.y ?? window.innerHeight / 2;
      const maxDim = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y),
      );

      gsap.set(veil, {
        clipPath: `circle(0px at ${x}px ${y}px)`,
        autoAlpha: 1,
        pointerEvents: "auto",
      });
      gsap.to(veil, {
        clipPath: `circle(${maxDim + 40}px at ${x}px ${y}px)`,
        duration: 0.62,
        ease: "power3.inOut",
        onComplete: () => {
          router.push(href);
          window.scrollTo(0, 0);
        },
      });
    },
    [router],
  );

  return (
    <TransitionContext.Provider value={{ navigate }}>
      {/* usePathname is request-bound under cacheComponents, so the dissolve
          watcher lives in its own Suspense boundary to keep the app shell
          prerenderable. */}
      <Suspense fallback={null}>
        <VeilDissolver veilRef={veilRef} pendingRef={pendingRef} />
      </Suspense>
      {children}
      <div
        ref={veilRef}
        aria-hidden
        className="pointer-events-none invisible fixed inset-0 z-[9000] bg-primary opacity-0"
      >
        <div className="flex h-full items-center justify-center">
          <div className="size-24 animate-slow-spin rounded-full border border-dashed border-accent/60 [animation-duration:6s]" />
        </div>
      </div>
    </TransitionContext.Provider>
  );
}

/** Dissolves the veil once the new route has rendered. */
function VeilDissolver({
  veilRef,
  pendingRef,
}: {
  veilRef: React.RefObject<HTMLDivElement | null>;
  pendingRef: React.RefObject<string | null>;
}) {
  const pathname = usePathname();

  useEffect(() => {
    if (!pendingRef.current) return;
    pendingRef.current = null;
    const veil = veilRef.current;
    if (!veil) return;
    gsap.to(veil, {
      autoAlpha: 0,
      duration: 0.55,
      delay: 0.08,
      ease: "power2.out",
      onComplete: () => {
        gsap.set(veil, { pointerEvents: "none", clipPath: "none" });
      },
    });
  }, [pathname, pendingRef, veilRef]);

  return null;
}

export function usePageTransition() {
  const ctx = useContext(TransitionContext);
  if (!ctx) throw new Error("usePageTransition must be used inside PageTransitionProvider");
  return ctx;
}

interface TransitionLinkProps extends React.ComponentProps<typeof Link> {
  href: string;
}

/** Drop-in Link that triggers the radial transition from the click origin. */
export function TransitionLink({ href, onClick, children, ...rest }: TransitionLinkProps) {
  const { navigate } = usePageTransition();

  return (
    <Link
      href={href}
      {...rest}
      onClick={(e) => {
        onClick?.(e);
        if (
          e.defaultPrevented ||
          e.metaKey ||
          e.ctrlKey ||
          e.shiftKey ||
          e.altKey ||
          (rest.target && rest.target !== "_self")
        ) {
          return;
        }
        e.preventDefault();
        navigate(href, { x: e.clientX, y: e.clientY });
      }}
    >
      {children}
    </Link>
  );
}
