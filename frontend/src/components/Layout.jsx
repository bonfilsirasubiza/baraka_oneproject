import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { ArrowUp, Bell, ChevronDown, ChevronRight, Globe, Heart, Home as HomeIcon, LayoutDashboard, LogOut, Megaphone, Menu, Moon, Package, Settings, ShoppingBag, ShoppingCart, Sparkles, Sun, User, UserCog, BatteryCharging, Flashlight, Headphones, Lightbulb, PlugZap, Radio, SlidersHorizontal, Smartphone, Usb, Mic, Battery, Shield, Briefcase, CaseUpper, Bluetooth, MemoryStick, FileText, Receipt, Building2, ShieldCheck, Cog, Landmark, Wallet, Zap } from "lucide-react";
import { useAuth } from "../lib/auth";
import { useCart } from "../lib/cart";
import { useApi } from "../lib/api";
import { useTheme } from "../lib/theme";
import { analytics } from "../lib/analytics";
import { cn } from "../lib/cn";
import SmartImage from "./SmartImage";
import { categoryImageFor } from "../data/images";
import { CATEGORY_BY_SLUG, subLabel } from "../data/categories";
import { SERVICES } from "../data/services";
import { visibleCategories } from "../lib/catalog";
import { catalogApi } from "../services";
import { when, words } from "../lib/format";
import { Avatar, Drawer, Dropdown, Empty } from "./ui";
import SearchBox from "./SearchBox";
import CartDrawer from "./CartDrawer";
import CompareTray from "./CompareTray";
import ScrollProgress from "./ScrollProgress";
import RippleLayer from "./Ripple";

/** Baraka logo: the B mark (icon.svg), with the name when there is room. On small phones only the B mark shows. */
export const Logo = ({ light = false, compact = false }) => (
  <Link to="/" className="group flex shrink-0 items-center gap-2 font-display font-extrabold tracking-tight xs:gap-2.5" aria-label="BARAKA RWANDA home">
    <img src="/icon.svg" alt="" width="36" height="36" className="h-9 w-9 rounded-xl ring-1 ring-line transition duration-300 group-hover:-rotate-6 group-hover:scale-105 motion-reduce:transition-none" />
    {!compact && (
      <span className={cn("text-[13px] leading-none tracking-wide xs:text-[15px] sm:text-base", light ? "text-on-brand" : "text-ink")}>
        BARAKA <span className="text-brand">RWANDA</span>
      </span>
    )}
  </Link>
);

const ICON_BY_SLUG = {
  smartphones: Smartphone, "small-phones": Smartphone, earphones: Headphones, chargers: Zap,
  batteries: Battery, bluetooth: Bluetooth, microphones: Mic, usb: Usb, "memory-cards": MemoryStick,
  "screen-protectors": Shield, "phone-covers": CaseUpper, "phone-pouches": Briefcase,
  radios: Radio, torches: Flashlight, telecommands: SlidersHorizontal, "multi-sockets": PlugZap,
};
const iconForCategory = (c) => ICON_BY_SLUG[c?.slug] || PlugZap;

const SERVICE_ICON = {
  irembo: FileText, rra: Receipt, rdb: Building2, rssb: ShieldCheck, rura: Cog,
  bank: Landmark, momo: Wallet, utility: Zap,
};

/** Cycles English → Kinyarwanda → French. Choice is saved in localStorage. */
export function LanguageSwitcher({ dark = false }) {
  const { i18n } = useTranslation();
  const order = ["en", "rw", "fr"];
  const current = order.includes(i18n.language) ? i18n.language : "en";
  const next = order[(order.indexOf(current) + 1) % order.length];
  const names = { en: "English", rw: "Kinyarwanda", fr: "Français" };
  return (
    <button type="button" className={cn("btn-icon gap-1 text-xs font-bold", dark && "w-auto px-2 hover:bg-elevated")}
      onClick={() => i18n.changeLanguage(next)} aria-label={`Change language. Current: ${names[current]}. Next: ${names[next]}`} title={`Language: ${names[current]}`}>
      <Globe className="h-4 w-4" aria-hidden="true" /><span aria-hidden="true">{current.toUpperCase()}</span>
    </button>
  );
}

export function ThemeToggle({ className }) {
  const { resolved, toggle } = useTheme();
  return (
    <button type="button" onClick={toggle} className={cn("btn-icon", className)}
      aria-label={resolved === "dark" ? "Switch to light mode" : "Switch to dark mode"} title={resolved === "dark" ? "Light mode" : "Dark mode"}>
      {resolved === "dark" ? <Sun className="h-[18px] w-[18px]" aria-hidden="true" /> : <Moon className="h-[18px] w-[18px]" aria-hidden="true" />}
    </button>
  );
}

function NavItem({ to, children, end }) {
  return (
    <NavLink to={to} end={end} className={({ isActive }) => cn("group relative flex items-center gap-1.5 whitespace-nowrap px-1.5 py-2.5 font-display text-sm font-semibold text-ink-muted transition hover:text-ink xl:px-2.5 2xl:px-3", isActive && "text-ink")}>
      {({ isActive }) => (<>{children}<span aria-hidden="true" className={cn("absolute inset-x-4 -bottom-[3px] h-[2px] rounded-full bg-brand transition-transform duration-300", isActive ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100")} /> </>)}
    </NavLink>
  );
}

function NotificationsMenu() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const q = useApi("/account/notifications", null, { enabled: !!user, staleTime: 30_000 });
  const list = q.data ?? [];
  const unread = list.filter((n) => !n.read).length;
  return (
    <Dropdown trigger={({ toggle, open, id }) => (
      <button type="button" id={id} aria-expanded={open} aria-label={unread ? t("chrome.notifAriaUnread", { n: unread }) : t("chrome.notifAria")} onClick={toggle} className="relative rounded-control p-2 text-ink-muted transition hover:bg-elevated hover:text-ink">
        <Bell className="h-[18px] w-[18px]" aria-hidden="true" />
        {unread > 0 && <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-brand px-1 text-[10px] font-extrabold text-on-brand">{unread}</span>}
      </button>
    )} panelClass="w-80 p-0">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <p className="text-sm font-bold">{t("chrome.notifications")}</p>
        <Link to="/account?tab=notifications" className="text-xs font-semibold text-brand">{t("chrome.viewAll")}</Link>
      </div>
      <div className="max-h-80 overflow-y-auto">
        {q.isLoading && <p className="p-4 text-sm text-ink-muted">{t("chrome.loading")}</p>}
        {q.isError && <p role="alert" className="p-4 text-sm text-danger">{t("chrome.notifError")}</p>}
        {q.isSuccess && list.length === 0 && <div className="p-2"><Empty message={t("chrome.notifEmpty")} icon={Bell} /></div>}
        {(list ?? []).slice(0, 6).map((n) => (
          <div key={n.id} className={cn("border-b border-line/60 px-4 py-2.5 text-sm last:border-0", !n.read && "bg-brand/5")}>
            <p className="font-semibold">{n.title}</p>
            <p className="text-xs text-ink-muted">{n.body}</p>
            <p className="mt-0.5 text-2xs text-ink-muted">{when(n.createdAt)}</p>
          </div>
        ))}
      </div>
    </Dropdown>
  );
}

function AccountMenu() {
  const { t } = useTranslation();
  const { user, isStaff, logout } = useAuth();
  const navigate = useNavigate();
  if (!user) {
    return (
      <div className="hidden items-center gap-1 sm:flex">
        <Link to="/login" className="btn-outline btn-sm">{t("nav.signIn")}</Link>
      </div>
    );
  }
  return (
    <Dropdown trigger={({ toggle, open, id }) => (
      <button type="button" id={id} aria-expanded={open} aria-label={t("chrome.accountMenu")} onClick={toggle} className="flex items-center gap-2 rounded-control p-1 pr-2 text-ink transition hover:bg-elevated">
        <Avatar name={user.fullName} size="sm" className="bg-brand/10 text-brand" />
        <span className="hidden max-w-28 truncate text-xs font-semibold xl:block">{user.fullName?.split(" ")[0]}</span>
        <ChevronDown className="hidden h-3.5 w-3.5 text-ink-muted sm:block" aria-hidden="true" />
      </button>
    )} panelClass="w-60">
      <div className="border-b border-line px-3 py-2">
        <p className="truncate text-sm font-bold">{user.fullName}</p>
        <p className="truncate text-xs text-ink-muted">{user.email}</p>
      </div>
      <Link to="/account" className="flex items-center gap-2 rounded-control px-3 py-2 text-sm hover:bg-elevated"><User className="h-4 w-4 text-ink-muted" aria-hidden="true" />{t("nav.account")}</Link>
      <Link to="/account?tab=orders" className="flex items-center gap-2 rounded-control px-3 py-2 text-sm hover:bg-elevated"><Package className="h-4 w-4 text-ink-muted" aria-hidden="true" />{t("chrome.myOrders")}</Link>
      <Link to="/wishlist" className="flex items-center gap-2 rounded-control px-3 py-2 text-sm hover:bg-elevated"><Heart className="h-4 w-4 text-ink-muted" aria-hidden="true" />{t("nav.wishlist")}</Link>
      {isStaff && <Link to="/admin" className="flex items-center gap-2 rounded-control px-3 py-2 text-sm hover:bg-elevated"><LayoutDashboard className="h-4 w-4 text-ink-muted" aria-hidden="true" />{t("chrome.staffDashboard")}</Link>}
      <button type="button" onClick={() => logout().then(() => navigate("/"))} className="flex w-full items-center gap-2 rounded-control px-3 py-2 text-left text-sm text-danger hover:bg-danger/10"><LogOut className="h-4 w-4" aria-hidden="true" />{t("nav.signOut")}</button>
    </Dropdown>
  );
}

/** Shared open/close logic for desktop hover + keyboard focus menus. */
function useHoverMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const location = useLocation();
  useEffect(() => { setOpen(false); }, [location.pathname, location.search]);
  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === "Escape") { setOpen(false); ref.current?.querySelector("a")?.focus(); } };
    document.addEventListener("pointerdown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onDoc); document.removeEventListener("keydown", onKey); };
  }, [open]);
  const handlers = {
    onMouseEnter: () => setOpen(true),
    onMouseLeave: () => setOpen(false),
    onFocus: () => setOpen(true),
    onBlur: (e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); },
  };
  return { open, setOpen, ref, handlers };
}

/** Desktop "Shop" menu: click opens /shop, hover or keyboard focus shows all
 * categories and their subcategories. No separate category menu exists. */
function ShopMenu() {
  const { t } = useTranslation();
  const storeQ = useApi("/public/store", null, { staleTime: 300_000 });
  const categories = visibleCategories(storeQ.data?.categories ?? []);
  const { open, ref, handlers } = useHoverMenu();
  const [activeSlug, setActiveSlug] = useState("");
  const active = categories.find((c) => c.slug === activeSlug) || categories[0] || null;
  const groups = active ? (CATEGORY_BY_SLUG[active.slug]?.groups ?? []) : [];

  return (
    <div ref={ref} className="relative" {...handlers}>
      <NavLink to="/shop" end className={({ isActive }) => cn("group relative flex items-center gap-1 whitespace-nowrap px-1.5 py-2.5 font-display text-sm font-semibold text-ink-muted transition hover:text-ink xl:px-2.5 2xl:px-3", isActive && "text-ink")}>
        {t("nav.shop")}
        <ChevronDown className={cn("h-3.5 w-3.5 transition duration-200", open && "rotate-180")} aria-hidden="true" />
      </NavLink>
      {open && categories.length > 0 && (
        <div className="absolute left-0 top-full z-dropdown pt-2 animate-pop">
          <div className="w-[min(58rem,calc(100vw-2rem))] rounded-card border border-line bg-card p-4 text-ink shadow-e3">
            <div className="grid gap-4 lg:grid-cols-[15rem_minmax(0,1fr)]">
              <div>
                <p className="mb-2 px-2 text-2xs font-bold uppercase tracking-wider text-ink-muted">{t("chrome.shopByCategory")}</p>
                <ul className="space-y-0.5">
                  <li>
                    <Link to="/shop" className="flex min-h-11 items-center gap-2 rounded-control px-2.5 text-sm font-semibold text-brand hover:bg-elevated">
                      <ShoppingBag className="h-4 w-4" aria-hidden="true" />All products
                      <ChevronRight className="ml-auto h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </li>
                  {categories.map((c) => {
                    const Icon = iconForCategory(c);
                    const isActive = active?.slug === c.slug;
                    return (
                      <li key={c.id} onMouseEnter={() => setActiveSlug(c.slug)} onFocus={() => setActiveSlug(c.slug)}>
                        <Link to={`/shop?category=${c.slug}`}
                          className={cn("flex min-h-11 items-center gap-2 rounded-control px-2.5 text-sm font-medium transition hover:bg-elevated", isActive ? "bg-elevated font-semibold text-ink" : "text-ink-muted")}>
                          <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                          <span className="truncate">{c.name}</span>
                          <ChevronRight className="ml-auto h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
              <div className="rounded-control border border-line bg-elevated/60 p-4">
                {active ? (
                  <>
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <p className="font-display text-sm font-bold">{active.name}</p>
                      <Link to={`/shop?category=${active.slug}`} className="text-xs font-bold text-brand hover:underline">{t("chrome.viewProducts")}</Link>
                    </div>
                    {groups.length === 0 ? (
                      <p className="text-xs text-ink-muted">All {active.name.toLowerCase()} products.</p>
                    ) : (
                      <div className="grid gap-3 sm:grid-cols-2">
                        {groups.map((g) => (
                          <div key={g.label}>
                            <p className="mb-1 text-2xs font-bold uppercase tracking-wider text-ink-muted">{g.label}</p>
                            <div className="flex flex-wrap gap-1.5">
                              {g.options.map((opt) => (
                                <Link key={opt} to={`/shop?category=${active.slug}&sub=${encodeURIComponent(opt)}`}
                                  className="inline-flex min-h-9 items-center rounded-full border border-line bg-card px-3 text-xs font-semibold text-ink-muted transition duration-200 hover:border-brand hover:text-brand active:scale-95">
                                  {subLabel(opt)}
                                </Link>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** Desktop "Services" menu: click opens /services, hover or focus lists every
 * digital service, each linking to its own service page. */
function ServicesMenu() {
  const { t } = useTranslation();
  const { open, ref, handlers } = useHoverMenu();
  return (
    <div ref={ref} className="relative" {...handlers}>
      <NavLink to="/services" className={({ isActive }) => cn("group relative flex items-center gap-1 whitespace-nowrap px-1.5 py-2.5 font-display text-sm font-semibold text-ink-muted transition hover:text-ink xl:px-2.5 2xl:px-3", isActive && "text-ink")}>
        {t("nav.services")}
        <ChevronDown className={cn("h-3.5 w-3.5 transition duration-200", open && "rotate-180")} aria-hidden="true" />
      </NavLink>
      {open && (
        <div className="absolute left-0 top-full z-dropdown pt-2 animate-pop">
          <div className="w-[min(36rem,calc(100vw-2rem))] rounded-card border border-line bg-card p-3 text-ink shadow-e3">
            <ul className="grid gap-0.5 sm:grid-cols-2">
              {SERVICES.map((s) => {
                const Icon = SERVICE_ICON[s.key] || FileText;
                return (
                  <li key={s.slug}>
                    <Link to={`/services?service=${s.slug}`} className="flex min-h-11 items-center gap-3 rounded-control px-3 py-2 text-sm font-semibold text-ink transition duration-200 hover:bg-elevated">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand/10 text-brand"><Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" /></span>
                      <span className="min-w-0"><span className="block truncate">{s.name}</span><span className="block truncate text-2xs font-normal text-ink-muted">{t(`home.svc.${s.key}`)}</span></span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <Link to="/services" className="mt-1 flex min-h-11 items-center justify-between rounded-control bg-elevated px-3 text-sm font-bold text-brand hover:underline">
              {t("chrome.digitalServices")} <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

/** Mobile Shop row: tapping "Shop" opens the shop page. The arrow opens the
 * category and subcategory list. */
function MobileShop({ onNavigate }) {
  const { t } = useTranslation();
  const storeQ = useApi("/public/store", null, { staleTime: 300_000 });
  const categories = visibleCategories(storeQ.data?.categories ?? []);
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState("");
  return (
    <div>
      <div className="flex items-center gap-1">
        <NavLink to="/shop" end onClick={onNavigate} className={({ isActive }) => cn("flex min-h-11 flex-1 items-center gap-3 rounded-control px-3 py-2.5 text-sm font-semibold", isActive ? "bg-brand/10 text-brand" : "text-ink hover:bg-elevated")}>
          <ShoppingBag className="h-4 w-4" aria-hidden="true" />{t("nav.shop")}
        </NavLink>
        <button type="button" aria-expanded={open} aria-label={t("nav.categories")} onClick={() => setOpen((v) => !v)}
          className="btn-icon h-11 w-11 border border-line">
          <ChevronDown className={cn("h-4 w-4 transition duration-200", open && "rotate-180")} aria-hidden="true" />
        </button>
      </div>
      {open && (
        <div className="ml-2 mt-1 space-y-0.5 border-l border-line pl-2">
          <Link to="/shop" onClick={onNavigate} className="flex min-h-11 items-center rounded-control px-3 text-sm font-semibold text-brand hover:bg-elevated">All products</Link>
          {categories.map((c) => {
            const groups = CATEGORY_BY_SLUG[c.slug]?.groups ?? [];
            const isOpen = expanded === c.slug;
            const Icon = iconForCategory(c);
            return (
              <div key={c.id}>
                <div className="flex items-center gap-1">
                  <Link to={`/shop?category=${c.slug}`} onClick={onNavigate} className="flex min-h-11 flex-1 items-center gap-2 rounded-control px-3 text-sm font-medium text-ink-muted hover:bg-elevated hover:text-ink">
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />{c.name}
                  </Link>
                  {groups.length > 0 && (
                    <button type="button" aria-expanded={isOpen} aria-label={`${c.name} subcategories`} onClick={() => setExpanded(isOpen ? "" : c.slug)} className="btn-icon h-11 w-11">
                      <ChevronDown className={cn("h-4 w-4 transition duration-200", isOpen && "rotate-180")} aria-hidden="true" />
                    </button>
                  )}
                </div>
                {isOpen && (
                  <div className="ml-3 border-l border-line pl-2">
                    {groups.map((g) => (
                      <div key={g.label}>
                        <p className="px-3 py-1 text-2xs font-bold uppercase tracking-wider text-ink-muted">{g.label}</p>
                        {g.options.map((opt) => (
                          <Link key={opt} to={`/shop?category=${c.slug}&sub=${encodeURIComponent(opt)}`} onClick={onNavigate}
                            className="flex min-h-11 items-center rounded-control px-3 text-sm text-ink-muted hover:bg-elevated hover:text-brand">{subLabel(opt)}</Link>
                        ))}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** Mobile Services row: tap opens /services; arrow lists every digital service. */
function MobileServices({ onNavigate }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <div>
      <div className="flex items-center gap-1">
        <NavLink to="/services" end onClick={onNavigate} className={({ isActive }) => cn("flex min-h-11 flex-1 items-center gap-3 rounded-control px-3 py-2.5 text-sm font-semibold", isActive ? "bg-brand/10 text-brand" : "text-ink hover:bg-elevated")}>
          <Sparkles className="h-4 w-4" aria-hidden="true" />{t("nav.services")}
        </NavLink>
        <button type="button" aria-expanded={open} aria-label={t("chrome.digitalServices")} onClick={() => setOpen((v) => !v)} className="btn-icon h-11 w-11 border border-line">
          <ChevronDown className={cn("h-4 w-4 transition duration-200", open && "rotate-180")} aria-hidden="true" />
        </button>
      </div>
      {open && (
        <ul className="ml-2 mt-1 space-y-0.5 border-l border-line pl-2">
          {SERVICES.map((s) => {
            const Icon = SERVICE_ICON[s.key] || FileText;
            return (
              <li key={s.slug}>
                <Link to={`/services?service=${s.slug}`} onClick={onNavigate} className="flex min-h-11 items-center gap-2 rounded-control px-3 text-sm text-ink-muted hover:bg-elevated hover:text-brand">
                  <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />{s.name}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

const QUICK = [["chrome.quickFeatured", "featured"], ["chrome.quickAffordable", "price_asc"], ["chrome.quickTopRated", "rating"], ["chrome.quickNew", "new"]];

function CartButton({ count, onClick }) {
  const { t } = useTranslation();
  const [bounce, setBounce] = useState(false);
  const previous = useRef(count);
  useEffect(() => {
    if (count > previous.current) {
      setBounce(true);
      const timer = setTimeout(() => setBounce(false), 520);
      previous.current = count;
      return () => clearTimeout(timer);
    }
    previous.current = count;
    return undefined;
  }, [count]);
  return (
    <button type="button" data-cart-target="true" onClick={onClick} className="relative flex items-center gap-2 rounded-control px-2 py-1.5 transition hover:bg-elevated" aria-label={count === 1 ? t("chrome.cartOne", { count }) : t("chrome.cartMany", { count })}>
      <span className={cn("relative inline-flex", bounce && "cart-bounce")}>
        <ShoppingCart className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
        {count > 0 && <span data-cart-badge className="absolute -right-2 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-brand px-1 text-[10px] font-extrabold text-on-brand shadow" aria-live="polite">{count}</span>}
      </span>
    </button>
  );
}

function Header() {
  const { t } = useTranslation();
  const { user, isStaff, logout } = useAuth();
  const { count } = useCart();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => { setMobileOpen(false); }, [location.pathname, location.search]);

  const mobileLink = ({ isActive }) => cn("flex min-h-11 items-center gap-3 rounded-control px-3 py-2.5 text-sm font-semibold", isActive ? "bg-brand/10 text-brand" : "text-ink hover:bg-elevated");

  return (
    <header className={cn("glass-dark safe-top isolate sticky top-0 z-header border-b border-line text-ink transition-shadow duration-300", scrolled ? "shadow-e2" : "")}>
      {/* One single navbar row on desktop: logo, menu links, cart and account. */}
      <div className={cn("page-wrap relative flex items-center gap-2 transition-all duration-200 sm:gap-3", scrolled ? "py-2" : "py-3")}>
        <button type="button" className="btn-icon text-ink lg:hidden" aria-label={t("nav.menu")} onClick={() => setMobileOpen(true)}><Menu className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" /></button>
        <Logo />
        <nav aria-label={t("chrome.mainNav")} className="mx-auto hidden shrink-0 items-center gap-0.5 lg:flex">
          <ShopMenu />
          <ServicesMenu />
          <NavItem to="/promotions">{t("nav.promotions")}</NavItem>
          <NavItem to="/support">{t("nav.support")}</NavItem>
        </nav>
        <div className="hidden md:block mx-2"><SearchBox /></div>
        <div className="ml-auto flex items-center gap-0.5 sm:gap-1">
          <div className="hidden 2xl:block"><LanguageSwitcher /></div>
          <div className="hidden xs:block"><ThemeToggle /></div>
          <NavLink to="/wishlist" className={({ isActive }) => cn("hidden items-center gap-1.5 rounded-control px-1.5 py-2 text-sm font-semibold transition hover:bg-elevated xl:inline-flex 2xl:hidden", isActive ? "text-brand" : "text-ink-muted hover:text-ink")} aria-label={t("nav.wishlist")} title={t("nav.wishlist")}>
            <Heart className="h-4 w-4" aria-hidden="true" /></NavLink>
          <NavLink to="/account" className={({ isActive }) => cn("hidden items-center gap-1.5 rounded-control px-1.5 py-2 text-sm font-semibold transition hover:bg-elevated xl:inline-flex 2xl:hidden", isActive ? "text-brand" : "text-ink-muted hover:text-ink")} aria-label={t("nav.account")} title={t("nav.account")}>
            <User className="h-4 w-4" aria-hidden="true" /></NavLink>
          {user && <div className="hidden sm:block"><NotificationsMenu /></div>}
          {isStaff && <Link to="/admin" className="ml-1 hidden items-center gap-1.5 rounded-control bg-brand/10 px-3 py-1.5 text-xs font-bold text-brand transition hover:bg-brand/20 xl:flex" aria-label="Staff area"><LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" /><span className="hidden xl:inline">Staff area</span></Link>}
          {user ? (
            <button type="button" onClick={() => logout().then(() => navigate("/"))} className="ml-1 hidden rounded-control px-2 py-2 text-xs font-semibold text-ink-muted hover:text-ink sm:inline-flex lg:hidden xl:inline-flex" aria-label={t("nav.signOut")}><LogOut className="h-4 w-4" aria-hidden="true" /></button>
          ) : null}
          <CartButton count={count} onClick={() => navigate("/cart")} />
          <AccountMenu />
        </div>
      </div>

      <Drawer open={mobileOpen} onClose={() => setMobileOpen(false)} title={t("nav.menu")} side="left">
        <div className="mb-3"><SearchBox onDone={() => setMobileOpen(false)} /></div>
        <div className="space-y-1">
          <NavLink to="/" end className={mobileLink}><HomeIcon className="h-4 w-4" aria-hidden="true" />{t("nav.home")}</NavLink>
          <MobileShop onNavigate={() => setMobileOpen(false)} />
          <MobileServices onNavigate={() => setMobileOpen(false)} />
          <NavLink to="/promotions" className={mobileLink}><Megaphone className="h-4 w-4" aria-hidden="true" />{t("nav.promotions")}</NavLink>
          <NavLink to="/support" className={mobileLink}><Settings className="h-4 w-4" aria-hidden="true" />{t("nav.support")}</NavLink>
          <div className="my-2 border-t border-line" />
          <NavLink to="/wishlist" className={mobileLink}><Heart className="h-4 w-4" aria-hidden="true" />{t("nav.wishlist")}</NavLink>
          <NavLink to="/account" className={mobileLink}><User className="h-4 w-4" aria-hidden="true" />{t("nav.account")}</NavLink>
          {user && <NavLink to="/account?tab=notifications" className={mobileLink}><Bell className="h-4 w-4" aria-hidden="true" />{t("nav.notifications")}</NavLink>}
          {isStaff && <NavLink to="/admin" className={mobileLink}><LayoutDashboard className="h-4 w-4" aria-hidden="true" />{t("nav.staff")}</NavLink>}
          {!user && <NavLink to="/login" className={mobileLink}><UserCog className="h-4 w-4" aria-hidden="true" />{t("nav.signIn")}</NavLink>}
          <div className="my-2 border-t border-line" />
          <Link to="/faq" className={mobileLink}>{t("footer.faq")}</Link>
          <Link to="/returns" className={mobileLink}>{t("footer.returns")}</Link>
          <Link to="/contact" className={mobileLink}>{t("footer.contact")}</Link>
        </div>
        <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
          {QUICK.map(([label, sort]) => <Link key={sort} to={`/shop?sort=${sort}`} className="chip" onClick={() => setMobileOpen(false)}>{t(label)}</Link>)}
        </div>
        <div className="mt-4 flex items-center justify-between gap-2 rounded-control bg-elevated p-2">
          <span className="pl-1 text-xs font-semibold text-ink-muted">{t("chrome.languageAndTheme")}</span>
          <span className="flex items-center gap-1"><LanguageSwitcher /><ThemeToggle /></span>
        </div>
      </Drawer>
    </header>
  );
}

function MainFooter() {
  const { t } = useTranslation();
  const store = useApi("/public/store", null, { staleTime: 300_000 }).data;
  const setting = (k) => store?.settings?.find((s) => s.key === k)?.value;
  const phone = setting("business_phone") || "";
  const wa = setting("whatsapp_number") || phone;
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState("");
  const subscribe = async (e) => {
    e.preventDefault();
    if (!email || !consent) { setStatus(t("chrome.footerNeedEmail")); return; }
    try {
      await catalogApi.newsletter({ email, consent });
      setStatus(t("chrome.footerSubscribed")); setEmail("");
    } catch { setStatus(t("chrome.footerFailed")); }
  };
  return (
    <footer className="mt-16 border-t border-line bg-card text-ink-muted">
      <div className="page-wrap grid gap-8 py-12 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1.2fr]">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-sm leading-relaxed">{t("footer.tagline")}</p>
          <address className="mt-3 space-y-1 text-sm not-italic">
            {setting("business_address") && <p>{setting("business_address")}</p>}
            {phone && <p><a className="hover:text-ink" href={`tel:${phone.replace(/\s/g, "")}`}>{phone}</a></p>}
          </address>
          {(phone || wa) && (
            <div className="mt-3 flex flex-wrap gap-2">
              {wa && <a href={`https://wa.me/${wa.replace(/[^0-9]/g, "")}`} target="_blank" rel="noreferrer" className="btn-outline btn-sm">WhatsApp</a>}
              {phone && <a href={`tel:${phone.replace(/\s/g, "")}`} className="btn-outline btn-sm">Call us</a>}
            </div>
          )}
        </div>
        <nav aria-label="Quick links">
          <h2 className="mb-3 text-2xs font-bold uppercase tracking-wider text-ink">{t("footer.quickLinks")}</h2>
          <ul className="space-y-2 text-sm">
            <li><Link className="hover:text-ink" to="/shop">{t("nav.shop")}</Link></li>
            <li><Link className="hover:text-ink" to="/services">{t("nav.services")}</Link></li>
            <li><Link className="hover:text-ink" to="/promotions">{t("nav.promotions")}</Link></li>
            <li><Link className="hover:text-ink" to="/support">{t("nav.support")}</Link></li>
            <li><Link className="hover:text-ink" to="/account">{t("nav.account")}</Link></li>
          </ul>
        </nav>
        <nav aria-label="Help and policies">
          <h2 className="mb-3 text-2xs font-bold uppercase tracking-wider text-ink">{t("footer.help")}</h2>
          <ul className="space-y-2 text-sm">
            <li><Link className="hover:text-ink" to="/faq">{t("footer.faq")}</Link></li>
            <li><Link className="hover:text-ink" to="/returns">{t("footer.returns")}</Link></li>
            <li><Link className="hover:text-ink" to="/privacy">{t("footer.privacy")}</Link></li>
            <li><Link className="hover:text-ink" to="/terms">{t("footer.terms")}</Link></li>
            <li><Link className="hover:text-ink" to="/about">{t("footer.about")}</Link></li>
            <li><Link className="hover:text-ink" to="/contact">{t("footer.contact")}</Link></li>
          </ul>
        </nav>
        <div>
          <h2 className="mb-3 text-2xs font-bold uppercase tracking-wider text-ink">{t("footer.newsletter")}</h2>
          <form onSubmit={subscribe} className="space-y-2">
            <label className="sr-only" htmlFor="newsletter-email">Email address</label>
            <input id="newsletter-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@gmail.com" className="input" />
            <label className="flex items-start gap-2 text-xs"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 accent-brand" />{t("chrome.footerConsent")}</label>
            <button type="submit" className="btn-primary btn-sm w-full">{t("footer.subscribe")}</button>
            {status && <p role="status" className="text-xs text-ink">{status}</p>}
          </form>
          <div className="mt-4">
            <p className="mb-2 text-2xs font-bold uppercase tracking-wider text-ink">{t("chrome.footerPayments")}</p>
            <div className="flex flex-wrap gap-1.5 text-2xs">
              {["MTN_MOMO", "AIRTEL_MONEY", "BANK_TRANSFER", "COD"].map((p) => <span key={p} className="rounded-control border border-line px-2 py-1">{words(p)}</span>)}
            </div>
          </div>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="page-wrap flex flex-col gap-3 py-5 text-xs md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} BARAKA RWANDA. {t("footer.rights")}</p>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            <Link to="/privacy" className="hover:text-ink">{t("footer.privacy")}</Link>
            <Link to="/terms" className="hover:text-ink">{t("footer.terms")}</Link>
            <Link to="/returns" className="hover:text-ink">{t("footer.returns")}</Link>
            <Link to="/faq" className="hover:text-ink">{t("footer.faq")}</Link>
          </div>
        </div>
        <p className="page-wrap pb-6 text-xs leading-relaxed text-ink-muted">
          {t("chrome.footerDisclaimer")}
        </p>
      </div>
    </footer>
  );
}

function BackToTop() {
  const { t } = useTranslation();
  const [show, setShow] = useState(false);
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 700);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  if (!show) return null;
  return (
    <button type="button" aria-label={t("chrome.backToTop")}
      onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}
      className="float-contact fixed bottom-24 left-5 z-dropdown flex h-11 w-11 items-center justify-center rounded-full border border-line bg-card text-ink shadow-e3 transition hover:bg-elevated active:scale-95 lg:bottom-6">
      <ArrowUp className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
    </button>
  );
}

function MobileBottomNav() {
  const { t } = useTranslation();
  const { count } = useCart();
  const { user } = useAuth();
  const item = ({ isActive }) => cn("relative flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-semibold", isActive ? "text-brand" : "text-ink-muted");
  return (
    <nav aria-label="Mobile navigation" className="fixed inset-x-0 bottom-0 z-header border-t border-line bg-card/95 backdrop-blur lg:hidden" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
      <div className="flex">
        <NavLink to="/" end className={item}><HomeIcon className="h-5 w-5" aria-hidden="true" />{t("nav.home")}</NavLink>
        <NavLink to="/shop" className={item}><ShoppingBag className="h-5 w-5" aria-hidden="true" />{t("nav.shop")}</NavLink>
        <NavLink to="/services" className={item}><Sparkles className="h-5 w-5" aria-hidden="true" />{t("nav.services")}</NavLink>
        <NavLink to="/cart" data-cart-target="true" className={item}>
          <span className="relative"><ShoppingCart className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />{count > 0 && <span className="absolute -right-2.5 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-brand px-1 text-[9px] font-bold text-on-brand">{count}</span>}</span>{t("nav.cart")}
        </NavLink>
        <NavLink to={user ? "/account" : "/login"} className={item}><User className="h-5 w-5" aria-hidden="true" />{user ? t("nav.account") : t("nav.signIn")}</NavLink>
      </div>
    </nav>
  );
}

export default function Layout() {
  const { t } = useTranslation();
  const location = useLocation();
  useEffect(() => {
    analytics.pageView(location.pathname + location.search);
  }, [location.pathname, location.search]);
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only z-toast rounded-control bg-card px-4 py-2 font-semibold text-ink focus:not-sr-only focus:fixed focus:left-4 focus:top-4">{t("chrome.skip")}</a>
      <ScrollProgress />
      <RippleLayer />
      <Header />
      <main id="main" tabIndex={-1} className="page-wrap flex-1 py-6 pb-28 outline-none lg:pb-10">
        <motion.div key={location.pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.22, ease: "easeOut" }}>
          <Outlet />
        </motion.div>
      </main>
      <MainFooter />
      <CartDrawer />
      <CompareTray />
      <MobileBottomNav />
      <BackToTop />
    </div>
  );
}
