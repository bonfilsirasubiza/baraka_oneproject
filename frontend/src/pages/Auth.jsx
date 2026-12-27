import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { CheckCircle2, ShieldCheck, Sparkles, Truck } from "lucide-react";
import { api } from "../lib/api";
import { dashboardPath, useAuth } from "../lib/auth";
import { Form } from "../components/Form";
import { Logo } from "../components/Layout";
import Hero3D from "../components/Hero3D";
import Seo from "../components/Seo";

function Shell({ title, subtitle, children }) {
  return (
    <div className="mx-auto grid max-w-5xl items-center gap-8 px-4 py-10 lg:grid-cols-[minmax(0,1fr)_360px] lg:px-0">
      <Seo title={title} description={subtitle || `${title} — BARAKA RWANDA account`} />
      <Seo title={title} description={subtitle || `${title} — BARAKA RWANDA account`} />
      <div className="mx-auto w-full max-w-lg">
        <div className="mb-6 text-center"><Logo /></div>
        <div className="rounded-modal border border-line bg-card p-6 shadow-e2 sm:p-8">
          <h1 className="h1 text-center text-3xl sm:text-4xl">{title}</h1>
          {subtitle && <p className="mt-2 text-center text-base text-ink-muted">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
      </div>
      <aside className="hidden min-h-[28rem] flex-col items-center justify-center rounded-modal border border-line bg-elevated p-8 lg:flex">
        <Hero3D />
        <h2 className="mt-6 text-center font-display text-2xl font-extrabold tracking-tight">Everything in one place</h2>
        <ul className="mt-4 w-full space-y-3 text-sm text-ink-muted">
          <li className="flex items-center gap-2"><Truck className="h-4 w-4 shrink-0 text-ink" />Track orders and deliveries</li>
          <li className="flex items-center gap-2"><Sparkles className="h-4 w-4 shrink-0 text-ink" />Request digital services and follow progress</li>
          <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 shrink-0 text-ink" />Warranty, support tickets and invoices</li>
        </ul>
      </aside>
    </div>
  );
}

const email = { name: "email", type: "email", required: true, wide: true, autoComplete: "email", floating: true };
const password = { name: "password", type: "password", required: true, minLength: 8, wide: true, floating: true, reveal: true, strength: true };

function ResendVerification({ defaultEmail = "" }) {
  const m = useMutation({ mutationFn: (v) => api.post("/auth/resend-verification", v) });
  const sentTo = m.variables?.email || defaultEmail;
  return (
    <div className="mt-5 rounded-card border border-line bg-elevated p-4">
      <p className="text-sm font-bold">Did not get the verification email?</p>
      <p className="mb-3 mt-1 text-xs text-ink-muted">Send a new verification link to your address. The link works for one hour.</p>
      <Form action={m} submitLabel="Send new link" onSubmit={(v) => m.mutate(v)} values={{ email: defaultEmail }} className="sm:grid-cols-1" fields={[{ ...email, label: "Your email", floating: false }]} />
      {m.isSuccess && <p role="status" className="mt-3 rounded-control bg-success/10 px-3 py-2 text-sm text-success">New link sent to {sentTo}. Check your inbox and spam folder.</p>}
    </div>
  );
}

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const from = useLocation().state?.from;
  const m = useMutation({ mutationFn: (v) => login(v.email, v.password), onSuccess: (user) => navigate(from && from !== "/" ? from : dashboardPath(user), { replace: true }) });
  return (
    <Shell title="Welcome back" subtitle="Sign in to manage orders, wishlist and service requests.">
      <Form action={m} submitLabel="Sign in" onSubmit={(v) => m.mutate(v)} className="sm:grid-cols-1" fields={[email, { ...password, minLength: undefined, strength: false, label: "Password" }]} />
      {m.isError && <ResendVerification defaultEmail={m.variables?.email ?? ""} />}
      <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <Link className="link" to="/register">Create an account</Link>
        <Link className="link" to="/forgot">Forgot password?</Link>
      </p>
    </Shell>
  );
}

export function Register() {
  const m = useMutation({ mutationFn: (v) => api.post("/auth/register", v) });
  return (
    <Shell title="Create your account" subtitle="It takes less than a minute.">
      {m.isSuccess ? (
        <div className="rounded-card border border-success/30 bg-success/10 p-4 text-sm">
          <p className="flex items-center gap-2 font-bold text-success"><CheckCircle2 className="h-5 w-5" />Account created</p>
          <p className="mt-1">Check your email for the verification link, then sign in.</p>
          <Link to="/login" className="btn-primary btn-sm mt-3">Continue to sign in</Link>
        </div>
      ) : (
        <Form action={m} submitLabel="Create account" onSubmit={(v) => m.mutate(v)} fields={[
          { name: "fullName", required: true, wide: true, autoComplete: "name", floating: true }, email,
          { name: "phone", type: "tel", wide: true, label: "Phone (+2507XXXXXXXX)", autoComplete: "tel", floating: true }, password,
          { name: "marketingConsent", type: "checkbox", label: "Send me offers (optional)" },
        ]} />
      )}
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
            : <p className="rounded-control bg-warning/15 p-3 text-sm">This link has no code. Ask for a new link below.</p>}
          {(m.isError || !token) && <ResendVerification />}
        </>
      )}
    </Shell>
  );
}
