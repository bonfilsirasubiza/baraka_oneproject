import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Bell, ChevronDown, LogOut, Menu, PanelLeftClose, PanelLeftOpen, PlusCircle, Search, ShieldCheck, ShoppingBag, Users, X, Package, Store, Warehouse, ClipboardList, BarChart3 } from "lucide-react";
import { useApi } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { cn } from "../../lib/cn";
import { Avatar, Dropdown } from "../../components/ui";
import { Logo } from "../../components/Layout";

function isAllowed(item, permissions) {
  if (item.perms?.length && !item.perms.some((p) => permissions.includes(p))) return false;
  if (item.all?.length && !item.all.every((p) => permissions.includes(p))) return false;
  if (item.children) return item.children.some((c) => isAllowed(c, permissions));
  return true;
}

function isActive(item, location) {
  const path = location.pathname.replace(/\/+$/, "") || "/";
  const tab = new URLSearchParams(location.search).get("tab") ?? "overview";
  if (item.tab) return path === "/account" && tab === item.tab;
  if (item.to === "/account") return path === "/account" && tab === "overview";
  if (item.to === "/admin") return path === "/admin";
  return path === item.to || path.startsWith(`${item.to}/`);
}

function SidebarContent({ menu, collapsed, onNavigate, variant = "flyout" }) {
  const { user, isSuperAdmin } = useAuth();
  const location = useLocation();
  const permissions = user?.permissions ?? [];
  const [openKey, setOpenKey] = useState(null);
  const wrapRef = useRef(null);
  const panelRef = useRef(null);
  const link = (active) => cn(
    "group flex min-h-11 w-full items-center gap-2.5 rounded-control px-3 py-2 text-sm font-semibold transition",
    active ? "bg-elevated text-ink shadow-[inset_3px_0_0_rgb(var(--c-text))]" : "text-ink-muted hover:bg-elevated hover:text-ink",
    collapsed && "justify-center px-2",
  );

  useEffect(() => { setOpenKey(null); }, [location.pathname, location.search]);
  useEffect(() => {
    if (!openKey) return undefined;
    const onDoc = (e) => { if (!wrapRef.current?.contains(e.target)) setOpenKey(null); };
    const onKey = (e) => { if (e.key === "Escape") setOpenKey(null); };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDoc); document.removeEventListener("keydown", onKey); };
  }, [openKey]);
  // Keep the flyout panel fully on screen: shift it up when it would pass the bottom edge.
  useEffect(() => {
    if (!openKey || variant !== "flyout") return;
    const el = panelRef.current;
    if (!el) return;
    el.style.marginTop = "0px";
    const r = el.getBoundingClientRect();
    const over = r.bottom - (window.innerHeight - 8);
    if (over > 0) el.style.marginTop = `${-over}px`;
  }, [openKey, variant]);

  const items = menu.filter((item) => isAllowed(item, permissions));
  const childLink = (item) => {
    const active = isActive(item, location);
    const Icon = item.icon;
    return (
      <Link key={item.to} to={item.to} onClick={onNavigate} aria-current={active ? "page" : undefined} className={link(active)}>
        <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
        <span className="truncate">{item.label}</span>
      </Link>
    );
  };

  return (
    <div ref={wrapRef} className={cn("flex min-h-0 flex-1 flex-col p-3", variant === "inline" ? "overflow-y-auto" : "overflow-visible")}>
      <nav aria-label="Dashboard" className="flex flex-col gap-0.5">
        {items.map((item) => {
          const Icon = item.icon;
          if (item.children) {
            const kids = item.children.filter((c) => isAllowed(c, permissions));
            const active = kids.some((c) => isActive(c, location));
            const open = openKey === item.label;
            return (
              <div key={item.label} className="relative">
                <button type="button" aria-expanded={open} aria-haspopup="true" title={collapsed ? item.label : undefined}
                  onClick={() => setOpenKey(open ? null : item.label)} className={link(active)}>
                  <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                  {!collapsed && (
                    <>
                      <span className="flex-1 truncate text-left">{item.label}</span>
                      <ChevronDown className={cn("h-4 w-4 shrink-0 transition-transform", open && "rotate-180")} aria-hidden="true" />
                    </>
                  )}
                </button>
                {open && variant === "flyout" && (
                  <div ref={panelRef} className="absolute left-full top-0 z-dropdown ml-2 w-64 rounded-card border border-line bg-card p-2 shadow-e3">
                    <p className="px-3 pb-1 pt-1.5 text-2xs font-bold uppercase tracking-wider text-ink-muted">{item.label}</p>
                    <div className="space-y-0.5">{kids.map(childLink)}</div>
                  </div>
                )}
                {open && variant === "inline" && (
                  <div className="ml-4 mt-0.5 space-y-0.5 border-l border-line pl-2">{kids.map(childLink)}</div>
                )}
              </div>
            );
          }
          const active = isActive(item, location);
          return (
            <Link key={item.to} to={item.to} onClick={onNavigate} aria-current={active ? "page" : undefined} className={link(active)} title={collapsed ? item.label : undefined}>
              <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>
      {!collapsed && (
        <div className="mt-auto hidden pt-4 [@media(min-height:700px)]:block">
          <div className="rounded-card border border-line bg-elevated p-3 text-xs text-ink-muted">
            <p className="flex items-center gap-1.5 font-bold text-ink"><ShieldCheck className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />{isSuperAdmin ? "Super Admin workspace" : "Your workspace"}</p>
            <p className="mt-1 text-ink-muted">You only see the tools your role allows.</p>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Shared dashboard frame: sidebar (collapsible, remembered, drawer on phones),
 * small top bar (search, notifications, profile, logout) and the content area.
 * Used by staff (/admin) and customers (/account). No landing page navbar or footer here.
 * Only the content area in the middle scrolls. The sidebar and the top bar stay still.
 */
export default function Shell({ menu, kind = "staff", badge = "Staff", children }) {
  const { user, can, isSuperAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(() => { try { return localStorage.getItem("baraka.sidebar.collapsed") === "1"; } catch { return false; } });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [globalQ, setGlobalQ] = useState("");
  const notes = useApi("/account/notifications", null, { enabled: !!user, staleTime: 30_000 });
  const unread = (notes.data ?? []).filter((n) => !n.read).length;

  useEffect(() => { setMobileOpen(false); }, [location.pathname, location.search]);
  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKey = (e) => { if (e.key === "Escape") setMobileOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  const toggleCollapsed = () => setCollapsed((v) => {
    const next = !v;
    try { localStorage.setItem("baraka.sidebar.collapsed", next ? "1" : "0"); } catch { /* ignore */ }
    return next;
  });

  const canSearch = kind === "staff" && (can("PRODUCT_READ") || can("ORDER_MANAGE"));
  const globalSearch = (e) => {
    e.preventDefault();
    const term = globalQ.trim();
    if (!term) return;
    if (can("PRODUCT_READ")) navigate(`/admin/manage/products?q=${encodeURIComponent(term)}`);
    else if (can("ORDER_MANAGE")) navigate(`/admin/orders?q=${encodeURIComponent(term)}`);
    else navigate("/admin");
    setGlobalQ("");
  };

  const roleLabel = kind === "customer" ? "Customer" : isSuperAdmin ? "Super Admin" : badge;
  const brandLine = kind === "customer" ? "ACCOUNT" : "ADMIN";

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-surface" style={{ height: "100dvh" }} data-dashboard={kind}>
      {isSuperAdmin && kind === "staff" && <div className="h-1 w-full shrink-0 bg-ink" aria-hidden="true" />}
      <div className="flex min-h-0 w-full flex-1 overflow-hidden">
        {/* Desktop sidebar: fixed, never scrolls with the content */}
        <aside className={cn("z-30 hidden h-full shrink-0 border-r border-line bg-card text-ink transition-[width] duration-200 lg:block", collapsed ? "w-[4.5rem]" : "w-64")}>
          <div className="flex h-full flex-col">
            <div className={cn("flex items-center justify-between gap-2 border-b border-line px-3 py-3", collapsed && "justify-center px-2")}>
              {collapsed ? <Logo compact /> : (
                <div className="flex min-w-0 items-center gap-2">
                  <Logo compact />
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-extrabold tracking-tight text-ink">BARAKA <span className="text-ink-muted">{brandLine}</span></span>
                    <span className={cn("mt-0.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase leading-none", isSuperAdmin && kind === "staff" ? "bg-ink text-surface" : "bg-elevated text-ink-muted")}>{roleLabel}</span>
                  </span>
                </div>
              )}
              <button type="button" className="btn-icon h-11 w-11 shrink-0 text-ink-muted" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} aria-pressed={collapsed} onClick={toggleCollapsed}>
                {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
              </button>
            </div>
            <SidebarContent menu={menu} collapsed={collapsed} />
          </div>
        </aside>

        {/* Mobile drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-drawer lg:hidden" role="dialog" aria-modal="true" aria-label="Dashboard navigation">
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
            <nav className="absolute left-0 top-0 flex h-full w-[min(18rem,85vw)] flex-col border-r border-line bg-card text-ink shadow-e3">
              <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
                <span className="flex min-w-0 items-center gap-2"><Logo compact /><span className="truncate text-xs font-extrabold">BARAKA <span className="text-ink-muted">{brandLine}</span></span></span>
                <button type="button" className="btn-icon h-11 w-11 text-ink" aria-label="Close navigation" onClick={() => setMobileOpen(false)}><X className="h-5 w-5" /></button>
              </div>
              <SidebarContent menu={menu} collapsed={false} onNavigate={() => setMobileOpen(false)} variant="inline" />
            </nav>
          </div>
        )}

        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <header className="z-header shrink-0 border-b border-line bg-card/90 backdrop-blur">
            <div className="flex items-center gap-2 px-3 py-2 sm:px-5">
              <button type="button" className="btn-icon h-11 w-11 lg:hidden" aria-label="Open dashboard navigation" onClick={() => setMobileOpen(true)}><Menu className="h-5 w-5" /></button>
              {canSearch && (
                <form onSubmit={globalSearch} role="search" className="relative hidden max-w-sm flex-1 sm:block">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
                  <input value={globalQ} onChange={(e) => setGlobalQ(e.target.value)} aria-label="Search" placeholder={can("PRODUCT_READ") ? "Search products…" : "Search orders…"} className="input h-10 pl-9" />
                </form>
              )}
              <div className="ml-auto flex items-center gap-1">
                {kind === "staff" && (
                  <Dropdown trigger={({ toggle, open, id }) => (
                    <button type="button" id={id} aria-expanded={open} aria-label="Quick actions" onClick={toggle} className="btn-outline btn-sm hidden sm:inline-flex"><PlusCircle className="h-4 w-4" />Quick action</button>
                  )} panelClass="w-56">
                    {can("PRODUCT_CREATE") && <Link to="/admin/manage/products?new=1" className="flex items-center gap-2 rounded-control px-3 py-2 text-sm hover:bg-elevated"><Package className="h-4 w-4 text-ink-muted" />Add product</Link>}
                    {can("CONTENT_MANAGE") && <Link to="/admin/manage/digital-services?new=1" className="flex items-center gap-2 rounded-control px-3 py-2 text-sm hover:bg-elevated"><Store className="h-4 w-4 text-ink-muted" />Add service</Link>}
                    {can("BOOKING_HANDLE") && <Link to="/admin/manage/bookings?new=1" className="flex items-center gap-2 rounded-control px-3 py-2 text-sm hover:bg-elevated"><ClipboardList className="h-4 w-4 text-ink-muted" />Add booking</Link>}
                    {can("ORDER_MANAGE") && can("PAYMENT_RECORD") && <Link to="/admin/pos" className="flex items-center gap-2 rounded-control px-3 py-2 text-sm hover:bg-elevated"><Store className="h-4 w-4 text-ink-muted" />New counter sale</Link>}
                    {can("STOCK_IN") && <Link to="/admin/inventory" className="flex items-center gap-2 rounded-control px-3 py-2 text-sm hover:bg-elevated"><Warehouse className="h-4 w-4 text-ink-muted" />Receive stock</Link>}
                    {can("REPORT_EXPORT") && <Link to="/admin/reports" className="flex items-center gap-2 rounded-control px-3 py-2 text-sm hover:bg-elevated"><BarChart3 className="h-4 w-4 text-ink-muted" />Export reports</Link>}
                  </Dropdown>
                )}
                <Link to="/account?tab=notifications" className="btn-icon relative h-11 w-11" aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}>
                  <Bell className="h-[18px] w-[18px]" />
                  {unread > 0 && <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-brand px-1 text-[10px] font-extrabold text-on-brand">{unread}</span>}
                </Link>
                <Link to="/" className="btn-ghost btn-sm hidden md:inline-flex">View store</Link>
                <Dropdown trigger={({ toggle, open, id }) => (
                  <button type="button" id={id} aria-expanded={open} onClick={toggle} className="flex min-h-11 items-center gap-2 rounded-control p-1 pr-2 hover:bg-elevated" aria-label="Account menu">
                    <Avatar name={user?.fullName} size="sm" />
                    <span className="hidden text-left lg:block"><span className="block max-w-28 truncate text-xs font-bold leading-tight">{user?.fullName}</span><span className={cn("block text-2xs font-bold", isSuperAdmin ? "text-brand" : "text-ink-muted")}>{roleLabel}</span></span>
                    <ChevronDown className="hidden h-3.5 w-3.5 text-ink-muted sm:block" aria-hidden="true" />
                  </button>
                )} panelClass="w-60">
                  <p className="border-b border-line px-3 py-2 text-xs text-ink-muted">Signed in as <b className="text-ink">{roleLabel}</b></p>
                  <Link to="/account" className="flex items-center gap-2 rounded-control px-3 py-2 text-sm hover:bg-elevated"><Users className="h-4 w-4 text-ink-muted" />My account</Link>
                  <Link to="/" className="flex items-center gap-2 rounded-control px-3 py-2 text-sm hover:bg-elevated"><ShoppingBag className="h-4 w-4 text-ink-muted" />Go to shop</Link>
                  <button type="button" onClick={() => logout().then(() => navigate("/"))} className="flex w-full items-center gap-2 rounded-control px-3 py-2 text-left text-sm text-danger hover:bg-danger/10"><LogOut className="h-4 w-4" />Sign out</button>
                </Dropdown>
              </div>
            </div>
          </header>

          <main className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 lg:p-8" id="main" tabIndex={-1}>
            <div className="mx-auto w-full max-w-[1440px]">{children}</div>
          </main>
        </div>
      </div>
    </div>
  );
}
