import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { CheckCircle2, MapPin, Phone, RefreshCw, Truck } from "lucide-react";
import Shell from "../dashboard/Shell";
import { DELIVERY_MENU } from "../dashboard/menus";
import { deliveryApi } from "../../services";
import { useApi, useAction, errorText } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { money, words } from "../../lib/format";
import { cn } from "../../lib/cn";
import { Badge, Empty, ErrorState, Loading } from "../../components/ui";

const ACTIVE = ["PENDING", "ASSIGNED", "ACCEPTED", "COLLECTED", "IN_TRANSIT", "FAILED"];

/**
 * Delivery rider page: assigned jobs, contact, status changes, delivery proof
 * code and cash to collect. Uses the existing /delivery/jobs endpoints.
 */
export default function DeliveryDashboard() {
  const { can } = useAuth();
  const q = useApi("/delivery/jobs", null, { refetchInterval: 30_000 });
  const act = useAction(({ id, body }) => deliveryApi.action(id, body), (r, vars) => {
    toast.success(r?.message || "Delivery updated");
    setOpen(null);
    setCode("");
    setNote("");
    q.refetch();
    return vars;
  });
  const [tab, setTab] = useState("active");
  const [open, setOpen] = useState(null); // { job, kind: "deliver" | "fail" }
  const [code, setCode] = useState("");
  const [note, setNote] = useState("");

  const jobs = q.data ?? [];
  const shown = jobs.filter((j) => (tab === "active" ? ACTIVE.includes(j.status) : !ACTIVE.includes(j.status)));
  const cashTotal = jobs.filter((j) => ACTIVE.includes(j.status) && Number(j.cashToCollect ?? j.cash_to_collect) > 0)
    .reduce((n, j) => n + Number(j.cashToCollect ?? j.cash_to_collect), 0);

  const send = (job, action, extra = {}) => act.mutate({ id: job.id, body: { action, note: extra.note ?? null, otp: extra.otp ?? null } });

  return (
    <Shell menu={DELIVERY_MENU} kind="staff" badge="Delivery">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="h1">My deliveries</h1>
          <p className="mt-1 text-sm text-ink-muted">Jobs assigned to you. Update the status as you go so the customer sees it.</p>
        </div>
        <button type="button" className="btn-outline btn-sm" onClick={() => q.refetch()} disabled={q.isFetching}>
          <RefreshCw className={cn("h-3.5 w-3.5", q.isFetching && "animate-spin")} aria-hidden="true" />Refresh
        </button>
      </div>

      {cashTotal > 0 && (
        <p className="mb-4 rounded-card border border-warning/40 bg-warning/10 px-4 py-3 text-sm">
          Cash to collect on your active jobs: <b className="tabular-nums">{money(cashTotal)}</b>
        </p>
      )}

      <div className="mb-4 flex gap-1 rounded-control bg-elevated p-1" role="tablist" aria-label="Delivery lists">
        {[["active", `Active (${jobs.filter((j) => ACTIVE.includes(j.status)).length})`], ["history", "History"]].map(([v, l]) => (
          <button key={v} type="button" role="tab" aria-selected={tab === v} onClick={() => setTab(v)}
            className={cn("min-h-11 rounded-control px-4 text-sm font-semibold transition", tab === v ? "bg-brand text-on-brand shadow-e1" : "text-ink-muted hover:text-ink")}>{l}</button>
        ))}
      </div>

      {act.isError && <p role="alert" className="mb-3 rounded-control bg-danger/10 px-3 py-2 text-sm text-danger">{errorText(act.error)}</p>}

      {q.isPending && <Loading label="Loading deliveries" />}
      {q.isError && <ErrorState message="We could not load your deliveries." retry={() => q.refetch()} />}
      {q.isSuccess && shown.length === 0 && (
        <Empty icon={Truck} message={tab === "active" ? "No active deliveries right now. New jobs appear here when the shop assigns them to you." : "No finished deliveries yet."} />
      )}

      <div className="grid gap-3">
        {shown.map((job) => {
          const cash = Number(job.cashToCollect ?? job.cash_to_collect ?? 0);
          const isOpen = open?.job.id === job.id;
          return (
            <article key={job.id} className="card-flat space-y-3 shadow-depth1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-display text-base font-extrabold">Order {job.number}</p>
                  {Number(job.attempts) > 0 && <p className="text-2xs text-ink-muted">Attempt {job.attempts}</p>}
                </div>
                <div className="flex flex-wrap gap-1.5"><Badge value={job.status} /></div>
              </div>

              {job.contactName ?? job.contact_name ? (
                <div className="space-y-2 text-sm">
                  <p className="font-semibold">{job.contactName ?? job.contact_name}</p>
                  {(job.contactPhone ?? job.contact_phone) && (
                    <a href={`tel:${String(job.contactPhone ?? job.contact_phone).replace(/\s/g, "")}`} className="btn-outline btn-sm w-fit">
                      <Phone className="h-4 w-4" aria-hidden="true" />{job.contactPhone ?? job.contact_phone}
                    </a>
                  )}
                  {(job.address) && (
                    <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(job.address)}`} target="_blank" rel="noreferrer" className="flex items-start gap-2 rounded-control bg-elevated px-3 py-2 text-xs text-ink-muted hover:text-brand">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" /><span>{job.address}</span>
                    </a>
                  )}
                </div>
              ) : (
                <p className="text-xs text-ink-muted">Contact details are hidden after the delivery is closed.</p>
              )}

              {cash > 0 && ACTIVE.includes(job.status) && (
                <p className="rounded-control border border-warning/40 bg-warning/10 px-3 py-2 text-sm font-bold">Collect cash on delivery: {money(cash)}</p>
              )}

              {ACTIVE.includes(job.status) && (
                <div className="flex flex-wrap gap-2">
                  {job.status === "ASSIGNED" && (
                    <>
                      <button type="button" className="btn-primary btn-sm" disabled={act.isPending} onClick={() => send(job, "ACCEPT")}><CheckCircle2 className="h-4 w-4" aria-hidden="true" />Accept</button>
                      <button type="button" className="btn-danger btn-sm" disabled={act.isPending} onClick={() => send(job, "REJECT", { note: "Rejected by rider" })}>Reject</button>
                    </>
                  )}
                  {job.status === "ACCEPTED" && <button type="button" className="btn-primary btn-sm" disabled={act.isPending} onClick={() => send(job, "COLLECT")}>Picked up the parcel</button>}
                  {["COLLECTED", "FAILED"].includes(job.status) && <button type="button" className="btn-primary btn-sm" disabled={act.isPending} onClick={() => send(job, "START")}>Start delivery</button>}
                  {job.status === "IN_TRANSIT" && (
                    <>
                      <button type="button" className="btn-primary btn-sm" onClick={() => { const closing = open?.job.id === job.id && open.kind === "deliver"; setOpen(closing ? null : { job, kind: "deliver" }); setCode(""); act.reset(); }}>Mark delivered</button>
                      <button type="button" className="btn-danger btn-sm" onClick={() => { const closing = open?.job.id === job.id && open.kind === "fail"; setOpen(closing ? null : { job, kind: "fail" }); setNote(""); act.reset(); }}>Delivery failed</button>
                    </>
                  )}
                </div>
              )}

              {isOpen && open.kind === "deliver" && (
                <form className="space-y-2 rounded-control border border-line p-3" onSubmit={(e) => { e.preventDefault(); send(job, "DELIVER", { otp: code.trim() }); }}>
                  <label htmlFor={`otp-${job.id}`} className="label">Delivery code from the customer</label>
                  <input id={`otp-${job.id}`} inputMode="numeric" autoComplete="one-time-code" maxLength={6} required value={code} onChange={(e) => setCode(e.target.value.replace(/[^0-9]/g, "").slice(0, 6))} className="input text-center text-xl font-extrabold tracking-[0.4em]" placeholder="000000" />
                  <p className="text-2xs text-ink-muted">Ask the customer for the code only after they have the goods. The order is marked paid if it is cash on delivery.</p>
                  <div className="flex flex-wrap gap-2">
                    <button type="submit" className="btn-primary btn-sm" disabled={act.isPending || code.trim().length !== 6}>Confirm delivery</button>
                    <button type="button" className="btn-outline btn-sm" onClick={() => { setOpen(null); act.reset(); }}>Cancel</button>
                  </div>
                </form>
              )}

              {isOpen && open.kind === "fail" && (
                <form className="space-y-2 rounded-control border border-line p-3" onSubmit={(e) => { e.preventDefault(); send(job, "FAIL", { note: note.trim() }); }}>
                  <label htmlFor={`note-${job.id}`} className="label">Why did the delivery fail?</label>
                  <textarea id={`note-${job.id}`} rows={3} required value={note} onChange={(e) => setNote(e.target.value)} className="input" placeholder="Example: customer not at home, phone off" />
                  <div className="flex flex-wrap gap-2">
                    <button type="submit" className="btn-danger btn-sm" disabled={act.isPending || note.trim().length < 3}>Save failed attempt</button>
                    <button type="button" className="btn-outline btn-sm" onClick={() => { setOpen(null); act.reset(); }}>Cancel</button>
                  </div>
                </form>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2 text-2xs text-ink-muted">
                <span>Status: <b className="text-ink">{words(job.status)}</b></span>
                {job.orderId && can("ORDER_MANAGE") && <Link to={`/orders/${job.orderId}`} className="link">Open order</Link>}
              </div>
            </article>
          );
        })}
      </div>
    </Shell>
  );
}
