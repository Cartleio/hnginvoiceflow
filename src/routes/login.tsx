import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { Receipt } from "lucide-react";

export const Route = createFileRoute("/login")({
  component: LoginPage,
});

function LoginPage() {
  const { signIn, user } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (user) nav({ to: "/app/dashboard" }); }, [user, nav]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await signIn(email, password);
    setBusy(false);
    if (error) { toast.error(error); return; }
    toast.success("Welcome back");
    nav({ to: "/app/dashboard" });
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="w-full max-w-md">
        <Link to="/" className="flex items-center justify-center gap-2 mb-8">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground"><Receipt size={18} /></div>
          <span className="font-bold text-[18px]">InvoiceFlow</span>
        </Link>
        <div className="card-elevated p-8">
          <h1 className="text-xl font-bold">Sign in</h1>
          <p className="text-sm text-muted-foreground mt-1">Welcome back to your workspace</p>
          <form onSubmit={submit} className="mt-6 space-y-4">
            <Field label="Email">
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input" placeholder="you@example.com" />
            </Field>
            <Field label="Password">
              <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="input" placeholder="••••••••" />
            </Field>
            <button disabled={busy} type="submit" className="btn-primary w-full">{busy ? "Signing in…" : "Sign in"}</button>
          </form>
          <p className="text-sm text-secondary-foreground mt-6 text-center">
            New here? <Link to="/signup" className="text-primary font-semibold hover:underline">Create an account</Link>
          </p>
        </div>
      </div>
      <FormStyles />
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-[13px] font-medium text-secondary-foreground mb-1.5">{label}</span>
      {children}
    </label>
  );
}

export function FormStyles() {
  return (
    <style>{`
      .input { width:100%; background:white; border:1.5px solid var(--input); border-radius:8px; padding:10px 14px; font-size:15px; color:var(--foreground); transition: all 150ms; }
      .input::placeholder { color: oklch(0.65 0.02 260); }
      .input:focus { outline:none; border-color: var(--primary); box-shadow: 0 0 0 3px rgba(5,148,68,0.15); }
      .input:disabled { background: var(--secondary); color: var(--muted-foreground); cursor: not-allowed; }
      .btn-primary { display:inline-flex; align-items:center; justify-content:center; gap:6px; background: var(--primary); color: var(--primary-foreground); font-weight:600; font-size:14px; padding:10px 20px; border-radius:8px; transition: all 150ms; }
      .btn-primary:hover { background: var(--primary-dark); }
      .btn-primary:disabled { opacity:0.45; cursor:not-allowed; }
      .btn-secondary { display:inline-flex; align-items:center; justify-content:center; gap:6px; background:white; color: var(--secondary-foreground); border:1.5px solid var(--input); font-weight:600; font-size:14px; padding:10px 20px; border-radius:8px; transition: all 150ms; }
      .btn-secondary:hover { background: var(--secondary); border-color: oklch(0.70 0.02 260); }
      .btn-danger { display:inline-flex; align-items:center; justify-content:center; gap:6px; background:white; color: var(--destructive); border:1.5px solid var(--destructive); font-weight:600; font-size:14px; padding:10px 20px; border-radius:8px; transition: all 150ms; }
      .btn-danger:hover { background: oklch(0.97 0.04 27); }
      .btn-ghost { display:inline-flex; align-items:center; gap:6px; color: var(--primary); font-weight:600; font-size:14px; padding:8px 12px; border-radius:8px; }
      .btn-ghost:hover { background: var(--primary-light); }
    `}</style>
  );
}
