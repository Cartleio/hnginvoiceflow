import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useState } from "react";
import { Plus, Trash2, Pencil, X } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/clients")({
  component: ClientsPage,
});

type ClientForm = { id?: string; name: string; company: string; email: string; phone: string; address: string };
const EMPTY: ClientForm = { name: "", company: "", email: "", phone: "", address: "" };

function ClientsPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [editing, setEditing] = useState<ClientForm | null>(null);
  const [q, setQ] = useState("");

  const { data: clients = [] } = useQuery({
    queryKey: ["clients", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from("clients").select("*").order("name");
      return data ?? [];
    },
  });

  const filtered = clients.filter((c: any) =>
    !q || c.name.toLowerCase().includes(q.toLowerCase()) || (c.company || "").toLowerCase().includes(q.toLowerCase())
  );

  async function save() {
    if (!editing || !user) return;
    if (!editing.name.trim()) { toast.error("Name is required"); return; }
    const payload = { ...editing, user_id: user.id };
    const { error } = editing.id
      ? await supabase.from("clients").update(payload).eq("id", editing.id)
      : await supabase.from("clients").insert(payload);
    if (error) { toast.error(error.message); return; }
    qc.invalidateQueries({ queryKey: ["clients", user.id] });
    toast.success(editing.id ? "Client updated" : "Client added");
    setEditing(null);
  }

  async function remove(id: string) {
    if (!confirm("Delete this client?")) return;
    const { error } = await supabase.from("clients").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    qc.invalidateQueries({ queryKey: ["clients", user?.id] });
    toast.success("Deleted");
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6 gap-3 flex-wrap">
        <div>
          <h1 className="text-xl font-bold">Clients</h1>
          <p className="text-sm text-muted-foreground">{clients.length} saved</p>
        </div>
        <button onClick={() => setEditing(EMPTY)} className="btn-primary"><Plus size={16} /> Add client</button>
      </div>

      <div className="card-elevated overflow-hidden">
        <div className="p-4 border-b border-border">
          <input className="input max-w-sm" placeholder="Search by name or company" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-muted-foreground">No clients yet</div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="bg-secondary text-[11px] uppercase tracking-wider text-muted-foreground">
                <th className="text-left px-6 py-3 font-semibold">Name</th>
                <th className="text-left px-4 py-3 font-semibold">Company</th>
                <th className="text-left px-4 py-3 font-semibold">Email</th>
                <th className="text-left px-4 py-3 font-semibold">Phone</th>
                <th className="px-6 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c: any) => (
                <tr key={c.id} className="border-t border-secondary hover:bg-secondary/50">
                  <td className="px-6 py-3 text-sm font-medium">{c.name}</td>
                  <td className="px-4 py-3 text-sm">{c.company || "—"}</td>
                  <td className="px-4 py-3 text-sm">{c.email || "—"}</td>
                  <td className="px-4 py-3 text-sm">{c.phone || "—"}</td>
                  <td className="px-6 py-3 text-right">
                    <div className="flex justify-end gap-1">
                      <button onClick={() => setEditing(c)} className="p-1.5 rounded hover:bg-secondary text-muted-foreground hover:text-foreground"><Pencil size={14} /></button>
                      <button onClick={() => remove(c.id)} className="p-1.5 rounded hover:bg-red-50 text-muted-foreground hover:text-destructive"><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {editing && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-[2px] z-50 flex items-center justify-center p-4" onClick={() => setEditing(null)}>
          <div className="bg-card rounded-2xl shadow-xl w-full max-w-lg p-8" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold">{editing.id ? "Edit client" : "Add client"}</h2>
              <button onClick={() => setEditing(null)} className="p-1 text-muted-foreground hover:text-foreground"><X size={18} /></button>
            </div>
            <div className="space-y-3">
              <Input label="Name" value={editing.name} onChange={(v) => setEditing({ ...editing, name: v })} />
              <Input label="Company" value={editing.company} onChange={(v) => setEditing({ ...editing, company: v })} />
              <Input label="Email" value={editing.email} onChange={(v) => setEditing({ ...editing, email: v })} type="email" />
              <Input label="Phone" value={editing.phone} onChange={(v) => setEditing({ ...editing, phone: v })} />
              <Input label="Address" value={editing.address} onChange={(v) => setEditing({ ...editing, address: v })} />
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <button onClick={() => setEditing(null)} className="btn-secondary">Cancel</button>
              <button onClick={save} className="btn-primary">{editing.id ? "Save changes" : "Add client"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Input({ label, value, onChange, type = "text" }: { label: string; value: string; onChange: (v: string) => void; type?: string }) {
  return (
    <label className="block">
      <span className="block text-[13px] font-medium text-secondary-foreground mb-1.5">{label}</span>
      <input type={type} className="input" value={value || ""} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}
