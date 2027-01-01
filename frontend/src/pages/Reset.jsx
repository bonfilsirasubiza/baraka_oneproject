import { Link, useSearchParams } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { api } from "../lib/api";
import { Form } from "../components/Form";
import { AuthShell } from "../components/AuthShell";

export function Reset() {
  const { t } = useTranslation();
  const [p] = useSearchParams();
  const m = useMutation({ mutationFn: (v) => api.post("/auth/reset-password", { ...v, token: p.get("token") }) });
  const password = { name: "password", type: "password", required: true, minLength: 8, wide: true, floating: true, reveal: true, strength: true, label: t("auth.password") };
  return (
    <AuthShell title={t("auth.resetTitle")} subtitle={t("auth.resetSub")}>
      {m.isSuccess ? <div className="space-y-3"><p className="rounded-control bg-success/10 p-3 text-sm text-success">{t("auth.resetDone")}</p><Link className="btn-primary" to="/login">{t("auth.signInTitle")}</Link></div>
        : <Form action={m} submitLabel={t("auth.resetSubmit")} onSubmit={(v) => m.mutate(v)} className="sm:grid-cols-1" fields={[password]} />}
    </AuthShell>
  );
}
