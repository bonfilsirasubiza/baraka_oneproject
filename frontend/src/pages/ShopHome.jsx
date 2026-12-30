import { Suspense, lazy, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight, Battery, Briefcase, Building2, CaseUpper, Cog, FileText, Headphones, Landmark, MemoryStick,
  Mic, Phone, Radio, Receipt, Search, Shield, ShieldCheck, ShoppingBag, ShoppingCart, Smartphone, Sparkles, Truck, Usb, Wallet, Zap, Bluetooth, PlugZap, Flashlight, BatteryCharging, SlidersHorizontal,
} from "lucide-react";
import { useApi } from "../lib/api";
import { useCart } from "../lib/cart";
import { ProductImage } from "../components/ProductImage";
import Seo from "../components/Seo";
import ScrambleText from "../components/effects/ScrambleText";
import { CATEGORY_IMAGES } from "../data/images";
import { CATEGORIES } from "../data/categories";
import { money } from "../lib/format";
import { usePointerTilt, useReducedMotion, useWeakDevice, useRipple, TR_MOTION } from "../lib/treasuryMotion";
import "../styles/treasury.css";
import "../styles/shop-home.css";

const NAV = [
  ["/shop", "Shop"],
  ["/services", "Services"],
  ["/promotions", "Promotions"],
  ["/support", "Support"],
];

const SERVICE_LIST = [
  { title: "Irembo", icon: FileText }, { title: "RRA", icon: Receipt }, { title: "RDB", icon: Building2 },
  { title: "RSSB", icon: ShieldCheck }, { title: "RURA", icon: Cog }, { title: "Bank Agent", icon: Landmark },
  { title: "Mobile Money", icon: Wallet }, { title: "Utility bills", icon: Zap },
];

const CAT_ICON = {
  chargers: Zap, microphones: Mic, earphones: Headphones, batteries: Battery, "screen-protectors": Shield,
  "phone-pouches": Briefcase, "phone-covers": CaseUpper, "small-phones": Smartphone, bluetooth: Bluetooth,
  usb: Usb, "memory-cards": MemoryStick, radios: Radio, telecommands: SlidersHorizontal, torches: Flashlight,
  "multi-sockets": PlugZap, "power-banks": BatteryCharging, smartphones: Smartphone,
};

function RippleButton({ as: Tag = "button", className = "", onClick, children, ...rest }) {
  const { ripples, trigger } = useRipple();
  return (
    <Tag className={className} onClick={(e) => { trigger(e); onClick?.(e); }} {...rest}>
      {children}
      {ripples.map((r) => <span key={r.id} className="tr-ripple" style={{ left: r.x, top: r.y, width: r.size, height: r.size }} aria-hidden="true" />)}
    </Tag>
  );
}

function HeroTiles({ pointer }) {
  const tilt = usePointerTilt(pointer, true);
  const imgs = useMemo(() => [
    CATEGORY_IMAGES.smartphones, CATEGORY_IMAGES.chargers, CATEGORY_IMAGES.bluetooth, CATEGORY_IMAGES.earphones,
  ].filter(Boolean), []);
  return (
    <div className="sh-hero-stage" style={{ transform: `perspective(1000px) rotateX(${(-tilt.y * 4).toFixed(2)}deg) rotateY(${(tilt.x * 6).toFixed(2)}deg)` }}>
      {imgs.map((m, i) => (
        <figure key={i} className={`sh-tile sh-tile--${i}`}>
          <img src={m.image} alt={m.alt || "Phone accessory"} loading={i === 0 ? "eager" : "lazy"} decoding="async" />
        </figure>
      ))}
    </div>
  );
}

export default function ShopHome() {
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const weak = useWeakDevice();
  const { count } = useCart();
  const storeQ = useApi("/public/store");
  const productsQ = useApi("/products", { size: 8 }, { staleTime: 60_000 });
  const store = storeQ.data || {};
  const [menuOpen, setMenuOpen] = useState(false);
  const [catsOpen, setCatsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const heroRef = useRef(null);

  const categories = useMemo(() => {
    const fromStore = store.categories || [];
    if (fromStore.length) return fromStore.map((c) => ({ id: c.id, slug: c.slug, name: c.name }));
    return CATEGORIES.map((c, i) => ({ id: i + 1, slug: c.slug, name: c.name }));
  }, [store.categories]);

  const featured = useMemo(() => {
    const items = productsQ.data?.items || [];
    const f = store.featured?.length ? store.featured : [];
    const list = [...f];
    for (const p of items) { if (list.length >= 8) break; if (!list.some((x) => x.id === p.id)) list.push(p); }
    return list.slice(0, 8);
  }, [productsQ.data, store.featured]);

  const submitSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    setMenuOpen(false);
    navigate(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop");
  };

  const tokenStyle = useMemo(() => ({
    "--tr-tap": `${TR_MOTION.tap}ms`, "--tr-ui": `${TR_MOTION.ui}ms`,
    "--tr-reveal": `${TR_MOTION.reveal[0]}ms`, "--tr-chart": `${TR_MOTION.chart}ms`,
    "--tr-float": `${TR_MOTION.float}ms`, "--tr-ease": TR_MOTION.ease, "--tr-stagger": `${TR_MOTION.stagger}ms`,
  }), []);

  return (
    <div className="tr sh" style={tokenStyle}>
      <Seo title="BARAKA RWANDA | Phones, chargers and phone accessories" description="Shop chargers, microphones, Bluetooth, USB flash drives, memory cards, phone covers, screen protectors, small phones and more. Delivery across Rwanda." path="/" />

      <header className="sh-header">
        <div className="tr-wrap sh-header-row">
          <Link to="/" className="tr-logo" aria-label="BARAKA RWANDA home">
            <span className="tr-logo-mark" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none"><path d="M5 19V5h7.5a4.5 4.5 0 0 1 0 9H8" stroke="#DCF445" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /><circle cx="16.5" cy="17.5" r="2" fill="#F5F7FD" /></svg>
            </span>
            <span className="tr-logo-text">BARAKA <span>RWANDA</span></span>
          </Link>

          <nav className="sh-desktop-nav" aria-label="Main navigation">
            {NAV.slice(0, 1).map(([to, label]) => <Link key={to} to={to}>{label}</Link>)}
            <div className="sh-cats-wrap" onMouseEnter={() => setCatsOpen(true)} onMouseLeave={() => setCatsOpen(false)}>
              <button type="button" className="sh-cats-btn" aria-expanded={catsOpen} aria-haspopup="true" onClick={() => setCatsOpen((v) => !v)}>
                Categories
              </button>
              {catsOpen && (
                <div className="sh-cats-panel">
                  {categories.slice(0, 14).map((c) => {
                    const Icon = CAT_ICON[c.slug] || PackageIcon;
                    return (
                      <Link key={c.id} to={`/category/${c.slug}`} onClick={() => setCatsOpen(false)}>
                        <Icon size={16} aria-hidden="true" /><span>{c.name}</span>
                      </Link>
                    );
                  })}
                  <Link to="/shop" onClick={() => setCatsOpen(false)} className="sh-cats-all">All products <ArrowRight size={14} aria-hidden="true" /></Link>
                </div>
              )}
            </div>
            {NAV.slice(1).map(([to, label]) => <Link key={to} to={to}>{label}</Link>)}
          </nav>

          <form className="sh-search" role="search" onSubmit={submitSearch}>
            <label className="sr-only" htmlFor="sh-search-input">Search products</label>
            <Search size={16} aria-hidden="true" />
            <input id="sh-search-input" type="search" placeholder="Search phones, chargers..." value={query} onChange={(e) => setQuery(e.target.value)} />
          </form>

          <div className="sh-actions">
            <Link to="/cart" className="sh-icon-btn" aria-label={`Cart, ${count} items`}>
              <ShoppingCart size={20} aria-hidden="true" />
              {count > 0 && <span className="sh-cart-count">{count}</span>}
            </Link>
            <Link to="/account" className="sh-icon-btn" aria-label="Account">Account</Link>
            <Link to="/login" className="tr-btn tr-btn--primary tr-btn--sm sh-signin">Sign in</Link>
            <button type="button" className="tr-menu-btn" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} aria-controls="sh-mobile-nav" onClick={() => setMenuOpen((v) => !v)}>
              <span className="tr-menu-icon" aria-hidden="true"><span /><span /><span /></span>
            </button>
          </div>
        </div>
      </header>

      <nav id="sh-mobile-nav" className={`tr-mobile-nav ${menuOpen ? "is-open" : ""}`} aria-label="Mobile menu" aria-hidden={!menuOpen}>
        {NAV.map(([to, label]) => <Link key={to} to={to} onClick={() => setMenuOpen(false)}>{label}</Link>)}
        <Link to="/cart" onClick={() => setMenuOpen(false)}>Cart ({count})</Link>
        <Link to="/account" onClick={() => setMenuOpen(false)}>Account</Link>
        <Link to="/login" onClick={() => setMenuOpen(false)}>Sign in</Link>
        <div className="sh-mobile-cats">
          {categories.map((c) => <Link key={c.id} to={`/category/${c.slug}`} onClick={() => setMenuOpen(false)}>{c.name}</Link>)}
        </div>
      </nav>

      <main>
        <section className="tr-hero sh-hero" ref={heroRef}>
          <div className="tr-wrap tr-hero-grid">
            <div className="tr-reveal is-in">
              <span className="tr-eyebrow">Phones and phone accessories</span>
              <h1><ScrambleText text="Baraka: Everything for Your Phone." /></h1>
              <p className="tr-lead">Chargers, microphones, Bluetooth, USB flash drives, memory cards, covers, screen protectors and small phones. Clear prices in RWF and delivery across Rwanda.</p>
              <div className="tr-hero-actions">
                <Link to="/shop" className="tr-btn tr-btn--primary"><ShoppingBag size={17} aria-hidden="true" /> Shop now</Link>
                <Link to="/services" className="tr-btn tr-btn--ghost">Our services</Link>
              </div>
              <div className="tr-hero-meta">
                <span className="tr-pill tr-pill--lime">Delivery across Rwanda</span>
                <span className="tr-pill">MTN MoMo · Airtel Money</span>
                <span className="tr-pill">Cash on delivery</span>
              </div>
            </div>
            <div className={reduced || weak ? "sh-hero-static" : ""}>
              <HeroTiles pointer={heroRef} />
            </div>
          </div>
        </section>

        <section className="tr-section" aria-labelledby="sh-cats-title">
          <div className="tr-wrap">
            <div className="tr-reveal is-in">
              <span className="tr-eyebrow">Categories</span>
              <h2 id="sh-cats-title" className="tr-h2">Shop by category.</h2>
            </div>
            <div className="sh-cats-grid">
              {categories.map((c) => {
                const img = CATEGORY_IMAGES[c.slug];
                const Icon = CAT_ICON[c.slug] || PackageIcon;
                return (
                  <Link key={c.id} to={`/category/${c.slug}`} className="tr-card sh-cat-card">
                    <span className="sh-cat-img">
                      {img?.image ? <img src={img.image} alt="" loading="lazy" decoding="async" /> : <Icon size={28} aria-hidden="true" />}
                    </span>
                    <span className="sh-cat-name">{c.name}</span>
                    <span className="sh-cat-more">View products <ArrowRight size={13} aria-hidden="true" /></span>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        <section className="tr-section" aria-labelledby="sh-featured-title">
          <div className="tr-wrap">
            <div className="sh-sec-head">
              <div>
                <span className="tr-eyebrow">Featured</span>
                <h2 id="sh-featured-title" className="tr-h2">Featured products.</h2>
              </div>
              <Link to="/shop" className="tr-btn tr-btn--ghost tr-btn--sm">View all <ArrowRight size={15} aria-hidden="true" /></Link>
            </div>
            {productsQ.isLoading && (
              <div className="sh-products-grid" role="status" aria-label="Loading products">
                {Array.from({ length: 4 }, (_, i) => <div key={i} className="tr-card"><div className="tr-skeleton" style={{ aspectRatio: "1", width: "100%" }} /><div className="tr-skeleton" style={{ height: 16, width: "70%", marginTop: 12 }} /><div className="tr-skeleton" style={{ height: 16, width: "40%", marginTop: 8 }} /></div>)}
              </div>
            )}
            {!productsQ.isLoading && featured.length > 0 && (
              <div className="sh-products-grid">
                {featured.map((p) => (
                  <Link key={p.id} to={`/product/${p.id}`} className="tr-card sh-product-card">
                    <span className="sh-product-img"><ProductImage product={p} /></span>
                    <span className="sh-product-name">{p.name}</span>
                    <span className="sh-product-meta">{p.category}{p.brand ? ` · ${p.brand}` : ""}</span>
                    <span className="sh-product-price">{money(p.discountPrice ?? p.price)}</span>
                  </Link>
                ))}
              </div>
            )}
            {!productsQ.isLoading && featured.length === 0 && (
              <div className="tr-card" style={{ marginTop: 18 }}>
                <p style={{ color: "rgba(245,247,253,.75)" }}>Products are loading from the shop. Open the shop to see the full catalogue.</p>
                <Link to="/shop" className="tr-btn tr-btn--primary tr-btn--sm" style={{ marginTop: 12 }}>Browse shop</Link>
              </div>
            )}
          </div>
        </section>

        <section className="tr-section" aria-labelledby="sh-services-title">
          <div className="tr-wrap">
            <span className="tr-eyebrow">Digital services</span>
            <h2 id="sh-services-title" className="tr-h2">Help with paperwork and payments.</h2>
            <div className="sh-services-grid">
              {SERVICE_LIST.map((s) => (
                <div key={s.title} className="tr-card sh-service-card">
                  <span className="sh-service-icon"><s.icon size={22} aria-hidden="true" /></span>
                  <h3>{s.title}</h3>
                  <p>We confirm the price before we start.</p>
                </div>
              ))}
            </div>
            <Link to="/services" className="tr-btn tr-btn--ghost" style={{ marginTop: 18 }}>See all services <ArrowRight size={15} aria-hidden="true" /></Link>
          </div>
        </section>

        <section className="tr-section">
          <div className="tr-wrap">
            <div className="tr-card tr-card--gloss sh-cta-band">
              <div>
                <span className="tr-eyebrow">Delivery and payment</span>
                <h2 className="tr-h2" style={{ fontSize: "clamp(1.4rem, 3vw, 2rem)" }}>Order today. We deliver across Rwanda.</h2>
                <p className="tr-lead">Pay with MTN MoMo, Airtel Money, bank transfer or cash on delivery where available.</p>
              </div>
              <div className="sh-cta-actions">
                <Link to="/shop" className="tr-btn tr-btn--primary">Start shopping</Link>
                <Link to="/support" className="tr-btn tr-btn--ghost"><Truck size={16} aria-hidden="true" /> Delivery details</Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="tr-footer">
        <div className="tr-wrap">
          <div className="tr-footer-grid">
            <div>
              <h3>BARAKA RWANDA</h3>
              <p style={{ fontSize: ".88rem", color: "rgba(245,247,253,.68)", maxWidth: "36ch" }}>Phones, chargers and phone accessories. Delivery across Rwanda.</p>
            </div>
            <div>
              <h3>Shop</h3>
              <ul>{categories.slice(0, 5).map((c) => <li key={c.id}><Link to={`/category/${c.slug}`}>{c.name}</Link></li>)}</ul>
            </div>
            <div>
              <h3>Help</h3>
              <ul>
                <li><Link to="/faq">FAQ</Link></li><li><Link to="/returns">Returns</Link></li>
                <li><Link to="/contact">Contact</Link></li><li><Link to="/support">Support</Link></li>
              </ul>
            </div>
            <div>
              <h3>Services</h3>
              <ul>
                <li><Link to="/services">Digital services</Link></li><li><Link to="/promotions">Promotions</Link></li>
                <li><Link to="/about">About</Link></li><li><Link to="/privacy">Privacy</Link></li>
              </ul>
            </div>
          </div>
          <div className="tr-wordmark" aria-hidden="true">Baraka</div>
          <p className="tr-legal">© {new Date().getFullYear()} BARAKA RWANDA. ELECTRONICS AND DIGITAL SERVICES.</p>
        </div>
      </footer>
    </div>
  );
}

function PackageIcon(props) {
  return <ShoppingBag {...props} />;
}
