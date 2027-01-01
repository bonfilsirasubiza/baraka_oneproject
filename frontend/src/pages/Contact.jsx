import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight, Mail, MessageCircle, Phone, ShieldCheck, Truck, Wallet } from "lucide-react";
import { useApi } from "../lib/api";
import { cn } from "../lib/cn";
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
