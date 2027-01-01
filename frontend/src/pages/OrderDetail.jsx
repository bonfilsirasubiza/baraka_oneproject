import { useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Download, Loader2, ShieldCheck } from "lucide-react";
import { errorText, useApi, useAction } from "../lib/api";
import { catalogApi, orderApi, paymentApi } from "../services";
import { cart } from "../lib/cart";
import { money, when, words } from "../lib/format";
import { useAuth } from "../lib/auth";
import { cn } from "../lib/cn";
import { Alert, Badge, Breadcrumbs, ConfirmDialog, Query } from "../components/ui";
import { AccountDetailSkeleton } from "../components/PageSkeletons";

const STEPS = ["PENDING", "CONFIRMED", "PROCESSING", "DISPATCHED", "OUT_FOR_DELIVERY", "DELIVERED"];
const PICKUP = ["PENDING", "CONFIRMED", "PROCESSING", "READY_FOR_PICKUP", "DELIVERED"];

function OrderTimeline({ order }) {
  const { t } = useTranslation();
  const steps = order.zoneId ? STEPS : PICKUP;
  const at = steps.indexOf(order.status);
  const reached = Object.fromEntries((order.history ?? []).map((h) => [h.toStatus, h.createdAt]));
  if (at < 0) {
    return <p className="card-flat text-sm">{t("acct.orderIsPre")} <b>{words(order.status).toLowerCase()}</b>. {t("acct.orderIsPost")}</p>;
  }
  return (
    <ol className="card-flat space-y-0" aria-label={t("acct.orderProgress")}>
      {steps.map((s, i) => (
        <li key={s} className="flex gap-3">
          <div className="flex flex-col items-center">
            <span className={cn("mt-1 grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 text-[10px] font-bold", i < at ? "border-success bg-success text-on-brand" : i === at ? "border-brand bg-brand text-on-brand" : "border-line bg-card text-ink-muted")}>
              {i < at ? "✓" : i + 1}
            </span>
            {i < steps.length - 1 && <span className={cn("min-h-6 w-0.5 flex-1", i < at ? "bg-success" : "bg-line")} />}
          </div>
          <div className="flex flex-1 items-start justify-between gap-2 pb-4 text-sm">
            <span className={cn(i <= at ? "font-bold" : "text-ink-muted")}>{words(s)}</span>
            <span className="text-right text-2xs text-ink-muted">{when(reached[s])}</span>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function OrderDetail() {
  const { t } = useTranslation();
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { can } = useAuth();
  const [reordering, setReordering] = useState(false);
  const reorder = async (items) => {
    setReordering(true);
    let added = 0;
    for (const i of items) {
      const qty = Math.max(1, i.quantity - (i.returnedQty ?? 0));
      try {
        const p = await catalogApi.product(i.productId);
        if (cart.add(p, qty)) added += 1;
      } catch { /* skip products that are no longer published */ }
    }
    setReordering(false);
    if (added > 0) { toast.success(t("shop.wishlistAdded", { n: added })); navigate("/cart"); }
    else toast.error(t("acct.noneAvailable"));
  };
  const q = useApi(`/orders/${id}`, null, { refetchInterval: 30000 });
  const pay = useAction(() => paymentApi.start(id));
  const simulate = useAction((success) => paymentApi.sandbox(pay.data.data.reference, success), () => pay.reset());
  const cancel = useAction(() => orderApi.cancel(id));
  const back = useAction(() => orderApi.returnRequest(id));
  const invoice = useAction((n) => orderApi.invoice(id, `${n}.pdf`));
  const [confirmCancel, setConfirmCancel] = useState(false);

  return (
    <Query q={q} skeleton={<AccountDetailSkeleton />}>
      {(o) => {
        const canPay = o.status === "PENDING" && o.paymentStatus !== "PAID" && ["MTN_MOMO", "AIRTEL_MONEY", "CARD"].includes(o.paymentMethod);
        return (
          <div className="mx-auto max-w-3xl space-y-4 pb-28 lg:pb-8">
            <Breadcrumbs items={[{ label: t("nav.home"), to: "/" }, { label: t("acct.myAccount"), to: "/account?tab=orders" }, { label: o.number }]} />
            {params.get("new") === "1" && (
              <div role="status" className="flex items-start gap-3 rounded-card border border-success/30 bg-success/10 p-4">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-success" />
                <div><p className="font-bold text-success">{t("acct.placedOk")}</p><p className="text-sm text-ink-muted">{t("acct.orderNumberIs")} <b>{o.number}</b>. {o.paymentMethod === "COD" ? t("acct.payCod") : ["CASH"].includes(o.paymentMethod) ? t("acct.payStore") : o.paymentMethod === "TEST_WALLET" && o.paymentStatus === "PAID" ? t("acct.paidWallet") : o.paymentStatus === "PAID" ? t("acct.paidOk") : t("acct.completePay")}</p></div>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h1 className="h1">{t("acct.orderTitle", { number: o.number })}</h1>
              <div className="flex gap-2"><Badge value={o.status} /><Badge value={o.paymentStatus} /></div>
            </div>
            <div className="grid gap-4 md:grid-cols-[1fr_1fr]">
              <div><h2 className="mb-2 text-sm font-bold">{t("acct.progress")}</h2><OrderTimeline order={o} /></div>
              <div className="space-y-3">
                {o.deliveryCode && !["DELIVERED", "CANCELLED"].includes(o.status) && (
                  <div className="card-flat border-brand/40 bg-brand/5 text-sm">
                    <p className="font-bold">{t("acct.deliveryCode")}</p>
                    <p className="my-1 text-2xl font-extrabold tracking-[0.3em]">{o.deliveryCode}</p>
                    <p className="text-xs text-ink-muted">{t("acct.deliveryCodeNote")}</p>
                  </div>
                )}
                <div className="card-flat text-sm">
                  <h2 className="mb-2 font-bold">{t("acct.items")}</h2>
                  {o.items.map((i) => (
                    <p key={i.id} className="flex justify-between gap-2 py-1"><span><b>{i.quantity}×</b> {i.name}{i.returnedQty > 0 && <span className="text-xs text-ink-muted"> ({t("acct.returnedN", { n: i.returnedQty })})</span>}</span><span>{money(i.lineTotal ?? i.unitPrice * i.quantity)}</span></p>
                  ))}
                  <hr className="my-2 border-line" />
                  <dl className="space-y-1">
                    {[[t("cart.subtotal"), o.subtotal], ...(Number(o.discount) > 0 ? [[t("cart.discounts"), -o.discount]] : []), [t("cart.delivery"), o.deliveryFee]].map(([l, v]) => <div key={l} className="flex justify-between"><dt className="text-ink-muted">{l}</dt><dd>{money(v)}</dd></div>)}
                    <div className="flex justify-between text-base font-extrabold"><dt>{t("acct.colTotal")}</dt><dd>{money(o.total)}</dd></div>
                  </dl>
                  <p className="mt-1 text-2xs text-ink-muted">{t("acct.vatIncluded", { amount: money(o.tax) })}</p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {canPay && <button type="button" className="btn-primary" disabled={pay.isPending} aria-busy={pay.isPending} onClick={() => pay.mutate()}>{pay.isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}{t("acct.payNow")}</button>}
              <button type="button" className="btn-accent" disabled={reordering} onClick={() => reorder(o.items)}>{reordering ? t("acct.addingItems") : t("acct.buyAgain")}</button>
              {["PENDING", "CONFIRMED"].includes(o.status) && <button type="button" className="btn-danger" onClick={() => setConfirmCancel(true)}>{t("acct.cancelOrder")}</button>}
              {o.status === "DELIVERED" && <button type="button" className="btn-outline" disabled={back.isPending} aria-busy={back.isPending} onClick={() => back.mutate()}>{back.isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}{t("info.requestReturn")}</button>}
              {o.invoiceNumber && <button type="button" className="btn-outline" disabled={invoice.isPending} aria-busy={invoice.isPending} onClick={() => invoice.mutate(o.invoiceNumber)}>{invoice.isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Download className="h-4 w-4" />}{t("acct.downloadInvoice")}</button>}
            </div>
            {o.paymentMethod === "BANK_TRANSFER" && o.paymentStatus !== "PAID" && <p className="card-flat text-sm">{t("acct.bankPre")} <b>{o.number}</b>. {t("acct.bankPost")}</p>}
            {pay.data?.data && (
              <div className="card-flat border-warning/40 bg-warning/10 text-sm">
                <p>{pay.data.data.instructions}</p>
                <p className="mt-1 font-semibold">{t("acct.referenceIs")} {pay.data.data.reference}</p>
                {pay.data.data.sandbox && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" className="btn-primary btn-sm" disabled={simulate.isPending} aria-busy={simulate.isPending} onClick={() => simulate.mutate(true)}>{simulate.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}{t("acct.simSuccess")}</button>
                    <button type="button" className="btn-outline btn-sm" disabled={simulate.isPending} aria-busy={simulate.isPending} onClick={() => simulate.mutate(false)}>{simulate.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}{t("acct.simFail")}</button>
                  </div>
                )}
              </div>
            )}
            {pay.isError && <p role="alert" className="rounded-control bg-danger/10 px-3 py-2 text-sm text-danger">{errorText(pay.error)}</p>}
            {[simulate, cancel, back].map((a, i) => <Alert key={i} action={a} />)}
            {invoice.isError && <p role="alert" className="text-sm text-danger">{errorText(invoice.error)}</p>}
            <div className="flex flex-wrap gap-3 text-sm">
              <Link className="link" to="/account?tab=orders">{t("acct.backToOrders")}</Link>
              {can("ORDER_MANAGE") && <Link className="link" to="/admin/orders">{t("acct.openOrderMgmt")}</Link>}
            </div>
            {/* Sticky detail bar on phones: pay / buy again / back */}
            <div className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-header flex items-center gap-2 border-t border-line bg-card/95 px-4 py-2.5 backdrop-blur lg:hidden">
              <span className="min-w-0 flex-1"><span className="block truncate text-2xs font-semibold text-ink-muted">{t("acct.orderTitle", { number: o.number })}</span><span className="block text-sm font-extrabold tabular-nums">{money(o.total)}</span></span>
              {canPay && <button type="button" className="btn-primary btn-sm" disabled={pay.isPending} aria-busy={pay.isPending} onClick={() => pay.mutate()}>{pay.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}{t("acct.payNow")}</button>}
              <button type="button" className="btn-outline btn-sm" disabled={reordering} onClick={() => reorder(o.items)}>{t("acct.buyAgain")}</button>
            </div>
            <ConfirmDialog open={confirmCancel} title={t("acct.cancelOrderTitle")} message={t("acct.cancelOrderMsg", { number: o.number })} confirmLabel={t("acct.cancelOrder")} busy={cancel.isPending} onClose={() => setConfirmCancel(false)} onConfirm={() => cancel.mutate(undefined, { onSuccess: () => setConfirmCancel(false) })} />
          </div>
        );
      }}
    </Query>
  );
}
