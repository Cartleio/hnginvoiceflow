import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { formatMoney, formatDate } from "@/lib/format";
import { computedStatus } from "@/lib/invoice";
import { StatusBadge } from "@/components/StatusBadge";
import { Plus, Search } from "lucide-react";
import { useMemo, useState } from "react";

export const Route = createFileRoute("/app/invoices/")({
  component: InvoicesList,
});

const STATUSES = ["all", "draft", "sent", "paid", "overdue"] as const;

function InvoicesList() {
  const { user } = useAuth();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<(typeof STATUSES)[number]>("all");

  const { data: invoices = [], isLoading } = useQuery({
    queryKey: ["invoices", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("invoices").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const filtered = useMemo(() => {
    return invoices.filter((i: any) => {
      const s = computedStatus(i.status, i.due_date);
      if (filter !== "all" && s !== filter) return false;
      if (!q) return true;
      const ql = q.toLowerCase();
      return (
        i.number.toLowerCase().includes(ql) ||
        (i.client_snapshot?.name || "").toLowerCase().includes(ql) ||
        (i.notes || "").toLowerCase().includes(ql)
      );
    });
  }, [invoices, q, filter]);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold">Invoices</h1>
          <p className="text-sm text-muted-foreground">{invoices.length} total</p>
        </div>
        <Link to="/app/invoices/new" className="btn-primary"><Plus size={16} /> New Invoice</Link>
      </div>

      <div className="card-elevated overflow-hidden">
        <div className="p-4 flex flex-wrap gap-3 items-center border-b border-border">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by number, client, or notes"
              className="input pl-9"
            />
          </div>
          <div className="flex gap-1">
            {STATUSES.map((s) => (
              <button
                key={s}
                onClick={() => setFilter(s)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize transition-colors ${
                  filter === s ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-border"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <p className="p-6 text-sm text-muted-foreground">Loading…</p>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm text-muted-foreground mb-4">No invoices found</p>
            <Link to="/app/invoices/new" className="btn-primary">Create invoice</Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-secondary text-[11px] uppercase tracking-wider text-muted-foreground">
                  <th className="text-left px-6 py-3 font-semibold">Number</th>
                  <th className="text-left px-4 py-3 font-semibold">Client</th>
                  <th className="text-left px-4 py-3 font-semibold">Issued</th>
                  <th className="text-left px-4 py-3 font-semibold">Due</th>
                  <th className="text-right px-4 py-3 font-semibold">Amount</th>
                  <th className="text-center px-6 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((i: any) => (
                  <tr key={i.id}
                      onClick={() => (window.location.href = `/app/invoices/${i.id}`)}
                      className="border-t border-secondary hover:bg-secondary/50 cursor-pointer">
                    <td className="px-6 py-3.5 font-mono text-sm font-medium">{i.number}</td>
                    <td className="px-4 py-3.5 text-sm">{i.client_snapshot?.name || "—"}</td>
                    <td className="px-4 py-3.5 text-sm text-muted-foreground">{formatDate(i.issue_date)}</td>
                    <td className="px-4 py-3.5 text-sm text-muted-foreground">{formatDate(i.due_date)}</td>
                    <td className="px-4 py-3.5 text-sm font-mono text-right">{formatMoney(Number(i.total), i.currency)}</td>
                    <td className="px-6 py-3.5 text-center"><StatusBadge status={i.status} dueDate={i.due_date} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
