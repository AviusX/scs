import { TransitionLink } from "@/components/motion/page-transition";
import { MandalaOrnament } from "@/components/ui/mandala-ornament";

export default function NotFound() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center px-6 pt-32 text-center">
      <div className="size-48 opacity-[0.18] md:size-64">
        <MandalaOrnament seed={404} rings={7} className="animate-slow-spin" />
      </div>
      <p className="kicker mt-10">Lost in the circle</p>
      <h1 className="mt-4 font-display text-3xl text-ink md:text-4xl">
        This page does not exist
      </h1>
      <TransitionLink
        href="/"
        className="mt-10 rounded-full border border-border-strong px-8 py-3.5 text-sm text-ink transition-colors hover:border-accent hover:text-accent-deep"
      >
        Return to stillness
      </TransitionLink>
    </div>
  );
}
