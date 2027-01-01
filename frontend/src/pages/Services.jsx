import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  AlertCircle, ArrowLeft, ArrowRight, Building2, CalendarCheck, CheckCircle2, Cog, FileText, Landmark,
  Loader2, MessageCircle, MessageSquare, Phone, Receipt, Send, ShieldCheck, Wallet, Wrench, Zap,
} from "lucide-react";
import { api, useApi, useAction } from "../lib/api";
import { serviceApi } from "../services";
import { money, when, words } from "../lib/format";
import { useAuth } from "../lib/auth";
import { cn } from "../lib/cn";
import { Badge, Empty, ErrorState, Eyebrow, Loading, Modal, PageHeader, Query, Stepper, Table } from "../components/ui";
import { FaqSection } from "../components/HomeSections";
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

function Check({ title, url, codeLabel, icon: Icon, hint, render }) {
  const { t } = useTranslation();
  const look = useAction((v) => api.post(url, v));
  return (
    <div className="card-flat h-full shadow-depth1 transition hover:shadow-depth2">
      <h2 className="flex items-center gap-2 text-base font-bold"><Icon className="h-5 w-5 text-brand" />{title}</h2>
      {hint && <p className="mt-1 text-xs text-ink-muted">{hint}</p>}
      <div className="mt-3">
        <Form action={look} submitLabel={t("svc.check")} onSubmit={(v) => look.mutate(v)} fields={[{ name: "code", label: codeLabel, required: true, wide: true }, { name: "phone", type: "tel", required: true, wide: true, label: t("acct.phoneLabel") }]} />
      </div>
      {look.isPending && <p role="status" className="mt-3 text-sm text-ink-muted">{t("svc.checking")}</p>}
      {look.isSuccess && look.data?.data && (
        <div role="status" className="mt-3 rounded-control border border-success/30 bg-success/10 px-3 py-2 text-sm text-ink">
          {render(look.data.data)}
        </div>
      )}
      {look.isSuccess && !look.data?.data && (
        <div role="status" className="mt-3 rounded-control border border-line bg-elevated px-3 py-2 text-sm text-ink-muted">{t("svc.noRecord")}</div>
      )}
    </div>
  );
}

function Ticket({ id, onClose }) {
  const { t: tr } = useTranslation();
  const q = useApi(`/tickets/${id}`);
  const { can } = useAuth();
  const reply = useAction((v) => serviceApi.replyTicket(id, v));
  const manage = useAction((v) => serviceApi.updateTicket(id, v));
  return (
    <Modal title={tr("svc.ticketTitle", { id })} onClose={onClose}>
      <Query q={q}>
        {(t) => (
          <>
            <p className="mb-3 flex flex-wrap items-center gap-2 text-base font-bold">{t.subject} <Badge value={t.status} /> <Badge value={t.priority} tone={t.priority === "URGENT" || t.priority === "HIGH" ? "red" : "grey"} /></p>
            <ul className="mb-4 space-y-2">
              {t.messages.map((m, i) => (
                <li key={i} className="rounded-card bg-elevated px-3 py-2 text-sm">
                  <p className="mb-0.5 flex justify-between gap-2 text-2xs font-bold text-ink-muted"><span>{m.author}</span><span>{when(m.createdAt)}</span></p>
                  <p className="whitespace-pre-line">{m.body}</p>
                </li>
              ))}
            </ul>
            <Form key={t.messages.length} action={reply} submitLabel={tr("svc.reply")} onSubmit={(v) => reply.mutate(v)} fields={[{ name: "body", label: tr("svc.reply"), type: "textarea", required: true }]} />
            {can("SUPPORT_HANDLE") && (
              <div className="mt-4 border-t border-line pt-4">
                <h3 className="mb-2 text-sm font-bold">{tr("acct.staffActions")}</h3>
                <Form key={t.status + t.priority} values={t} action={manage} submitLabel={tr("svc.updateTicket")} onSubmit={(v) => manage.mutate(v)} fields={[
                  { name: "status", type: "select", label: tr("acct.colStatus"), options: ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"].map((s) => ({ value: s, label: words(s) })) },
                  { name: "priority", type: "select", label: tr("svc.priority"), options: ["LOW", "NORMAL", "HIGH", "URGENT"].map((s) => ({ value: s, label: words(s) })) },
                ]} />
              </div>
            )}
          </>
        )}
      </Query>
    </Modal>
  );
}

export function Tickets() {
  const { t } = useTranslation();
  const q = useApi("/tickets");
  const [open, setOpen] = useState(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const all = q.data ?? [];
  const rows = all.filter((r) => (!status || r.status === status)
    && (!search.trim() || `${r.subject} ${r.customer ?? ""} ${r.customerEmail ?? ""}`.toLowerCase().includes(search.trim().toLowerCase())));
  return (
    <>
      <PageHeader eyebrow={t("svc.care")} title={t("acct.tabSupport")} subtitle={t("svc.ticketsSub")} />
      <div className="mb-3 flex flex-wrap gap-2">
        <div className="relative min-w-52 flex-1 max-w-xs">
          <AlertCircle className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input className="input pl-9" aria-label={t("svc.searchTickets")} placeholder={t("svc.searchTicketsPh")} value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="input w-44" aria-label={t("svc.filterTicketStatus")} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">{t("acct.allStatuses")}</option>
          {["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"].map((s) => <option key={s} value={s}>{words(s)}</option>)}
        </select>
        <span className="self-center text-xs text-ink-muted">{t("svc.ticketCount", { count: rows.length })}</span>
      </div>
      <Query q={q} skeleton={<Loading label={t("svc.loadingTickets")} />}>
        {(list) => rows.length === 0 ? <Empty message={list.length === 0 ? t("svc.noTickets") : t("svc.noTicketMatch")} /> : (
          <Table rows={rows} empty={t("svc.noTickets")} columns={[
            { key: "subject", label: t("svc.colSubject"), render: (r) => <button type="button" className="text-left font-semibold text-brand hover:underline" onClick={() => setOpen(r.id)}>{r.subject}</button> },
            { key: "customer", label: t("svc.colCustomer"), render: (r) => <span className="text-xs">{r.customer ?? "—"}</span> },
            { key: "status", label: t("acct.colStatus"), render: (r) => <Badge value={r.status} /> },
            { key: "priority", label: t("svc.priority") },
            { key: "slaDueAt", label: t("svc.replyDue"), render: (r) => when(r.slaDueAt) },
            { key: "actions", label: "", render: (r) => <button type="button" className="btn-outline btn-sm" onClick={() => setOpen(r.id)}>{t("svc.open")}</button> },
          ]} />
        )}
      </Query>
      {open && <Ticket id={open} onClose={() => setOpen(null)} />}
    </>
  );
}

export function Support() {
  const { t } = useTranslation();
  const { user } = useAuth();
  // SEO for the support page

  const storeQ = useApi("/public/store", null, { staleTime: 300_000 });
  const settings = useMemo(() => Object.fromEntries((storeQ.data?.settings || []).map((s) => [s.key, s.value])), [storeQ.data]);
  const phone = settings.business_phone || "";
  const create = useAction((v) => serviceApi.createTicket(v));
  return (
    <>
      <Seo title={t("svc.supportTitle")} description={t("svc.supportSeo")} path="/support" />
      <section className="mx-auto max-w-3xl py-8 text-center" aria-labelledby="support-heading">
        <p className="eyebrow justify-center">{t("svc.hereToHelp")}</p>
        <h1 id="support-heading" className="h1">{t("svc.supportTitle")}</h1>
        <p className="mx-auto mt-3 max-w-2xl text-base text-ink-muted sm:text-lg">{t("svc.supportSub")}</p>
      </section>

      <section aria-label="Quick checks">
        <Stagger className="grid gap-4 md:grid-cols-2">
          <StaggerItem className="h-full"><Check title={t("svc.repairProgress")} url="/public/repair-status" codeLabel={t("svc.repairRef")} icon={Wrench} hint={t("svc.repairHint")}
            render={(d) => <><b>{d.device}</b>: {d.status?.replace(/_/g, " ").toLowerCase()}, {t("svc.repairCost", { amount: money(d.cost) })}</>} /></StaggerItem>
          <StaggerItem className="h-full"><Check title={t("svc.warrantyCheck")} url="/public/warranty-status" codeLabel={t("svc.serial")} icon={ShieldCheck} hint={t("svc.warrantyHint")}
            render={(d) => <><b>{d.name}</b>: {d.active ? t("svc.underWarranty") : t("svc.warrantyEnded")} {d.endsOn}.</>} /></StaggerItem>
        </Stagger>
      </section>

      <section className="section" aria-labelledby="contact-support-heading">
        <Reveal className="mx-auto max-w-3xl text-center">
          <Eyebrow className="justify-center">{t("home.contactEyebrow")}</Eyebrow>
          <h2 id="contact-support-heading" className="h2">{t("svc.talkSupport")}</h2>
          <p className="text-base text-ink-muted">{t("svc.talkSupportSub")}</p>
        </Reveal>
        <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
          <Reveal className="card-flat shadow-depth1">
            <h3 className="mb-1 flex items-center gap-2 font-bold"><MessageSquare className="h-5 w-5" />{t("svc.openTicket")}</h3>
            <p className="mb-3 text-sm text-ink-muted">{t("svc.openTicketSub")}</p>
            {user ? (
              <Form key={create.submittedAt} action={create} submitLabel={t("svc.sendTicket")} onSubmit={(v) => create.mutate(v)} fields={[
                { name: "subject", label: t("svc.colSubject"), required: true, wide: true },
                { name: "body", label: t("svc.howHelp"), type: "textarea", required: true, wide: true },
              ]} />
            ) : (
              <div className="text-sm"><Link className="link" to="/login">{t("nav.signIn")}</Link> {t("svc.signInTicket")}</div>
            )}
          </Reveal>
          <div className="space-y-4">
            <Reveal className="card-flat shadow-depth1">
              <h3 className="flex items-center gap-2 font-bold"><Phone className="h-5 w-5" />{t("svc.contactDetails")}</h3>
              {storeQ.isLoading && <p role="status" className="mt-2 text-sm text-ink-muted">{t("svc.loadingContact")}</p>}
              {storeQ.isError && <p role="alert" className="mt-2 text-sm text-danger">{t("svc.contactErr")}</p>}
              {storeQ.isSuccess && !phone && <p className="mt-2 text-sm text-ink-muted">{t("svc.contactUpdating")}</p>}
              {phone && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <a href={`tel:${phone.replace(/\s/g, "")}`} className="btn-primary btn-sm"><Phone className="h-4 w-4" />{t("home.callUs", { phone })}</a>
                  <a href={`https://wa.me/${phone.replace(/[^0-9]/g, "")}`} target="_blank" rel="noreferrer" className="btn-outline btn-sm"><MessageCircle className="h-4 w-4" />WhatsApp</a>
                </div>
              )}
              {settings.business_address && <p className="mt-3 text-sm text-ink-muted">{settings.business_address}</p>}
            </Reveal>
            {user ? (
              <div className="card-flat shadow-depth1">
                <h3 className="mb-2 font-bold">{t("svc.myTickets")}</h3>
                <Tickets />
              </div>
            ) : (
              <Reveal className="card-flat shadow-depth1">
                <h3 className="font-bold">{t("svc.needServiceHelp")}</h3>
                <p className="mt-2 text-sm text-ink-muted">{t("svc.needServiceHelpText")}</p>
                <Link to="/services" className="btn-outline btn-sm mt-3">{t("home.requestService")}</Link>
              </Reveal>
            )}
          </div>
        </div>
      </section>

      <FaqSection />

      <section className="section" aria-label="Support information">
        <Stagger className="grid gap-4 md:grid-cols-3">
          <StaggerItem className="h-full">
          <article id="delivery" className="card-flat h-full scroll-mt-36 text-sm shadow-depth1">
            <h2 className="mb-2 flex items-center gap-2 text-base font-bold"><CheckCircle2 className="h-5 w-5" />{t("svc.deliveryInfo")}</h2>
            <p className="text-ink-muted">{t("svc.deliveryInfoText")}</p>
          </article>
          </StaggerItem>
          <StaggerItem className="h-full">
          <article id="privacy" className="card-flat h-full scroll-mt-36 text-sm shadow-depth1">
            <h2 className="mb-2 flex items-center gap-2 text-base font-bold"><ShieldCheck className="h-5 w-5" />{t("info.privacyTitle")}</h2>
            <p className="text-ink-muted">{t("svc.privacyText")}</p>
          </article>
          </StaggerItem>
          <StaggerItem className="h-full">
          <article id="terms" className="card-flat h-full scroll-mt-36 text-sm shadow-depth1">
            <h2 className="mb-2 flex items-center gap-2 text-base font-bold"><FileText className="h-5 w-5" />{t("info.termsTitle")}</h2>
            <p className="text-ink-muted">{t("svc.termsText")}</p>
          </article>
          </StaggerItem>
        </Stagger>
      </section>
    </>
  );
}

export { Empty, ErrorState };
