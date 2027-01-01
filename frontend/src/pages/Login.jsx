import { Link, useLocation, useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { errorText } from "../lib/api";
import { dashboardPath, useAuth } from "../lib/auth";
import { Form } from "../components/Form";
import { AuthShell } from "../components/AuthShell";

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
    <AuthShell title={t("auth.signInTitle")} subtitle={t("auth.signInSub")}>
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
    </AuthShell>
  );
}
