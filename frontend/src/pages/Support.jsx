import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, ChevronDown, FileText, MessageCircle, MessageSquare, Phone, ShieldCheck, Wrench } from "lucide-react";
import { api, useApi, useAction } from "../lib/api";
import { serviceApi } from "../services";
import { money, when, words } from "../lib/format";
import { useAuth } from "../lib/auth";
import { cn } from "../lib/cn";
import { useCalmMotion } from "../lib/theme";
import { Badge, Empty, Eyebrow, Loading, Modal, PageHeader, Query, Table } from "../components/ui";
import { Form } from "../components/Form";
import { Stagger, StaggerItem, Reveal } from "../components/Reveal";
import Seo from "../components/Seo";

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

export function FaqAccordion() {
  const { t } = useTranslation();
  const calm = useCalmMotion();
  const [open, setOpen] = useState(0);
  const FAQS = [1, 2, 3, 4, 5].map((i) => ({ q: t(`faq.q${i}`), a: t(`faq.a${i}`) }));
  return (
    <div className="w-full space-y-3">
      {FAQS.map((f, i) => {
        const isOpen = open === i;
        return (
          <div
            key={f.q}
            className={cn(
              "overflow-hidden rounded-card border bg-card transition-all duration-300",
              isOpen ? "border-brand/40 shadow-depth2" : "border-line shadow-e1 hover:border-brand/30 hover:shadow-depth1",
            )}
          >
            <h3>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`faq-panel-${i}`}
                id={`faq-button-${i}`}
                onClick={() => setOpen(isOpen ? -1 : i)}
                className="flex w-full items-center gap-3 px-4 py-4 text-left sm:px-5"
              >
                <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-extrabold transition-colors", isOpen ? "bg-brand text-on-brand" : "bg-elevated text-ink-muted")} aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="flex-1 text-sm font-bold leading-snug sm:text-base">{f.q}</span>
                <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-full border transition-colors", isOpen ? "border-brand/40 bg-brand/10 text-brand" : "border-line bg-card text-ink-muted")} aria-hidden="true">
                  <ChevronDown className={cn("h-4 w-4 transition-transform duration-300", isOpen && "rotate-180")} strokeWidth={2} />
                </span>
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  id={`faq-panel-${i}`}
                  role="region"
                  aria-labelledby={`faq-button-${i}`}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: calm ? 0 : 0.28, ease: "easeOut" }}
                  className="overflow-hidden"
                >
                  <p className="max-w-prose pb-5 pl-[3.75rem] pr-5 text-sm leading-relaxed text-ink-muted sm:pl-[4rem] sm:pr-6">{f.a}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}

function FaqSection() {
  const { t } = useTranslation();
  return (
    <section className="section" aria-labelledby="faq-heading">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:items-start lg:gap-10">
        <Reveal>
          <Eyebrow>{t("faq.eyebrow")}</Eyebrow>
          <h2 id="faq-heading" className="h2">{t("faq.title")}</h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-muted">{t("faq.intro")}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link to="/contact" className="btn-primary btn-sm">{t("faq.talk")}</Link>
            <Link to="/faq" className="btn-outline btn-sm">{t("faq.all")}</Link>
          </div>
        </Reveal>
        <Reveal>
          <FaqAccordion />
        </Reveal>
      </div>
    </section>
  );
}
