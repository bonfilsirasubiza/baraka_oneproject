import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  AlertCircle, ArrowLeft, ArrowRight, Building2, CalendarCheck, CheckCircle2, Cog, FileText, Landmark,
  Loader2, Receipt, Send, ShieldCheck, Wallet, Zap,
} from "lucide-react";
import { useApi, useAction } from "../lib/api";
import { serviceApi } from "../services";
import { useAuth } from "../lib/auth";
import { cn } from "../lib/cn";
import { Empty, Modal, PageHeader, Query, Stepper } from "../components/ui";
import { Form } from "../components/Form";
import TiltCard from "../components/TiltCard";
import { Stagger, StaggerItem, Reveal } from "../components/Reveal";
import Seo from "../components/Seo";
import { SERVICES as SERVICE_LIST, serviceBySlug, serviceSlug } from "../data/services";
import { ServicesSkeleton } from "../components/PageSkeletons";

/* The only services shown. Kept in sync with the database (digital_services)
   through src/data/services.js. Every service has its own link:
   /services?service=<slug>. No fixed prices: the shop confirms the price
   after the request. */
const SERVICE_ICON = {
  irembo: FileText, rra: Receipt, rdb: Building2, rssb: ShieldCheck, rura: Cog,
  bank: Landmark, momo: Wallet, utility: Zap,
};
const SERVICE_META = SERVICE_LIST.map((s) => ({ name: s.name, key: s.key, slug: s.slug, icon: SERVICE_ICON[s.key] || FileText }));

const metaFor = (name) => SERVICE_META.find((s) => s.name === name) || { icon: FileText, key: "", slug: serviceSlug(name) };

/* Common requests for each service. The last choice is always "Other". */
const NEED_COUNT = { irembo: 4, rra: 4, rdb: 4, rssb: 4, rura: 3, bank: 4, momo: 4, utility: 3 };

function RequestFlow({ service, onClose }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [choice, setChoice] = useState("");
  const [other, setOther] = useState("");
  const [phone, setPhone] = useState(user?.phone || "");
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState("");
  const [review, setReview] = useState(false);
  const [sent, setSent] = useState(false);
  const meta = metaFor(service.name);
  const count = NEED_COUNT[meta.key] || 0;
  const needs = count ? Array.from({ length: count }, (_, i) => t(`svcOpts.${meta.key}.o${i + 1}`)) : [];
  const isOther = choice === "other";
  const details = isOther ? other.trim() : choice;
  const send = useAction((body) => serviceApi.create(body), (r) => {
    setSent(true);
    window.setTimeout(() => navigate(`/requests/${r.data.id}`), 900);
  });
  const next = () => {
    if (phone.trim().length < 7) { setError(t("svc.errPhone")); return; }
    if (!choice) { setError(t("svc.errPick")); return; }
    if (isOther && details.length < 10) { setError(t("svc.errDetails")); return; }
    setError(""); setReview(true);
  };
  if (sent) {
    return (
      <Modal title={t("home.requestService")} onClose={onClose} size="lg">
        <div role="status" className="flex flex-col items-center gap-3 py-10 text-center">
          <motion.span initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 18 }}
            className="grid h-16 w-16 place-items-center rounded-full bg-elevated">
            <CheckCircle2 className="h-8 w-8 text-ink" strokeWidth={1.75} aria-hidden="true" />
          </motion.span>
          <p className="font-bold">{t("svc.sentTitle")}</p>
          <p className="text-sm text-ink-muted">{t("svc.sentText")}</p>
        </div>
      </Modal>
    );
  }
  return (
    <Modal title={t("home.requestService")} onClose={onClose} size="lg">
      <div className="mb-4"><Stepper steps={[t("svc.stepDetails"), t("svc.stepReview")]} current={review ? 1 : 0} /></div>
      {!review ? (
        <div className="space-y-4">
          <div className="flex items-start gap-2 rounded-control bg-elevated px-3 py-2 text-xs text-ink-muted">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
            <span>{t("svc.notice")}</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="service-name" className="label">{t("svc.yourName")}</label>
              <input id="service-name" className="input" value={user?.fullName || ""} readOnly placeholder={t("svc.signedInName")} />
            </div>
            <div>
              <label htmlFor="service-phone" className="label">{t("svc.phone")} <span className="text-danger">*</span></label>
              <input id="service-phone" type="tel" autoComplete="tel" className={cn("input", error && !phone.trim() && "border-danger")} value={phone} onChange={(e) => { setPhone(e.target.value); setError(""); }} placeholder="+2507XXXXXXXX" />
            </div>
          </div>
          <div>
            <label htmlFor="service-type" className="label">{t("svc.serviceType")}</label>
            <input id="service-type" className="input" value={service.name} readOnly />
          </div>
          <div>
            <label htmlFor="service-details" className="label">{t("svc.whatNeed")} <span className="text-danger">*</span></label>
            <select id="service-details" className={cn("input", error && !choice && "border-danger")} value={choice} onChange={(e) => { setChoice(e.target.value); setError(""); }}>
              <option value="">{t("svc.selectNeed")}</option>
              {needs.map((label, i) => <option key={i} value={label}>{label}</option>)}
              <option value="other">{t("svc.otherOpt")}</option>
            </select>
            {isOther && (
              <div className="mt-3">
                <label htmlFor="service-other" className="label">{t("svc.otherLabel")}</label>
                <textarea id="service-other" rows={3} className={cn("input", error && "border-danger")} value={other} onChange={(e) => { setOther(e.target.value); setError(""); }} placeholder={t("svc.detailsPh")} />
                <p className="mt-1 text-2xs text-ink-muted">{t("svc.chars", { n: other.trim().length })}</p>
              </div>
            )}
            {error && <p role="alert" className="mt-1 text-xs font-medium text-danger">{error}</p>}
          </div>
          <button type="button" className="btn-primary" onClick={next} disabled={other.length > 4000}>{t("co.continue")} <ArrowRight className="h-4 w-4" /></button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="card-flat bg-elevated text-sm">
            <p className="text-2xs font-bold uppercase tracking-wide text-ink-muted">{t("acct.colService")}</p>
            <p className="font-bold">{service.name}</p>
            <p className="mt-1 text-ink-muted">{t("svc.nameIs", { name: user?.fullName || t("svc.you") })} · {t("svc.phoneIs")} {phone}</p>
            <p className="mt-3 text-2xs font-bold uppercase tracking-wide text-ink-muted">{t("acct.yourRequest")}</p>
            <p className="whitespace-pre-line">{details}</p>
          </div>
          <p className="text-sm text-ink-muted">{t("svc.priceNote")}</p>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-0.5 h-4 w-4 accent-brand" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
            <span>{t("svc.agree")}</span>
          </label>
          {send.isError && <p role="alert" className="rounded-control bg-danger/10 px-3 py-2 text-sm text-danger">{send.error?.response?.data?.message ?? t("svc.sendErr")}</p>}
          <div className="flex flex-wrap justify-between gap-2">
            <button type="button" className="btn-outline" onClick={() => setReview(false)} disabled={send.isPending}><ArrowLeft className="h-4 w-4" aria-hidden="true" />{t("svc.editDetails")}</button>
            <button type="button" className="btn-primary" disabled={!agreed || send.isPending} onClick={() => send.mutate({ serviceId: service.id, details: `Phone: ${phone.trim()}\n\n${details.trim()}` })} aria-live="polite">
              {send.isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : send.isSuccess ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : send.isError ? <ArrowRight className="h-4 w-4" aria-hidden="true" /> : <Send className="h-4 w-4" aria-hidden="true" />}
              {send.isPending ? t("svc.sending") : send.isSuccess ? t("svc.sent") : send.isError ? t("common.tryAgain") : t("svc.sendRequest")}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}

function BookingFlow({ service, onClose }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [done, setDone] = useState(null);
  const book = useAction((body) => serviceApi.book({ ...body, serviceId: service.id }), (r) => setDone(r.data));
  const today = new Date().toISOString().slice(0, 10);
  return (
    <Modal title={t("svc.bookTitle", { service: service.name })} onClose={onClose} size="lg">
      {done ? (
        <div role="status" className="flex flex-col items-center gap-2 py-8 text-center">
          <CheckCircle2 className="h-10 w-10 text-brand" aria-hidden="true" />
          <p className="font-bold">{t("svc.bookReceived", { ref: done.reference })}</p>
          <p className="text-sm text-ink-muted">{t("svc.bookCall", { phone: done.phone })}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <Link to="/account?tab=bookings" className="btn-primary btn-sm">{t("svc.seeBookings")}</Link>
            <button type="button" className="btn-outline btn-sm" onClick={onClose}>{t("svc.close")}</button>
          </div>
        </div>
      ) : (
        <>
          <p className="mb-3 text-sm text-ink-muted">{t("svc.pickDate")}</p>
          <Form action={book} submitLabel={t("svc.sendBooking")} onSubmit={(v) => book.mutate(v)} values={{ phone: user?.phone || "" }} fields={[
            { name: "preferredDate", type: "date", required: true, label: t("svc.prefDate") },
            { name: "preferredTime", type: "text", label: t("svc.prefTime") },
            { name: "phone", type: "tel", required: true, label: t("acct.phoneLabel"), wide: true },
            { name: "notes", type: "textarea", label: t("svc.notesLabel") },
          ]} />
          {book.isError && <p role="alert" className="mt-3 rounded-control bg-danger/10 px-3 py-2 text-sm text-danger">{book.error?.response?.data?.message ?? t("svc.bookErr")}</p>}
          <p className="mt-3 text-2xs text-ink-muted">{t("svc.earliest", { date: today })}</p>
        </>
      )}
    </Modal>
  );
}

export function Services() {
  const { t } = useTranslation();
  const q = useApi("/public/store");
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const [chosen, setChosen] = useState(null);
  const [booking, setBooking] = useState(null);
  const requested = serviceBySlug(params.get("service"));
  const fromQuery = (q.data?.services || []).find((s) =>
    String(s.id) === params.get("service")
    || (requested && String(s.name).toLowerCase() === requested.name.toLowerCase())
    || (requested && serviceSlug(s.name) === requested.slug));
  const active = chosen ?? (user ? fromQuery : null) ?? null;
  const highlightSlug = requested?.slug || (fromQuery ? serviceSlug(fromQuery.name) : "");

  /* Signed-out visitors who open a service link are taken to that service card. */
  useEffect(() => {
    if (!highlightSlug || user) return;
    const node = document.getElementById(`service-${highlightSlug}`);
    if (node) node.scrollIntoView({ behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
  }, [highlightSlug, user, q.data]);

  const close = () => { setChosen(null); if (params.get("service")) { const next = new URLSearchParams(params); next.delete("service"); setParams(next, { replace: true }); } };

  return (
    <>
      <Seo title="Digital services" description="Help with Irembo, RRA, RDB, RSSB, RURA, bank agent, Mobile Money and utility bills. Send a request and we confirm the price before any work starts." path="/services" />
      <PageHeader eyebrow={t("home.servicesEyebrow")} title={t("nav.services")} subtitle={t("svc.subtitle")} />
      <div role="note" className="mb-6 flex items-start gap-3 rounded-card border border-line bg-elevated p-4 text-sm">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-ink-muted" />
        <p>{t("svc.disclaimer")}</p>
      </div>

      <Query q={q} skeleton={<ServicesSkeleton grid={false} />}>
        {(s) => {
          /* Only the listed services, matched by name. No prices are shown. */
          const listed = SERVICE_META.map((m) => (s.services || []).find((v) => v.name === m.name)).filter(Boolean);
          return listed.length === 0 ? <Empty icon={FileText} message={t("svc.updating")} /> : (
          <>
            <Stagger id="services-list" className="grid scroll-mt-32 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {listed.map((v) => {
                const meta = metaFor(v.name); const Icon = meta.icon;
                const isHighlighted = highlightSlug && meta.slug === highlightSlug;
                return (
                  <StaggerItem key={v.id} className="h-full">
                  <TiltCard max={6} className="rounded-card h-full">
                  <article id={`service-${meta.slug}`} className={cn("card group flex h-full scroll-mt-32 flex-col p-0 shadow-depth1 transition duration-300 hover:-translate-y-1 hover:shadow-depth3", isHighlighted && "border-brand ring-2 ring-brand/30")}>
                    <div className="flex flex-1 flex-col p-5">
                    <span className="relative grid h-14 w-14 shrink-0 place-items-center">
                      <span aria-hidden="true" className="absolute left-1 top-0.5 h-11 w-11 rotate-6 rounded-2xl bg-brand/10 transition-transform duration-300 group-hover:rotate-12" />
                      <span aria-hidden="true" className="absolute bottom-0 right-0 h-8 w-8 -rotate-6 rounded-full bg-accent/25 transition-transform duration-300 group-hover:-rotate-12" />
                      <span className="relative grid h-12 w-12 translate-y-1 place-items-center rounded-full bg-elevated text-ink shadow-e1 ring-1 ring-line transition-transform duration-300 group-hover:-translate-y-0.5"><Icon className="h-6 w-6" strokeWidth={1.75} aria-hidden /></span>
                    </span>
                    <h2 className="mt-3 text-base font-bold"><Link to={`/services?service=${meta.slug}`} className="hover:text-brand">{v.name}</Link></h2>
                    <p className="mt-1 flex-1 text-sm leading-relaxed text-ink-muted">{meta.key ? t(`home.svc.${meta.key}`) : v.description}</p>
                    <p className="mt-2 text-xs font-medium text-ink-muted">{t("svc.priceLine")}</p>
                    <div className="mt-4 flex flex-col gap-2">
                      {user ? (
                        <>
                          <button type="button" className="btn-primary btn-sm min-h-11 w-full" onClick={() => setChosen(v)}>{t("home.requestService")}</button>
                          <button type="button" className="btn-outline btn-sm min-h-11 w-full" onClick={() => setBooking(v)}><CalendarCheck className="h-4 w-4" aria-hidden="true" />{t("svc.bookDate")}</button>
                        </>
                      ) : <Link className="btn-outline btn-sm min-h-11 w-full" to="/login" state={{ from: `/services?service=${meta.slug}` }}>{t("svc.signInTo")}</Link>}
                    </div>
                    </div>
                  </article>
                  </TiltCard>
                  </StaggerItem>
                );
              })}
            </Stagger>
            <section className="mt-8 grid gap-3 md:grid-cols-3">
              {[["svc.step1", "svc.step1Text"], ["svc.step2", "svc.step2Text"], ["svc.step3", "svc.step3Text"]].map(([tk, dk], i) => (
                <Reveal key={tk} delay={i * 0.1} className="h-full"><div className="card-flat h-full shadow-depth1"><p className="font-bold">{t(tk)}</p><p className="mt-1 text-sm text-ink-muted">{t(dk)}</p></div></Reveal>
              ))}
            </section>
          </>
        ); }}
      </Query>
      {active && user && <RequestFlow service={active} onClose={close} />}
      {booking && user && <BookingFlow service={booking} onClose={() => setBooking(null)} />}
    </>
  );
}
