import { useEffect, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Loader2 } from "lucide-react";
import { api, errorText } from "../lib/api";
import { AuthShell } from "../components/AuthShell";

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
      <AuthShell title={t("auth.verifiedTitle")} subtitle={t("auth.verifiedSub")}>
        <div className="space-y-3">
          <p role="status" className="rounded-control bg-success/10 p-3 text-sm text-success">{t("auth.verified")}</p>
          <Link className="btn-primary w-full" to="/login">{t("auth.signInTitle")}</Link>
        </div>
      </AuthShell>
    );
  }
  return (
    <AuthShell title={t("auth.verifyTitle")} subtitle={t("auth.verifySub")}>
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
    </AuthShell>
  );
}
