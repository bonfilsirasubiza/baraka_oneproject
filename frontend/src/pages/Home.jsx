import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Building2, Cog, FileText, Flashlight, Landmark, MessageCircle, Phone,
  PlugZap, BatteryCharging, Radio, Receipt, ShieldCheck, ShoppingBag, SlidersHorizontal, Smartphone, Truck, Wallet, Zap, Usb, Mic, Battery, Shield, Headphones, Briefcase, CaseUpper, Bluetooth, MemoryStick } from "lucide-react";
import { useApi } from "../lib/api";
import { cn } from "../lib/cn";
import ProductCard from "../components/ProductCard";
import HeroBold from "../components/HeroBold";
import { Reveal, Stagger, StaggerItem } from "../components/Reveal";
import { FaqSection, TestimonialsSection } from "../components/HomeSections";
import { FlashSaleStrip } from "../components/FlashSale";
import ImageTrail from "../components/effects/ImageTrail";
import Scroll3D from "../components/effects/Scroll3D";
import { Empty, Eyebrow } from "../components/ui";
import TiltCard from "../components/TiltCard";
import Seo from "../components/Seo";
import ScrambleText from "../components/effects/ScrambleText";
import { CATEGORY_IMAGES } from "../data/images";
import { SERVICES as SERVICE_LIST } from "../data/services";
import { visibleCategories, isExcludedProduct, categoryRank } from "../lib/catalog";
import { money, words } from "../lib/format";

/* Kept electronics only — icons and labels for the category chips. */
const CATEGORY_META = {
  chargers: { icon: Zap, label: "Chargers" },
  microphones: { icon: Mic, label: "Microphones" },
  earphones: { icon: Headphones, label: "Earphones" },
  batteries: { icon: Battery, label: "Batteries" },
  "screen-protectors": { icon: Shield, label: "Screen protectors" },
  "phone-pouches": { icon: Briefcase, label: "Phone pouches" },
  "phone-covers": { icon: CaseUpper, label: "Phone covers" },
  "small-phones": { icon: Smartphone, label: "Small phones" },
  bluetooth: { icon: Bluetooth, label: "Bluetooth" },
  usb: { icon: Usb, label: "USB flash drives" },
  "memory-cards": { icon: MemoryStick, label: "Memory cards" },
  radios: { icon: Radio, label: "Radios" },
  telecommands: { icon: SlidersHorizontal, label: "Telecommands" },
  torches: { icon: Flashlight, label: "Torches" },
  "multi-sockets": { icon: PlugZap, label: "Multi-sockets" },
  smartphones: { icon: Smartphone, label: "Smartphones" },
  radios: { icon: Radio, label: "Radios" },
  telecommands: { icon: SlidersHorizontal, label: "Telecommands" },
  torches: { icon: Flashlight, label: "Torches" },
  "small-phones": { icon: Smartphone, label: "Small phones" },
  "memory-cards": { icon: MemoryStick, label: "Memory cards" },
};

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
  const testimonials = (store.testimonials && store.testimonials.length)
    ? store.testimonials
    : (store.content || []).filter((c) => c.slot === "TESTIMONIAL").map((c) => ({ name: c.title, text: c.body, place: "", image: c.imageUrl }));
  const content = store.content || [];
  const heroContent = content.find((c) => c.slot === "HERO");
  const heroImage = heroContent?.imageUrl || heroContent?.image_url || null;
  const showcaseImages = useMemo(() => {
    const fromContent = (store.content || []).map((c) => c.imageUrl).filter(Boolean).map((src) => ({ src }));
    if (fromContent.length) return fromContent;
    return visibleCategories(store.categories || [])
      .map((c) => CATEGORY_IMAGES[c.slug]?.image)
      .filter(Boolean)
      .map((src) => ({ src }));
  }, [store.content, store.categories]);
  const categories = useMemo(() => {
    const fromStore = visibleCategories(store.categories || []).filter((c) => CATEGORY_IMAGES[c.slug] || CATEGORY_META[c.slug]);
    return fromStore;
  }, [store.categories]);
  const zones = store.zones || [];
  const minFee = zones.length ? Math.min(...zones.map((z) => Number(z.fee))) : null;
  const minEta = zones.length ? Math.min(...zones.map((z) => Number(z.etaDays))) : null;
  const codAvailable = zones.some((z) => z.codAllowed);

  const [chip, setChip] = useState("All");
  const catalogueQ = useApi("/products", { size: 24 }, { staleTime: 60_000 });
  const catalogue = useMemo(() => (catalogueQ.data?.items || []).filter((p) => !isExcludedProduct(p)), [catalogueQ.data]);
  const safeFeatured = useMemo(() => featured.filter((p) => !isExcludedProduct(p)), [featured]);

  const chips = useMemo(() => {
    const cats = categories.length ? categories : Object.keys(CATEGORY_META).map((slug) => ({ slug, name: CATEGORY_META[slug].label }));
    const ordered = [...cats].sort((a, b) => categoryRank(a.slug) - categoryRank(b.slug));
    return ["All", ...ordered.map((c) => c.slug)];
  }, [categories]);

  const shownFeatured = useMemo(() => {
    if (chip === "All") {
      /* Always show 4 real products: featured first, then other published products (no power banks). */
      const list = [...safeFeatured];
      for (const p of catalogue) {
        if (list.length >= 4) break;
        if (!list.some((x) => x.id === p.id)) list.push(p);
      }
      return list.slice(0, 4);
    }
    const cat = (store.categories || []).find((c) => c.slug === chip);
    const inCat = catalogue.filter((p) => (cat && (p.categoryId === cat.id || p.category === cat.name)) || p.categorySlug === chip);
    return inCat.length ? inCat.slice(0, 4) : safeFeatured.filter((p) => p.categorySlug === chip || p.category === cat?.name);
  }, [chip, safeFeatured, catalogue, store.categories]);

  const waLink = phone ? `https://wa.me/${phone.replace(/[^0-9]/g, "")}` : "";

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

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: "easeOut" }}>
      <Seo
        title="Electronics & digital services in Rwanda"
        description="Shop smartphones, chargers, earphones, batteries, screen protectors, phone pouches, covers, small phones and more at BARAKA RWANDA. Delivery across Rwanda. MTN MoMo, Airtel Money and cash on delivery."
        path="/"
        jsonLd={jsonLd}
      />

      {/* Hero: full-width panel with transparent product cutouts, 3D float and pointer parallax */}
      <HeroBold />

      {/* Live limited-time offer strip (hidden when no timed offer is live) */}
      <FlashSaleStrip campaigns={store.promotions} className="mt-6" />

      {/* Featured products */}
      <section id="featured" className="section" aria-labelledby="featured-heading">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div><Eyebrow>{t("home.shopEyebrow")}</Eyebrow><h2 id="featured-heading" className="h2"><ScrambleText text={t("home.featured")} /></h2><p className="text-sm text-ink-muted">{t("home.featuredSub")}</p></div>
            <Link to="/shop" className="btn-outline btn-sm">{t("home.viewAll")} <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
          </div>
          <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label={t("home.filterGroup")}>
            {chips.map((slug) => {
              const meta = CATEGORY_META[slug]; const Icon = meta?.icon;
              const label = slug === "All" ? t("home.all") : (meta?.label || categories.find((c) => c.slug === slug)?.name || slug);
              return (
                <button key={slug} type="button" onClick={() => setChip(slug)} aria-pressed={chip === slug}
                  className={cn("inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-medium transition active:scale-95", chip === slug ? "border-brand bg-brand text-on-brand" : "border-line bg-card hover:border-brand")}>
                  {Icon && <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />}{label}
                </button>
              );
            })}
          </div>
        </Reveal>

        {storeQ.isLoading && (
          <div className="mt-6 grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-4" role="status" aria-label={t("home.loadingFeatured")}>
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="card-flat overflow-hidden p-0"><div className="skeleton aspect-square w-full rounded-none" /><div className="space-y-2 p-3"><div className="skeleton h-4 w-2/3" /><div className="skeleton h-4 w-1/3" /><div className="skeleton h-9 w-full" /></div></div>
            ))}
          </div>
        )}
        {storeQ.isError && !featured.length && (
          <div className="mt-6 rounded-card border border-line bg-elevated p-5 text-sm" role="alert">
            <p className="font-semibold">{t("home.featuredError")}</p>
            <p className="mt-1 text-ink-muted">{t("home.checkConn")}</p>
            <button type="button" className="btn-outline btn-sm mt-3" onClick={() => storeQ.refetch()}>{t("common.tryAgain")}</button>
          </div>
        )}
        {shownFeatured.length > 0 && !storeQ.isLoading ? (
          <div className="mt-6 grid grid-cols-1 items-stretch gap-3 min-[480px]:grid-cols-2 sm:gap-4 lg:grid-cols-4">
            <AnimatePresence mode="popLayout">
              {shownFeatured.slice(0, 4).map((p) => (
                <motion.div key={p.id} layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.25 }} className="group relative h-full">
                  <ProductCard p={p} />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        ) : !storeQ.isLoading && !storeQ.isError && (
          <Empty className="mt-6" icon={ShoppingBag} message={t("home.noProducts")} />
        )}
      </section>

      {/* Editorial showcase with pointer image trail (tap on phones) */}
      <section className="section" aria-labelledby="showcase-heading">
        <ImageTrail images={showcaseImages} className="rounded-modal border border-line bg-elevated shadow-e1">
          <div className="relative z-10 flex flex-col items-start gap-4 p-6 sm:p-10 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <Eyebrow>{t("home.inShop")}</Eyebrow>
              <h2 id="showcase-heading" className="h2 mb-0">{t("home.showcaseTitle")}</h2>
              <p className="mt-2 max-w-lg text-sm text-ink-muted">{t("home.showcaseSub")}</p>
            </div>
            <Link to="/shop" className="btn-primary">{t("home.browseTheShop")} <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
          </div>
        </ImageTrail>
      </section>

      {/* Real customer stories (shown only when the shop has approved stories) */}
      {testimonials.length > 0 && <TestimonialsSection items={testimonials} />}

      {/* Delivery and payment information */}
      <section className="section" aria-labelledby="delivery-heading">
        <Reveal>
          <Eyebrow>{t("home.deliveryEyebrow")}</Eyebrow>
          <h2 id="delivery-heading" className="h2"><ScrambleText text={t("home.deliveredTitle")} /></h2>
        </Reveal>
        <Stagger className="mt-2 grid gap-4 md:grid-cols-3">
          <StaggerItem className="h-full">
            <div className="card-flat h-full shadow-depth1">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-brand/10 text-brand"><Truck className="h-5 w-5" aria-hidden="true" /></span>
              <h3 className="mt-3 font-display text-base font-bold">{t("home.deliveryAcross")}</h3>
              <p className="mt-1 text-sm text-ink-muted">
                {minFee != null ? t("home.deliveryFees", { fee: money(minFee), eta: minEta != null ? ` · ${t("home.aboutDays", { n: minEta })}` : "" }) : t("home.deliveryDefault")}
              </p>
              <Link to="/support#delivery" className="link mt-3 inline-block text-xs">{t("home.deliveryDetails")}</Link>
            </div>
          </StaggerItem>
          <StaggerItem className="h-full">
            <div className="card-flat h-full shadow-depth1">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-accent/20 text-ink"><Wallet className="h-5 w-5" aria-hidden="true" /></span>
              <h3 className="mt-3 font-display text-base font-bold">{t("home.payYourWay")}</h3>
              <div className="mt-2 flex flex-wrap gap-1.5 text-xs font-semibold">
                {["MTN_MOMO", "AIRTEL_MONEY", "BANK_TRANSFER", ...(codAvailable ? ["COD"] : [])].map((m) => <span key={m} className="rounded-control bg-elevated px-2.5 py-1.5">{words(m)}</span>)}
              </div>
              <p className="mt-2 text-xs text-ink-muted">{t("home.payNote")}</p>
            </div>
          </StaggerItem>
          <StaggerItem className="h-full">
            <div className="card-flat h-full shadow-depth1">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-brand/10 text-brand"><ShieldCheck className="h-5 w-5" aria-hidden="true" /></span>
              <h3 className="mt-3 font-display text-base font-bold">{t("home.trackTitle")}</h3>
              <p className="mt-1 text-sm text-ink-muted">{t("home.trackText")}</p>
              <Link to="/account?tab=orders" className="link mt-3 inline-block text-xs">{t("home.myOrders")}</Link>
            </div>
          </StaggerItem>
        </Stagger>
      </section>

      {/* Services */}
      <section id="services" className="section scroll-mt-28" aria-labelledby="services-heading">
        <Reveal>
          <Eyebrow>{t("home.servicesEyebrow")}</Eyebrow>
          <h2 id="services-heading" className="h2">{t("home.servicesTitle")}</h2>
          <p className="max-w-xl text-sm text-ink-muted">{t("home.servicesSub")}</p>
        </Reveal>
        <Scroll3D className="mt-6">
          <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SERVICES.map((s) => <StaggerItem key={s.key} className="h-full"><ServiceCard service={{ ...s, desc: t(`home.svc.${s.key}`) }} /></StaggerItem>)}
          </Stagger>
        </Scroll3D>
      </section>

      <FaqSection />

      {/* Contact */}
      <section className="section pb-4" aria-labelledby="contact-heading">
        <Reveal className="card bg-elevated p-6 md:p-8">
          <Eyebrow>{t("home.contactEyebrow")}</Eyebrow>
          <h2 id="contact-heading" className="h2">{t("home.contactTitle")}</h2>
          <p className="max-w-xl text-sm">{t("home.contactText")}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            {phone && <a href={`tel:${phone.replace(/\s/g, "")}`} className="btn-primary"><Phone className="h-4 w-4" aria-hidden="true" /> {t("home.callUs", { phone })}</a>}
            {phone && <a href={waLink} target="_blank" rel="noreferrer" className="btn-outline"><MessageCircle className="h-4 w-4" aria-hidden="true" /> WhatsApp</a>}
            <Link to="/contact" className="btn-outline">{t("home.contactPage")}</Link>
            <Link to="/services" className="btn-ghost">{t("home.requestService")}</Link>
          </div>
          {settings.business_address && <p className="mt-4 text-sm text-ink-muted">{settings.business_address}</p>}
        </Reveal>
      </section>

      {/* Floating WhatsApp / call button */}
      {phone && (
        <div className="float-contact fixed bottom-24 right-5 z-dropdown flex flex-col gap-2 lg:bottom-6">
          <a href={waLink} target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp"
            className="flex h-12 w-12 items-center justify-center rounded-full bg-brand text-on-brand shadow-e3 transition hover:brightness-95 active:scale-95"><MessageCircle className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" /></a>
          <a href={`tel:${phone.replace(/\s/g, "")}`} aria-label="Call Baraka"
            className="flex h-12 w-12 items-center justify-center rounded-full border border-line bg-card text-ink shadow-e3 transition hover:bg-elevated active:scale-95"><Phone className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" /></a>
        </div>
      )}

    </motion.div>
  );
}

/** Service card: icon, title, short description, price note and button. No photos. */
function ServiceCard({ service }) {
  const { t } = useTranslation();
  const Icon = service.icon;
  return (
    <TiltCard max={8} className="rounded-card h-full">
      <article className="group flex h-full flex-col rounded-card border border-line bg-card p-5 shadow-depth1 transition-shadow duration-300 hover:shadow-depth3">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-brand transition-transform duration-300 group-hover:-translate-y-0.5"><Icon className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" /></div>
        <h3 className="mt-4 font-display text-base font-bold">{service.title}</h3>
        <p className="mt-1 flex-1 text-sm leading-relaxed text-ink-muted">{service.desc}</p>
        <p className="mt-3 text-sm font-bold text-ink">{t("home.servicePrice")}</p>
        <p className="mt-0.5 text-xs font-medium text-ink-muted">{t("home.servicePriceSub")}</p>
        <Link to={service.slug ? `/services?service=${service.slug}` : "/services"} className="btn-primary btn-sm mt-4 self-start">{t("home.serviceBook")}</Link>
      </article>
    </TiltCard>
  );
}

