import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useEffect, useMemo, useState } from "react";
import { CURRENCIES, formatMoney } from "@/lib/format";
import { calcTotals, type LineItem } from "@/lib/invoice";
import { Trash2, Plus, ArrowLeft, Save } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/invoices/new")({
  component: NewInvoice,
});

function NewInvoice() {
  const { user } = useAuth();
  const nav = useNavigate();
  const qc = useQueryClient();

  const { data: bp } = useQuery({
    queryKey: ["bp", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from("business_profiles").select("*").eq("user_id", user!.id).maybeSingle();
      return data;
    },
  });
  const { data: clients = [] } = useQuery({
    queryKey: ["clients", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from("clients").select("*").order("name");
      return data ?? [];
    },
  });

  const [clientId, setClientId] = useState<string>("");
  const [issueDate, setIssueDate] = useState(new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() + 14); return d.toISOString().slice(0, 10);
  });
  const [currency, setCurrency] = useState("USD");
  const [items, setItems] = useState<LineItem[]>([{ description: "", quantity: 1, unit_price: 0 }]);
  const [taxRate, setTaxRate] = useState(0);
  const [discountType, setDiscountType] = useState<"amount" | "percent">("amount");
  const [discountValue, setDiscountValue] = useState(0);
  const [notes, setNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Bank transfer");
  const [busy, setBusy] = useState(false);

  // Apply defaults from business profile once loaded
  useEffect(() => {
    if (bp) {
      setCurrency(bp.default_currency || "USD");
      setTaxRate(Number(bp.default_tax_rate) || 0);
      if (bp.default_payment_terms) setNotes(bp.default_payment_terms);
    }
  }, [bp]);

  const totals = useMemo(() => calcTotals(items, taxRate, discountType, discountValue), [items, taxRate, discountType, discountValue]);
  const client = clients.find((c: any) => c.id === clientId);

  async function save(asStatus: "draft" | "sent") {
    if (!user || !bp) return;
    if (items.every((i) => !i.description.trim())) {
      toast.error("Add at least one line item"); return;
    }
    setBusy(true);

    // Reserve next invoice number atomically-ish (increment & read)
    const nextN = (bp.invoice_counter || 0) + 1;
    const number = `INV-${String(nextN).padStart(4, "0")}`;

    const payload = {
      user_id: user.id,
      number,
      client_id: clientId || null,
      client_snapshot: client ? { name: client.name, company: client.company, email: client.email, phone: client.phone, address: client.address } : {},
      business_snapshot: {
        name: bp.name, email: bp.email, phone: bp.phone, address: bp.address, city: bp.city, country: bp.country, tax_id: bp.tax_id, logo_url: bp.logo_url,
      },
      issue_date: issueDate,
      due_date: dueDate || null,
      currency,
      items,
      tax_rate: taxRate,
      discount_type: discountType,
      discount_value: discountValue,
      subtotal: totals.subtotal,
      tax_total: totals.tax_total,
      discount_total: totals.discount_total,
      total: totals.total,
      status: asStatus,
      notes,
      payment_method: paymentMethod,
    };

    const { data: inv, error } = await supabase.from("invoices").insert(payload).select().single();
    if (error) { setBusy(false); toast.error(error.message); return; }
    await supabase.from("business_profiles").update({ invoice_counter: nextN }).eq("user_id", user.id);
    qc.invalidateQueries({ queryKey: ["invoices", user.id] });
    qc.invalidateQueries({ queryKey: ["bp", user.id] });
    toast.success(asStatus === "sent" ? "Invoice created and marked as sent" : "Draft saved");
    nav({ to: "/app/invoices/$id", params: { id: inv.id } });
    setBusy(false);
  }

  return (
    <div>
      <button onClick={() => nav({ to: "/app/invoices" })} className="btn-ghost mb-4"><ArrowLeft size={14} /> Back to invoices</button>
      <div className="flex items-center justify-between mb-6 gap-3 flex-wrap">
        <div>
          <h1 className="text-xl font-bold">New invoice</h1>
          <p className="text-sm text-muted-foreground">Number will be assigned on save</p>
        </div>
        <div className="flex gap-2">
          <button disabled={busy} onClick={() => save("draft")} className="btn-secondary"><Save size={14} /> Save draft</button>
          <button disabled={busy} onClick={() => save("sent")} className="btn-primary">Save & mark sent</button>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          <div className="card-elevated p-6">
            <h2 className="text-md font-semibold mb-4">Details</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Client">
                <select className="input" value={clientId} onChange={(e) => setClientId(e.target.value)}>
                  <option value="">— Select client —</option>
                  {clients.map((c: any) => <option key={c.id} value={c.id}>{c.name}{c.company ? ` · ${c.company}` : ""}</option>)}
                </select>
                {clients.length === 0 && (
                  <p className="text-xs text-muted-foreground mt-1.5">No clients yet. <a href="/app/clients" className="text-primary font-semibold">Add one</a></p>
                )}
              </Field>
              <Field label="Currency">
                <select className="input" value={currency} onChange={(e) => setCurrency(e.target.value)}>
                  {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.code} · {c.symbol}</option>)}
                </select>
              </Field>
              <Field label="Issue date">
                <input type="date" className="input" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} />
              </Field>
              <Field label="Due date">
                <input type="date" className="input" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
              </Field>
            </div>
          </div>

          <div className="card-elevated p-6">
            <h2 className="text-md font-semibold mb-4">Line items</h2>
            <div className="space-y-2">
              {items.map((it, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-start">
                  <input className="input col-span-12 sm:col-span-6" placeholder="Description" value={it.description}
                    onChange={(e) => setItems(items.map((x, i) => i === idx ? { ...x, description: e.target.value } : x))} />
                  <input className="input col-span-4 sm:col-span-2" type="number" min="0" step="0.01" placeholder="Qty" value={it.quantity}
                    onChange={(e) => setItems(items.map((x, i) => i === idx ? { ...x, quantity: parseFloat(e.target.value) || 0 } : x))} />
                  <input className="input col-span-4 sm:col-span-2 font-mono" type="number" min="0" step="0.01" placeholder="Unit price" value={it.unit_price}
                    onChange={(e) => setItems(items.map((x, i) => i === idx ? { ...x, unit_price: parseFloat(e.target.value) || 0 } : x))} />
                  <div className="col-span-3 sm:col-span-1 text-sm font-mono text-right pt-2.5">{formatMoney((it.quantity || 0) * (it.unit_price || 0), currency)}</div>
                  <button onClick={() => setItems(items.filter((_, i) => i !== idx))} className="col-span-1 inline-flex justify-center items-center text-muted-foreground hover:text-destructive pt-2.5">
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
            <button onClick={() => setItems([...items, { description: "", quantity: 1, unit_price: 0 }])} className="btn-ghost mt-3"><Plus size={14} /> Add line item</button>
          </div>

          <div className="card-elevated p-6">
            <h2 className="text-md font-semibold mb-4">Notes & terms</h2>
            <textarea className="input min-h-[100px]" placeholder="Payment due within 14 days. Late payments incur 2% interest per month." value={notes} onChange={(e) => setNotes(e.target.value)} />
            <div className="mt-4">
              <Field label="Payment method">
                <input className="input" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} placeholder="Bank transfer, PayPal, etc." />
              </Field>
            </div>
          </div>
        </div>

        <div className="space-y-5">
          <div className="card-elevated p-6">
            <h2 className="text-md font-semibold mb-4">Totals</h2>
            <div className="space-y-3">
              <Field label="Tax rate (%)">
                <input type="number" min="0" step="0.01" className="input" value={taxRate} onChange={(e) => setTaxRate(parseFloat(e.target.value) || 0)} />
              </Field>
              <Field label="Discount">
                <div className="flex gap-2">
                  <select className="input w-28" value={discountType} onChange={(e) => setDiscountType(e.target.value as any)}>
                    <option value="amount">Amount</option>
                    <option value="percent">Percent</option>
                  </select>
                  <input type="number" min="0" step="0.01" className="input flex-1" value={discountValue} onChange={(e) => setDiscountValue(parseFloat(e.target.value) || 0)} />
                </div>
              </Field>
            </div>
            <div className="mt-5 pt-5 border-t border-border space-y-2 text-sm">
              <Row label="Subtotal" value={formatMoney(totals.subtotal, currency)} />
              {totals.discount_total > 0 && <Row label="Discount" value={`- ${formatMoney(totals.discount_total, currency)}`} />}
              {totals.tax_total > 0 && <Row label={`Tax (${taxRate}%)`} value={formatMoney(totals.tax_total, currency)} />}
              <div className="flex justify-between pt-3 mt-2 border-t border-border text-md">
                <span className="font-semibold">Grand total</span>
                <span className="font-mono font-bold text-primary text-lg">{formatMoney(totals.total, currency)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className="block text-[13px] font-medium text-secondary-foreground mb-1.5">{label}</span>{children}</label>;
}
function Row({ label, value }: { label: string; value: string }) {
  return <div className="flex justify-between"><span className="text-secondary-foreground">{label}</span><span className="font-mono">{value}</span></div>;
}
