"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, IdCard, Loader2, LogIn, Mail, LifeBuoy, AlertTriangle, Info } from "lucide-react";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import { LogoMark } from "@/components/shell/Logo";
import { CameraScanner } from "@/components/scanner/CameraScanner";

const Schema = z.object({
  email: z.string().trim().min(1, "Enter your e-mail address").email("Enter a valid e-mail address"),
  password: z.string().min(1, "Enter your password"),
});

function setRememberCookies(remember: boolean) {
  const secure = location.protocol === "https:" ? "; Secure" : "";
  if (remember) {
    document.cookie = `tc_requires_ephemeral=; Max-Age=0; Path=/; SameSite=Lax${secure}`;
    document.cookie = `tc_ephemeral=; Max-Age=0; Path=/; SameSite=Lax${secure}`;
  } else {
    document.cookie = `tc_requires_ephemeral=1; Max-Age=31536000; Path=/; SameSite=Lax${secure}`;
    document.cookie = `tc_ephemeral=1; Path=/; SameSite=Lax${secure}`; // session cookie
  }
}

export function LoginForm({ next, notice, supportEmail }: { next?: string; notice: string | null; supportEmail: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<"email" | "badge">("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [badge, setBadge] = useState("");
  const [scanning, setScanning] = useState(false);
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState<{ email?: string; password?: string; badge?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  const dest = next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrors({});
    if (mode === "email") {
      const parsed = Schema.safeParse({ email, password });
      if (!parsed.success) {
        const f = parsed.error.flatten().fieldErrors;
        setErrors({ email: f.email?.[0], password: f.password?.[0] });
        return;
      }
      setBusy(true);
      const { error } = await createClient().auth.signInWithPassword(parsed.data);
      if (error) {
        setBusy(false);
        setErrors({
          form: /invalid login/i.test(error.message)
            ? "E-mail or password is incorrect."
            : /email not confirmed/i.test(error.message)
              ? "NOT_CONFIRMED"
              : /fetch|network/i.test(error.message)
                ? "Can't reach the server. Check your connection and try again."
                : error.message,
        });
        return;
      }
    } else {
      if (badge.trim().length < 3) return setErrors({ badge: "Scan or type your employee ID" });
      if (!password) return setErrors({ password: "Enter your password" });
      setBusy(true);
      const res = await fetch("/api/auth/badge", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: badge, password }) });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setBusy(false);
        setErrors({ form: body.error ?? "Sign-in failed" });
        return;
      }
    }
    setRememberCookies(remember);
    router.replace(dest);
    router.refresh();
  }

  return (
    <section className="si-panel" aria-labelledby="si-title">
      <div className="si-brand si-in">
        <LogoMark className="si-mark" />
        <div>
          <b>Tool Connected</b>
          <span>Inventory and tracking</span>
        </div>
      </div>

      <div className="si-body">
        <div className="si-in">
          <p className="si-eyebrow">Construction tool tracking</p>
          <h1 id="si-title" className="si-title">Sign in</h1>
          <p className="si-lead">Check tools out, approve requests and see who has what, on every project.</p>
        </div>

        <div className="si-in">
          {notice && (
            <div className="si-note" role="status">
              <Info className="h-4 w-4" aria-hidden /> <span>{notice}</span>
            </div>
          )}
          {errors.form && (
            <div className="si-err" role="alert">
              <AlertTriangle className="h-4 w-4" aria-hidden />
              {errors.form === "NOT_CONFIRMED" ? (
                <span>
                  Your e-mail isn&apos;t verified yet.{" "}
                  <Link href={`/register?step=verify&email=${encodeURIComponent(email.trim().toLowerCase())}`}>Enter your verification code</Link>
                </span>
              ) : (
                <span>{errors.form}</span>
              )}
            </div>
          )}

          <div className="si-seg" role="tablist" aria-label="Sign-in method">
            {(["email", "badge"] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => {
                  setMode(m);
                  setErrors({});
                }}
              >
                {m === "email" ? <Mail className="h-4 w-4" aria-hidden /> : <IdCard className="h-4 w-4" aria-hidden />}
                {m === "email" ? "E-mail" : "Employee ID"}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={onSubmit} noValidate className="si-form si-in">
          {mode === "email" ? (
            <div>
              <label htmlFor="email" className="si-label">E-mail</label>
              <input id="email" type="email" autoComplete="username" inputMode="email" className="si-inp" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!errors.email} aria-describedby={errors.email ? "email-err" : undefined} placeholder="you@company.com" />
              {errors.email && <p id="email-err" className="si-fe">{errors.email}</p>}
            </div>
          ) : (
            <div>
              <label htmlFor="badge" className="si-label">Employee ID</label>
              <div className="flex gap-2">
                <input id="badge" className="si-inp mono" autoComplete="off" value={badge} onChange={(e) => setBadge(e.target.value.toUpperCase())} placeholder="EMP-1001" aria-invalid={!!errors.badge} aria-describedby={errors.badge ? "badge-err" : "badge-help"} />
                <button type="button" className="si-btn" onClick={() => setScanning((s) => !s)} aria-pressed={scanning}>
                  <IdCard className="h-5 w-5" aria-hidden /> {scanning ? "Stop" : "Scan"}
                </button>
              </div>
              {errors.badge ? <p id="badge-err" className="si-fe">{errors.badge}</p> : <p id="badge-help" className="si-help">Scan the barcode on your ID badge, or type it.</p>}
              {scanning && (
                <div className="si-scan">
                  <CameraScanner
                    active={scanning}
                    onDetected={(code) => {
                      setBadge(code.toUpperCase());
                      setScanning(false);
                      document.getElementById("password")?.focus();
                    }}
                  />
                </div>
              )}
            </div>
          )}

          <div>
            <label htmlFor="password" className="si-label">Password</label>
            <div className="si-pw">
              <input id="password" type={show ? "text" : "password"} autoComplete="current-password" className="si-inp" value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={!!errors.password} aria-describedby={errors.password ? "password-err" : undefined} />
              <button type="button" onClick={() => setShow((s) => !s)} className="si-eye" aria-label={show ? "Hide password" : "Show password"} aria-pressed={show}>
                {show ? <EyeOff className="h-5 w-5" aria-hidden /> : <Eye className="h-5 w-5" aria-hidden />}
              </button>
            </div>
            {errors.password && <p id="password-err" className="si-fe">{errors.password}</p>}
          </div>

          <div className="si-row">
            <label className="si-check">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
              Remember me
            </label>
            <Link href="/forgot-password" className="si-link">Forgot password?</Link>
          </div>

          <button type="submit" className="si-btn pri full" disabled={busy} aria-busy={busy}>
            {busy ? <Loader2 className="si-spin h-5 w-5" aria-hidden /> : <LogIn className="h-5 w-5" aria-hidden />}
            {busy ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <div className="si-in">
          <div className="si-or">New to Tool Connected</div>
          <Link href="/register" className="si-btn full">Create an account</Link>
        </div>
      </div>

      <div className="si-foot si-in">
        <span className="flex items-center gap-1.5">
          <LifeBuoy className="h-4 w-4" aria-hidden />
          Need help?{" "}
          <a href={`mailto:${supportEmail}?subject=Tool%20Connected%20account%20support`}>Contact your administrator</a>
        </span>
        <span className="si-mono">Tool Connected</span>
      </div>
    </section>
  );
}
