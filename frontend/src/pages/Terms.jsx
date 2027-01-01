import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { FileText, HelpCircle, ShieldCheck, Truck } from "lucide-react";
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

export function Terms() {
  const { t } = useTranslation();
  return (
    <Shell eyebrow={t("info.terms")} title={t("info.termsTitle")} description={t("info.termsDesc")} seoPath="/terms">
      <Block icon={FileText} title={t("info.tm1Title")}>
        <p>{t("info.tm1P1")}</p>
        <p>{t("info.tm1P2")}</p>
      </Block>
      <Block icon={Truck} title={t("product.delivery")}>
        <p>{t("info.tm2P1")}</p>
      </Block>
      <Block icon={HelpCircle} title={t("chrome.digitalServices")}>
        <p>{t("chrome.footerDisclaimer")}</p>
        <p>{t("info.tm3P2")}</p>
      </Block>
      <Block icon={ShieldCheck} title={t("info.tm4Title")}>
        <p>{t("info.tm4P1")}</p>
      </Block>
    </Shell>
  );
}
