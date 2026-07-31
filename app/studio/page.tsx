import { Suspense } from "react";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth/session";
import { signOutAction } from "@/lib/auth/actions";
import { getDashboardStats } from "@/lib/studio/queries";
import { StudioPageHeader } from "@/components/studio/page-header";
import { OrderStatusBadge } from "@/components/studio/status-badge";
import { formatPrice } from "@/lib/pricing/format";

export default function StudioPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-6 pt-36 pb-24 sm:px-8">
      <Suspense fallback={<StudioFallback />}>
        <StudioDashboard />
      </Suspense>
    </div>
  );
}

const QUICK_LINKS = [
  { href: "/studio/artworks", label: "Artworks", description: "Create, edit and publish originals." },
  { href: "/studio/categories", label: "Categories", description: "Organise the collection." },
  { href: "/studio/tags", label: "Tags", description: "Keep the vocabulary tidy." },
  { href: "/studio/testimonials", label: "Testimonials", description: "Curate collector voices." },
  { href: "/studio/orders", label: "Orders", description: "Review sales and payments." },
] as const;

async function StudioDashboard() {
  await requireAdmin();
  const stats = await getDashboardStats();

  return (
    <div className="flex flex-col gap-14">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <StudioPageHeader
          kicker="Artist Studio"
          title="Studio"
          description="An overview of the collection, the shop and recent activity."
        />
        <form action={signOutAction}>
          <button
            type="submit"
            className="rounded-full bg-primary px-6 py-3 text-sm font-medium tracking-wide text-on-primary transition-colors hover:bg-primary-deep"
          >
            Sign out
          </button>
        </form>
      </div>

      <section>
        <p className="kicker">Artworks</p>
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-5">
          <StatCard label="Total" value={stats.totalArtworks} />
          <StatCard label="Published" value={stats.publishedArtworks} />
          <StatCard label="Available" value={stats.artworksByStatus.available ?? 0} />
          <StatCard label="Reserved" value={stats.artworksByStatus.reserved ?? 0} />
          <StatCard label="Sold" value={stats.artworksByStatus.sold ?? 0} />
        </div>
      </section>

      <section>
        <p className="kicker">Orders</p>
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
          <StatCard label="Total" value={stats.totalOrders} />
          <StatCard label="Paid" value={stats.ordersByStatus.paid ?? 0} />
          <StatCard label="Needs attention" value={stats.ordersByStatus.requires_attention ?? 0} />
        </div>
      </section>

      <section>
        <p className="kicker">Marketing</p>
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <StatCard label="Published testimonials" value={stats.publishedTestimonials} />
        </div>
      </section>

      <section>
        <p className="kicker">Quick links</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {QUICK_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="group rounded-md border border-border bg-surface p-6 transition-colors hover:border-accent"
            >
              <p className="font-display text-lg text-ink transition-colors group-hover:text-accent-deep">
                {link.label}
              </p>
              <p className="mt-1.5 text-sm text-ink-muted">{link.description}</p>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <div className="flex items-baseline justify-between gap-4">
          <p className="kicker">Recent orders</p>
          <Link
            href="/studio/orders"
            className="text-xs tracking-[0.14em] text-accent-deep uppercase transition-colors hover:text-primary-deep"
          >
            View all
          </Link>
        </div>
        <div className="mt-4 overflow-hidden rounded-md border border-border">
          {stats.recentOrders.length === 0 ? (
            <p className="p-6 text-sm text-ink-muted">No orders yet.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-background-deep text-[0.65rem] tracking-[0.14em] text-ink-faint uppercase">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Items</th>
                  <th className="px-5 py-3">Total</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Customer</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {stats.recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td className="px-5 py-3 text-ink-muted">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-3 text-ink">{order.itemTitles.join(", ") || "—"}</td>
                    <td className="px-5 py-3 text-ink">{formatPrice(order.amountTotalMinor, order.currency)}</td>
                    <td className="px-5 py-3">
                      <OrderStatusBadge status={order.status} />
                    </td>
                    <td className="px-5 py-3 text-ink-muted">{order.customerEmail ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-md border border-border bg-surface p-5">
      <p className="font-display text-3xl text-ink">{value}</p>
      <p className="mt-1 text-xs tracking-[0.12em] text-ink-faint uppercase">{label}</p>
    </div>
  );
}

function StudioFallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <p className="kicker">Loading studio…</p>
    </div>
  );
}
