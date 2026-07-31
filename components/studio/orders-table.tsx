import { formatPrice } from "@/lib/pricing/format";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/studio/status-badge";
import type { StudioOrder } from "@/lib/studio/types";

export function OrdersTable({ orders }: { orders: StudioOrder[] }) {
  if (orders.length === 0) {
    return <p className="rounded-md border border-border p-8 text-sm text-ink-muted">No orders yet.</p>;
  }

  return (
    <div className="flex flex-col gap-4">
      {orders.map((order) => (
        <div key={order.id} className="rounded-md border border-border bg-surface p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs tracking-[0.14em] text-ink-faint uppercase">
                {new Date(order.createdAt).toLocaleString()}
              </p>
              <p className="mt-1 text-sm text-ink-muted">{order.customerEmail ?? "No email on file"}</p>
            </div>
            <div className="flex items-center gap-3">
              <OrderStatusBadge status={order.status} />
              <p className="font-display text-xl text-ink">{formatPrice(order.amountTotalMinor, order.currency)}</p>
            </div>
          </div>

          <div className="hairline-gold my-4" />

          <ul className="space-y-1.5 text-sm text-ink">
            {order.items.map((item) => (
              <li key={item.id} className="flex items-baseline justify-between gap-4">
                <span>{item.titleSnapshot}</span>
                <span className="text-ink-muted">{formatPrice(item.amountMinor, item.currency)}</span>
              </li>
            ))}
          </ul>

          {order.payments.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-4 border-t border-border pt-4">
              {order.payments.map((payment) => (
                <div key={payment.id} className="flex items-center gap-2 text-xs text-ink-muted">
                  <span className="tracking-[0.1em] text-ink-faint uppercase">{payment.provider}</span>
                  <PaymentStatusBadge status={payment.status} />
                  {payment.amountRefundedMinor > 0 && (
                    <span className="text-danger">
                      Refunded {formatPrice(payment.amountRefundedMinor, payment.currency)}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
