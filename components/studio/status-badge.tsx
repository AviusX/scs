const ARTWORK_STATUS_STYLES: Record<string, string> = {
  available: "border-success/40 bg-success/10 text-success",
  reserved: "border-accent/40 bg-accent-soft/50 text-accent-deep",
  sold: "border-border-strong bg-background-deep text-ink-muted",
};

const ORDER_STATUS_STYLES: Record<string, string> = {
  pending: "border-border-strong bg-background-deep text-ink-muted",
  paid: "border-success/40 bg-success/10 text-success",
  failed: "border-danger/40 bg-danger/10 text-danger",
  expired: "border-border-strong bg-background-deep text-ink-faint",
  refunded: "border-teal/40 bg-teal/10 text-teal",
  requires_attention: "border-danger/40 bg-danger/10 text-danger",
};

const PAYMENT_STATUS_STYLES: Record<string, string> = {
  pending: "border-border-strong bg-background-deep text-ink-muted",
  processing: "border-accent/40 bg-accent-soft/50 text-accent-deep",
  succeeded: "border-success/40 bg-success/10 text-success",
  failed: "border-danger/40 bg-danger/10 text-danger",
  expired: "border-border-strong bg-background-deep text-ink-faint",
  partially_refunded: "border-teal/40 bg-teal/10 text-teal",
  refunded: "border-teal/40 bg-teal/10 text-teal",
  requires_attention: "border-danger/40 bg-danger/10 text-danger",
};

function Badge({ status, styles }: { status: string; styles: Record<string, string> }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-[0.65rem] font-medium tracking-[0.08em] uppercase ${
        styles[status] ?? "border-border text-ink-muted"
      }`}
    >
      {status.replace(/_/g, " ")}
    </span>
  );
}

export function ArtworkStatusBadge({ status }: { status: string }) {
  return <Badge status={status} styles={ARTWORK_STATUS_STYLES} />;
}

export function OrderStatusBadge({ status }: { status: string }) {
  return <Badge status={status} styles={ORDER_STATUS_STYLES} />;
}

export function PaymentStatusBadge({ status }: { status: string }) {
  return <Badge status={status} styles={PAYMENT_STATUS_STYLES} />;
}
