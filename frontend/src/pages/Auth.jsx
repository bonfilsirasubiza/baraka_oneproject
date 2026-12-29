import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { ArrowLeft, Loader2 } from "lucide-react";
import { api, errorText } from "../lib/api";
import { dashboardPath, useAuth } from "../lib/auth";
import { Form } from "../components/Form";
import Seo from "../components/Seo";

/** Full-page auth frame: no site header, no footer, no logo, no side panel. */
function Shell({ title, subtitle, children }) {
  return (
    <div className="grid min-h-screen place-items-center bg-surface px-4 py-10">
      <Seo title={`${title} — BARAKA RWANDA`} description={subtitle || `${title} — BARAKA RWANDA account`} />
      <main className="w-full max-w-md">
        <div className="rounded-modal border border-line bg-card p-6 shadow-e2 sm:p-8">
          <Link to="/" aria-label="Back to home" title="Back to home" className="-ml-2 mb-2 inline-flex items-center gap-1.5 rounded-control px-2 py-1.5 text-sm font-semibold text-ink-muted transition hover:bg-elevated hover:text-ink">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to home
          </Link>
          <h1 className="h1 text-center text-3xl sm:text-4xl">{title}</h1>
          {subtitle && <p className="mt-2 text-center text-base text-ink-muted">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
      </main>
    </div>
  );
}

const email = { name: "email", type: "email", required: true, wide: true, autoComplete: "email", floating: true };
const password = { name: "password", type: "password", required: true, minLength: 8, wide: true, floating: true, reveal: true, strength: true };

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const from = useLocation().state?.from;
  const m = useMutation({ mutationFn: (v) => login(v.email, v.password), onSuccess: (user) => navigate(from && from !== "/" ? from : dashboardPath(user), { replace: true }) });
  const msg = m.isError ? errorText(m.error) : "";
  const needsCode = /verif|code/i.test(msg);
  return (
    <Shell title="Sign in" subtitle="Sign in to manage orders, bookings and your wallet.">
      <Form action={m} submitLabel="Sign in" onSubmit={(v) => m.mutate(v)} className="sm:grid-cols-1" fields={[email, { ...password, minLength: undefined, strength: false, label: "Password" }]} />
      {needsCode && (
        <p className="mt-3 rounded-control bg-warning/15 px-3 py-2 text-sm">
          <Link className="link font-semibold" to={`/verify-email?email=${encodeURIComponent(m.variables?.email ?? "")}`}>Enter your 6-digit verification code</Link>
        </p>
      )}
      <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <Link className="link" to="/register">Create an account</Link>
        <Link className="link" to="/forgot">Forgot password?</Link>
      </p>
    </Shell>
  );
}

export function Register() {
  const navigate = useNavigate();
  const m = useMutation({
    mutationFn: (v) => api.post("/auth/register", v),
    onSuccess: (_, v) => navigate(`/verify-email?email=${encodeURIComponent(v.email.trim())}`, { state: { sentAt: Date.now() } }),
  });
  return (
    <Shell title="Create your account" subtitle="It takes less than a minute.">
      <Form action={m} submitLabel="Create account" onSubmit={(v) => m.mutate(v)} fields={[
        { name: "fullName", required: true, wide: true, autoComplete: "name", floating: true },
        email,
        { name: "phone", type: "tel", wide: true, label: "Phone (+2507XXXXXXXX)", autoComplete: "tel", floating: true },
        password,
        { name: "marketingConsent", type: "checkbox", label: "Send me offers (optional)" },
      ]} />
      <p className="mt-4 text-sm"><Link className="link" to="/login">Already have an account? Sign in</Link></p>
    </Shell>
  );
}

export function VerifyEmail() {
  const [p] = useSearchParams();
  const loc = useLocation();
  const [emailValue, setEmailValue] = useState(p.get("email") ?? "");
  const [code, setCode] = useState("");
  const [sentAt, setSentAt] = useState(loc.state?.sentAt ?? 0);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const wait = sentAt ? Math.max(0, 60 - Math.floor((now - sentAt) / 1000)) : 0;
  const emailOk = /^\S+@\S+\.\S+$/.test(emailValue.trim());
  const verify = useMutation({ mutationFn: () => api.post("/auth/verify-email-code", { email: emailValue.trim(), code: code.trim() }) });
  const resend = useMutation({
    mutationFn: () => api.post("/auth/resend-code", { email: emailValue.trim() }),
    onSuccess: () => setSentAt(Date.now()),
  });
  if (verify.isSuccess) {
    return (
      <Shell title="Email verified" subtitle="Your account is ready.">
        <div className="space-y-3">
          <p role="status" className="rounded-control bg-success/10 p-3 text-sm text-success">Email verified. You can sign in now.</p>
          <Link className="btn-primary w-full" to="/login">Sign in</Link>
        </div>
      </Shell>
    );
  }
  return (
    <Shell title="Verify your email" subtitle="Enter the 6-digit code we mailed to your address.">
      <form noValidate className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (emailOk && /^[0-9]{6}$/.test(code.trim())) verify.mutate(); }}>
        <div>
          <label htmlFor="verify-email" className="label">Email address</label>
          <input id="verify-email" type="email" autoComplete="email" className="input" placeholder="you@example.com" value={emailValue} onChange={(e) => setEmailValue(e.target.value)} required />
        </div>
        <div>
          <label htmlFor="verify-code" className="label">6-digit code</label>
          <input id="verify-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="000000" className="input text-center text-xl font-extrabold tracking-[0.4em]" value={code} onChange={(e) => setCode(e.target.value.replace(/[^0-9]/g, "").slice(0, 6))} required />
          <p className="mt-1 text-xs text-ink-muted">The code expires 10 minutes after it is sent. You have 5 tries.</p>
        </div>
        {verify.isError && <p role="alert" className="rounded-control bg-danger/10 px-3 py-2 text-sm text-danger">{errorText(verify.error)}</p>}
        <button type="submit" className="btn-primary w-full" disabled={verify.isPending || !emailOk || !/^[0-9]{6}$/.test(code.trim())}>
          {verify.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Verify email
        </button>
      </form>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
        <button type="button" className="link disabled:opacity-50" disabled={resend.isPending || wait > 0 || !emailOk} onClick={() => resend.mutate()}>
          {wait > 0 ? `Send a new code in ${wait}s` : "Send a new code"}
        </button>
        <Link className="link" to="/login">Back to sign in</Link>
      </div>
      {resend.isSuccess && <p role="status" className="mt-3 rounded-control bg-success/10 px-3 py-2 text-sm text-success">{resend.data?.message || `New code sent to ${emailValue.trim()}.`}</p>}
      {resend.isError && <p role="alert" className="mt-3 rounded-control bg-danger/10 px-3 py-2 text-sm text-danger">{errorText(resend.error)}</p>}
    </Shell>
  );
}

export function Forgot() {
  const m = useMutation({ mutationFn: (v) => api.post("/auth/forgot-password", v) });
  return (
    <Shell title="Reset password" subtitle="We will email you a secure link.">
      {m.isSuccess ? <p className="rounded-control bg-success/10 p-3 text-sm text-success">If this email exists, a reset link is on its way.</p>
        : <Form action={m} submitLabel="Send reset link" onSubmit={(v) => m.mutate(v)} className="sm:grid-cols-1" fields={[email]} />}
      <p className="mt-4 text-sm"><Link className="link" to="/login">Back to sign in</Link></p>
    </Shell>
  );
}

export function Reset() {
  const [p] = useSearchParams();
  const m = useMutation({ mutationFn: (v) => api.post("/auth/reset-password", { ...v, token: p.get("token") }) });
  return (
    <Shell title="Choose a new password" subtitle="Use at least 8 characters.">
      {m.isSuccess ? <div className="space-y-3"><p className="rounded-control bg-success/10 p-3 text-sm text-success">Password changed. You can sign in now.</p><Link className="btn-primary" to="/login">Sign in</Link></div>
        : <Form action={m} submitLabel="Change password" onSubmit={(v) => m.mutate(v)} className="sm:grid-cols-1" fields={[password]} />}
    </Shell>
  );
}

/** Old email links (verify token or change-email link) still open here. New accounts use the 6-digit code page. */
export function Verify() {
  const [p] = useSearchParams();
  const token = p.get("token");
  const m = useMutation({ mutationFn: () => api.post("/auth/verify-email", { token }) });
  return (
    <Shell title="Verify email" subtitle="Confirm your email address to finish setting up your account.">
      {m.isSuccess ? <div className="space-y-3"><p className="rounded-control bg-success/10 p-3 text-sm text-success">Email verified. You can sign in now.</p><Link className="btn-primary" to="/login">Sign in</Link></div> : (
        <>
          {token
            ? <Form action={m} submitLabel="Verify my email" onSubmit={() => m.mutate()} fields={[]} />
            : <p className="rounded-control bg-warning/15 p-3 text-sm">This link has no token. <Link className="link" to="/verify-email">Enter your 6-digit code instead</Link>.</p>}
          {m.isError && <p className="mt-4 rounded-control bg-danger/10 p-3 text-sm text-danger">This old link is invalid or has expired. <Link className="link" to="/verify-email">Enter your 6-digit code instead</Link>.</p>}
        </>
      )}
    </Shell>
  );
}
