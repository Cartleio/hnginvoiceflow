import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useEffect, useState } from "react";
import { CURRENCIES } from "@/lib/format";
import { toast } from "sonner";

export const Route = createFileRoute("/app/settings")({
  component: SettingsPage,
});

function SettingsPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: bp } = useQuery({
    queryKey: ["bp", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from("business_profiles").select("*").eq("user_id", user!.id).maybeSingle();
      return data;
    },
  });

  const [form, setForm] = useState<any>(null);
  useEffect(() => { if (bp) setForm(bp); }, [bp]);
  const [busy, setBusy] = useState(false);

  if (!form) return <p className="text-sm text-muted-foreground">Loading…</p>;

  async function save() {
    if (!user) return;
    setBusy(true);
    const { error } = await supabase.from("business_profiles").update({
      name: form.name, logo_url: form.logo_url, email: form.email, phone: form.phone,
      address: form.address, city: form.city, country: form.country, tax_id: form.tax_id,
      default_currency: form.default_currency, default_tax_rate: Number(form.default_tax_rate) || 0,
      default_payment_terms: form.default_payment_terms,
    }).eq("user_id", user.id);
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    qc.invalidateQueries({ queryKey: ["bp", user.id] });
    toast.success("Settings saved");
  }

  return (
    <div className="max-w-3xl">
      <div className="mb-6">
        <h1 className="text-xl font-bold">Business settings</h1>
        <p className="text-sm text-muted-foreground">These details appear on every invoice and receipt.</p>
      </div>

      <div className="card-elevated p-6 space-y-4">
        <h2 className="text-md font-semibold">Business profile</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <Input label="Business name" value={form.name} onChange={(v) => setForm({ ...form, name: v })} />
          <Input label="Logo URL (optional)" value={form.logo_url} onChange={(v) => setForm({ ...form, logo_url: v })} placeholder="https://..." />
          <Input label="Email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} type="email" />
          <Input label="Phone" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} />
          <Input label="Address" value={form.address} onChange={(v) => setForm({ ...form, address: v })} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="City" value={form.city} onChange={(v) => setForm({ ...form, city: v })} />
            <Input label="Country" value={form.country} onChange={(v) => setForm({ ...form, country: v })} />
          </div>
          <Input label="Tax ID / VAT number" value={form.tax_id} onChange={(v) => setForm({ ...form, tax_id: v })} />
        </div>
      </div>

      <div className="card-elevated p-6 space-y-4 mt-5">
        <h2 className="text-md font-semibold">Invoice defaults</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="block text-[13px] font-medium text-secondary-foreground mb-1.5">Default currency</span>
            <select className="input" value={form.default_currency || "USD"} onChange={(e) => setForm({ ...form, default_currency: e.target.value })}>
              {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.code} · {c.symbol}</option>)}
            </select>
          </label>
          <Input label="Default tax rate (%)" type="number" value={form.default_tax_rate} onChange={(v) => setForm({ ...form, default_tax_rate: v })} />
        </div>
        <label className="block">
          <span className="block text-[13px] font-medium text-secondary-foreground mb-1.5">Default payment terms / notes</span>
          <textarea className="input min-h-[80px]" value={form.default_payment_terms || ""} onChange={(e) => setForm({ ...form, default_payment_terms: e.target.value })} placeholder="Payment due within 14 days of invoice date." />
        </label>
      </div>

      <div className="card-elevated p-6 mt-5">
        <h2 className="text-md font-semibold mb-2">Numbering</h2>
        <p className="text-sm text-muted-foreground mb-3">Next invoice will be <span className="font-mono text-foreground">INV-{String((form.invoice_counter || 0) + 1).padStart(4, "0")}</span></p>
        <p className="text-sm text-muted-foreground">Next receipt will be <span className="font-mono text-foreground">REC-{String((form.receipt_counter || 0) + 1).padStart(4, "0")}</span></p>
      </div>

      <div className="flex justify-end mt-6">
        <button disabled={busy} onClick={save} className="btn-primary">{busy ? "Saving…" : "Save changes"}</button>
      </div>
    </div>
  );
}

function Input({ label, value, onChange, type = "text", placeholder }: { label: string; value: any; onChange: (v: string) => void; type?: string; placeholder?: string }) {
  return (
    <label className="block">
      <span className="block text-[13px] font-medium text-secondary-foreground mb-1.5">{label}</span>
      <input type={type} placeholder={placeholder} className="input" value={value ?? ""} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}
