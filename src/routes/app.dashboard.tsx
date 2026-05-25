import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { formatMoney, formatDate } from "@/lib/format";
import { computedStatus } from "@/lib/invoice";
import { StatusBadge } from "@/components/StatusBadge";
import { ArrowUpRight, DollarSign, FileText, Clock, AlertCircle } from "lucide-react";
import { useMemo } from "react";

export const Route = createFileRoute("/app/dashboard")({
  component: Dashboard,
});

function Dashboard() {
  const { user } = useAuth();
  const { data: invoices = [], isLoading } = useQuery({
    queryKey: ["invoices", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("invoices").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const stats = useMemo(() => {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    let invoiced = 0, received = 0, outstanding = 0, overdueCount = 0, overdueTotal = 0;
    const statusCounts = { draft: 0, sent: 0, paid: 0, overdue: 0 };
    invoices.forEach((i: any) => {
      const s = computedStatus(i.status, i.due_date);
      statusCounts[s as keyof typeof statusCounts] = (statusCounts[s as keyof typeof statusCounts] || 0) + 1;
      if (new Date(i.issue_date) >= monthStart) invoiced += Number(i.total);
      if (s === "paid") received += Number(i.total);
      if (s === "sent") outstanding += Number(i.total);
      if (s === "overdue") { overdueCount++; overdueTotal += Number(i.total); }
    });
    return { invoiced, received, outstanding, overdueCount, overdueTotal, statusCounts };
  }, [invoices]);

  const monthly = useMemo(() => {
    const months: { label: string; value: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      const label = d.toLocaleDateString("en-US", { month: "short" });
      const value = invoices
        .filter((inv: any) => {
          const di = new Date(inv.issue_date);
          return `${di.getFullYear()}-${di.getMonth()}` === key;
        })
        .reduce((s: number, inv: any) => s + Number(inv.total), 0);
      months.push({ label, value });
    }
    return months;
  }, [invoices]);

  const maxMonthly = Math.max(1, ...monthly.map((m) => m.value));
  const currency = (invoices[0] as any)?.currency || "USD";
  const recent = invoices.slice(0, 5);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Welcome back. Here's how your business is doing.</p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard icon={<DollarSign size={16} />} label="Invoiced this month" value={formatMoney(stats.invoiced, currency)} />
        <StatCard icon={<FileText size={16} />} label="Total received" value={formatMoney(stats.received, currency)} accent />
        <StatCard icon={<Clock size={16} />} label="Outstanding" value={formatMoney(stats.outstanding, currency)} />
        <StatCard icon={<AlertCircle size={16} />} label="Overdue" value={`${stats.overdueCount} · ${formatMoney(stats.overdueTotal, currency)}`} danger={stats.overdueCount > 0} />
      </div>

      <div className="grid lg:grid-cols-3 gap-5 mb-6">
        <div className="card-elevated p-6 lg:col-span-2">
          <h2 className="text-md font-semibold mb-4">Revenue · last 6 months</h2>
          <div className="flex items-end gap-3 h-44">
            {monthly.map((m) => (
              <div key={m.label} className="flex-1 flex flex-col items-center gap-2">
                <div className="flex-1 w-full flex items-end">
                  <div
                    className="w-full bg-primary rounded-t-md transition-all hover:bg-primary-dark"
                    style={{ height: `${(m.value / maxMonthly) * 100}%`, minHeight: m.value > 0 ? 4 : 0 }}
                    title={formatMoney(m.value, currency)}
                  />
                </div>
                <div className="text-xs text-muted-foreground">{m.label}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="card-elevated p-6">
          <h2 className="text-md font-semibold mb-4">Status breakdown</h2>
          <div className="space-y-3">
            {(["paid","sent","draft","overdue"] as const).map((s) => {
              const count = stats.statusCounts[s];
              const total = invoices.length || 1;
              const pct = Math.round((count / total) * 100);
              return (
                <div key={s}>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="capitalize text-secondary-foreground">{s}</span>
                    <span className="font-mono text-xs text-muted-foreground">{count} · {pct}%</span>
                  </div>
                  <div className="h-2 bg-secondary rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${
                      s === "paid" ? "bg-primary" : s === "sent" ? "bg-blue-500" : s === "overdue" ? "bg-red-500" : "bg-gray-400"
                    }`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="card-elevated">
        <div className="flex items-center justify-between p-6 pb-3">
          <h2 className="text-md font-semibold">Recent invoices</h2>
          <Link to="/app/invoices" className="btn-ghost">View all <ArrowUpRight size={14} /></Link>
        </div>
        {isLoading ? (
          <p className="px-6 pb-6 text-sm text-muted-foreground">Loading…</p>
        ) : recent.length === 0 ? (
          <div className="px-6 pb-8 text-center">
            <p className="text-sm text-muted-foreground mb-4">No invoices yet</p>
            <Link to="/app/invoices/new" className="btn-primary">Create your first invoice</Link>
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="bg-secondary text-[11px] uppercase tracking-wider text-muted-foreground">
                <th className="text-left px-6 py-3 font-semibold">Number</th>
                <th className="text-left px-4 py-3 font-semibold">Client</th>
                <th className="text-left px-4 py-3 font-semibold">Date</th>
                <th className="text-right px-4 py-3 font-semibold">Amount</th>
                <th className="text-center px-6 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((i: any) => (
                <tr key={i.id} className="border-t border-secondary hover:bg-secondary/50 cursor-pointer"
                    onClick={() => (window.location.href = `/app/invoices/${i.id}`)}>
                  <td className="px-6 py-3.5 font-mono text-sm font-medium">{i.number}</td>
                  <td className="px-4 py-3.5 text-sm">{i.client_snapshot?.name || "—"}</td>
                  <td className="px-4 py-3.5 text-sm text-muted-foreground">{formatDate(i.issue_date)}</td>
                  <td className="px-4 py-3.5 text-sm font-mono text-right">{formatMoney(Number(i.total), i.currency)}</td>
                  <td className="px-6 py-3.5 text-center"><StatusBadge status={i.status} dueDate={i.due_date} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, accent, danger }: { icon: React.ReactNode; label: string; value: string; accent?: boolean; danger?: boolean }) {
  return (
    <div className="card-elevated p-5">
      <div className={`inline-flex h-8 w-8 items-center justify-center rounded-md mb-3 ${
        accent ? "bg-primary-light text-primary" : danger ? "bg-red-50 text-red-600" : "bg-secondary text-muted-foreground"
      }`}>{icon}</div>
      <div className="text-xs text-muted-foreground font-medium">{label}</div>
      <div className="text-2xl font-bold mt-1 font-mono">{value}</div>
    </div>
  );
}
