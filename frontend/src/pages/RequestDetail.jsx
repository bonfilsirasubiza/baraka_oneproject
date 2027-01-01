import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ClipboardList, FileText, Loader2 } from "lucide-react";
import { download, useApi, useAction } from "../lib/api";
import { serviceApi } from "../services";
import { money, when, words } from "../lib/format";
import { useAuth } from "../lib/auth";
import { cn } from "../lib/cn";
import { Alert, Badge, Breadcrumbs, Query } from "../components/ui";
import { Form } from "../components/Form";

const REQ_FLOW = ["SUBMITTED", "UNDER_REVIEW", "PROCESSING", "COMPLETED"];
const NEXT = ["UNDER_REVIEW", "AWAITING_CUSTOMER", "PROCESSING", "COMPLETED", "REJECTED", "CANCELLED"];

export function RequestDetail() {
  const { t } = useTranslation();
  const { id } = useParams();
  const { can, user } = useAuth();
  const q = useApi(`/service-requests/${id}`);
  const send = useAction((v) => serviceApi.message(id, v));
  const upload = useAction((file) => serviceApi.upload(id, file));
  const manage = useAction((v) => serviceApi.manage(id, v));
  const [preview, setPreview] = useState(null);
  const [fileError, setFileError] = useState("");

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview.url); }, [preview]);
  const pickFile = (file) => {
    setFileError("");
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setFileError(t("acct.fileTooBig")); return; }
    if (!/^(application\/pdf|image\/(png|jpeg|webp))$/.test(file.type)) { setFileError(t("acct.fileBadType")); return; }
    setPreview({ file, url: URL.createObjectURL(file), image: file.type.startsWith("image/") });
  };

  return (
    <Query q={q}>
      {(r) => {
        const rejected = ["REJECTED", "CANCELLED"].includes(r.status);
        const at = rejected ? -1 : REQ_FLOW.indexOf(r.status);
        const shownStep = r.status === "AWAITING_CUSTOMER" ? 1 : at;
        return (
          <div className="mx-auto max-w-3xl space-y-4 pb-28 lg:pb-24">
            <Breadcrumbs items={[{ label: t("nav.home"), to: "/" }, { label: t("acct.myAccount"), to: "/account?tab=requests" }, { label: r.reference }]} />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div><p className="text-2xs font-bold uppercase tracking-wide text-brand">{t("acct.serviceRequest")}</p><h1 className="h1">{r.service}</h1><p className="text-sm text-ink-muted">{t("acct.referenceIs")} {r.reference}</p></div>
              <div className="flex gap-2"><Badge value={r.status} /><Badge value={r.paid ? "PAID" : "UNPAID"} /></div>
            </div>

            {rejected ? <p className="card-flat text-sm">{t("acct.requestIsPre")} <b>{words(r.status).toLowerCase()}</b>. {t("acct.requestIsPost")}</p> : (
              <ol className="card-flat grid gap-2 sm:grid-cols-4" aria-label={t("acct.requestProgress")}>
                {REQ_FLOW.map((s, i) => (
                  <li key={s} className="flex items-center gap-2 text-sm">
                    <span className={cn("grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold", i < shownStep ? "bg-success text-on-brand" : i === shownStep ? "bg-brand text-on-brand" : "bg-elevated text-ink-muted")}>{i < shownStep ? "✓" : i + 1}</span>
                    <span className={cn(i <= shownStep ? "font-bold" : "text-ink-muted")}>{words(s)}</span>
                  </li>
                ))}
              </ol>
            )}
            {r.status === "AWAITING_CUSTOMER" && <p className="rounded-control border border-warning/40 bg-warning/10 px-3 py-2 text-sm"><b>{t("acct.actionNeeded")}</b> {t("acct.actionNeededText")}</p>}
            {r.status === "COMPLETED" && <p className="rounded-control border border-success/30 bg-success/10 px-3 py-2 text-sm text-success">{t("acct.requestDone")}</p>}

            <div className="card-flat text-sm"><h2 className="mb-2 font-bold">{t("acct.yourRequest")}</h2><p className="whitespace-pre-line text-ink-muted">{r.details}</p><p className="mt-3 font-extrabold">{t("acct.serviceCharge", { amount: money(r.charge) })}</p><p className="mt-1 text-2xs text-ink-muted">{t("acct.privateNote")}</p></div>

            <div className="card-flat">
              <h2 className="mb-2 text-base font-bold">{t("acct.documents")}</h2>
              {r.documents.length === 0 ? <p className="text-sm text-ink-muted">{t("acct.noDocuments")}</p> : (
                <ul className="mb-3 space-y-1.5">
                  {r.documents.map((d) => (
                    <li key={d.id} className="flex items-center justify-between gap-2 rounded-control bg-elevated px-3 py-2 text-sm">
                      <span className="flex min-w-0 items-center gap-2"><FileText className="h-4 w-4 shrink-0 text-brand" /><span className="truncate">{d.originalName}</span></span>
                      <button type="button" className="btn-outline btn-sm shrink-0" onClick={() => download(`/service-requests/${id}/documents/${d.id}`, d.originalName)}>{t("acct.download")}</button>
                    </li>
                  ))}
                </ul>
              )}
              <label className="label" htmlFor="req-upload">{t("acct.addFile")}</label>
              <input id="req-upload" type="file" accept=".pdf,image/png,image/jpeg,image/webp" className="block w-full text-sm text-ink-muted file:mr-3 file:rounded-control file:border-0 file:bg-brand/10 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-brand" onChange={(e) => pickFile(e.target.files[0])} />
              {fileError && <p role="alert" className="mt-1 text-xs text-danger">{fileError}</p>}
              {preview && (
                <div className="mt-3 rounded-control border border-line p-3">
                  <p className="mb-2 flex items-center justify-between gap-2 text-xs font-semibold"><span className="truncate">{preview.file.name}</span><button type="button" className="text-danger" onClick={() => { URL.revokeObjectURL(preview.url); setPreview(null); }}>{t("common.remove")}</button></p>
                  {preview.image && <img src={preview.url} alt={t("acct.docPreview")} className="max-h-48 rounded-control object-contain" />}
                  <button type="button" className="btn-primary btn-sm mt-2" disabled={upload.isPending} aria-busy={upload.isPending} onClick={() => upload.mutate(preview.file, { onSuccess: () => { URL.revokeObjectURL(preview.url); setPreview(null); } })}>{upload.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}{upload.isPending ? t("acct.uploading") : t("acct.uploadDoc")}</button>
                </div>
              )}
              <p className="mt-2 text-2xs text-ink-muted">{t("acct.neverPasswords")}</p>
              <Alert action={upload} />
            </div>

            <div id="req-messages" className="card-flat scroll-mt-32">
              <h2 className="mb-3 text-base font-bold">{t("acct.messagesTitle")}</h2>
              {r.messages.length === 0 ? <p className="mb-3 text-sm text-ink-muted">{t("acct.noMessages")}</p> : (
                <ul className="mb-3 space-y-2">
                  {r.messages.map((m, i) => (
                    <li key={i} className={cn("max-w-[85%] rounded-card px-3 py-2 text-sm", m.author === user?.fullName || m.author === "You" ? "ml-auto bg-brand/10" : "bg-elevated")}>
                      <p className="mb-0.5 flex items-center justify-between gap-3 text-2xs font-bold text-ink-muted"><span>{m.author}</span><span>{when(m.createdAt)}</span></p>
                      <p className="whitespace-pre-line">{m.body}</p>
                    </li>
                  ))}
                </ul>
              )}
              <Form key={r.messages.length} action={send} submitLabel={t("acct.sendMessage")} onSubmit={(v) => send.mutate(v)} fields={[{ name: "body", label: t("acct.message"), type: "textarea", required: true, wide: true }]} />
            </div>

            {can("SERVICE_REQUEST_HANDLE") && (
              <div className="card-flat border-brand/30">
                <h2 className="mb-3 flex items-center gap-2 text-base font-bold"><ClipboardList className="h-5 w-5 text-brand" />{t("acct.staffActions")}</h2>
                <div className="mb-3 flex flex-wrap gap-2">
                  <button type="button" className="btn-outline btn-sm" disabled={manage.isPending} aria-busy={manage.isPending} onClick={() => manage.mutate({ assignedTo: user.id })}>{manage.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}{t("acct.assignMe")}</button>
                  {(can("PAYMENT_RECORD") || can("USER_MANAGE")) && <button type="button" className="btn-outline btn-sm" disabled={manage.isPending} aria-busy={manage.isPending} onClick={() => manage.mutate({ paid: !r.paid })}>{manage.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}{r.paid ? t("acct.markUnpaid") : t("acct.markPaid")}</button>}
                </div>
                <Form key={r.status + r.charge} action={manage} values={r} onSubmit={(v) => manage.mutate(v)} fields={[
                  { name: "status", type: "select", label: t("acct.colStatus"), options: [r.status, ...NEXT.filter((s) => s !== r.status)].map((s) => ({ value: s, label: words(s) })) },
                  { name: "charge", type: "number", label: t("acct.chargeLabel") },
                ]} />
                <Alert action={manage} />
              </div>
            )}

            {/* Sticky detail bar for the service request (booking-type) page */}
            <div className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-header flex items-center gap-2 border-t border-line bg-card/95 px-4 py-2.5 backdrop-blur lg:bottom-0 lg:px-8">
              <span className="min-w-0 flex-1"><span className="block truncate text-2xs font-semibold text-ink-muted">{t("acct.serviceRequest")} {r.reference}</span><span className="block text-sm font-extrabold">{money(r.charge)} · {words(r.status)}</span></span>
              <a href="#req-messages" className="btn-outline btn-sm">{t("acct.message")}</a>
              <Link to={`/services?service=${encodeURIComponent(r.service)}`} className="btn-primary btn-sm">{t("acct.requestAgain")}</Link>
            </div>
          </div>
        );
      }}
    </Query>
  );
}
