import { computedStatus } from "@/lib/invoice";

export function StatusBadge({ status, dueDate }: { status: string; dueDate?: string | null }) {
  const s = computedStatus(status, dueDate);
  const cls = `badge-status badge-${s}`;
  return <span className={cls}>{s}</span>;
}
