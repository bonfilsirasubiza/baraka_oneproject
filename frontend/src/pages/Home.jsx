import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight, BadgeCheck, Building2, Cog, FileText, Flashlight, Landmark, Lightbulb, MessageCircle, Phone,
  PlugZap, BatteryCharging, Radio, Receipt, ShieldCheck, ShoppingBag, SlidersHorizontal, Smartphone, Truck, Wallet } from "lucide-react";
import { useApi } from "../lib/api";
import { cn } from "../lib/cn";
import ProductCard from "../components/ProductCard";
import HeroSlideshow from "../components/HeroSlideshow";
import { AnimatedCounter, Reveal, Stagger, StaggerItem } from "../components/Reveal";
import { TestimonialsSection, FaqSection } from "../components/HomeSections";
import { Empty, Eyebrow } from "../components/ui";
import TiltCard from "../components/TiltCard";
import FlipCard from "../components/FlipCard";
import SmartImage from "../components/SmartImage";
import Seo from "../components/Seo";
import MaskReveal from "../components/effects/MaskReveal";
import ImageTrail from "../components/effects/ImageTrail";
import Carousel3D from "../components/effects/Carousel3D";
import Scroll3D from "../components/effects/Scroll3D";
import HalftoneCanvas from "../components/effects/HalftoneCanvas";
import ScrambleText from "../components/effects/ScrambleText";
import { CATEGORY_IMAGES, SERVICE_IMAGES } from "../data/images";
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

/* The seven services. Kept in sync with the database; easy to extend. */
const SERVICES = [
  { key: "irembo", name: "Irembo", title: "Irembo", desc: "Online applications help.", icon: FileText },
  { key: "rra", name: "RRA", title: "RRA", desc: "Declaration and payment.", icon: Receipt },
  { key: "rdb", name: "RDB", title: "RDB", desc: "Business registration and more.", icon: Building2 },
  { key: "rssb", name: "RSSB", title: "RSSB", desc: "Social security help.", icon: ShieldCheck },
  { key: "rura", name: "RURA", title: "RURA", desc: "Motorcycle authorisation and more.", icon: Cog },
  { key: "bank", name: "Bank Agent", title: "Bank Agent", desc: "BK, BPR, Equity, I&M and others.", icon: Landmark },
  { key: "momo", name: "Mobile Money", title: "Mobile Money", desc: "Mobile Money help.", icon: Wallet },
];

const TRUST = [
  { icon: Truck, title: "Fast delivery", text: "Across Rwanda, at checkout." },
  { icon: ShieldCheck, title: "Secure payment", text: "Pay by Mobile Money, bank or cash on delivery." },
  { icon: BadgeCheck, title: "Genuine products", text: "Checked stock from trusted suppliers." },
  { icon: FileText, title: "Seven services", text: "Irembo, RRA, RDB, RSSB, RURA, banks and Mobile Money." },
];

const TRAIL_IMAGES = [
  CATEGORY_IMAGES.smartphones, CATEGORY_IMAGES.radios, CATEGORY_IMAGES["power-banks"], CATEGORY_IMAGES["solar-led-lights"],
  CATEGORY_IMAGES.torches, CATEGORY_IMAGES["multi-sockets"], CATEGORY_IMAGES.telecommands,
].map((i) => ({ src: i.image, alt: i.alt }));

export default function Home() {
  const storeQ = useApi("/public/store");
  const store = storeQ.data || {};
  const settings = useMemo(() => Object.fromEntries((store.settings || []).map((s) => [s.key, s.value])), [store.settings]);
  const phone = settings.business_phone || "";
  const featured = useMemo(() => (store.featured || []).slice(0, 8), [store.featured]);
  const latest = useMemo(() => (store.latest || []).slice(0, 8), [store.latest]);
  const bestSellers = useMemo(() => (store.bestSellers || []).slice(0, 8), [store.bestSellers]);
  const categories = useMemo(() => (store.categories || []).filter((c) => CATEGORY_IMAGES[c.slug] || CATEGORY_META[c.slug]), [store.categories]);
  const zones = store.zones || [];
  const minFee = zones.length ? Math.min(...zones.map((z) => Number(z.fee))) : null;
  const minEta = zones.length ? Math.min(...zones.map((z) => Number(z.etaDays))) : null;
  const codAvailable = zones.some((z) => z.codAllowed);
  const testimonials = useMemo(() => (store.content || [])
    .filter((c) => String(c.slot || "").toUpperCase() === "TESTIMONIAL" && c.body)
    .map((c) => ({ name: c.title || "Customer", place: c.subtitle || "", text: c.body, rating: Number(c.rating ?? 0) })), [store.content]);
  const stats = store.stats || {};
  const productsTotal = storeQ.isSuccess ? (store.productsTotal ?? featured.length) : 0;

  const [chip, setChip] = useState("All");
  const catalogueQ = useApi("/products", { size: 24 }, { staleTime: 60_000 });
  const catalogue = useMemo(() => catalogueQ.data?.items || [], [catalogueQ.data]);

  const chips = useMemo(() => {
    const cats = categories.length ? categories : Object.keys(CATEGORY_META).map((slug) => ({ slug, name: CATEGORY_META[slug].label }));
    return ["All", ...cats.map((c) => c.slug)];
  }, [categories]);

  const shownFeatured = useMemo(() => {
    if (chip === "All") return featured;
    const cat = (store.categories || []).find((c) => c.slug === chip);
    const inCat = catalogue.filter((p) => (cat && (p.categoryId === cat.id || p.category === cat.name)) || p.categorySlug === chip);
    return inCat.length ? inCat.slice(0, 8) : featured.filter((p) => p.categorySlug === chip || p.category === cat?.name);
  }, [chip, featured, catalogue, store.categories]);

  const newArrivals = useMemo(() => {
    const seen = new Set();
    return [...latest, ...catalogue].filter((p) => { if (!p?.id || seen.has(p.id)) return false; seen.add(p.id); return true; }).slice(0, 4);
  }, [latest, catalogue]);

  const carouselItems = useMemo(() => (bestSellers.length ? bestSellers : latest.length ? latest : catalogue).slice(0, 7), [bestSellers, latest, catalogue]);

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
    <div>
      <Seo
        title="Electronics & digital services in Rwanda"
        description="Shop phones, radios, solar lights, power banks and more at BARAKA RWANDA. Delivery across Rwanda. MTN MoMo, Airtel Money and cash on delivery."
        path="/"
        jsonLd={jsonLd}
      />

      {/* Hero: photo + fluid simulation + Shop button */}
      <div className="-mx-4 -mt-6 sm:-mx-6 lg:-mx-8"><HeroSlideshow /></div>

      {/* Stats: only shown when real counts exist */}
      {(Number(stats.customers || 0) > 0 || Number(stats.servicesDone || 0) > 0 || Number(productsTotal || 0) > 0) && (
        <section aria-label="Baraka in numbers" className="mt-8">
          <Stagger className="grid grid-cols-3 gap-3">
            {[
              [stats.customers, "+", "Customers served"],
              [stats.servicesDone, "+", "Services done"],
              [productsTotal, "", "Products"],
            ].map(([value, suffix, label]) => (
              <StaggerItem key={label} className="card-flat py-4 text-center">
                <p className="font-display text-xl font-extrabold text-brand sm:text-2xl"><AnimatedCounter value={Number(value || 0)} suffix={suffix} /></p>
                <p className="mt-1 text-2xs font-semibold uppercase tracking-wide text-ink-muted sm:text-xs">{label}</p>
              </StaggerItem>
            ))}
          </Stagger>
        </section>
      )}

      {/* Categories */}
      <section className="section" aria-labelledby="categories-heading">
        <Reveal>
          <Eyebrow>Shop by category</Eyebrow>
          <h2 id="categories-heading" className="h2"><ScrambleText text="Find what you need" /></h2>
        </Reveal>
        {storeQ.isPending ? (
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <div key={i} className="skeleton h-32 rounded-card" />)}</div>
        ) : categories.length > 0 ? (
          <Stagger className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {categories.slice(0, 8).map((c) => {
              const img = CATEGORY_IMAGES[c.slug];
              const Icon = CATEGORY_META[c.slug]?.icon ?? ShoppingBag;
              return (
                <StaggerItem key={c.id}>
                  <Link to={`/shop?category=${c.id}`} className="group relative flex h-32 items-end overflow-hidden rounded-card border border-line bg-elevated shadow-e1 transition hover:-translate-y-0.5 hover:shadow-depth2 sm:h-36">
                    {img ? (
                      <SmartImage src={img.image} fallback={img.fallback} alt={img.alt} className="absolute inset-0 h-full w-full" imgClassName="transition duration-500 group-hover:scale-105" />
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
      <section className="section" aria-labelledby="featured-heading">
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
          <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4" role="status" aria-label="Loading featured products">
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
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            <AnimatePresence mode="popLayout">
              {shownFeatured.slice(0, 8).map((p) => (
                <motion.div key={p.id} layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.25 }} className="group relative">
                  <ProductCard p={p} />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        ) : !storeQ.isLoading && !storeQ.isError && (
          <Empty className="mt-6" icon={ShoppingBag} message="No products have been published yet. Check back soon." />
        )}
      </section>

      {/* Image trail showcase */}
      <section className="section" aria-labelledby="trail-heading">
        <ImageTrail images={TRAIL_IMAGES} className="rounded-modal border border-line bg-elevated">
          <div className="relative z-[1] grid gap-6 p-6 sm:p-10 lg:grid-cols-[1fr_auto] lg:items-center">
            <MaskReveal>
              <Eyebrow>Showcase</Eyebrow>
              <h2 id="trail-heading" className="h2 max-w-xl"><ScrambleText text="Move your pointer. See what we sell." /></h2>
              <p className="max-w-lg text-sm text-ink-muted sm:text-base">Phones, radios, solar lights, torches, power banks and more. On a phone, tap the panel to flip through product photos.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link to="/shop" className="btn-primary">Shop all products <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
                <Link to="/shop?sort=new" className="btn-outline">New arrivals</Link>
              </div>
            </MaskReveal>
            <div className="hidden gap-2 lg:grid lg:grid-cols-2" aria-hidden="true">
              {TRAIL_IMAGES.slice(0, 4).map((img, i) => (
                <div key={i} className="h-24 w-36 overflow-hidden rounded-card border border-line bg-card shadow-e1">
                  <SmartImage src={img.src} alt="" className="h-full w-full" />
                </div>
              ))}
            </div>
          </div>
        </ImageTrail>
      </section>

      {/* 3D carousel: best sellers / latest */}
      {carouselItems.length > 1 && (
        <section className="section" aria-labelledby="carousel-heading">
          <Reveal>
            <Eyebrow>{bestSellers.length ? "Best sellers" : "Popular now"}</Eyebrow>
            <h2 id="carousel-heading" className="h2"><ScrambleText text="Swipe through the shelf" /></h2>
            <p className="text-sm text-ink-muted">Swipe, use the arrows or the keyboard arrow keys.</p>
          </Reveal>
          <Carousel3D
            className="mt-4"
            ariaLabel="Product carousel"
            items={carouselItems}
            renderItem={(p) => <ProductCard p={p} />}
          />
        </section>
      )}

      {/* New arrivals */}
      {newArrivals.length > 0 && (
        <section className="section" aria-labelledby="new-heading">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div><Eyebrow>Just in</Eyebrow><h2 id="new-heading" className="h2">New arrivals</h2></div>
              <Link to="/shop?sort=new" className="btn-outline btn-sm">See what is new <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
            </div>
          </Reveal>
          <MaskReveal className="mt-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {newArrivals.map((p) => <ProductCard key={p.id} p={p} />)}
            </div>
          </MaskReveal>
        </section>
      )}

      {/* Why Baraka with scroll-driven 3D and halftone shader */}
      <section className="section" aria-labelledby="why-heading">
        <Reveal>
          <Eyebrow>Why Baraka</Eyebrow>
          <h2 id="why-heading" className="h2"><ScrambleText text="Why choose Baraka" /></h2>
        </Reveal>
        <Scroll3D className="mt-2">
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <Stagger className="grid gap-4 sm:grid-cols-2">
              {TRUST.map((t) => {
                const Icon = t.icon;
                return (
                  <StaggerItem key={t.title} className="h-full">
                    <FlipCard
                      label={t.title}
                      front={(<>
                        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand/10 text-brand"><Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" /></div>
                        <h3 className="mt-4 font-display text-base font-bold">{t.title}</h3>
                        <p className="mt-auto text-xs font-semibold text-ink-muted">Tap or press Enter to see more</p>
                      </>)}
                      back={(<>
                        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-card text-brand"><Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" /></div>
                        <h3 className="mt-4 font-display text-base font-bold">{t.title}</h3>
                        <p className="mt-1 flex-1 text-sm leading-relaxed text-ink-muted">{t.text}</p>
                        <p className="text-xs font-semibold text-ink-muted">Tap again to flip back</p>
                      </>)}
                    />
                  </StaggerItem>
                );
              })}
            </Stagger>
            <MaskReveal className="relative overflow-hidden rounded-card border border-line bg-card p-5">
              <div className="absolute inset-0 opacity-70" aria-hidden="true"><HalftoneCanvas className="h-full w-full" /></div>
              <div className="relative flex h-full flex-col justify-end">
                <p className="text-2xs font-bold uppercase tracking-wider text-brand">Baraka promise</p>
                <p className="mt-2 font-display text-2xl font-extrabold leading-tight text-ink">Honest stock. Honest prices. Real help.</p>
                <p className="mt-2 text-sm text-ink-muted">Stock is shown from our real inventory. Reviews come only from customers who received the product.</p>
                <Link to="/returns" className="btn-outline btn-sm mt-4 self-start">Read our return policy</Link>
              </div>
            </MaskReveal>
          </div>
        </Scroll3D>
      </section>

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
        <Stagger className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SERVICES.map((s) => <StaggerItem key={s.key} className="h-full"><ServiceCard service={s} /></StaggerItem>)}
        </Stagger>
      </section>

      <TestimonialsSection items={testimonials} />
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

    </div>
  );
}

function ServiceCard({ service }) {
  const Icon = service.icon;
  const img = SERVICE_IMAGES[service.name];
  return (
    <TiltCard max={8} className="rounded-card">
      <article className="group flex h-full flex-col overflow-hidden rounded-card border border-line bg-card shadow-depth1 transition-shadow duration-300 hover:shadow-depth3">
        {img && (
          <div className="relative h-28 overflow-hidden bg-elevated">
            <SmartImage src={img.image} fallback={img.fallback} alt={img.alt} className="h-full w-full" imgClassName="transition duration-500 group-hover:scale-105" />
          </div>
        )}
        <div className="flex flex-1 flex-col p-5">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand/10 text-brand transition-transform duration-300 group-hover:-translate-y-0.5"><Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" /></div>
          <h3 className="mt-4 font-display text-base font-bold">{service.title}</h3>
          <p className="mt-1 text-sm text-ink-muted">{service.desc}</p>
          <p className="mt-2 text-xs font-medium text-ink-muted">Price depends on the service you need</p>
          <Link to="/services" className="btn-outline btn-sm mt-4 self-start">Request service</Link>
        </div>
      </article>
    </TiltCard>
  );
}

