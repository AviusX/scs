import { Suspense } from "react";
import type { Metadata } from "next";
import { getSessionUser } from "@/lib/auth/session";
import { StudioNav } from "@/components/studio/studio-nav";

// robots.txt already disallows /studio; this keeps the admin out of the index
// even if a URL is reached directly or linked from elsewhere.
export const metadata: Metadata = {
  title: "Studio",
  robots: { index: false, follow: false, nocache: true },
};

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense fallback={null}>
        <StudioNavGate />
      </Suspense>
      {children}
    </>
  );
}

/**
 * Reads the session (request data) to decide whether to show the sub-nav —
 * kept in its own Suspense boundary per the Cache Components rule, and
 * intentionally lenient (session presence, not full admin check) so the nav
 * never fights with /studio/login's own redirect-on-success flow.
 */
async function StudioNavGate() {
  const user = await getSessionUser();
  if (!user) return null;
  return <StudioNav />;
}
