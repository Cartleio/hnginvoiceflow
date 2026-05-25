import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { Receipt, Zap, ShieldCheck, FileDown, ArrowRight, Check } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "InvoiceFlow — Invoicing & receipts for freelancers" },
      { name: "description", content: "Create professional invoices in under 3 minutes. Track payments, convert to receipts, and export PDFs. Built for freelancers and small business." },
      { property: "og:title", content: "InvoiceFlow — Modern invoicing" },
      { property: "og:description", content: "Invoices, receipts, payment tracking in one fast workspace." },
    ],
  }),
  component: Landing,
});

function Landing() {
  const { user, loading } = useAuth();
  const nav = useNavigate();
  useEffect(() => {
    if (!loading && user) nav({ to: "/app/dashboard" });
  }, [loading, user, nav]);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Receipt size={18} />
            </div>
            <span className="font-bold text-[17px]">InvoiceFlow</span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/login" className="text-sm font-semibold text-secondary-foreground hover:text-foreground">Sign in</Link>
            <Link to="/signup" className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-dark transition-colors">
              Get started <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </header>

      <section className="max-w-6xl mx-auto px-6 pt-20 pb-24 text-center">
        <div className="inline-flex items-center gap-2 rounded-full bg-primary-light px-3 py-1 text-xs font-semibold text-primary-dark mb-6">
          <span className="h-1.5 w-1.5 rounded-full bg-primary" />
          Built for freelancers, creators & small business
        </div>
        <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-foreground max-w-3xl mx-auto leading-[1.1]">
          Invoicing that respects your time
        </h1>
        <p className="mt-5 text-lg text-secondary-foreground max-w-xl mx-auto">
          Create professional invoices in under 3 minutes. Track payments, convert paid invoices to receipts, and export pixel-perfect PDFs — all in one workspace.
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Link to="/signup" className="inline-flex items-center gap-1.5 rounded-md bg-primary px-6 py-3 text-[15px] font-semibold text-primary-foreground hover:bg-primary-dark transition-colors shadow-sm">
            Create free account <ArrowRight size={16} />
          </Link>
          <Link to="/login" className="inline-flex items-center rounded-md border border-input bg-card px-6 py-3 text-[15px] font-semibold text-secondary-foreground hover:bg-secondary transition-colors">
            Sign in
          </Link>
        </div>
        <p className="mt-4 text-xs text-muted-foreground">No credit card required · Set up in 60 seconds</p>
      </section>

      <section className="max-w-6xl mx-auto px-6 pb-24 grid md:grid-cols-3 gap-5">
        {[
          { icon: Zap, title: "Lightning fast", desc: "Auto-incrementing numbers, real-time totals, and saved client/business info. New invoice in under 3 minutes." },
          { icon: ShieldCheck, title: "Always organized", desc: "Track Draft, Sent, Paid, and Overdue at a glance. One-click convert paid invoices into branded receipts." },
          { icon: FileDown, title: "Pixel-perfect PDFs", desc: "Download or email invoices and receipts that look exactly like the on-screen preview. Multi-currency, tax & VAT ready." },
        ].map((f) => (
          <div key={f.title} className="card-elevated p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-light text-primary mb-4">
              <f.icon size={20} />
            </div>
            <h3 className="text-md font-semibold text-foreground">{f.title}</h3>
            <p className="mt-2 text-sm text-secondary-foreground leading-relaxed">{f.desc}</p>
          </div>
        ))}
      </section>

      <section className="max-w-4xl mx-auto px-6 pb-24">
        <div className="card-elevated p-8 md:p-12 text-center bg-gradient-to-b from-primary-light/50 to-card">
          <h2 className="text-2xl md:text-3xl font-bold text-foreground">Everything you need to get paid</h2>
          <div className="grid sm:grid-cols-2 gap-3 mt-8 text-left max-w-xl mx-auto">
            {[
              "Unlimited invoices & clients",
              "Multi-currency support",
              "Tax & VAT calculation",
              "PDF export with your branding",
              "Payment status tracking",
              "Receipts with PAID stamp",
              "Dashboard analytics",
              "Search & filter",
            ].map((t) => (
              <div key={t} className="flex items-center gap-2 text-sm text-secondary-foreground">
                <div className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground"><Check size={12} /></div>
                {t}
              </div>
            ))}
          </div>
          <Link to="/signup" className="mt-8 inline-flex items-center gap-1.5 rounded-md bg-primary px-6 py-3 text-[15px] font-semibold text-primary-foreground hover:bg-primary-dark transition-colors">
            Start invoicing — it's free <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      <footer className="border-t border-border bg-card">
        <div className="max-w-6xl mx-auto px-6 py-6 text-xs text-muted-foreground flex items-center justify-between">
          <span>© {new Date().getFullYear()} InvoiceFlow</span>
          <span>Made for independent workers everywhere</span>
        </div>
      </footer>
    </div>
  );
}
