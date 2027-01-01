import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { ArrowRight, Building2, ChevronDown, ChevronLeft, ChevronRight, Cog, FileText, Landmark, Megaphone, Receipt, ShieldCheck, ShoppingBag, Sparkles, Truck, Wallet, Zap } from "lucide-react";
import { errorText, useApi } from "../lib/api";
import ProductCard from "../components/ProductCard";
import ScrambleText from "../components/effects/ScrambleText";
import { usePrefersReducedMotion } from "../lib/motion";
import { cn } from "../lib/cn";
import { useCalmMotion } from "../lib/theme";
import { Reveal, Stagger, StaggerItem } from "../components/Reveal";
import { Countdown, timedPromotions } from "../components/FlashSale";
import { Empty, ErrorState, Eyebrow, ProductSkeleton } from "../components/ui";
import TiltCard from "../components/TiltCard";
import Seo from "../components/Seo";
import { HomeSkeleton } from "../components/PageSkeletons";
import { SERVICES as SERVICE_LIST } from "../data/services";
import { isExcludedProduct } from "../lib/catalog";
import { promoText, money, words } from "../lib/format";

/* Icon per service. Every service from src/data/services.js is listed. */
const SERVICE_ICON = {
  irembo: FileText, rra: Receipt, rdb: Building2, rssb: ShieldCheck, rura: Cog,
  bank: Landmark, momo: Wallet, utility: Zap,
};
const SERVICES = SERVICE_LIST.map((s) => ({ key: s.key, slug: s.slug, title: s.name, icon: SERVICE_ICON[s.key] || FileText }));

export default function Home() {
  const { t } = useTranslation();
  const storeQ = useApi("/public/store");
  const store = storeQ.data || {};
  const settings = useMemo(() => Object.fromEntries((store.settings || []).map((s) => [s.key, s.value])), [store.settings]);
  const phone = settings.business_phone || "";
  const featured = useMemo(() => (store.featured || []).slice(0, 4), [store.featured]);
  const zones = store.zones || [];
  const minFee = zones.length ? Math.min(...zones.map((z) => Number(z.fee))) : null;
  const minEta = zones.length ? Math.min(...zones.map((z) => Number(z.etaDays))) : null;
  const codAvailable = zones.some((z) => z.codAllowed);

  const catalogueQ = useApi("/products", { size: 24 }, { staleTime: 60_000 });
  const catalogue = useMemo(() => (catalogueQ.data?.items || []).filter((p) => !isExcludedProduct(p)), [catalogueQ.data]);
  const safeFeatured = useMemo(() => featured.filter((p) => !isExcludedProduct(p)), [featured]);
  /* Always show 4 real products: featured first, then other published products (no power banks). */
  const shownFeatured = useMemo(() => {
    const list = [...safeFeatured];
    for (const p of catalogue) {
      if (list.length >= 4) break;
      if (!list.some((x) => x.id === p.id)) list.push(p);
    }
    return list.slice(0, 4);
  }, [safeFeatured, catalogue]);
  const offers = useMemo(() => timedPromotions(store.promotions), [store.promotions]);

  const jsonLd = useMemo(() => ({
    "@context": "https://schema.org",
    "@type": "Store",
    name: "BARAKA RWANDA",
    url: "https://baraka.rw",
    image: "https://baraka.rw/og-image.png",
    telephone: phone || undefined,
    address: settings.business_address ? { "@type": "PostalAddress", streetAddress: settings.business_address, addressCountry: "RW" } : undefined,
    currenciesAccepted: "RWF",
    paymentAccepted: ["MTN Mobile Money", "Airtel Money", "Cash on delivery", "Bank transfer"],
  }), [phone, settings.business_address]);

  if (storeQ.isPending && !storeQ.data) return <HomeSkeleton />;
  if (storeQ.isError && !storeQ.data) return <ErrorState message={t("home.featuredError")} retry={storeQ.refetch} />;

  const featuredLoading = catalogueQ.isPending && shownFeatured.length < 4;

  return (
    <div className="content-fade">
      <Seo
        title="Electronics & digital services in Rwanda"
        description="Shop smartphones, chargers, earphones, batteries, screen protectors, phone pouches, covers, small phones and more at BARAKA RWANDA. Delivery across Rwanda. MTN MoMo, Airtel Money and cash on delivery."
        path="/"
        jsonLd={jsonLd}
      />

      {/* 1. Hero: full-width panel with transparent product cutouts, 3D float and pointer parallax */}
      <HeroBold />

      {/* 2. What we offer */}
      <section id="offerings" className="section" aria-labelledby="offerings-heading">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <Eyebrow>{t("home.shopEyebrow")}</Eyebrow>
              <h2 id="offerings-heading" className="h2 mb-0">{t("home.whatWeOffer", { defaultValue: "What we offer" })}</h2>
              <p className="mt-1 text-sm text-ink-muted">{t("home.whatWeOfferSub", { defaultValue: "Electronics, digital services and current promotions, all in one place." })}</p>
            </div>
          </div>
        </Reveal>
        <Stagger className="mt-5 grid gap-4 md:grid-cols-3">
          <StaggerItem className="h-full">
            <TiltCard max={6} className="h-full rounded-card">
              <Link to="/shop" className="group flex h-full flex-col rounded-card border border-line/80 bg-card p-5 shadow-depth1 transition duration-300 hover:-translate-y-1 hover:border-brand/40 hover:shadow-depth3 focus-visible:border-brand">
                <span className="relative grid h-12 w-12 place-items-center rounded-full bg-brand/10 text-brand ring-1 ring-brand/10 transition duration-300 group-hover:bg-brand group-hover:text-on-brand">
                  <ShoppingBag className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-display text-base font-bold">{t("nav.shop")}</h3>
                <p className="mt-1 flex-1 text-sm leading-relaxed text-ink-muted">{t("home.offerElectronics", { defaultValue: "Electronics: the products we sell, from smartphones to accessories, delivered across Rwanda." })}</p>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand">{t("home.viewAll")} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></span>
              </Link>
            </TiltCard>
          </StaggerItem>
          <StaggerItem className="h-full">
            <TiltCard max={6} className="h-full rounded-card">
              <Link to="/services" className="group flex h-full flex-col rounded-card border border-line/80 bg-card p-5 shadow-depth1 transition duration-300 hover:-translate-y-1 hover:border-brand/40 hover:shadow-depth3 focus-visible:border-brand">
                <span className="relative grid h-12 w-12 place-items-center rounded-full bg-brand/10 text-brand ring-1 ring-brand/10 transition duration-300 group-hover:bg-brand group-hover:text-on-brand">
                  <Sparkles className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-display text-base font-bold">{t("nav.services")}</h3>
                <p className="mt-1 flex-1 text-sm leading-relaxed text-ink-muted">{t("home.offerServices", { defaultValue: "Digital Services: the services we provide, from Irembo to banking and utility support." })}</p>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand">{t("home.viewAll")} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></span>
              </Link>
            </TiltCard>
          </StaggerItem>
          <StaggerItem className="h-full">
            <TiltCard max={6} className="h-full rounded-card">
              <Link to="/promotions" className="group flex h-full flex-col rounded-card border border-line/80 bg-card p-5 shadow-depth1 transition duration-300 hover:-translate-y-1 hover:border-brand/40 hover:shadow-depth3 focus-visible:border-brand">
                <span className="relative grid h-12 w-12 place-items-center rounded-full bg-brand/10 text-brand ring-1 ring-brand/10 transition duration-300 group-hover:bg-brand group-hover:text-on-brand">
                  <Megaphone className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-display text-base font-bold">{t("nav.promotions")}</h3>
                <p className="mt-1 flex-1 text-sm leading-relaxed text-ink-muted">{t("home.offerPromotions", { defaultValue: "Promotions: our current offers and deals on selected products and services." })}</p>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand">{t("home.viewAll")} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></span>
              </Link>
            </TiltCard>
          </StaggerItem>
        </Stagger>
      </section>

      {/* 3. Featured products */}
      <section id="featured" className="section" aria-labelledby="featured-heading">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <Eyebrow>{t("home.shopEyebrow")}</Eyebrow>
              <h2 id="featured-heading" className="h2 mb-0">{t("home.featured")}</h2>
              <p className="mt-1 text-sm text-ink-muted">{t("home.featuredSub")}</p>
            </div>
            <Link to="/shop" className="btn-outline btn-sm">{t("home.viewAll")} <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
          </div>
        </Reveal>

        {featuredLoading ? (
          <div className="mt-5 grid grid-cols-1 items-stretch gap-3 min-[480px]:grid-cols-2 sm:gap-4 lg:grid-cols-4" role="status" aria-label={t("home.loadingFeatured")}>
            {Array.from({ length: 4 }, (_, i) => <ProductSkeleton key={i} />)}
          </div>
        ) : shownFeatured.length > 0 ? (
          <div className="mt-5 grid grid-cols-1 items-stretch gap-3 min-[480px]:grid-cols-2 sm:gap-4 lg:grid-cols-4">
            {shownFeatured.map((p, i) => <ProductCard key={p.id} p={p} index={i} priority={i < 4} />)}
          </div>
        ) : catalogueQ.isError ? (
          <div className="mt-5 rounded-card border border-line bg-elevated p-5 text-sm" role="alert">
            <p className="font-semibold">{t("home.featuredError")}</p>
            <p className="mt-1 text-ink-muted">{errorText(catalogueQ.error)}</p>
            <button type="button" className="btn-outline btn-sm mt-3" onClick={() => catalogueQ.refetch()}>{t("common.tryAgain")}</button>
          </div>
        ) : (
          <Empty className="mt-5" icon={ShoppingBag} message={t("home.noProducts")} />
        )}
      </section>

      {/* 4. Offers */}
      <section id="offers" className="section" aria-labelledby="offers-heading">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <Eyebrow>{t("shop.promoEyebrow")}</Eyebrow>
              <h2 id="offers-heading" className="h2 mb-0">{t("shop.promoTitle")}</h2>
              <p className="mt-1 text-sm text-ink-muted">{t("shop.promoSub")}</p>
            </div>
            <Link to="/promotions" className="btn-outline btn-sm">{t("home.viewAll")} <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
          </div>
        </Reveal>
        {offers.length > 0 ? (
          <Stagger className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {offers.map((c) => (
              <StaggerItem key={c.id} className="h-full">
                <article className="offer-sweep flex h-full flex-col gap-2 rounded-card border border-accent/30 bg-gradient-to-br from-brand/10 via-card to-accent/10 p-5 shadow-depth1">
                  <p className="flex items-center gap-1.5 text-2xs font-bold uppercase tracking-wider text-brand">
                    <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                    {c.scope === "ALL" ? t("shop.scopeAll") : c.scope === "CATEGORY" ? t("shop.scopeCategory") : t("shop.scopeProduct")}
                  </p>
                  <h3 className="font-display text-lg font-extrabold leading-snug">{c.name}</h3>
                  <p className="text-sm text-ink-muted">{t("shop.promoApplied", { promo: promoText(c) })}</p>
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
                    <span className="text-2xs font-bold uppercase tracking-wider text-ink-muted">{t("flash.endsIn")}</span>
                    <Countdown to={c.endsAt} />
                  </div>
                  <Link to="/promotions" className="link mt-1 inline-flex items-center gap-1 self-start text-xs">{t("shop.browseAll")} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></Link>
                </article>
              </StaggerItem>
            ))}
          </Stagger>
        ) : (
          <Empty className="mt-5" icon={Zap} message={t("shop.promoEmpty")} action={<Link to="/shop" className="btn-primary btn-sm">{t("shop.browseAll")}</Link>} />
        )}
      </section>

      {/* 5. Digital services */}
      <section id="services" className="section scroll-mt-28" aria-labelledby="services-heading">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <Eyebrow>{t("home.servicesEyebrow")}</Eyebrow>
              <h2 id="services-heading" className="h2 mb-0">{t("home.servicesTitle")}</h2>
              <p className="mt-1 max-w-xl text-sm text-ink-muted">{t("home.servicesSub")}</p>
            </div>
            <Link to="/services" className="btn-outline btn-sm">{t("home.viewServices", { defaultValue: "View services" })} <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
          </div>
        </Reveal>
        <Stagger className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SERVICES.map((s) => (
            <StaggerItem key={s.key} className="h-full">
              <ServiceCard service={{ ...s, desc: t(`home.svc.${s.key}`) }} />
            </StaggerItem>
          ))}
        </Stagger>
      </section>


      {/* 6. Trust points */}
      <section id="trust" className="section" aria-labelledby="delivery-heading">
        <Reveal>
          <Eyebrow>{t("home.deliveryEyebrow")}</Eyebrow>
          <h2 id="delivery-heading" className="h2">{t("home.deliveredTitle")}</h2>
        </Reveal>
        <Stagger className="mt-2 grid gap-4 md:grid-cols-3">
          <StaggerItem className="h-full">
            <div className="card-flat flex h-full flex-col shadow-depth1">
              <span className="relative grid h-12 w-12 place-items-center">
                <span aria-hidden="true" className="absolute inset-1 rotate-6 rounded-full bg-brand/10" />
                <span className="relative grid h-11 w-11 place-items-center rounded-full bg-brand/10 text-brand ring-1 ring-brand/10"><Truck className="h-5 w-5" aria-hidden="true" /></span>
              </span>
              <h3 className="mt-3 font-display text-base font-bold">{t("home.deliveryAcross")}</h3>
              <p className="mt-1 flex-1 text-sm text-ink-muted">
                {minFee != null ? t("home.deliveryFees", { fee: money(minFee), eta: minEta != null ? ` · ${t("home.aboutDays", { n: minEta })}` : "" }) : t("home.deliveryDefault")}
              </p>
              <Link to="/support#delivery" className="link mt-3 inline-block text-xs">{t("home.deliveryDetails")}</Link>
            </div>
          </StaggerItem>
          <StaggerItem className="h-full">
            <div className="card-flat flex h-full flex-col shadow-depth1">
              <span className="relative grid h-12 w-12 place-items-center">
                <span aria-hidden="true" className="absolute inset-1 -rotate-6 rounded-full bg-accent/30" />
                <span className="relative grid h-11 w-11 place-items-center rounded-full bg-accent/20 text-ink ring-1 ring-accent/30"><Wallet className="h-5 w-5" aria-hidden="true" /></span>
              </span>
              <h3 className="mt-3 font-display text-base font-bold">{t("home.payYourWay")}</h3>
              <div className="mt-2 flex flex-wrap gap-1.5 text-xs font-semibold">
                {["MTN_MOMO", "AIRTEL_MONEY", "BANK_TRANSFER", ...(codAvailable ? ["COD"] : [])].map((m) => <span key={m} className="rounded-control bg-elevated px-2.5 py-1.5">{words(m)}</span>)}
              </div>
              <p className="mt-2 flex-1 text-xs text-ink-muted">{t("home.payNote")}</p>
            </div>
          </StaggerItem>
          <StaggerItem className="h-full">
            <div className="card-flat flex h-full flex-col shadow-depth1">
              <span className="relative grid h-12 w-12 place-items-center">
                <span aria-hidden="true" className="absolute inset-1 rotate-6 rounded-full bg-brand/10" />
                <span className="relative grid h-11 w-11 place-items-center rounded-full bg-brand/10 text-brand ring-1 ring-brand/10"><ShieldCheck className="h-5 w-5" aria-hidden="true" /></span>
              </span>
              <h3 className="mt-3 font-display text-base font-bold">{t("home.trackTitle")}</h3>
              <p className="mt-1 flex-1 text-sm text-ink-muted">{t("home.trackText")}</p>
              <Link to="/account?tab=orders" className="link mt-3 inline-block text-xs">{t("home.myOrders")}</Link>
            </div>
          </StaggerItem>
        </Stagger>
      </section>

      {/* 7. Questions (FAQ) */}
      <FaqSection />
    </div>
  );
}

/** Service card: layered icon, title, short description, price note and button. No photos. */
function ServiceCard({ service }) {
  const { t } = useTranslation();
  const Icon = service.icon;
  return (
    <TiltCard max={6} className="h-full rounded-card">
      <article className="group flex h-full flex-col rounded-card border border-line/80 bg-card p-5 shadow-depth1 transition-shadow duration-300 hover:shadow-depth3">
        <div className="relative h-14 w-14 shrink-0">
          <span aria-hidden="true" className="absolute left-1 top-0.5 h-11 w-11 rotate-6 rounded-2xl bg-brand/10 transition-transform duration-300 group-hover:rotate-12" />
          <span aria-hidden="true" className="absolute bottom-0 right-0 h-8 w-8 -rotate-6 rounded-full bg-accent/25 transition-transform duration-300 group-hover:-rotate-12" />
          <span className="relative grid h-12 w-12 translate-y-1 place-items-center rounded-full bg-brand/10 text-brand shadow-e1 ring-1 ring-brand/15 transition-transform duration-300 group-hover:-translate-y-0.5">
            <Icon className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
          </span>
        </div>
        <h3 className="mt-3 font-display text-base font-bold">{service.title}</h3>
        <p className="mt-1 flex-1 text-sm leading-relaxed text-ink-muted">{service.desc}</p>
        <Link to={service.slug ? `/services?service=${service.slug}` : "/services"} className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand" aria-label={t("home.serviceBook")}>
          {t("home.serviceBook")} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </article>
    </TiltCard>
  );
}

/* HeroBold */
const SLIDES = [
  {
    id: "phones",
    devices: [
      { image: "/images/hero/phone.png", className: "left-[6%] top-[2%] z-20 h-[92%]", depth: 46, delay: 0 },
      { image: "/images/hero/earbuds-black.png", className: "right-[0%] bottom-[5%] z-10 h-[44%]", depth: 20, delay: 0.9 },
    ],
  },
  {
    id: "headphones",
    devices: [
      { image: "/images/hero/headphones.png", className: "left-[8%] top-[4%] z-20 h-[88%]", depth: 44, delay: 0 },
      { image: "/images/hero/earbuds-red.png", className: "right-[0%] bottom-[2%] z-10 h-[44%]", depth: 18, delay: 1.0 },
    ],
  },
  {
    id: "radios",
    devices: [
      { image: "/images/hero/radios-clean.png", className: "left-[4%] top-[8%] z-20 h-[80%]", depth: 40, delay: 0 },
      { image: "/images/hero/telecommands-clean.png", className: "right-[0%] bottom-[3%] z-10 h-[52%]", depth: 22, delay: 0.8 },
    ],
  },
  {
    id: "accessories",
    devices: [
      { image: "/images/hero/multi-sockets-clean.png", className: "left-[-2%] top-[16%] z-20 h-[64%]", depth: 36, delay: 0 },
      { image: "/images/hero/torches-clean.png", className: "right-[12%] top-[0%] z-10 h-[84%]", depth: 24, delay: 0.8 },
    ],
  },
];

const containerVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.08 } },
  exit: { transition: { staggerChildren: 0.04, staggerDirection: -1 } },
};
const itemVariants = {
  hidden: { opacity: 0, y: 26 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
  exit: { opacity: 0, y: -16, transition: { duration: 0.3, ease: "easeIn" } },
};

/** One transparent product image with float, 3D depth and pointer parallax. */
function Device({ device, sx, sy, reduced }) {
  const tx = useTransform(sx, [-0.5, 0.5], [-device.depth, device.depth]);
  const ty = useTransform(sy, [-0.5, 0.5], [-device.depth * 0.55, device.depth * 0.55]);

  const inner = (
    <motion.img
      src={device.image}
      alt=""
      fetchPriority="high"
      draggable={false}
      className="h-full w-full select-none object-contain drop-shadow-[0_26px_30px_rgba(10,61,42,0.22)]"
    />
  );

  return (
    <motion.div
      className={`absolute [transform-style:preserve-3d] ${device.className}`}
      style={reduced ? undefined : { x: tx, y: ty, z: device.depth }}
    >
      {reduced ? inner : (
        <motion.div
          className="h-full w-full"
          animate={{ y: [0, -14, 0], rotate: [0, 1.4, 0, -1.4, 0] }}
          transition={{ duration: 6 + device.delay, repeat: Infinity, ease: "easeInOut", delay: device.delay }}
        >
          {inner}
        </motion.div>
      )}
    </motion.div>
  );
}

function DeviceStage({ slide, reduced, sx, sy }) {
  const { t } = useTranslation();
  const rotateX = useTransform(sy, [-0.5, 0.5], [8, -8]);
  const rotateY = useTransform(sx, [-0.5, 0.5], [-12, 12]);
  const alt = t(`home.heroAlt.${slide.id}`, { defaultValue: slide.id });
  return (
    <div
      className="relative flex w-full items-center justify-center [perspective:1200px]"
      role="img"
      aria-label={alt}
    >
      {/* Soft floor shadows under the floating products */}
      <span aria-hidden="true" className="pointer-events-none absolute bottom-[8%] left-[22%] h-6 w-[34%] rounded-[50%] bg-brand/10 blur-xl" />
      <span aria-hidden="true" className="pointer-events-none absolute bottom-[6%] right-[8%] h-5 w-[22%] rounded-[50%] bg-brand/10 blur-xl" />
      <motion.div
        className="relative aspect-[5/4] w-full max-w-[34rem] [transform-style:preserve-3d]"
        style={reduced ? undefined : { rotateX, rotateY, transformPerspective: 1200 }}
      >
        {slide.devices.map((d) => (
          <Device key={d.image} device={d} sx={sx} sy={sy} reduced={reduced} />
        ))}
      </motion.div>
    </div>
  );
}

function HeroBold() {
  const { t } = useTranslation();
  const reduced = usePrefersReducedMotion();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const timerRef = useRef(null);
  const stageRef = useRef(null);

  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 130, damping: 18, mass: 0.5 });
  const sy = useSpring(py, { stiffness: 130, damping: 18, mass: 0.5 });

  const go = useCallback((i) => setActive((i + SLIDES.length) % SLIDES.length), []);
  const next = useCallback(() => go(active + 1), [active, go]);
  const prev = useCallback(() => go(active - 1), [active, go]);

  useEffect(() => {
    if (paused || reduced) return undefined;
    timerRef.current = setInterval(() => setActive((i) => (i + 1) % SLIDES.length), 6500);
    return () => clearInterval(timerRef.current);
  }, [paused, reduced]);

  const track = (e) => {
    if (reduced) return;
    const r = stageRef.current?.getBoundingClientRect();
    if (!r || !r.width || !r.height) return;
    px.set(Math.max(-0.5, Math.min(0.5, (e.clientX - r.left) / r.width - 0.5)));
    py.set(Math.max(-0.5, Math.min(0.5, (e.clientY - r.top) / r.height - 0.5)));
  };
  const reset = () => { px.set(0); py.set(0); };

  const slide = SLIDES[active];
  const tIndex = t(`home.heroSlides.${active}.badge`) ? active : 0;

  return (
    <section
      aria-labelledby="hero-title"
      className="hero-3d relative isolate -mx-4 -mt-6 overflow-hidden bg-surface text-ink sm:-mx-8 lg:-mx-12"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => { setPaused(false); reset(); }}
    >
      <div
        ref={stageRef}
        onPointerMove={track}
        onPointerUp={reset}
        onPointerCancel={reset}
        onPointerLeave={reset}
        className="relative mx-auto grid w-full max-w-page touch-pan-y items-center gap-8 px-4 py-10 sm:px-8 sm:py-14 lg:grid-cols-[1.02fr_0.98fr] lg:gap-12 lg:px-12 lg:py-16"
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={slide.id}
            variants={containerVariants}
            initial={reduced ? { opacity: 0 } : "hidden"}
            animate={reduced ? { opacity: 1 } : "show"}
            exit={reduced ? { opacity: 0 } : "exit"}
            className="min-w-0 text-center lg:text-left"
          >
            <motion.p variants={itemVariants} className="inline-flex min-h-8 items-center gap-2 rounded-full border border-brand/20 bg-brand/5 px-3 py-1 text-2xs font-bold uppercase tracking-wider text-brand">
              <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />{t(`home.heroSlides.${tIndex}.badge`)}
            </motion.p>
            <motion.h1 variants={itemVariants} id="hero-title" className="mt-4 font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-ink sm:text-5xl lg:text-6xl">
              <ScrambleText text={t(`home.heroSlides.${tIndex}.title`)} />
            </motion.h1>
            <motion.p variants={itemVariants} className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-ink-muted sm:text-lg lg:mx-0">
              {t(`home.heroSlides.${tIndex}.sub`)}
            </motion.p>
            <motion.div variants={itemVariants} className="mt-7 flex flex-col gap-3 xs:flex-row xs:items-center xs:justify-center lg:xs:justify-start">
              <Link to="/shop" className="btn-primary btn-lg w-full justify-center xs:w-auto">
                <ShoppingBag className="h-5 w-5" aria-hidden="true" />{t("home.shopNow")}
              </Link>
              <Link to="/services" className="btn-outline btn-lg w-full justify-center xs:w-auto">
                {t("home.bookService")} <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </motion.div>
            <motion.p variants={itemVariants} className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs font-semibold text-ink-muted lg:justify-start">
              <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-brand" aria-hidden="true" />{t("home.genuine")}</span>
              <span>{t("home.momo")}</span>
              <span>{t("home.cod")}</span>
            </motion.p>
          </motion.div>
        </AnimatePresence>

        <div className="flex min-w-0 items-center justify-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={slide.id + "-stage"}
              initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
              transition={{ duration: reduced ? 0.15 : 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="w-full"
            >
              <DeviceStage slide={slide} reduced={reduced} sx={sx} sy={sy} />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Controls: 44px touch targets */}
      <div className="relative mx-auto flex w-full max-w-page items-center justify-between px-4 pb-6 sm:px-8 lg:px-12">
        <div className="flex items-center gap-2">
          <button type="button" onClick={prev} aria-label={t("ui.previous")} className="grid h-11 w-11 place-items-center rounded-full border border-line bg-card text-ink transition duration-200 hover:bg-elevated active:scale-95">
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button type="button" onClick={next} aria-label={t("ui.next")} className="grid h-11 w-11 place-items-center rounded-full border border-line bg-card text-ink transition duration-200 hover:bg-elevated active:scale-95">
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="flex items-center gap-1" role="tablist" aria-label="Hero slides">
          {SLIDES.map((s, i) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-label={`Slide ${i + 1}`}
              onClick={() => go(i)}
              className="grid h-11 w-11 place-items-center rounded-full"
            >
              <span className={`h-2 rounded-full transition-all duration-300 ${i === active ? "w-8 bg-brand" : "w-2 bg-line hover:bg-brand/40"}`} />
            </button>
          ))}
        </div>
        <div className="hidden text-xs font-medium text-ink-muted sm:block">
          {active + 1} / {SLIDES.length}
        </div>
      </div>
    </section>
  );
}

/* FAQ */
function FaqAccordion() {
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
