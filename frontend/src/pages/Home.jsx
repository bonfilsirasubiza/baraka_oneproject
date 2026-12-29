import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Building2, Cog, FileText, Flashlight, Landmark, Lightbulb, MessageCircle, Phone,
  PlugZap, BatteryCharging, Radio, Receipt, ShieldCheck, ShoppingBag, SlidersHorizontal, Smartphone, Truck, Wallet, Zap } from "lucide-react";
import { useApi } from "../lib/api";
import { cn } from "../lib/cn";
import ProductCard from "../components/ProductCard";
import HeroBold from "../components/HeroBold";
import { Reveal, Stagger, StaggerItem } from "../components/Reveal";
import { FaqSection, TestimonialsSection } from "../components/HomeSections";
import { FlashSaleStrip } from "../components/FlashSale";
import Carousel3D from "../components/effects/Carousel3D";
import ImageTrail from "../components/effects/ImageTrail";
import Scroll3D from "../components/effects/Scroll3D";
import { Empty, Eyebrow } from "../components/ui";
import TiltCard from "../components/TiltCard";
import SmartImage from "../components/SmartImage";
import Seo from "../components/Seo";
import ScrambleText from "../components/effects/ScrambleText";
import { CATEGORY_IMAGES } from "../data/images";
import { money } from "../lib/format";

/* Kept electronics only — icons and labels for the category chips. */
const CATEGORY_META = {
  smartphones: { icon: Smartphone, label: "Telephones" },
  radios: { icon: Radio, label: "Radios" },
  telecommands: { icon: SlidersHorizontal, label: "Telecommands" },
  "solar-led-lights": { icon: Lightbulb, label: "Solar lights" },
  torches: { icon: Flashlight, label: "Torches" },
  "multi-sockets": { icon: PlugZap, label: "Multi-sockets" },
  "power-banks": { icon: BatteryCharging, label: "Power banks" },
};

/* The eight services. Kept in sync with the database; easy to extend. */
const SERVICES = [
  { key: "irembo", name: "Irembo", title: "Irembo", desc: "Online applications help.", icon: FileText },
  { key: "rra", name: "RRA", title: "RRA", desc: "Declaration and payment.", icon: Receipt },
  { key: "rdb", name: "RDB", title: "RDB", desc: "Business registration and more.", icon: Building2 },
  { key: "rssb", name: "RSSB", title: "RSSB", desc: "Social security help.", icon: ShieldCheck },
  { key: "rura", name: "RURA", title: "RURA", desc: "Motorcycle authorisation and more.", icon: Cog },
  { key: "bank", name: "Bank Agent", title: "Bank Agent", desc: "BK, BPR, Equity, I&M and others.", icon: Landmark },
  { key: "momo", name: "Mobile Money", title: "Mobile Money", desc: "Mobile Money help.", icon: Wallet },
  { key: "utility", name: "Utility bills", title: "Utility bills", desc: "REG electricity and WASAC water bills.", icon: Zap },
];

export default function Home() {
  const storeQ = useApi("/public/store");
  const store = storeQ.data || {};
  const settings = useMemo(() => Object.fromEntries((store.settings || []).map((s) => [s.key, s.value])), [store.settings]);
  const phone = settings.business_phone || "";
  const featured = useMemo(() => (store.featured || []).slice(0, 4), [store.featured]);
  const latest = useMemo(() => (store.latest || []).filter((p) => !featured.some((f) => f.id === p.id)).slice(0, 6), [store.latest, featured]);
  const bestSellers = useMemo(() => (store.bestSellers || []).slice(0, 4), [store.bestSellers]);
  const brands = store.brands || [];
  const testimonials = store.testimonials || [];
  const showcaseImages = useMemo(() => Object.values(CATEGORY_IMAGES).map((c) => ({ src: c.image })), []);
  const categories = useMemo(() => (store.categories || []).filter((c) => CATEGORY_IMAGES[c.slug] || CATEGORY_META[c.slug]), [store.categories]);
  const zones = store.zones || [];
  const minFee = zones.length ? Math.min(...zones.map((z) => Number(z.fee))) : null;
  const minEta = zones.length ? Math.min(...zones.map((z) => Number(z.etaDays))) : null;
  const codAvailable = zones.some((z) => z.codAllowed);

  const [chip, setChip] = useState("All");
  const catalogueQ = useApi("/products", { size: 24 }, { staleTime: 60_000 });
  const catalogue = useMemo(() => catalogueQ.data?.items || [], [catalogueQ.data]);

  const chips = useMemo(() => {
    const cats = categories.length ? categories : Object.keys(CATEGORY_META).map((slug) => ({ slug, name: CATEGORY_META[slug].label }));
    return ["All", ...cats.map((c) => c.slug)];
  }, [categories]);

  const shownFeatured = useMemo(() => {
    if (chip === "All") {
      /* Always show 4 real products: featured first, then other published products. */
      const list = [...featured];
      for (const p of catalogue) {
        if (list.length >= 4) break;
        if (!list.some((x) => x.id === p.id)) list.push(p);
      }
      return list.slice(0, 4);
    }
    const cat = (store.categories || []).find((c) => c.slug === chip);
    const inCat = catalogue.filter((p) => (cat && (p.categoryId === cat.id || p.category === cat.name)) || p.categorySlug === chip);
    return inCat.length ? inCat.slice(0, 4) : featured.filter((p) => p.categorySlug === chip || p.category === cat?.name);
  }, [chip, featured, catalogue, store.categories]);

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
        description="Shop phones, radios, solar lights, power banks and more at BARAKA RWANDA. Delivery across Rwanda. MTN MoMo, Airtel Money and cash on delivery."
        path="/"
        jsonLd={jsonLd}
      />

      {/* Hero: dark-to-primary green panel, one headline, one main button and a 3D product stage */}
      <div className="-mt-6"><HeroBold /></div>

      {/* Live limited-time offer strip (hidden when no timed offer is live) */}
      <FlashSaleStrip campaigns={store.promotions} className="mt-6" />

      {/* Categories */}
      <section className="section" aria-labelledby="categories-heading">
        <Reveal>
          <Eyebrow>Shop by category</Eyebrow>
          <h2 id="categories-heading" className="h2"><ScrambleText text="Find what you need" /></h2>
        </Reveal>
        {storeQ.isPending ? (
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <div key={i} className="skeleton h-32 rounded-card" />)}</div>
        ) : categories.length > 0 ? (
          <Stagger className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {categories.slice(0, 4).map((c) => {
              const img = CATEGORY_IMAGES[c.slug];
              const Icon = CATEGORY_META[c.slug]?.icon ?? ShoppingBag;
              return (
                <StaggerItem key={c.id}>
                  <Link to={`/shop?category=${c.id}`} className="group relative flex h-48 items-end overflow-hidden rounded-card border border-line bg-elevated shadow-e1 transition hover:-translate-y-0.5 hover:shadow-depth2 sm:h-60">
                    {img ? (
                      <SmartImage src={img.image} fallback={img.fallback} alt={img.alt} fit="contain" className="absolute inset-0 h-full w-full" imgClassName="p-3 pb-10 transition duration-500 group-hover:scale-105 sm:p-4 sm:pb-12" />
                    ) : (
                      <span className="absolute inset-0 grid place-items-center"><Icon className="h-10 w-10 text-brand" aria-hidden="true" /></span>
                    )}
                    <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                    <span className="relative z-10 flex w-full items-center gap-2 p-3 text-sm font-bold text-white">
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />{c.name}
                      <ArrowRight className="ml-auto h-4 w-4 transition group-hover:translate-x-0.5" aria-hidden="true" />
                    </span>
                  </Link>
                </StaggerItem>
              );
            })}
          </Stagger>
        ) : (
          <Empty className="mt-5" icon={ShoppingBag} message="Categories will appear here when products are published." action={<Link to="/shop" className="btn-primary btn-sm">Browse shop</Link>} />
        )}
      </section>

      {/* Featured products */}
      <section id="featured" className="section" aria-labelledby="featured-heading">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div><Eyebrow>Shop</Eyebrow><h2 id="featured-heading" className="h2"><ScrambleText text="Featured products" /></h2><p className="text-sm text-ink-muted">A short selection. Use the chips to filter quickly.</p></div>
            <Link to="/shop" className="btn-outline btn-sm">View all products <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
          </div>
          <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Filter featured products by category">
            {chips.map((slug) => {
              const meta = CATEGORY_META[slug]; const Icon = meta?.icon;
              const label = slug === "All" ? "All" : (meta?.label || categories.find((c) => c.slug === slug)?.name || slug);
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
          <div className="mt-6 grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-4" role="status" aria-label="Loading featured products">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="card-flat overflow-hidden p-0"><div className="skeleton aspect-square w-full rounded-none" /><div className="space-y-2 p-3"><div className="skeleton h-4 w-2/3" /><div className="skeleton h-4 w-1/3" /><div className="skeleton h-9 w-full" /></div></div>
            ))}
          </div>
        )}
        {storeQ.isError && !featured.length && (
          <div className="mt-6 rounded-card border border-line bg-elevated p-5 text-sm" role="alert">
            <p className="font-semibold">We could not load the featured products.</p>
            <p className="mt-1 text-ink-muted">Check your connection and try again.</p>
            <button type="button" className="btn-outline btn-sm mt-3" onClick={() => storeQ.refetch()}>Try again</button>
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
          <Empty className="mt-6" icon={ShoppingBag} message="No products have been published yet. Check back soon." />
        )}
      </section>





      {/* New arrivals: 3D carousel with swipe, arrows and keyboard */}
      {latest.length > 0 && (
        <section className="section" aria-labelledby="new-arrivals-heading">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div><Eyebrow>Just in</Eyebrow><h2 id="new-arrivals-heading" className="h2"><ScrambleText text="New arrivals" /></h2></div>
              <Link to="/shop?sort=new" className="btn-outline btn-sm">See all <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
            </div>
          </Reveal>
          <Carousel3D items={latest} ariaLabel="New arrivals carousel" className="mt-4" renderItem={(p) => <ProductCard p={p} />} />
        </section>
      )}

      {/* Best sellers from real orders */}
      {bestSellers.length > 0 && (
        <section className="section" aria-labelledby="best-sellers-heading">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div><Eyebrow>Popular</Eyebrow><h2 id="best-sellers-heading" className="h2"><ScrambleText text="Best sellers" /></h2></div>
              <Link to="/shop?sort=popular" className="btn-outline btn-sm">Shop best sellers <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
            </div>
          </Reveal>
          <div className="mt-5 grid grid-cols-1 items-stretch gap-3 min-[480px]:grid-cols-2 sm:gap-4 lg:grid-cols-4">
            {bestSellers.map((p) => <ProductCard key={p.id} p={p} />)}
          </div>
        </section>
      )}

      {/* Editorial showcase with pointer image trail (tap on phones) */}
      <section className="section" aria-labelledby="showcase-heading">
        <ImageTrail images={showcaseImages} className="rounded-modal border border-line bg-elevated shadow-e1">
          <div className="relative z-10 flex flex-col items-start gap-4 p-6 sm:p-10 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <Eyebrow>In the shop</Eyebrow>
              <h2 id="showcase-heading" className="h2 mb-0">Phones, lights, power and more.</h2>
              <p className="mt-2 max-w-lg text-sm text-ink-muted">Run your pointer over this panel to see real product photos. On a phone, tap the panel.</p>
            </div>
            <Link to="/shop" className="btn-primary">Browse the shop <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
          </div>
        </ImageTrail>
      </section>

      {/* Brands we sell */}
      {brands.length > 0 && (
        <section className="section" aria-labelledby="brands-heading">
          <Reveal>
            <Eyebrow>Brands</Eyebrow>
            <h2 id="brands-heading" className="h2"><ScrambleText text="Brands we sell" /></h2>
          </Reveal>
          <div className="mt-4 flex flex-wrap gap-2">
            {brands.map((b) => <Link key={b.id} to={`/shop?brand=${b.id}`} className="chip min-h-11 px-4 text-sm">{b.name}</Link>)}
          </div>
        </section>
      )}

      {/* Real customer stories (shown only when the shop has approved stories) */}
      {testimonials.length > 0 && <TestimonialsSection items={testimonials} />}

      {/* Delivery and payment information */}
      <section className="section" aria-labelledby="delivery-heading">
        <Reveal>
          <Eyebrow>Delivery and payment</Eyebrow>
          <h2 id="delivery-heading" className="h2"><ScrambleText text="Delivered to your door" /></h2>
        </Reveal>
        <Stagger className="mt-2 grid gap-4 md:grid-cols-3">
          <StaggerItem className="h-full">
            <div className="card-flat h-full shadow-depth1">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-brand/10 text-brand"><Truck className="h-5 w-5" aria-hidden="true" /></span>
              <h3 className="mt-3 font-display text-base font-bold">Delivery across Rwanda</h3>
              <p className="mt-1 text-sm text-ink-muted">
                {minFee != null ? `Fees from ${money(minFee)}${minEta != null ? ` · about ${minEta} day(s)` : ""}. ` : ""}The fee and time for your area are shown at checkout before you pay.
              </p>
              <Link to="/support#delivery" className="link mt-3 inline-block text-xs">Delivery details</Link>
            </div>
          </StaggerItem>
          <StaggerItem className="h-full">
            <div className="card-flat h-full shadow-depth1">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-accent/20 text-ink"><Wallet className="h-5 w-5" aria-hidden="true" /></span>
              <h3 className="mt-3 font-display text-base font-bold">Pay your way</h3>
              <div className="mt-2 flex flex-wrap gap-1.5 text-xs font-semibold">
                {["MTN Mobile Money", "Airtel Money", "Bank transfer", ...(codAvailable ? ["Cash on delivery"] : [])].map((m) => <span key={m} className="rounded-control bg-elevated px-2.5 py-1.5">{m}</span>)}
              </div>
              <p className="mt-2 text-xs text-ink-muted">Payments are confirmed on our server. You can also pay cash when you pick up at the store.</p>
            </div>
          </StaggerItem>
          <StaggerItem className="h-full">
            <div className="card-flat h-full shadow-depth1">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-brand/10 text-brand"><ShieldCheck className="h-5 w-5" aria-hidden="true" /></span>
              <h3 className="mt-3 font-display text-base font-bold">Track every order</h3>
              <p className="mt-1 text-sm text-ink-muted">See the status in your account, a delivery code for the rider, an invoice, and easy reorder or return requests.</p>
              <Link to="/account?tab=orders" className="link mt-3 inline-block text-xs">My orders</Link>
            </div>
          </StaggerItem>
        </Stagger>
      </section>

      {/* Services */}
      <section id="services" className="section scroll-mt-28" aria-labelledby="services-heading">
        <Reveal>
          <Eyebrow>Services</Eyebrow>
          <h2 id="services-heading" className="h2">Help with the paperwork, without fixed prices</h2>
          <p className="max-w-xl text-sm text-ink-muted">Price depends on the service you need. Send a request and we confirm the price before any work starts.</p>
        </Reveal>
        <Scroll3D className="mt-6">
          <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SERVICES.map((s) => <StaggerItem key={s.key} className="h-full"><ServiceCard service={s} /></StaggerItem>)}
          </Stagger>
        </Scroll3D>
      </section>

      <FaqSection />

      {/* Contact */}
      <section className="section pb-4" aria-labelledby="contact-heading">
        <Reveal className="card bg-elevated p-6 md:p-8">
          <Eyebrow>Contact</Eyebrow>
          <h2 id="contact-heading" className="h2">Talk to us</h2>
          <p className="max-w-xl text-sm">Questions about a product or a service? Call us, or send a message and we will reply.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            {phone && <a href={`tel:${phone.replace(/\s/g, "")}`} className="btn-primary"><Phone className="h-4 w-4" aria-hidden="true" /> Call {phone}</a>}
            {phone && <a href={waLink} target="_blank" rel="noreferrer" className="btn-outline"><MessageCircle className="h-4 w-4" aria-hidden="true" /> WhatsApp</a>}
            <Link to="/contact" className="btn-outline">Contact page</Link>
            <Link to="/services" className="btn-ghost">Request a service</Link>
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
  const Icon = service.icon;
  return (
    <TiltCard max={8} className="rounded-card h-full">
      <article className="group flex h-full flex-col rounded-card border border-line bg-card p-5 shadow-depth1 transition-shadow duration-300 hover:shadow-depth3">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-brand transition-transform duration-300 group-hover:-translate-y-0.5"><Icon className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" /></div>
        <h3 className="mt-4 font-display text-base font-bold">{service.title}</h3>
        <p className="mt-1 flex-1 text-sm leading-relaxed text-ink-muted">{service.desc}</p>
        <p className="mt-3 text-sm font-bold text-ink">Price confirmed before work</p>
        <p className="mt-0.5 text-xs font-medium text-ink-muted">Tell us what you need. We agree the price first.</p>
        <Link to="/services" className="btn-primary btn-sm mt-4 self-start">Book a service</Link>
      </article>
    </TiltCard>
  );
}

