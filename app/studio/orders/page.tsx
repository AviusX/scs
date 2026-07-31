import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/session";
import { getOrdersForStudio } from "@/lib/studio/queries";
import { StudioPageHeader } from "@/components/studio/page-header";
import { OrdersTable } from "@/components/studio/orders-table";

export default function StudioOrdersPage() {
  return (
    <div className="mx-auto w-full max-w-4xl px-6 pt-36 pb-24 sm:px-8">
      <Suspense fallback={<p className="kicker">Loading orders…</p>}>
        <OrdersContent />
      </Suspense>
    </div>
  );
}

async function OrdersContent() {
  await requireAdmin();
  const orders = await getOrdersForStudio();

  return (
    <div className="flex flex-col gap-8">
      <StudioPageHeader
        kicker="Artist Studio"
        title="Orders"
        description={`${orders.length} order${orders.length === 1 ? "" : "s"}.`}
      />
      <OrdersTable orders={orders} />
    </div>
  );
}
