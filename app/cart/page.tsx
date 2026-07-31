import type { Metadata } from "next";
import { Suspense } from "react";
import { CartPageContent } from "@/components/cart/cart-page-content";

export const metadata: Metadata = {
  title: "Your Cart",
};

export default function CartPage() {
  // Suspense boundary for useSearchParams (?checkout=cancelled notice).
  return (
    <Suspense>
      <CartPageContent />
    </Suspense>
  );
}
