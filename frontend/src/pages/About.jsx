import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { MessageCircle, ShieldCheck, ShoppingBag, Sparkles } from "lucide-react";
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

export function About() {
  const { t } = useTranslation();
  return (
    <Shell eyebrow={t("footer.about")} title={t("info.aboutTitle")} description={t("info.aboutDesc")} seoPath="/about">
      <Block icon={ShoppingBag} title={t("info.ab1Title")}>
        <p>{t("info.ab1P1")}</p>
        <p>{t("info.ab1P2")}</p>
      </Block>
      <Block icon={Sparkles} title={t("info.ab2Title")}>
        <p>{t("info.ab2P1")}</p>
        <p>{t("info.ab2P2")}</p>
      </Block>
      <Block icon={ShieldCheck} title={t("info.ab3Title")}>
        <p>{t("info.ab3P1")}</p>
        <p>{t("info.ab3Pre")} <Link to="/privacy" className="link">{t("info.privacyPolicy")}</Link> {t("info.ab3Mid")} <Link to="/terms" className="link">{t("info.termsLink")}</Link>.</p>
      </Block>
      <Block icon={MessageCircle} title={t("home.contactTitle")}>
        <p>{t("info.ab4Pre")} <Link to="/contact" className="link">{t("info.contactPage")}</Link> {t("info.ab4Mid")} <Link to="/support" className="link">{t("info.supportPage")}</Link>{t("info.ab4Post")}</p>
      </Block>
    </Shell>
  );
}
