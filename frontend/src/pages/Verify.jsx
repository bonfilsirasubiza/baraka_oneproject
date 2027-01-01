import { Link, useSearchParams } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { api } from "../lib/api";
import { Form } from "../components/Form";
import { AuthShell } from "../components/AuthShell";

/** Old email links (verify token or change-email link) still open here. New accounts use the 6-digit code page. */
export function Verify() {
  const { t } = useTranslation();
  const [p] = useSearchParams();
  const token = p.get("token");
  const m = useMutation({ mutationFn: () => api.post("/auth/verify-email", { token }) });
  return (
    <AuthShell title={t("auth.tokenTitle")} subtitle={t("auth.tokenSub")}>
      {m.isSuccess ? <div className="space-y-3"><p className="rounded-control bg-success/10 p-3 text-sm text-success">{t("auth.verified")}</p><Link className="btn-primary" to="/login">{t("auth.signInTitle")}</Link></div> : (
        <>
          {token
            ? <Form action={m} submitLabel={t("auth.tokenSubmit")} onSubmit={() => m.mutate()} fields={[]} />
            : <p className="rounded-control bg-warning/15 p-3 text-sm">{t("auth.noToken")} <Link className="link" to="/verify-email">{t("auth.useCode")}</Link>.</p>}
          {m.isError && <p className="mt-4 rounded-control bg-danger/10 p-3 text-sm text-danger">{t("auth.badLink")} <Link className="link" to="/verify-email">{t("auth.useCode")}</Link>.</p>}
        </>
      )}
    </AuthShell>
  );
}
