import { useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Bell, CalendarCheck, CheckCheck, CreditCard, Download, Heart, LayoutDashboard, Loader2, Lock, Mail, MapPin, MessageSquare, Package, ShieldCheck, Sparkles, Trash2, Truck, User, Wallet } from "lucide-react";
import { useAddresses, addresses } from "../lib/addresses";
import { api, errorText, useApi, useAction } from "../lib/api";
import { day, money, when, words } from "../lib/format";
import { useAuth } from "../lib/auth";
import { cn } from "../lib/cn";
import { Alert, Avatar, Badge, ConfirmDialog, Empty, ErrorState, Query, Table } from "../components/ui";
import { AccountPanelSkeleton, AccountSkeleton } from "../components/PageSkeletons";
import { Form } from "../components/Form";
import { Tickets } from "./Support";
import { Wishlist } from "./Wishlist";
import { motion, AnimatePresence } from "framer-motion";
import TiltCard from "../components/TiltCard";
import { AnimatedCounter, Stagger, StaggerItem } from "../components/Reveal";

export const TABS = [
  ["overview", "acct.tabOverview", LayoutDashboard], ["orders", "acct.tabOrders", Package], ["payments", "acct.tabPayments", CreditCard], ["bookings", "acct.tabBookings", CalendarCheck],
  ["requests", "acct.tabRequests", Sparkles], ["wallet", "acct.tabWallet", Wallet], ["addresses", "acct.tabAddresses", MapPin], ["favorites", "acct.tabFavorites", Heart],
  ["notifications", "acct.tabNotifications", Bell], ["support", "acct.tabSupport", MessageSquare], ["profile", "acct.tabProfile", User],
];

function useTab() {
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") ?? "overview";
  const setTab = (t) => { const next = new URLSearchParams(params); if (t === "overview") next.delete("tab"); else next.set("tab", t); setParams(next, { replace: true }); };
  return [TABS.some(([k]) => k === tab) ? tab : "overview", setTab];
}

function StatCard({ label, value, icon: Icon, tone = "brand", to, onOpen }) {
  const body = (
    <>
      <span className={cn("grid h-10 w-10 place-items-center rounded-control", tone === "brand" && "bg-brand/10 text-brand", tone === "success" && "bg-success/10 text-success", tone === "warning" && "bg-warning/15 text-warning", tone === "accent" && "bg-accent/15 text-ink")}><Icon className="h-5 w-5" /></span>
      <span><span className="block text-xs font-semibold text-ink-muted">{label}</span><span className="block text-xl font-extrabold tracking-tight"><AnimatedCounter value={Number(value) || 0} /></span></span>
    </>
  );
  return to || onOpen ? (
    <TiltCard max={5} className="rounded-card">
      <button type="button" onClick={onOpen} className="card-flat flex h-full w-full items-center gap-3 text-left shadow-depth1 transition hover:shadow-depth2">{body}</button>
    </TiltCard>
  ) : (
    <TiltCard max={5} className="rounded-card">
      <div className="card-flat flex h-full items-center gap-3 shadow-depth1">{body}</div>
    </TiltCard>
  );
}

function OrdersTable({ orders, compact }) {
  const { t } = useTranslation();
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const rows = useMemo(() => orders.filter((o) => (!status || o.status === status) && (!search || o.number.toLowerCase().includes(search.toLowerCase()))), [orders, status, search]);
  if (!orders.length) return <Empty icon={Package} message={t("acct.noOrders")} action={<Link to="/shop" className="btn-primary btn-sm">{t("acct.startShopping")}</Link>} />;
  return (
    <>
      {!compact && (
        <div className="mb-3 flex flex-wrap gap-2">
          <input className="input w-52" placeholder={t("acct.searchOrdersPh")} aria-label={t("acct.searchOrders")} value={search} onChange={(e) => setSearch(e.target.value)} />
          <select className="input w-48" aria-label={t("acct.filterStatus")} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">{t("acct.allStatuses")}</option>
            {[...new Set(orders.map((o) => o.status))].map((s) => <option key={s} value={s}>{words(s)}</option>)}
          </select>
        </div>
      )}
      {rows.length === 0 ? <Empty message={t("acct.noMatchOrders")} /> : (
        <Table rows={compact ? rows.slice(0, 5) : rows} empty={t("acct.noOrdersShort")} columns={[
          { key: "number", label: t("acct.colOrder"), render: (r) => <Link className="font-bold text-brand hover:underline" to={`/orders/${r.id}`}>{r.number}</Link> },
          { key: "createdAt", label: t("acct.colDate"), render: (r) => day(r.createdAt) },
          { key: "total", label: t("acct.colTotal"), render: (r) => <strong>{money(r.total)}</strong> },
          { key: "paymentStatus", label: t("acct.colPayment"), render: (r) => <Badge value={r.paymentStatus} /> },
          { key: "status", label: t("acct.colStatus"), render: (r) => <Badge value={r.status} /> },
          { key: "actions", label: "", render: (r) => <Link to={`/orders/${r.id}`} className="btn-outline btn-sm">{t("acct.view")}</Link> },
        ]} />
      )}
    </>
  );
}

function RequestsTable({ requests, compact }) {
  const { t } = useTranslation();
  if (!requests.length) return <Empty icon={Sparkles} message={t("acct.noRequests")} action={<Link to="/services" className="btn-primary btn-sm">{t("acct.exploreServices")}</Link>} />;
  return (
    <Table rows={compact ? requests.slice(0, 5) : requests} empty={t("acct.noRequestsShort")} columns={[
      { key: "reference", label: t("acct.colReference"), render: (r) => <Link className="font-bold text-brand hover:underline" to={`/requests/${r.id}`}>{r.reference}</Link> },
      { key: "service", label: t("acct.colService") },
      { key: "createdAt", label: t("acct.colSubmitted"), render: (r) => day(r.createdAt) },
      { key: "charge", label: t("acct.colCharge"), render: (r) => money(r.charge) },
      { key: "status", label: t("acct.colStatus"), render: (r) => <Badge value={r.status} /> },
      { key: "actions", label: "", render: (r) => <Link to={`/requests/${r.id}`} className="btn-outline btn-sm">{t("acct.view")}</Link> },
    ]} />
  );
}

function WalletTab() {
  const { t } = useTranslation();
  const q = useApi("/wallet");
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const backToCheckout = params.get("return") === "checkout";
  const [amount, setAmount] = useState("5000");
  const key = useRef(crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`);
  const topup = useAction((v) => api.post("/wallet/topup", { amount: Number(v.amount) }, { headers: { "Idempotency-Key": key.current } }), () => {
    key.current = crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
    toast.success(t("acct.walletAddedToast"));
    /* Came from checkout: go back to the payment step with the checkout draft restored. */
    if (backToCheckout) navigate("/checkout?step=2", { replace: true });
  });
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><h2 className="text-lg font-bold">{t("acct.tabWallet")}</h2><p className="text-xs text-ink-muted">{t("acct.walletSub")}</p></div>
        <span className="rounded-full bg-warning/20 px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-ink">{t("co.testMoneyShort")}</span>
      </div>
      {backToCheckout && (
        <div className="card-flat flex flex-wrap items-center justify-between gap-2 border-brand/40 bg-brand/5 text-sm">
          <span>{t("acct.walletReturnNote")}</span>
          <Link to="/checkout?step=2" className="btn-outline btn-sm">{t("acct.backToCheckout")}</Link>
        </div>
      )}
      <Query q={q} skeleton={<AccountPanelSkeleton />}>
        {(w) => !w.enabled ? (
          <p className="card-flat text-sm">{t("acct.walletDisabled")}</p>
        ) : (
          <>
            <div className="card-flat flex flex-wrap items-end justify-between gap-3 border-warning/40 bg-warning/10">
              <div><p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{t("acct.walletBalance")}</p><p className="text-3xl font-extrabold tabular-nums">{money(w.balance)}</p></div>
              <p className="text-2xs text-ink-muted">{t("acct.walletNote")}</p>
            </div>
            <section className="card-flat">
              <h3 className="mb-2 text-sm font-bold">{t("acct.topUpTitle")}</h3>
              {topup.isError && <p role="alert" className="mb-2 rounded-control bg-danger/10 px-3 py-2 text-sm text-danger">{errorText(topup.error)}</p>}
              {topup.isSuccess && <p role="status" className="mb-2 rounded-control bg-success/10 px-3 py-2 text-sm text-success">{t("acct.topUpDone", { amount: money(topup.data?.data?.balance ?? w.balance) })}</p>}
              <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); const n = Number(amount); if (Number.isFinite(n) && n >= 100 && n <= 1000000) topup.mutate({ amount }); }}>
                <div className="min-w-40 flex-1"><label htmlFor="wallet-amount" className="label">{t("acct.amountLabel")}</label><input id="wallet-amount" type="number" min="100" max="1000000" step="100" className="input" value={amount} onChange={(e) => setAmount(e.target.value)} /></div>
                <button type="submit" className="btn-primary" disabled={topup.isPending} aria-busy={topup.isPending}>{topup.isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}{topup.isPending ? t("acct.adding") : t("acct.topUpBtn")}</button>
              </form>
            </section>
            <section>
              <h3 className="mb-2 text-sm font-bold">{t("acct.history")}</h3>
              {!w.transactions?.length ? <Empty icon={Wallet} message={t("acct.noWalletTx")} /> : (
                <Table rows={w.transactions} empty={t("acct.noTx")} columns={[
                  { key: "createdAt", label: t("acct.colWhen"), render: (r) => <span className="whitespace-nowrap text-xs">{when(r.createdAt)}</span> },
                  { key: "type", label: t("acct.colType"), render: (r) => <Badge value={r.type} /> },
                  { key: "amount", label: t("acct.colAmountTest"), render: (r) => <strong className={r.direction === "CREDIT" ? "text-success" : "text-danger"}>{r.direction === "CREDIT" ? "+" : "−"}{money(r.amount)}</strong> },
                  { key: "balanceAfter", label: t("acct.colBalanceAfter"), render: (r) => money(r.balanceAfter) },
                  { key: "reference", label: t("acct.colReference") },
                  { key: "note", label: t("acct.colNote"), render: (r) => <span className="text-xs text-ink-muted">{r.note || "—"}</span> },
                ]} />
              )}
            </section>
          </>
        )}
      </Query>
    </section>
  );
}

function Overview({ orders, requests, notes, profile, setTab }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const pending = orders.filter((o) => !["DELIVERED", "CANCELLED", "REFUNDED", "RETURNED"].includes(o.status)).length;
  const completed = orders.filter((o) => o.status === "DELIVERED").length;
  const active = requests.filter((r) => !["COMPLETED", "REJECTED", "CANCELLED"].includes(r.status)).length;
  const fields = [profile?.fullName, profile?.phone, profile?.district, profile?.address];
  const completion = Math.round((fields.filter(Boolean).length / fields.length) * 100);
  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-modal bg-brand p-6 text-on-brand">
        <div aria-hidden="true" className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-accent/30 blur-3xl" />
        <div className="relative flex flex-wrap items-center gap-4">
          <Avatar name={user?.fullName} size="lg" className="bg-on-brand/15 text-on-brand" />
          <div className="min-w-0">
            <p className="text-xs font-semibold opacity-80">{t("acct.welcomeBack")}</p>
            <h2 className="truncate text-2xl font-extrabold">{user?.fullName} {user?.fullName?.[0] ? "." : ""}</h2>
            <p className="truncate text-sm opacity-80">{user?.email}</p>
          </div>
        </div>
        <div className="relative mt-5 max-w-sm">
          <div className="mb-1 flex justify-between text-xs"><span className="opacity-80">{t("acct.profileCompletion")}</span><span className="font-bold">{completion}%</span></div>
          <div className="h-2 overflow-hidden rounded-full bg-on-brand/20"><div className="h-full rounded-full bg-on-brand transition-all" style={{ width: `${completion}%` }} /></div>
          {completion < 100 && <button type="button" className="mt-2 min-h-11 text-xs font-bold underline-offset-2 hover:underline" onClick={() => setTab("profile")}>{t("acct.completeProfile")} →</button>}
        </div>
      </section>

      <Stagger className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StaggerItem><StatCard label={t("acct.totalOrders")} value={orders.length} icon={Package} onOpen={() => setTab("orders")} /></StaggerItem>
        <StaggerItem><StatCard label={t("acct.pendingOrders")} value={pending} icon={Truck} tone="warning" onOpen={() => setTab("orders")} /></StaggerItem>
        <StaggerItem><StatCard label={t("acct.completedOrders")} value={completed} icon={ShieldCheck} tone="success" onOpen={() => setTab("orders")} /></StaggerItem>
        <StaggerItem><StatCard label={t("acct.activeRequests")} value={active} icon={Sparkles} tone="accent" onOpen={() => setTab("requests")} /></StaggerItem>
      </Stagger>

      <section>
        <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-bold">{t("acct.recentOrders")}</h2><button type="button" className="text-sm font-bold text-brand hover:underline" onClick={() => setTab("orders")}>{t("chrome.viewAll")}</button></div>
        <OrdersTable orders={orders} compact />
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-bold">{t("acct.recentNotifications")}</h2><button type="button" className="text-sm font-bold text-brand hover:underline" onClick={() => setTab("notifications")}>{t("chrome.viewAll")}</button></div>
        {notes.length === 0 ? <Empty icon={Bell} message={t("chrome.notifEmpty")} /> : (
          <ul className="space-y-2">
            {notes.slice(0, 4).map((n) => (
              <li key={n.id} className={cn("card-flat text-sm", !n.read && "border-brand/30 bg-brand/5")}>
                <div className="flex items-center justify-between gap-2"><b>{n.title}</b>{!n.read && <span className="h-2 w-2 rounded-full bg-brand" aria-label={t("acct.unread")} />}</div>
                <p className="text-ink-muted">{n.body}</p><p className="mt-1 text-2xs text-ink-muted">{when(n.createdAt)}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Notifications({ notes, read }) {
  const { t } = useTranslation();
  const [filter, setFilter] = useState("all");
  const unread = notes.filter((n) => !n.read).length;
  const shown = notes.filter((n) => filter === "all" || (filter === "unread" ? !n.read : n.read));
  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1 rounded-control bg-elevated p-1" role="tablist" aria-label={t("acct.filterNotif")}>
          {[["all", t("acct.filterAll")], ["unread", `${t("acct.unread")}${unread ? ` (${unread})` : ""}`], ["read", t("acct.read")]].map(([v, l]) => (
            <button key={v} type="button" role="tab" aria-selected={filter === v} onClick={() => setFilter(v)} className={cn("relative rounded-[0.5rem] px-3 py-1.5 text-sm font-semibold transition-colors", filter === v ? "text-on-brand" : "text-ink-muted hover:text-ink")}>
              {filter === v && <motion.span layoutId="notif-filter-indicator" className="absolute inset-0 rounded-[0.5rem] bg-brand shadow-e1" transition={{ type: "spring", stiffness: 420, damping: 32 }} aria-hidden="true" />}
              <span className="relative z-10">{l}</span>
            </button>
          ))}
        </div>
        <button type="button" className="btn-outline btn-sm" disabled={!unread || read.isPending} onClick={() => read.mutate()}><CheckCheck className="h-4 w-4" />{t("acct.markAllRead")}</button>
      </div>
      <Alert action={read} />
      {notes.length === 0 ? <Empty icon={Bell} message={t("chrome.notifEmpty")} /> : shown.length === 0 ? <Empty message={t("acct.nothingFilter")} /> : (
        <ul className="space-y-2">
          {shown.map((n) => (
            <li key={n.id} className={cn("card-flat text-sm", !n.read && "border-brand/30 bg-brand/5")}>
              <div className="flex items-start justify-between gap-3">
                <div><p className="flex items-center gap-2 font-bold">{n.title}{!n.read && <span className="rounded-full bg-brand px-2 py-0.5 text-2xs text-on-brand">{t("words.NEW")}</span>}</p><p className="mt-0.5 text-ink-muted">{n.body}</p></div>
                <span className="shrink-0 text-2xs text-ink-muted">{when(n.createdAt)}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 rounded-control bg-elevated px-3 py-2 text-xs text-ink-muted">{t("acct.notifPrefNote")}</p>
    </section>
  );
}

function ChangeEmail({ profile }) {
  const { t } = useTranslation();
  const m = useAction((v) => api.put("/account/email", v));
  return (
    <section className="card-flat">
      <h2 className="mb-1 flex items-center gap-2 text-lg font-bold"><Mail className="h-5 w-5 text-brand" />{t("acct.emailTitle")}</h2>
      <p className="mb-1 text-xs text-ink-muted">{t("acct.emailIs")} <b>{profile?.email}</b>{profile?.emailVerified === false ? ` (${t("acct.notVerified")})` : ""}. {t("acct.emailNote")}</p>
      <p className="mb-4 text-xs text-ink-muted">{t("acct.emailHow")}</p>
      {profile?.pendingEmail && <p className="mb-4 rounded-control bg-warning/15 p-3 text-sm">{t("acct.emailPending")} <b>{profile.pendingEmail}</b>. {t("acct.emailPendingNote")}</p>}
      <Form action={m} submitLabel={t("acct.sendVerify")} onSubmit={(v) => m.mutate(v)} fields={[
        { name: "newEmail", type: "email", required: true, wide: true, label: t("acct.newEmail"), autoComplete: "email" },
        { name: "password", type: "password", required: true, wide: true, label: t("acct.currentPassword"), autoComplete: "current-password", reveal: true },
      ]} />
    </section>
  );
}

function Profile({ profile, save, logout }) {
  const { t } = useTranslation();
  const remove = useAction((v) => api.post("/account/delete", v), () => logout());
  const exportData = async () => {
    try {
      const data = await api.get("/account/export");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
      a.download = "my-baraka-data.json";
      a.click();
      URL.revokeObjectURL(a.href);
    } catch (e) { toast.error(errorText(e)); }
  };
  return (
    <div className="space-y-6">
      <section className="card-flat">
        <h2 className="mb-1 flex items-center gap-2 text-lg font-bold"><User className="h-5 w-5 text-brand" />{t("acct.personalTitle")}</h2>
        <p className="mb-4 text-xs text-ink-muted">{t("acct.emailIs")} <b>{profile?.email}</b>. {t("acct.emailUseBelow")}</p>
        <Form values={profile} action={save} onSubmit={(v) => save.mutate(v)} fields={[
          { name: "fullName", required: true, label: t("co.fullName") },
          { name: "phone", type: "tel", label: t("acct.phoneLabel") },
          { name: "district", label: t("co.district") },
          { name: "address", label: t("acct.addressLabel") },
          { name: "emailNotifications", type: "checkbox", label: t("acct.prefOrders") },
          { name: "marketingConsent", type: "checkbox", label: t("acct.prefOffers") },
        ]} />
      </section>

      <ChangeEmail profile={profile} />

      <section className="card-flat">
        <h2 className="mb-1 flex items-center gap-2 text-lg font-bold"><Lock className="h-5 w-5 text-brand" />{t("acct.securityTitle")}</h2>
        <p className="text-xs text-ink-muted">{t("acct.securityNote")}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link to="/forgot" className="btn-outline btn-sm">{t("acct.changePassword")}</Link>
          <button type="button" className="btn-outline btn-sm" onClick={exportData}><Download className="h-3.5 w-3.5" />{t("acct.downloadData")}</button>
        </div>
      </section>

      <details className="card-flat border-danger/30">
        <summary className="flex cursor-pointer items-center gap-2 text-lg font-bold text-danger"><Trash2 className="h-5 w-5" />{t("acct.deleteTitle")}</summary>
        <p className="mb-3 mt-2 text-xs text-ink-muted">{t("acct.deleteNote")}</p>
        <Form action={remove} submitLabel={t("acct.deleteBtn")} onSubmit={(v) => remove.mutate(v)} fields={[{ name: "password", type: "password", required: true, wide: true, label: t("acct.yourPassword") }]} />
      </details>
    </div>
  );
}

function MyBookings() {
  const { t } = useTranslation();
  const q = useApi("/bookings/mine");
  const cancel = useAction((id) => api.post(`/bookings/${id}/cancel`), () => { setConfirm(null); toast.success(t("acct.bookingCancelled")); });
  const [confirm, setConfirm] = useState(null);
  return (
    <section>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div><h2 className="text-lg font-bold">{t("acct.bookingsTitle")}</h2><p className="text-xs text-ink-muted">{t("acct.bookingsSub")}</p></div>
        <Link to="/services" className="btn-primary btn-sm"><CalendarCheck className="h-4 w-4" />{t("home.serviceBook")}</Link>
      </div>
      <Alert action={cancel} />
      <Query q={q} skeleton={<AccountPanelSkeleton />}>
        {(rows) => rows.length === 0 ? <Empty icon={CalendarCheck} message={t("acct.noBookings")} action={<Link to="/services" className="btn-primary btn-sm">{t("home.serviceBook")}</Link>} /> : (
          <Table rows={rows} empty={t("acct.noBookingsShort")} columns={[
            { key: "reference", label: t("acct.colReference"), render: (r) => <span className="font-bold">{r.reference}</span> },
            { key: "serviceName", label: t("acct.colService") },
            { key: "preferredDate", label: t("acct.colDate"), render: (r) => day(r.preferredDate) },
            { key: "preferredTime", label: t("acct.colTime"), render: (r) => r.preferredTime || "—" },
            { key: "status", label: t("acct.colStatus"), render: (r) => <Badge value={r.status} /> },
            { key: "actions", label: "", render: (r) => ["PENDING", "CONFIRMED"].includes(r.status) && <button type="button" className="btn-danger btn-sm" onClick={() => setConfirm(r)}>{t("acct.cancel")}</button> },
          ]} />
        )}
      </Query>
      <ConfirmDialog open={!!confirm} title={t("acct.cancelBookingTitle", { ref: confirm?.reference ?? "" })} message={t("acct.cancelBookingMsg")} confirmLabel={t("acct.cancelBookingBtn")} busy={cancel.isPending} onClose={() => setConfirm(null)} onConfirm={() => cancel.mutate(confirm.id)} />
    </section>
  );
}

/** Payment history per order. Reads the real orders list; no fake rows. */
function PaymentsTab({ orders }) {
  const { t } = useTranslation();
  const paid = orders.filter((o) => o.paymentStatus === "PAID");
  return (
    <section>
      <div className="mb-3">
        <h2 className="text-lg font-bold">{t("acct.tabPayments")}</h2>
        <p className="text-xs text-ink-muted">{t("acct.paymentsSub", { count: paid.length })}</p>
      </div>
      {orders.length === 0 ? <Empty icon={CreditCard} message={t("acct.noPayments")} action={<Link to="/shop" className="btn-primary btn-sm">{t("common.browseProducts")}</Link>} /> : (
        <Table rows={orders} empty={t("acct.noPaymentsShort")} columns={[
          { key: "number", label: t("acct.colOrder"), render: (r) => <Link className="font-bold text-brand hover:underline" to={`/orders/${r.id}`}>{r.number}</Link> },
          { key: "createdAt", label: t("acct.colDate"), render: (r) => day(r.createdAt) },
          { key: "paymentMethod", label: t("acct.colMethod"), render: (r) => <span className="text-xs font-semibold">{r.paymentMethod === "TEST_WALLET" ? t("co.mWallet") : words(r.paymentMethod)}</span> },
          { key: "total", label: t("acct.colAmount"), render: (r) => <strong>{money(r.total)}</strong> },
          { key: "paymentStatus", label: t("acct.colPayment"), render: (r) => <Badge value={r.paymentStatus} /> },
          { key: "status", label: t("acct.colOrderStatus"), render: (r) => <Badge value={r.status} /> },
          { key: "actions", label: "", render: (r) => <Link to={`/orders/${r.id}`} className="btn-outline btn-sm">{t("acct.view")}</Link> },
        ]} />
      )}
    </section>
  );
}

/** Saved delivery addresses kept in this browser. Checkout fills the form from the default one. */
function AddressesTab() {
  const { t } = useTranslation();
  const list = useAddresses();
  return (
    <section>
      <div className="mb-3">
        <h2 className="text-lg font-bold">{t("acct.addressesTitle")}</h2>
        <p className="text-xs text-ink-muted">{t("acct.addressesSub")}</p>
      </div>
      {list.length === 0 ? <Empty icon={MapPin} message={t("acct.noAddresses")} action={<Link to="/shop" className="btn-primary btn-sm">{t("common.browseProducts")}</Link>} /> : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {list.map((a) => (
            <li key={a.id} className={cn("card-flat text-sm", a.isDefault && "border-brand/40 bg-brand-soft")}>
              <div className="flex items-center justify-between gap-2">
                <p className="font-bold">{a.label}{a.isDefault && <span className="ml-2 rounded-full bg-brand px-2 py-0.5 text-2xs font-bold text-on-brand">{t("acct.default")}</span>}</p>
                <button type="button" className="btn-icon h-9 w-9 text-danger" aria-label={t("acct.deleteAddress", { label: a.label })} onClick={() => { addresses.remove(a.id); toast.success(t("acct.addressRemoved")); }}><Trash2 className="h-4 w-4" aria-hidden="true" /></button>
              </div>
              <p className="mt-1 text-ink-muted">{a.contactName}{a.contactPhone ? ` · ${a.contactPhone}` : ""}</p>
              <p className="mt-1 text-xs text-ink-muted">{[a.address, a.cell && t("co.partCell", { v: a.cell }), a.village && t("co.partVillage", { v: a.village }), a.landmark && t("co.partNear", { v: a.landmark }), a.sector && t("co.partSector", { v: a.sector }), a.district && t("co.partDistrict", { v: a.district }), a.province && t("co.partProvince", { v: a.province })].filter(Boolean).join(", ")}</p>
              {!a.isDefault && <button type="button" className="btn-outline btn-sm mt-3" onClick={() => addresses.makeDefault(a.id)}>{t("acct.makeDefault")}</button>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function Account() {
  const { t } = useTranslation();
  const { logout } = useAuth();
  const [tab, setTab] = useTab();
  const orders = useApi("/orders");
  const requests = useApi("/service-requests");
  const profile = useApi("/account");
  const notes = useApi("/account/notifications");
  const save = useAction((v) => api.put("/account", v));
  const read = useAction(() => api.post("/account/notifications/read"));
  const loading = orders.isPending || requests.isPending || profile.isPending || notes.isPending;
  const failed = orders.isError || requests.isError || profile.isError || notes.isError;

  if (failed) return <ErrorState message={t("acct.loadError")} retry={() => { orders.refetch(); requests.refetch(); profile.refetch(); notes.refetch(); }} />;

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="h1">{t("acct.myAccount")}</h1><p className="mt-1 text-sm text-ink-muted">{t("acct.subtitle")}</p></div>
        <Link to="/shop" className="btn-outline btn-sm"><Package className="h-4 w-4" />{t("cart.continue")}</Link>
      </div>

      <div className="min-w-0">
        {loading ? <AccountSkeleton tab={tab} /> : (
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25, ease: "easeOut" }}>
            {tab === "overview" && <Overview orders={orders.data} requests={requests.data} notes={notes.data} profile={profile.data} setTab={setTab} />}
            {tab === "orders" && <section><h2 className="mb-3 text-lg font-bold">{t("chrome.myOrders")}</h2><OrdersTable orders={orders.data} /></section>}
            {tab === "payments" && <PaymentsTab orders={orders.data} />}
            {tab === "addresses" && <AddressesTab />}
            {tab === "bookings" && <MyBookings />}
            {tab === "requests" && <section><div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-bold">{t("acct.requestsTitle")}</h2><Link to="/services" className="btn-primary btn-sm">{t("acct.newRequest")}</Link></div><RequestsTable requests={requests.data} /></section>}
            {tab === "wallet" && <WalletTab />}
            {tab === "favorites" && <section><Wishlist /></section>}
            {tab === "notifications" && <Notifications notes={notes.data} read={read} />}
            {tab === "support" && <section><div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-bold">{t("acct.tabSupport")}</h2><Link to="/support" className="btn-primary btn-sm">{t("acct.openSupport")}</Link></div><Tickets /></section>}
            {tab === "profile" && <Profile profile={profile.data} save={save} logout={logout} />}
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </>
  );
}
