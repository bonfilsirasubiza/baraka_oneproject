import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronDown, Mail, MessageCircle, Phone, RotateCcw, ShieldCheck, FileText, HelpCircle, ShoppingBag, Sparkles } from "lucide-react";
import { useApi } from "../lib/api";
import { cn } from "../lib/cn";
import { ArrowRight, CheckCircle2, Truck, Wallet } from "lucide-react";
import Seo from "../components/Seo";
import { FaqAccordion } from "../components/HomeSections";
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

export function Faq() {
  const { t } = useTranslation();
  return (
    <Shell eyebrow={t("info.help")} title={t("faq.title")} description={t("info.faqDesc")} seoPath="/faq">
      <FaqAccordion />
      <p className="text-center text-sm text-ink-muted">{t("info.stillHelp")} <Link to="/support" className="link">{t("info.contactSupport")}</Link>.</p>
    </Shell>
  );
}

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

export function Privacy() {
  const { t } = useTranslation();
  return (
    <Shell eyebrow={t("info.policy")} title={t("info.privacyTitle")} description={t("info.privacyDesc")} seoPath="/privacy">
      <Block icon={ShieldCheck} title={t("info.pr1Title")}>
        <p>{t("info.pr1P1")}</p>
        <p>{t("info.pr1P2")}</p>
      </Block>
      <Block icon={FileText} title={t("info.pr2Title")}>
        <p>{t("info.pr2P1")}</p>
        <p>{t("info.pr2P2")}</p>
      </Block>
      <Block icon={CheckCircle2} title={t("info.pr3Title")}>
        <p>{t("info.pr3Pre")} <Link to="/account?tab=profile" className="link">{t("info.profilePrivacy")}</Link> {t("info.pr3Post")}</p>
      </Block>
      <Block icon={MessageCircle} title={t("info.pr4Title")}>
        <p>{t("info.pr4P1")}</p>
      </Block>
    </Shell>
  );
}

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

export function Contact() {
  const { t } = useTranslation();
  const storeQ = useApi("/public/store", null, { staleTime: 300_000 });
  const settings = useMemo(() => Object.fromEntries((storeQ.data?.settings || []).map((s) => [s.key, s.value])), [storeQ.data]);
  const phone = settings.business_phone || "";
  const wa = phone ? `https://wa.me/${phone.replace(/[^0-9]/g, "")}` : "";
  return (
    <Shell eyebrow={t("home.contactEyebrow")} title={t("info.contactTitle")} description={t("info.contactDesc")} seoPath="/contact">
      <div className="grid gap-4 sm:grid-cols-2">
        <MaskReveal className="card-flat shadow-depth1">
          <h2 className="flex items-center gap-2 text-base font-bold"><Phone className="h-5 w-5 text-brand" aria-hidden="true" />{t("info.callUs")}</h2>
          {phone ? <a href={`tel:${phone.replace(/\s/g, "")}`} className="btn-primary btn-sm mt-3">{phone}</a> : <p className="mt-2 text-sm text-ink-muted">{t("info.phoneTbd")}</p>}
        </MaskReveal>
        <MaskReveal delay={0.08} className="card-flat shadow-depth1">
          <h2 className="flex items-center gap-2 text-base font-bold"><MessageCircle className="h-5 w-5 text-brand" aria-hidden="true" />WhatsApp</h2>
          {wa ? <a href={wa} target="_blank" rel="noreferrer" className="btn-outline btn-sm mt-3">{t("info.chatWa")}</a> : <p className="mt-2 text-sm text-ink-muted">{t("info.waTbd")}</p>}
        </MaskReveal>
        <MaskReveal delay={0.16} className="card-flat shadow-depth1 sm:col-span-2">
          <h2 className="flex items-center gap-2 text-base font-bold"><Mail className="h-5 w-5 text-brand" aria-hidden="true" />{t("info.ticketsTitle")}</h2>
          <p className="mt-2 text-sm text-ink-muted">{t("info.ticketsPre")} <Link to="/support" className="link">{t("info.supportPage")}</Link> {t("info.ticketsPost")}</p>
          {settings.business_address && <p className="mt-2 text-sm text-ink-muted">{settings.business_address}</p>}
          <Link to="/support" className="btn-outline btn-sm mt-3">{t("info.goSupport")} <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
        </MaskReveal>
      </div>
      <div className="mt-2 grid gap-4 sm:grid-cols-3">
        {[[Truck, "info.feat1", "info.feat1Sub"], [Wallet, "info.feat2", "info.feat2Sub"], [ShieldCheck, "info.feat3", "info.feat3Sub"]].map(([Icon, k, dk]) => (
          <div key={k} className={cn("card-flat text-center shadow-depth1")}>
            <Icon className="mx-auto h-5 w-5 text-brand" aria-hidden="true" />
            <p className="mt-2 text-sm font-bold">{t(k)}</p>
            <p className="text-xs text-ink-muted">{t(dk)}</p>
          </div>
        ))}
      </div>
    </Shell>
  );
}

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

export { ChevronDown };
