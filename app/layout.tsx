import type { Metadata, Viewport } from "next";
import { Figtree, Fraunces } from "next/font/google";
import "./globals.css";
import { defaultTheme, themesCss } from "@/lib/theme/themes";
import { SmoothScroll } from "@/components/motion/smooth-scroll";
import { PageTransitionProvider } from "@/components/motion/page-transition";
import { DeferredOverlays } from "@/components/layout/deferred-overlays";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { CartProvider } from "@/lib/cart/cart-context";
import { jsonLdString, websiteJsonLd } from "@/lib/seo/jsonld";

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  // Only the optical-size axis is used (globals.css); SOFT/WONK would double
  // the font payload for no visual difference at their default values.
  axes: ["opsz"],
  style: ["normal"],
  display: "swap",
});

// Italic is an accent voice (pull-quotes, story passages) — kept off the
// critical preload path so it can't delay the LCP text.
const frauncesItalic = Fraunces({
  variable: "--font-fraunces-italic",
  subsets: ["latin"],
  axes: ["opsz"],
  style: ["italic"],
  display: "swap",
  preload: false,
});

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

const siteName = "Sacred Circles of the Soul";
const siteTitle = `${siteName} — Original Mandala Art by Roohi Ek Ardaas`;
const siteDescription =
  "Original mandala paintings by Ruby Bhatnagar “Roohi Ek Ardaas”. Sacred geometry, dot mandalas, and devotional art — one-of-a-kind originals available to collect.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: siteTitle,
    template: `%s — ${siteName}`,
  },
  description: siteDescription,
  applicationName: siteName,
  authors: [{ name: "Ruby Bhatnagar" }],
  creator: "Ruby Bhatnagar",
  publisher: siteName,
  keywords: [
    "mandala art",
    "sacred circles of the soul",
    "roohi ek ardaas",
    "roohi",
    "ruby bhatnagar",
    "neeta bhatnagar",
    "buy mandala art",
    "dot mandala",
    "sacred geometry art",
    "spiritual art",
  ],
  alternates: { canonical: "/" },
  // opengraph-image.tsx / twitter-image.tsx supply the images for both cards.
  openGraph: {
    type: "website",
    url: "/",
    siteName,
    title: siteTitle,
    description: siteDescription,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: defaultTheme.colors.background,
  colorScheme: defaultTheme.scheme,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // No h-full on <html>: Lenis observes the <html> box to track page height,
  // and a fixed-height root would freeze its scroll limit.
  return (
    <html
      lang="en"
      data-theme={defaultTheme.id}
      data-scroll-behavior="smooth"
      className={`${fraunces.variable} ${frauncesItalic.variable} ${figtree.variable} antialiased`}
    >
      <body className="flex min-h-svh flex-col">
        {/* Theme tokens generated from lib/theme/themes.ts */}
        <style dangerouslySetInnerHTML={{ __html: themesCss() }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdString(websiteJsonLd()) }}
        />
        <PageTransitionProvider>
          <CartProvider>
            <SmoothScroll>
              <Header />
              <main className="flex flex-1 flex-col">{children}</main>
              <Footer />
            </SmoothScroll>
            <DeferredOverlays />
          </CartProvider>
        </PageTransitionProvider>
      </body>
    </html>
  );
}
