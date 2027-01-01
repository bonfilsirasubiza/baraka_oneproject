import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { CheckCircle2, RotateCcw, ShieldCheck, Wallet } from "lucide-react";
import Seo from "../components/Seo";
import { Eyebrow } from "../components/ui";
import MaskReveal from "../components/effects/MaskReveal";

function Shell({ eyebrow, title, description, children, seoPath }) {
  const { t } = useTranslation();
  return (
    <>
      <Seo title={title} description={description} path={seoPath} />
      <div className="mx-auto max-w-3xl">
        <nav aria-label="Breadcrumb" className="mb-3 text-xs text-ink-muted">
          <Link to="/" className="hover:text-brand">{t("nav.home")}</Link> <span aria-hidden="true">/</span> <span className="font-semibold text-ink">{title}</span>
        </nav>
        <MaskReveal>
          <Eyebrow>{eyebrow}</Eyebrow>
          <h1 className="h1">{title}</h1>
          <p className="mt-2 text-base text-ink-muted sm:text-lg">{description}</p>
        </MaskReveal>
        <div className="mt-8 space-y-5">{children}</div>
      </div>
    </>
  );
}

const Block = ({ icon: Icon, title, children }) => (
  <section className="card-flat text-sm shadow-depth1">
    <h2 className="mb-2 flex items-center gap-2 text-base font-bold"><Icon className="h-5 w-5 text-brand" aria-hidden="true" />{title}</h2>
    <div className="space-y-2 leading-relaxed text-ink-muted">{children}</div>
  </section>
);

export function Returns() {
  const { t } = useTranslation();
  return (
    <Shell eyebrow={t("info.policy")} title={t("info.returnsTitle")} description={t("info.returnsDesc")} seoPath="/returns">
      <Block icon={RotateCcw} title={t("info.ret1Title")}>
        <p>{t("info.ret1Pre")} <Link to="/account?tab=orders" className="link">{t("chrome.myOrders")}</Link>{t("info.ret1Mid")} <strong>{t("info.requestReturn")}</strong>.</p>
        <p>{t("info.ret1P2")}</p>
      </Block>
      <Block icon={CheckCircle2} title={t("info.ret2Title")}>
        <ul className="list-inside list-disc space-y-1">
          <li>{t("info.ret2a")}</li>
          <li>{t("info.ret2b")}</li>
          <li>{t("info.ret2c")}</li>
        </ul>
        <p>{t("info.ret2P2")}</p>
      </Block>
      <Block icon={Wallet} title={t("info.refundsTitle")}>
        <p>{t("info.refundsP1")}</p>
        <p>{t("info.refundsP2")}</p>
      </Block>
      <Block icon={ShieldCheck} title={t("product.warranty")}>
        <p>{t("info.warrantyP")} <Link to="/support" className="link">{t("info.supportPage")}</Link>.</p>
      </Block>
    </Shell>
  );
}
