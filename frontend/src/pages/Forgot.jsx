import { Link } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { api } from "../lib/api";
import { Form } from "../components/Form";
import { AuthShell } from "../components/AuthShell";

export function Forgot() {
  const { t } = useTranslation();
  const m = useMutation({ mutationFn: (v) => api.post("/auth/forgot-password", v) });
  const email = { name: "email", type: "email", required: true, wide: true, autoComplete: "email", floating: true, label: t("auth.email") };
  return (
    <AuthShell title={t("auth.forgotTitle")} subtitle={t("auth.forgotSub")}>
      {m.isSuccess ? <p className="rounded-control bg-success/10 p-3 text-sm text-success">{t("auth.forgotSent")}</p>
        : <Form action={m} submitLabel={t("auth.forgotSubmit")} onSubmit={(v) => m.mutate(v)} className="sm:grid-cols-1" fields={[email]} />}
      <p className="mt-4 text-sm"><Link className="link inline-flex min-h-11 items-center" to="/login">{t("auth.backToSignIn")}</Link></p>
    </AuthShell>
  );
}
