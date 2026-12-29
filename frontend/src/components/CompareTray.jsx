import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { GitCompareArrows, X } from "lucide-react";
import { useCompare } from "../lib/client";

/** Fixed tray that shows the products chosen for comparison (max 4). */
export default function CompareTray() {
  const { t } = useTranslation();
  const { ids, remove, clear } = useCompare();
  if (ids.length === 0) return null;
  return (
    <div className="fixed inset-x-3 bottom-24 z-drawer mx-auto flex max-w-2xl items-center gap-3 rounded-card border border-line bg-card px-4 py-3 shadow-e3 md:bottom-5 md:inset-x-auto md:right-6 md:left-auto" role="region" aria-label={t("compare.tray")}>
      <GitCompareArrows className="h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5 text-xs">
        <span className="font-bold">{t("compare.selected", { n: ids.length })}</span>
        {ids.map((id) => (
          <button key={id} type="button" className="chip py-0.5" onClick={() => remove(id)} aria-label={t("compare.remove", { id })}>
            #{id} <X className="h-3 w-3" />
          </button>
        ))}
      </div>
      <button type="button" className="btn-ghost btn-sm hidden sm:inline-flex" onClick={clear}>{t("common.clear")}</button>
      <Link to="/compare" className="btn-primary btn-sm">{t("common.compare")}</Link>
    </div>
  );
}
