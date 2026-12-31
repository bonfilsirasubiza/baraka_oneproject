import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, ChevronRight, Inbox, Loader2, TriangleAlert, X } from "lucide-react";
import { errorText } from "../lib/api";
import { words } from "../lib/format";
import { cn } from "../lib/cn";

/* ---------- States ---------- */
export const Loading = ({ label = "Loading" }) => (
  <div role="status" aria-live="polite" className="flex items-center justify-center gap-2 py-12 text-sm text-ink-muted">
    <Loader2 className="h-5 w-5 animate-spin text-brand" aria-hidden="true" /> {label}
  </div>
);

export const Skeleton = ({ className }) => <div aria-hidden="true" className={cn("skeleton h-4 w-full", className)} />;

/** Skeleton that matches the real product card layout: image frame, badges,
 * two-line title, rating, price and the order button. */
export function ProductSkeleton() {
  return (
    <div className="card-flat flex h-full flex-col overflow-hidden rounded-card p-0" aria-hidden="true">
      <div className="relative m-2 aspect-square overflow-hidden rounded-[1.15rem] bg-elevated p-8">
        <Skeleton className="h-full w-full rounded-2xl" />
        <Skeleton className="absolute left-2.5 top-2.5 h-5 w-12 rounded-full" />
        <Skeleton className="absolute right-2.5 top-2.5 h-11 w-11 rounded-full" />
        <Skeleton className="absolute inset-x-2 bottom-2 h-8 rounded-full" />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4 pt-2">
        <Skeleton className="h-3 w-1/4" />
        <Skeleton className="h-4 w-11/12" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-3 w-1/2" />
        <div className="flex items-center justify-between gap-2">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-3 w-16" />
        </div>
        <Skeleton className="h-6 w-24" />
        <Skeleton className="mt-auto h-9 w-full rounded-control" />
      </div>
    </div>
  );
}
export const GridSkeleton = ({ count = 8, className }) => (
  <div className={cn("grid grid-cols-1 items-stretch gap-3 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4", className)} role="status" aria-label="Loading products">
    {Array.from({ length: count }, (_, i) => <ProductSkeleton key={i} />)}
  </div>
);

export function Empty({ message = "Nothing here yet.", action, icon: Icon = Inbox, className }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: "easeOut" }} className={cn("flex flex-col items-center gap-3 rounded-card border border-dashed border-line bg-card/60 px-4 py-12 text-center text-sm text-ink-muted", className)}>
      <motion.span animate={{ y: [0, -4, 0] }} transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }} className="grid h-12 w-12 place-items-center rounded-full bg-elevated"><Icon className="h-6 w-6" aria-hidden="true" /></motion.span>
      <p className="max-w-sm">{message}</p>
      {action}
    </motion.div>
  );
}
export const EmptyState = Empty;

export const ErrorState = ({ message, retry }) => (
  <div role="alert" className="card mx-auto my-8 flex max-w-md flex-col items-center gap-3 text-center text-sm">
    <span className="grid h-12 w-12 place-items-center rounded-full bg-danger/10"><TriangleAlert className="h-6 w-6 text-danger" aria-hidden="true" /></span>
    <p>{message}</p>
    {retry && <button type="button" className="btn-outline btn-sm" onClick={retry}>Try again</button>}
  </div>
);

/** Renders loading and error states for a query, then calls children with the data. */
export function Query({ q, children, skeleton }) {
  if (q.isPending) return skeleton ?? <Loading />;
  if (q.isError) return <ErrorState message={errorText(q.error)} retry={q.refetch} />;
  return children(q.data);
}

export const Alert = ({ action, success }) => (
  <div aria-live="polite" role="status">
    {action?.isError && <p role="alert" className="rounded-control bg-danger/10 px-3 py-2 text-sm text-danger">{errorText(action.error)}</p>}
    {action?.isSuccess && (success || action.data?.message) && <p className="rounded-control bg-success/10 px-3 py-2 text-sm text-success">{success || action.data.message}</p>}
  </div>
);

/* ---------- Badge ---------- */
export const Eyebrow = ({ children, className }) => (<p className={cn("eyebrow", className)}>{children}</p>);

const tones = {
  green: "bg-success/12 text-success",
  red: "bg-danger/12 text-danger",
  amber: "bg-warning/15 text-warning",
  blue: "bg-elevated text-ink",
  cyan: "bg-elevated text-ink",
  grey: "bg-elevated text-ink-muted",
};
const toneOf = (s) =>
  /DELIVERED|PAID$|COMPLETED|APPROVED|ACTIVE|RESOLVED|PUBLISHED|CONFIRMED|RECEIVED|READY/.test(s) && !/UNPAID/.test(s) ? "green"
    : /CANCELLED|FAILED|REJECTED|SUSPENDED|DEACTIVATED|UNPAID|OUT OF STOCK/.test(s) ? "red"
      : /PENDING|AWAITING|SUBMITTED|OPEN|DRAFT|PAUSED|PARTIAL|LOW|ONLY/.test(s) ? "amber" : "blue";

export const Badge = ({ value, tone, children }) => (
  <span className={cn("inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-2xs font-bold uppercase tracking-wide", tones[tone || toneOf(String(value))])}>
    {children ?? words(value)}
  </span>
);

/* ---------- Tables ---------- */
export function Table({ columns, rows, empty, rowKey, dense }) {
  if (!rows?.length) return <Empty message={empty} />;
  const keyOf = (r, i) => (rowKey ? rowKey(r) : r.id) ?? i;
  const labelled = columns.filter((c) => c.label !== "");
  const actions = columns.filter((c) => c.label === "");
  const cell = (c, r) => (c.render ? c.render(r) : String(r[c.key] ?? ""));
  return (
    <>
      {/* Tablet and desktop: full table that scrolls sideways if it is wide. */}
      <div className="hidden overflow-x-auto rounded-card border border-line bg-card shadow-e1 sm:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="sticky top-0 bg-elevated text-2xs uppercase tracking-wide text-ink-muted">
            <tr>{columns.map((c) => <th key={c.key} scope="col" className="whitespace-nowrap px-3 py-2.5 font-bold">{c.label ?? words(c.key)}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={keyOf(r, i)} className="border-t border-line/70 transition hover:bg-elevated/70">
                {columns.map((c) => <td key={c.key} className={cn("px-3 align-top", dense ? "py-1.5" : "py-2.5", c.className)}>{cell(c, r)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {/* Phones: one card per row, so nothing needs sideways scrolling. */}
      <ul className="space-y-2 sm:hidden" aria-label={empty || "Rows"}>
        {rows.map((r, i) => (
          <li key={keyOf(r, i)} className="card-flat p-3 text-sm">
            <dl className="space-y-1.5">
              {labelled.map((c) => (
                <div key={c.key} className="flex items-start justify-between gap-3">
                  <dt className="shrink-0 text-2xs font-bold uppercase tracking-wide text-ink-muted">{c.label ?? words(c.key)}</dt>
                  <dd className="min-w-0 text-right">{cell(c, r)}</dd>
                </div>
              ))}
            </dl>
            {actions.length > 0 && (
              <div className="mt-2 flex flex-wrap justify-end gap-2 border-t border-line pt-2">
                {actions.map((c) => <div key={c.key}>{cell(c, r)}</div>)}
              </div>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

/* ---------- Pagination ---------- */
export function Pager({ data, page, setPage }) {
  const { t } = useTranslation();
  if (!data) return null;
  const pages = Math.max(1, Math.ceil(data.total / data.size));
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm text-ink-muted">
      <span>{t("ui.results", { count: data.total })}</span>
      <div className="flex items-center gap-2">
        <button type="button" className="btn-outline btn-sm" disabled={page <= 0} onClick={() => setPage(page - 1)}>{t("ui.previous")}</button>
        <span className="text-xs">{t("ui.pageOf", { page: page + 1, pages })}</span>
        <button type="button" className="btn-outline btn-sm" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>{t("ui.next")}</button>
      </div>
    </div>
  );
}

export function Pagination({ page, pages, onChange }) {
  const { t } = useTranslation();
  if (pages <= 1) return null;
  const nums = Array.from({ length: pages }, (_, i) => i).filter((i) => i === 0 || i === pages - 1 || Math.abs(i - page) <= 1);
  return (
    <nav aria-label={t("ui.pagination")} className="mt-6 flex items-center justify-center gap-1">
      <button type="button" className="btn-outline btn-sm" disabled={page <= 0} onClick={() => onChange(page - 1)}>{t("ui.prevShort")}</button>
      {nums.map((n, idx) => (
        <span key={n} className="flex items-center gap-1">
          {idx > 0 && n - nums[idx - 1] > 1 && <span className="px-1 text-ink-muted">…</span>}
          <button type="button" aria-current={n === page ? "page" : undefined} onClick={() => onChange(n)}
            className={cn("h-8 min-w-8 rounded-control px-2 text-sm font-semibold transition", n === page ? "bg-brand text-on-brand" : "text-ink-muted hover:bg-elevated")}>{n + 1}</button>
        </span>
      ))}
      <button type="button" className="btn-outline btn-sm" disabled={page + 1 >= pages} onClick={() => onChange(page + 1)}>{t("ui.next")}</button>
    </nav>
  );
}

/* ---------- Overlays ---------- */
export function Modal({ title, onClose, children, size = "md" }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return undefined;
    if (d.showModal && !d.open) {
      try { d.showModal(); } catch { d.setAttribute("open", ""); }
    } else if (!d.open) d.setAttribute("open", "");
    return () => { if (d.open) d.close?.(); };
  }, []);
  const width = { sm: "max-w-sm", md: "max-w-lg", lg: "max-w-2xl", xl: "max-w-4xl" }[size];
  const safeWidth = "w-[min(95vw,100%)]";
  // No native onClose handler: the effect cleanup calls close() when React re-runs effects in StrictMode,
  // and the queued native "close" event would otherwise call onClose and shut the modal immediately.
  // Escape is handled by onCancel, and the Close button calls onClose directly.
  return (
    <dialog ref={ref} onCancel={(e) => { e.preventDefault(); onClose?.(); }} aria-label={title}
      className={cn(safeWidth, "max-h-[90dvh] rounded-modal border border-line bg-card/95 p-0 text-ink shadow-depth3 backdrop:bg-black/60 backdrop:backdrop-blur-sm", width)}>
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
        <h2 className="text-base font-bold">{title}</h2>
        <button type="button" className="btn-icon h-8 w-8" aria-label="Close" onClick={onClose}><X className="h-4 w-4" /></button>
      </div>
      <div className="max-h-[72dvh] overflow-y-auto p-5">{children}</div>
    </dialog>
  );
}

/** Accessible slide-in drawer with backdrop, Escape key and focus return. */
export function Drawer({ open, onClose, title, children, side = "right", footer }) {
  const panel = useRef(null);
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    const onKey = (e) => { if (e.key === "Escape") onClose?.(); };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    const first = panel.current?.querySelector("button, a, input, select, textarea, [tabindex]");
    first?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      previous?.focus?.();
    };
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-drawer" role="dialog" aria-modal="true" aria-label={title}>
          <motion.div className="absolute inset-0 bg-black/60 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.aside ref={panel} tabIndex={-1} role="document"
            initial={{ x: side === "right" ? "100%" : "-100%" }} animate={{ x: 0 }} exit={{ x: side === "right" ? "100%" : "-100%" }} transition={{ type: "tween", duration: 0.25, ease: "easeOut" }}
            className={cn("glass-panel safe-top absolute top-0 flex h-[100dvh] w-[min(92vw,26rem)] flex-col border-line shadow-depth3", side === "right" ? "right-0 border-l" : "left-0 border-r")}>
            <header className="flex items-center justify-between border-b border-line px-5 py-4">
              <h2 className="text-base font-bold">{title}</h2>
              <button type="button" className="btn-icon h-8 w-8" aria-label="Close" onClick={onClose}><X className="h-4 w-4" /></button>
            </header>
            <div className="flex-1 overflow-y-auto p-5">{children}</div>
            {footer &&             <footer className="safe-bottom border-t border-line p-4">{footer}</footer>}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

/* ---------- Small display pieces ---------- */
export const PageHeader = ({ title, subtitle, children, eyebrow }) => (
  <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
    <div>
      {eyebrow && <p className="mb-0.5 text-2xs font-bold uppercase tracking-wider text-brand">{eyebrow}</p>}
      <h1 className="h1">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-ink-muted">{subtitle}</p>}
    </div>
    {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
  </div>
);

export const Avatar = ({ name = "", src, size = "md", className }) => {
  const s = { sm: "h-8 w-8 text-xs", md: "h-10 w-10 text-sm", lg: "h-14 w-14 text-base" }[size];
  return src ? <img src={src} alt="" className={cn("rounded-full object-cover", s, className)} />
    : <span aria-hidden="true" className={cn("grid shrink-0 place-items-center rounded-full bg-brand/10 font-bold text-brand", s, className)}>{String(name).split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "B"}</span>;
};

export function Breadcrumbs({ items }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4 flex min-w-0 items-center gap-1 overflow-x-auto text-xs text-ink-muted">
      {items.map((it, i) => (
        <span key={i} className="flex shrink-0 items-center gap-1">
          {i > 0 && <ChevronRight className="h-3 w-3" aria-hidden="true" />}
          {it.to ? <Link to={it.to} className="hover:text-brand">{it.label}</Link> : <span aria-current="page" className="font-semibold text-ink">{it.label}</span>}
        </span>
      ))}
    </nav>
  );
}

export function Tabs({ tabs, value, onChange, className }) {
  const id = useId();
  return (
    <div role="tablist" className={cn("flex flex-wrap gap-1 rounded-control bg-elevated p-1 sm:flex-nowrap sm:overflow-x-auto", className)}>
      {tabs.map((t) => (
        <button key={t.value} type="button" role="tab" aria-selected={value === t.value} onClick={() => onChange(t.value)}
          className={cn("relative flex shrink-0 items-center gap-1.5 rounded-[0.4rem] px-3 py-1.5 text-sm font-semibold transition-colors", value === t.value ? "text-on-brand" : "text-ink-muted hover:text-ink")}>
          {value === t.value && <motion.span layoutId={`tab-indicator-${id}`} className="absolute inset-0 rounded-[0.4rem] bg-brand shadow-e1" transition={{ type: "spring", stiffness: 420, damping: 32 }} aria-hidden="true" />}
          <span className="relative z-10 flex items-center gap-1.5">{t.icon && <t.icon className="h-4 w-4" aria-hidden="true" />}{t.label}</span>
        </button>
      ))}
    </div>
  );
}

/** Accessible dropdown menu: closes on outside click, Escape; toggle gets aria-expanded. */
export function Dropdown({ trigger, children, align = "right", className, panelClass }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const onDoc = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDoc); document.removeEventListener("keydown", onKey); };
  }, [open]);
  return (
    <div ref={ref} className={cn("relative", className)}>
      {trigger({ open, toggle: () => setOpen((v) => !v), id })}
      <AnimatePresence>
        {open && (
          <motion.div id={id} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.15 }}
            className={cn("absolute top-full z-dropdown mt-2 min-w-52 rounded-card border border-line bg-card p-1.5 shadow-e3", align === "right" ? "right-0" : "left-0", panelClass)}
            onClick={() => setOpen(false)}>
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Switch({ checked, onChange, label, id }) {
  return (
    <button type="button" role="switch" id={id} aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
      className={cn("relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition", checked ? "bg-brand" : "bg-line")}>
      <span className={cn("h-5 w-5 rounded-full bg-card shadow transition", checked ? "translate-x-5" : "translate-x-0.5")} />
    </button>
  );
}

export function Stepper({ steps, current }) {
  return (
    <ol className="flex items-center gap-1.5" aria-label="Progress">
      {steps.map((s, i) => (
        <li key={s} className="flex flex-1 items-center gap-1.5" aria-current={i === current ? "step" : undefined}>
          <span className={cn("grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold", i < current ? "bg-success text-on-brand" : i === current ? "bg-brand text-on-brand" : "bg-elevated text-ink-muted")}>
            {i < current ? "✓" : i + 1}
          </span>
          <span className={cn("hidden truncate text-xs font-semibold sm:block", i <= current ? "text-ink" : "text-ink-muted")}>{s}</span>
          {i < steps.length - 1 && <span className={cn("h-0.5 flex-1 rounded", i < current ? "bg-success" : "bg-line")} />}
        </li>
      ))}
    </ol>
  );
}

export function Chip({ children, onRemove }) {
  return (
    <span className="chip">
      {children}
      {onRemove && <button type="button" aria-label="Remove filter" className="grid h-6 w-6 place-items-center rounded-full text-ink-muted hover:bg-danger/10 hover:text-danger" onClick={onRemove}><X className="h-3 w-3" aria-hidden="true" /></button>}
    </span>
  );
}

/** Accessible confirmation dialog for destructive or important actions. */
export function ConfirmDialog({ open, title = "Please confirm", message, confirmLabel = "Confirm", tone = "danger", onConfirm, onClose, busy }) {
  if (!open) return null;
  return (
    <Modal title={title} onClose={onClose} size="sm">
      <p className="text-sm text-ink-muted">{message}</p>
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" className="btn-outline btn-sm" onClick={onClose}>Cancel</button>
        <button type="button" className={cn(tone === "danger" ? "btn-danger btn-sm" : "btn-primary btn-sm")} disabled={busy} onClick={onConfirm}>{confirmLabel}</button>
      </div>
    </Modal>
  );
}

export { ChevronDown };
