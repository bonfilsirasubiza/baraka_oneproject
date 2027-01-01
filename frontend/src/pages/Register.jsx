import { Link, useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { api } from "../lib/api";
import { Form } from "../components/Form";
import { AuthShell } from "../components/AuthShell";

export function Register() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const m = useMutation({
    mutationFn: (v) => api.post("/auth/register", v),
    onSuccess: (_, v) => navigate(`/verify-email?email=${encodeURIComponent(v.email.trim())}`, { state: { sentAt: Date.now() } }),
  });
  const password = { name: "password", type: "password", required: true, minLength: 8, wide: true, floating: true, reveal: true, strength: true, label: t("auth.password") };
  return (
    <AuthShell title={t("auth.registerTitle")} subtitle={t("auth.registerSub")}>
      <Form action={m} submitLabel={t("auth.registerSubmit")} onSubmit={(v) => m.mutate(v)} fields={[
        { name: "fullName", required: true, wide: true, autoComplete: "name", floating: true, label: t("auth.fullName") },
        { name: "email", type: "email", required: true, wide: true, autoComplete: "email", floating: true, label: t("auth.email") },
        { name: "phone", type: "tel", wide: true, label: t("auth.phone"), autoComplete: "tel", floating: true },
        password,
        { name: "marketingConsent", type: "checkbox", label: t("auth.offers") },
      ]} />
      <p className="mt-4 text-sm"><Link className="link" to="/login">{t("auth.haveAccount")}</Link></p>
    </AuthShell>
  );
}
