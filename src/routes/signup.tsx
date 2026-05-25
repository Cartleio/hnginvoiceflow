import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { Receipt } from "lucide-react";
import { FormStyles } from "./login";

export const Route = createFileRoute("/signup")({
  component: SignupPage,
});

function SignupPage() {
  const { signUp, user } = useAuth();
  const nav = useNavigate();
  const [businessName, setBusinessName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (user) nav({ to: "/app/dashboard" }); }, [user, nav]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 6) { toast.error("Password must be at least 6 characters"); return; }
    setBusy(true);
    const { error } = await signUp(email, password, businessName || "My Business");
    setBusy(false);
    if (error) { toast.error(error); return; }
    toast.success("Account created — welcome!");
    nav({ to: "/app/dashboard" });
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md">
        <Link to="/" className="flex items-center justify-center gap-2 mb-8">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground"><Receipt size={18} /></div>
          <span className="font-bold text-[18px]">InvoiceFlow</span>
        </Link>
        <div className="card-elevated p-8">
          <h1 className="text-xl font-bold">Create your account</h1>
          <p className="text-sm text-muted-foreground mt-1">Start invoicing in under 60 seconds</p>
          <form onSubmit={submit} className="mt-6 space-y-4">
            <label className="block">
              <span className="block text-[13px] font-medium text-secondary-foreground mb-1.5">Business name</span>
              <input value={businessName} onChange={(e) => setBusinessName(e.target.value)} className="input" placeholder="Acme Studio" />
            </label>
            <label className="block">
              <span className="block text-[13px] font-medium text-secondary-foreground mb-1.5">Email</span>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input" placeholder="you@example.com" />
            </label>
            <label className="block">
              <span className="block text-[13px] font-medium text-secondary-foreground mb-1.5">Password</span>
              <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="input" placeholder="At least 6 characters" />
            </label>
            <button disabled={busy} type="submit" className="btn-primary w-full">{busy ? "Creating account…" : "Create account"}</button>
          </form>
          <p className="text-sm text-secondary-foreground mt-6 text-center">
            Already have an account? <Link to="/login" className="text-primary font-semibold hover:underline">Sign in</Link>
          </p>
        </div>
      </div>
      <FormStyles />
    </div>
  );
}
