import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight, Building2, Cog, FileText, Landmark, Megaphone, Receipt, ShieldCheck, ShoppingBag, Sparkles, Truck, Wallet, Zap } from "lucide-react";
import { errorText, useApi } from "../lib/api";
import ProductCard from "../components/ProductCard";
import HeroBold from "../components/HeroBold";
import { Reveal, Stagger, StaggerItem } from "../components/Reveal";
import { Countdown, timedPromotions } from "../components/FlashSale";
import { Empty, ErrorState, Eyebrow, ProductSkeleton } from "../components/ui";
import TiltCard from "../components/TiltCard";
import Seo from "../components/Seo";
import { HomeSkeleton } from "../components/PageSkeletons";
import { FaqSection } from "../components/HomeSections";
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
