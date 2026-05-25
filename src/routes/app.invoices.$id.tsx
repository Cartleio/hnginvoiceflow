import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { formatMoney, formatDate } from "@/lib/format";
import { computedStatus } from "@/lib/invoice";
import { StatusBadge } from "@/components/StatusBadge";
import { generatePdf } from "@/lib/pdf";
import { ArrowLeft, Download, FileCheck2, Send, Trash2, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/invoices/$id")({
  component: InvoiceView,
});

function InvoiceView() {
  const { id } = Route.useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const qc = useQueryClient();

  const { data: inv, isLoading } = useQuery({
    queryKey: ["invoice", id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("invoices").select("*").eq("id", id).single();
      if (error) throw error;
      return data;
    },
  });

  if (isLoading || !inv) return <p className="text-sm text-muted-foreground">Loading…</p>;

  const status = computedStatus(inv.status, inv.due_date);

  async function updateStatus(s: string, extra: Record<string, any> = {}) {
    const { error } = await supabase.from("invoices").update({ status: s, ...extra }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    qc.invalidateQueries({ queryKey: ["invoice", id] });
    qc.invalidateQueries({ queryKey: ["invoices", user?.id] });
    toast.success("Updated");
  }

  async function markPaid() {
    await updateStatus("paid", { paid_at: new Date().toISOString() });
  }

  async function convertToReceipt() {
    if (!user) return;
    const { data: bp } = await supabase.from("business_profiles").select("receipt_counter").eq("user_id", user.id).single();
    const nextR = ((bp?.receipt_counter as number) || 0) + 1;
    const receiptNumber = `REC-${String(nextR).padStart(4, "0")}`;
    const { error } = await supabase.from("invoices").update({ receipt_number: receiptNumber }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    await supabase.from("business_profiles").update({ receipt_counter: nextR }).eq("user_id", user.id);
    qc.invalidateQueries({ queryKey: ["invoice", id] });
    toast.success(`Receipt ${receiptNumber} generated`);
  }

  async function remove() {
    if (!confirm("Delete this invoice? This cannot be undone.")) return;
    const { error } = await supabase.from("invoices").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    qc.invalidateQueries({ queryKey: ["invoices", user?.id] });
    toast.success("Invoice deleted");
    nav({ to: "/app/invoices" });
  }

  return (
    <div>
      <button onClick={() => nav({ to: "/app/invoices" })} className="btn-ghost mb-4"><ArrowLeft size={14} /> Back to invoices</button>

      <div className="flex items-center justify-between mb-6 gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-bold font-mono">{inv.number}</h1>
          <StatusBadge status={inv.status} dueDate={inv.due_date} />
        </div>
        <div className="flex gap-2 flex-wrap">
          {status === "draft" && (
            <button onClick={() => updateStatus("sent")} className="btn-secondary"><Send size={14} /> Mark as sent</button>
          )}
          {(status === "sent" || status === "overdue") && (
            <button onClick={markPaid} className="btn-primary"><CheckCircle2 size={14} /> Mark as paid</button>
          )}
          {status === "paid" && !inv.receipt_number && (
            <button onClick={convertToReceipt} className="btn-primary"><FileCheck2 size={14} /> Convert to receipt</button>
          )}
          <button onClick={() => generatePdf(inv as any, "invoice")} className="btn-secondary"><Download size={14} /> Invoice PDF</button>
          {inv.receipt_number && (
            <button onClick={() => generatePdf(inv as any, "receipt")} className="btn-secondary"><Download size={14} /> Receipt PDF</button>
          )}
          <button onClick={remove} className="btn-danger"><Trash2 size={14} /></button>
        </div>
      </div>

      <div className="card-elevated overflow-hidden">
        <div className="p-8 md:p-12 max-w-3xl mx-auto" id="invoice-canvas">
          <div className="flex justify-between items-start mb-10">
            <div>
              <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">{inv.business_snapshot?.name || "Your Business"}</div>
              <div className="text-sm text-secondary-foreground">{inv.business_snapshot?.email}</div>
            </div>
            <div className="text-right">
              <h2 className="text-3xl font-bold text-primary tracking-tight">INVOICE</h2>
              <div className="text-sm text-muted-foreground mt-3 space-y-0.5">
                <div>Invoice #: <span className="text-foreground font-mono">{inv.number}</span></div>
                <div>Issued: <span className="text-foreground">{formatDate(inv.issue_date)}</span></div>
                {inv.due_date && <div>Due: <span className="text-foreground">{formatDate(inv.due_date)}</span></div>}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 mb-10">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">From</div>
              <div className="text-sm space-y-0.5">
                <div className="font-semibold text-foreground">{inv.business_snapshot?.name}</div>
                {inv.business_snapshot?.email && <div>{inv.business_snapshot.email}</div>}
                {inv.business_snapshot?.phone && <div>{inv.business_snapshot.phone}</div>}
                {inv.business_snapshot?.address && <div>{inv.business_snapshot.address}</div>}
                {(inv.business_snapshot?.city || inv.business_snapshot?.country) && <div>{[inv.business_snapshot.city, inv.business_snapshot.country].filter(Boolean).join(", ")}</div>}
                {inv.business_snapshot?.tax_id && <div className="text-muted-foreground text-xs mt-1">Tax ID: {inv.business_snapshot.tax_id}</div>}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">Bill to</div>
              <div className="text-sm space-y-0.5">
                <div className="font-semibold text-foreground">{inv.client_snapshot?.name || "—"}</div>
                {inv.client_snapshot?.company && <div>{inv.client_snapshot.company}</div>}
                {inv.client_snapshot?.email && <div>{inv.client_snapshot.email}</div>}
                {inv.client_snapshot?.phone && <div>{inv.client_snapshot.phone}</div>}
                {inv.client_snapshot?.address && <div>{inv.client_snapshot.address}</div>}
              </div>
            </div>
          </div>

          <table className="w-full mb-6">
            <thead>
              <tr className="bg-primary text-primary-foreground text-[11px] uppercase tracking-wider">
                <th className="text-left px-4 py-3 font-semibold">Description</th>
                <th className="text-right px-4 py-3 font-semibold w-20">Qty</th>
                <th className="text-right px-4 py-3 font-semibold w-32">Unit price</th>
                <th className="text-right px-4 py-3 font-semibold w-32">Total</th>
              </tr>
            </thead>
            <tbody>
              {(inv.items as any[]).map((it, idx) => (
                <tr key={idx} className={idx % 2 === 1 ? "bg-secondary/50" : ""}>
                  <td className="px-4 py-3 text-sm">{it.description}</td>
                  <td className="px-4 py-3 text-sm text-right font-mono">{it.quantity}</td>
                  <td className="px-4 py-3 text-sm text-right font-mono">{formatMoney(Number(it.unit_price), inv.currency)}</td>
                  <td className="px-4 py-3 text-sm text-right font-mono">{formatMoney(Number(it.quantity) * Number(it.unit_price), inv.currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex justify-end mb-10">
            <div className="w-full max-w-xs space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-secondary-foreground">Subtotal</span><span className="font-mono">{formatMoney(Number(inv.subtotal), inv.currency)}</span></div>
              {Number(inv.discount_total) > 0 && <div className="flex justify-between"><span className="text-secondary-foreground">Discount</span><span className="font-mono">- {formatMoney(Number(inv.discount_total), inv.currency)}</span></div>}
              {Number(inv.tax_total) > 0 && <div className="flex justify-between"><span className="text-secondary-foreground">Tax ({inv.tax_rate}%)</span><span className="font-mono">{formatMoney(Number(inv.tax_total), inv.currency)}</span></div>}
              <div className="flex justify-between pt-3 mt-2 border-t-2 border-primary text-md">
                <span className="font-bold text-foreground">Grand total</span>
                <span className="font-mono font-bold text-primary text-lg">{formatMoney(Number(inv.total), inv.currency)}</span>
              </div>
            </div>
          </div>

          {inv.notes && (
            <div className="bg-secondary/60 rounded-lg p-4 mb-6">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">Notes & terms</div>
              <p className="text-sm text-secondary-foreground whitespace-pre-wrap">{inv.notes}</p>
            </div>
          )}

          <div className="flex justify-between text-xs text-muted-foreground pt-6 border-t border-border">
            <span>{inv.payment_method ? `Payment method: ${inv.payment_method}` : ""}</span>
            <span>Thank you for your business.</span>
          </div>

          {inv.receipt_number && (
            <div className="mt-6 pt-6 border-t border-border bg-primary-light/40 -mx-12 -mb-12 p-6 text-center">
              <p className="text-sm">
                <span className="font-semibold text-primary-dark">Receipt issued:</span>{" "}
                <span className="font-mono">{inv.receipt_number}</span> on {formatDate(inv.paid_at?.slice(0, 10))}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
