import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { LayoutDashboard, FileText, Users, Settings, LogOut, Plus, Receipt } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useEffect, type ReactNode } from "react";

const NAV = [
  { to: "/app/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/app/invoices", label: "Invoices", icon: FileText },
  { to: "/app/clients", label: "Clients", icon: Users },
  { to: "/app/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { user, loading, signOut } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();

  useEffect(() => {
    if (!loading && !user) nav({ to: "/login", search: { redirect: loc.pathname } as any });
  }, [loading, user, nav, loc.pathname]);

  if (loading || !user) {
    return <div className="flex min-h-screen items-center justify-center text-muted-foreground">Loading…</div>;
  }

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="hidden md:flex w-60 flex-col border-r border-border bg-sidebar">
        <div className="flex items-center gap-2 px-6 py-5 border-b border-border">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Receipt size={18} />
          </div>
          <span className="font-bold text-foreground text-[17px]">InvoiceFlow</span>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1">
          <Link
            to="/app/invoices/new"
            className="flex items-center gap-2 px-3 py-2.5 mb-3 rounded-md bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary-dark transition-colors"
          >
            <Plus size={16} /> New Invoice
          </Link>
          {NAV.map((item) => {
            const active = loc.pathname.startsWith(item.to);
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                  active
                    ? "bg-primary-light text-primary-dark border-l-[3px] border-primary"
                    : "text-secondary-foreground hover:bg-secondary hover:text-foreground"
                }`}
              >
                <Icon size={18} />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-border p-3">
          <div className="px-3 py-2 text-xs text-muted-foreground truncate">{user.email}</div>
          <button
            onClick={async () => { await signOut(); nav({ to: "/login" }); }}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm text-secondary-foreground hover:bg-secondary"
          >
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0">
        {/* mobile header */}
        <div className="md:hidden flex items-center justify-between px-4 py-3 border-b bg-card">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Receipt size={14} />
            </div>
            <span className="font-bold text-[15px]">InvoiceFlow</span>
          </div>
          <button onClick={async () => { await signOut(); nav({ to: "/login" }); }} className="text-sm text-muted-foreground">Sign out</button>
        </div>
        <div className="md:hidden flex overflow-x-auto px-2 py-2 gap-1 border-b bg-card">
          {NAV.map((item) => {
            const active = loc.pathname.startsWith(item.to);
            return (
              <Link key={item.to} to={item.to}
                className={`whitespace-nowrap px-3 py-1.5 rounded-md text-xs font-medium ${active ? "bg-primary-light text-primary-dark" : "text-secondary-foreground"}`}>
                {item.label}
              </Link>
            );
          })}
          <Link to="/app/invoices/new" className="whitespace-nowrap px-3 py-1.5 rounded-md text-xs font-semibold bg-primary text-primary-foreground ml-auto">+ New</Link>
        </div>
        <div className="p-5 md:p-8 max-w-7xl mx-auto">{children}</div>
      </main>
    </div>
  );
}
