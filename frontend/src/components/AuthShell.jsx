import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft } from "lucide-react";
import Seo from "./Seo";

/** Full-page auth frame: no site header, no footer, no logo, no side panel. */
export function AuthShell({ title, subtitle, children }) {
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
