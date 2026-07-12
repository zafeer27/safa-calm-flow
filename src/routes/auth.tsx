import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Safa Command Portal — Secure Access" },
      { name: "description", content: "Sign in to the Safa Command Portal to coordinate climate emergency triage and evacuation routing." },
      { property: "og:title", content: "Safa Command Portal" },
      { property: "og:description", content: "Secure access to Safa's climate disaster triage platform." },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loadingRole, setLoadingRole] = useState<string | null>(null);

  const enter = () => navigate({ to: "/" });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    enter();
  };

  const ssoRoles = [
    {
      id: "state",
      label: "State Emergency Management",
      hint: "Verified government coordination access",
      swatch: "bg-[color:var(--sage)] text-[color:var(--sage-foreground)]",
      ring: "ring-[color:var(--sage-deep)]/25",
    },
    {
      id: "ngo",
      label: "Registered NGO / Relief Agency",
      hint: "Partnered humanitarian organisations",
      swatch: "bg-white text-[color:var(--charcoal)]",
      ring: "ring-[color:var(--border)]",
    },
    {
      id: "volunteer",
      label: "Verified Community Volunteer",
      hint: "Ground-level responder credentials",
      swatch: "bg-[color:var(--peach)] text-[color:var(--peach-foreground)]",
      ring: "ring-[color:var(--peach-deep)]/25",
    },
  ];

  return (
    <main className="min-h-screen w-full bg-background flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-md fade-up">
        {/* Brand mark */}
        <div className="flex flex-col items-center text-center mb-10">
          <div className="flex items-center gap-2 mb-6">
            <span className="h-2 w-2 rounded-full bg-[color:var(--sage-deep)] soft-pulse" />
            <span className="text-[11px] uppercase tracking-[0.32em] text-muted-foreground">
              Luxe Voice AI
            </span>
          </div>
          <h1 className="font-serif text-4xl md:text-5xl font-medium text-[color:var(--charcoal)] leading-tight">
            Safa Command Portal
          </h1>
          <p className="mt-3 text-sm text-muted-foreground max-w-xs">
            A calm, secure entry point for climate emergency coordinators.
          </p>
        </div>

        {/* Login card */}
        <section className="rounded-3xl bg-card border border-[color:var(--border)] shadow-[0_1px_0_rgba(0,0,0,0.02),0_20px_60px_-30px_rgba(60,50,40,0.15)] p-8">
          <form onSubmit={onSubmit} className="space-y-5">
            <div className="space-y-2">
              <label htmlFor="email" className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                Operator Email
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@agency.gov"
                className="w-full rounded-2xl border border-[color:var(--border)] bg-background/60 px-4 py-3 text-sm text-[color:var(--charcoal)] placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-[color:var(--sage-deep)]/30 focus:border-[color:var(--sage-deep)]/40 transition"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="password" className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                Secure Passphrase
              </label>
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••"
                className="w-full rounded-2xl border border-[color:var(--border)] bg-background/60 px-4 py-3 text-sm text-[color:var(--charcoal)] placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-[color:var(--sage-deep)]/30 focus:border-[color:var(--sage-deep)]/40 transition"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-2xl bg-[color:var(--charcoal)] text-[color:var(--primary-foreground)] py-3 text-sm font-medium tracking-wide hover:opacity-95 active:opacity-90 transition"
            >
              Enter Command Portal
            </button>
          </form>

          {/* Divider */}
          <div className="flex items-center gap-3 my-7">
            <div className="h-px flex-1 bg-[color:var(--border)]" />
            <span className="text-[10px] uppercase tracking-[0.28em] text-muted-foreground">
              Or continue with verified role
            </span>
            <div className="h-px flex-1 bg-[color:var(--border)]" />
          </div>

          {/* SSO role buttons */}
          <div className="space-y-3">
            {ssoRoles.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  setLoadingRole(r.id);
                  setTimeout(enter, 450);
                }}
                className={`group w-full rounded-2xl ${r.swatch} ring-1 ${r.ring} px-5 py-4 flex items-center justify-between text-left transition hover:-translate-y-[1px] hover:shadow-[0_10px_30px_-20px_rgba(60,50,40,0.35)]`}
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">{r.label}</div>
                  <div className="text-[11px] opacity-70 mt-0.5 truncate">{r.hint}</div>
                </div>
                <span className="text-lg opacity-60 group-hover:opacity-100 transition">
                  {loadingRole === r.id ? "…" : "→"}
                </span>
              </button>
            ))}
          </div>
        </section>

        <p className="text-center text-[11px] text-muted-foreground mt-6 tracking-wide">
          Encrypted session · FEMA-aligned protocol · Powered by Safa Voice API
        </p>
      </div>
    </main>
  );
}
