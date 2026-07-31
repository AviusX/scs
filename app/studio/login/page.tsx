import { MandalaOrnament } from "@/components/ui/mandala-ornament";
import { LoginForm } from "@/components/studio/login-form";

export default function StudioLoginPage() {
  return (
    <div className="relative flex min-h-svh items-center justify-center overflow-hidden bg-background px-5 pt-24 pb-16">
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="ornament size-[110vw] max-w-3xl animate-slow-spin opacity-[0.06]">
          <MandalaOrnament seed={21} rings={8} className="size-full" />
        </div>
      </div>

      <div className="texture-grain relative w-full max-w-md rounded-lg border border-border bg-surface-elevated p-8 shadow-xl sm:p-10">
        <div className="flex flex-col items-center gap-4 text-center">
          <span className="relative block size-14 animate-slow-spin [animation-duration:50s]">
            <MandalaOrnament seed={5} rings={4} className="size-full" />
          </span>
          <div>
            <p className="kicker">Artist Studio</p>
            <h1 className="font-display mt-2 text-3xl text-ink">Enter the Studio</h1>
          </div>
        </div>

        <div className="hairline-gold my-8" />

        <LoginForm />
      </div>
    </div>
  );
}
