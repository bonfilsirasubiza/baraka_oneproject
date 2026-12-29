import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Loader2 } from "lucide-react";
import { api, errorText } from "../lib/api";
import { dashboardPath, useAuth } from "../lib/auth";
import { Form } from "../components/Form";
import Seo from "../components/Seo";

/** Full-page auth frame: no site header, no footer, no logo, no side panel. */
function Shell({ title, subtitle, children }) {
  const { t } = useTranslation();
  return (
    <div className="grid min-h-screen place-items-center bg-surface px-4 py-10">
      <Seo title={`${title} — BARAKA RWANDA`} description={subtitle || `${title} — BARAKA RWANDA account`} />
      <main className="w-full max-w-md">
        <div className="rounded-modal border border-line bg-card p-6 shadow-e2 sm:p-8">
          <Link to="/" aria-label={t("auth.back")} title={t("auth.back")} className="-ml-2 mb-2 inline-flex min-h-11 items-center gap-1.5 rounded-control px-2 py-1.5 text-sm font-semibold text-ink-muted transition hover:bg-elevated hover:text-ink">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> {t("auth.back")}
          </Link>
          <h1 className="h1 text-center text-3xl sm:text-4xl">{title}</h1>
          {subtitle && <p className="mt-2 text-center text-base text-ink-muted">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
      </main>
    </div>
  );
}

export function Login() {
  const { t } = useTranslation();
  const { login } = useAuth();
  const navigate = useNavigate();
  const from = useLocation().state?.from;
  const m = useMutation({ mutationFn: (v) => login(v.email, v.password), onSuccess: (user) => navigate(from && from !== "/" ? from : dashboardPath(user), { replace: true }) });
  const msg = m.isError ? errorText(m.error) : "";
  const needsCode = /verif|code/i.test(msg);
  const email = { name: "email", type: "email", required: true, wide: true, autoComplete: "email", floating: true, label: t("auth.email") };
  const password = { name: "password", type: "password", required: true, wide: true, autoComplete: "current-password", floating: true, reveal: true, label: t("auth.password") };
  return (
    <Shell title={t("auth.signInTitle")} subtitle={t("auth.signInSub")}>
      <Form action={m} submitLabel={t("auth.signInSubmit")} onSubmit={(v) => m.mutate(v)} className="sm:grid-cols-1" fields={[email, password]} />
      {needsCode && (
        <p className="mt-3 rounded-control bg-warning/15 px-3 py-2 text-sm">
          <Link className="link font-semibold" to={`/verify-email?email=${encodeURIComponent(m.variables?.email ?? "")}`}>{t("auth.needCode")}</Link>
        </p>
      )}
      <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <Link className="link" to="/register">{t("auth.createAccount")}</Link>
        <Link className="link" to="/forgot">{t("auth.forgot")}</Link>
      </p>
    </Shell>
  );
}

export function Register() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const m = useMutation({
    mutationFn: (v) => api.post("/auth/register", v),
    onSuccess: (_, v) => navigate(`/verify-email?email=${encodeURIComponent(v.email.trim())}`, { state: { sentAt: Date.now() } }),
  });
  const password = { name: "password", type: "password", required: true, minLength: 8, wide: true, floating: true, reveal: true, strength: true, label: t("auth.password") };
  return (
    <Shell title={t("auth.registerTitle")} subtitle={t("auth.registerSub")}>
      <Form action={m} submitLabel={t("auth.registerSubmit")} onSubmit={(v) => m.mutate(v)} fields={[
        { name: "fullName", required: true, wide: true, autoComplete: "name", floating: true, label: t("auth.fullName") },
        { name: "email", type: "email", required: true, wide: true, autoComplete: "email", floating: true, label: t("auth.email") },
        { name: "phone", type: "tel", wide: true, label: t("auth.phone"), autoComplete: "tel", floating: true },
        password,
        { name: "marketingConsent", type: "checkbox", label: t("auth.offers") },
      ]} />
      <p className="mt-4 text-sm"><Link className="link" to="/login">{t("auth.haveAccount")}</Link></p>
    </Shell>
  );
}

export function VerifyEmail() {
  const { t } = useTranslation();
  const [p] = useSearchParams();
  const loc = useLocation();
  const [emailValue, setEmailValue] = useState(p.get("email") ?? "");
  const [code, setCode] = useState("");
  const [sentAt, setSentAt] = useState(loc.state?.sentAt ?? 0);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);
  const wait = sentAt ? Math.max(0, 60 - Math.floor((now - sentAt) / 1000)) : 0;
  const emailOk = /^\S+@\S+\.\S+$/.test(emailValue.trim());
  const verify = useMutation({ mutationFn: () => api.post("/auth/verify-email-code", { email: emailValue.trim(), code: code.trim() }) });
  const resend = useMutation({
    mutationFn: () => api.post("/auth/resend-code", { email: emailValue.trim() }),
    onSuccess: () => setSentAt(Date.now()),
  });
  if (verify.isSuccess) {
    return (
      <Shell title={t("auth.verifiedTitle")} subtitle={t("auth.verifiedSub")}>
        <div className="space-y-3">
          <p role="status" className="rounded-control bg-success/10 p-3 text-sm text-success">{t("auth.verified")}</p>
          <Link className="btn-primary w-full" to="/login">{t("auth.signInTitle")}</Link>
        </div>
      </Shell>
    );
  }
  return (
    <Shell title={t("auth.verifyTitle")} subtitle={t("auth.verifySub")}>
      <form noValidate className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (emailOk && /^[0-9]{6}$/.test(code.trim())) verify.mutate(); }}>
        <div>
          <label htmlFor="verify-email" className="label">{t("auth.email")}</label>
          <input id="verify-email" type="email" autoComplete="email" className="input" placeholder="you@example.com" value={emailValue} onChange={(e) => setEmailValue(e.target.value)} required />
        </div>
        <div>
          <label htmlFor="verify-code" className="label">{t("auth.code")}</label>
          <input id="verify-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="000000" className="input text-center text-xl font-extrabold tracking-[0.4em]" value={code} onChange={(e) => setCode(e.target.value.replace(/[^0-9]/g, "").slice(0, 6))} required />
          <p className="mt-1 text-xs text-ink-muted">{t("auth.codeHint")}</p>
        </div>
        {verify.isError && <p role="alert" className="rounded-control bg-danger/10 px-3 py-2 text-sm text-danger">{errorText(verify.error)}</p>}
        <button type="submit" className="btn-primary w-full" disabled={verify.isPending || !emailOk || !/^[0-9]{6}$/.test(code.trim())}>
          {verify.isPending && <Loader2 className="h-4 w-4 animate-spin" />} {t("auth.verifySubmit")}
        </button>
      </form>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
        <button type="button" className="link min-h-11 disabled:opacity-50" disabled={resend.isPending || wait > 0 || !emailOk} onClick={() => resend.mutate()}>
          {wait > 0 ? t("auth.resendIn", { s: wait }) : t("auth.resend")}
        </button>
        <Link className="link inline-flex min-h-11 items-center" to="/login">{t("auth.backToSignIn")}</Link>
      </div>
      {resend.isSuccess && <p role="status" className="mt-3 rounded-control bg-success/10 px-3 py-2 text-sm text-success">{resend.data?.message || t("auth.newCode", { email: emailValue.trim() })}</p>}
      {resend.isError && <p role="alert" className="mt-3 rounded-control bg-danger/10 px-3 py-2 text-sm text-danger">{errorText(resend.error)}</p>}
    </Shell>
  );
}

export function Forgot() {
  const { t } = useTranslation();
  const m = useMutation({ mutationFn: (v) => api.post("/auth/forgot-password", v) });
  const email = { name: "email", type: "email", required: true, wide: true, autoComplete: "email", floating: true, label: t("auth.email") };
  return (
    <Shell title={t("auth.forgotTitle")} subtitle={t("auth.forgotSub")}>
      {m.isSuccess ? <p className="rounded-control bg-success/10 p-3 text-sm text-success">{t("auth.forgotSent")}</p>
        : <Form action={m} submitLabel={t("auth.forgotSubmit")} onSubmit={(v) => m.mutate(v)} className="sm:grid-cols-1" fields={[email]} />}
      <p className="mt-4 text-sm"><Link className="link inline-flex min-h-11 items-center" to="/login">{t("auth.backToSignIn")}</Link></p>
    </Shell>
  );
}

export function Reset() {
  const { t } = useTranslation();
  const [p] = useSearchParams();
  const m = useMutation({ mutationFn: (v) => api.post("/auth/reset-password", { ...v, token: p.get("token") }) });
  const password = { name: "password", type: "password", required: true, minLength: 8, wide: true, floating: true, reveal: true, strength: true, label: t("auth.password") };
  return (
    <Shell title={t("auth.resetTitle")} subtitle={t("auth.resetSub")}>
      {m.isSuccess ? <div className="space-y-3"><p className="rounded-control bg-success/10 p-3 text-sm text-success">{t("auth.resetDone")}</p><Link className="btn-primary" to="/login">{t("auth.signInTitle")}</Link></div>
        : <Form action={m} submitLabel={t("auth.resetSubmit")} onSubmit={(v) => m.mutate(v)} className="sm:grid-cols-1" fields={[password]} />}
    </Shell>
  );
}

/** Old email links (verify token or change-email link) still open here. New accounts use the 6-digit code page. */
export function Verify() {
  const { t } = useTranslation();
  const [p] = useSearchParams();
  const token = p.get("token");
  const m = useMutation({ mutationFn: () => api.post("/auth/verify-email", { token }) });
  return (
    <Shell title={t("auth.tokenTitle")} subtitle={t("auth.tokenSub")}>
      {m.isSuccess ? <div className="space-y-3"><p className="rounded-control bg-success/10 p-3 text-sm text-success">{t("auth.verified")}</p><Link className="btn-primary" to="/login">{t("auth.signInTitle")}</Link></div> : (
        <>
          {token
            ? <Form action={m} submitLabel={t("auth.tokenSubmit")} onSubmit={() => m.mutate()} fields={[]} />
            : <p className="rounded-control bg-warning/15 p-3 text-sm">{t("auth.noToken")} <Link className="link" to="/verify-email">{t("auth.useCode")}</Link>.</p>}
          {m.isError && <p className="mt-4 rounded-control bg-danger/10 p-3 text-sm text-danger">{t("auth.badLink")} <Link className="link" to="/verify-email">{t("auth.useCode")}</Link>.</p>}
        </>
      )}
    </Shell>
  );
}
