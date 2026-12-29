import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, Mail, MessageCircle, Phone, RotateCcw, ShieldCheck, FileText, HelpCircle, ShoppingBag, Sparkles } from "lucide-react";
import { useApi } from "../lib/api";
import { cn } from "../lib/cn";
import { ArrowRight, CheckCircle2, Truck, Wallet } from "lucide-react";
import Seo from "../components/Seo";
import { FaqAccordion } from "../components/HomeSections";
import { Eyebrow } from "../components/ui";
import MaskReveal from "../components/effects/MaskReveal";

function Shell({ eyebrow, title, description, children, seoPath }) {
  return (
    <>
      <Seo title={title} description={description} path={seoPath} />
      <div className="mx-auto max-w-3xl">
        <nav aria-label="Breadcrumb" className="mb-3 text-xs text-ink-muted">
          <Link to="/" className="hover:text-brand">Home</Link> <span aria-hidden="true">/</span> <span className="font-semibold text-ink">{title}</span>
        </nav>
        <MaskReveal>
          <Eyebrow>{eyebrow}</Eyebrow>
          <h1 className="h1">{title}</h1>
          <p className="mt-2 text-base text-ink-muted sm:text-lg">{description}</p>
        </MaskReveal>
        <div className="mt-8 space-y-5">{children}</div>
      </div>
    </>
  );
}

const Block = ({ icon: Icon, title, children }) => (
  <section className="card-flat text-sm shadow-depth1">
    <h2 className="mb-2 flex items-center gap-2 text-base font-bold"><Icon className="h-5 w-5 text-brand" aria-hidden="true" />{title}</h2>
    <div className="space-y-2 leading-relaxed text-ink-muted">{children}</div>
  </section>
);

export function Faq() {
  return (
    <Shell eyebrow="Help" title="Frequently asked questions" description="Short answers about orders, delivery, payments, warranty and our services." seoPath="/faq">
      <FaqAccordion />
      <p className="text-center text-sm text-ink-muted">Still need help? <Link to="/support" className="link">Contact support</Link>.</p>
    </Shell>
  );
}

export function Returns() {
  return (
    <Shell eyebrow="Policy" title="Returns and refunds" description="How to return a product, what we accept and how refunds are paid." seoPath="/returns">
      <Block icon={RotateCcw} title="Return a product">
        <p>You can request a return from the order page after the order is marked as delivered. Go to <Link to="/account?tab=orders" className="link">My orders</Link>, open the order and choose <strong>Request a return</strong>.</p>
        <p>Products must be in the condition you received them, with the box, charger and accessories for phones, radios, lights and power banks.</p>
      </Block>
      <Block icon={CheckCircle2} title="When we accept a return">
        <ul className="list-inside list-disc space-y-1">
          <li>The product arrived damaged or does not work as described.</li>
          <li>A wrong item was delivered.</li>
          <li>The fault is covered by the stated warranty.</li>
        </ul>
        <p>Physical damage caused after delivery, water damage, or a product repaired by a third party is not covered unless the warranty says so.</p>
      </Block>
      <Block icon={Wallet} title="Refunds">
        <p>A refund is approved by our team after the product is checked. The money goes back through the same payment method (MTN Mobile Money, Airtel Money, bank transfer, or cash at the store).</p>
        <p>Approval and payment timing are confirmed by our team on your return request.</p>
      </Block>
      <Block icon={ShieldCheck} title="Warranty">
        <p>Warranty length is shown on each product page. Keep your receipt or invoice. Open a support ticket or use the warranty check on the <Link to="/support" className="link">Support page</Link>.</p>
      </Block>
    </Shell>
  );
}

export function Privacy() {
  return (
    <Shell eyebrow="Policy" title="Privacy" description="What data we collect, why we need it and the choices you have." seoPath="/privacy">
      <Block icon={ShieldCheck} title="Data we collect">
        <p>Your name, phone number, email and delivery address when you create an account, place an order or send a service request.</p>
        <p>We never ask for passwords or PINs for Irembo, RRA, RSSB or any other account. Do not send them to us.</p>
      </Block>
      <Block icon={FileText} title="How we use your data">
        <p>To confirm and deliver your order, process payments, handle returns and support, and to run service requests you send us.</p>
        <p>We do not sell your personal data. Email offers are sent only if you tick the consent box, and you can opt out at any time.</p>
      </Block>
      <Block icon={CheckCircle2} title="Your choices">
        <p>In <Link to="/account?tab=profile" className="link">Profile &amp; privacy</Link> you can download your data or delete your account. Sales records are kept without your login identity where the law requires it.</p>
      </Block>
      <Block icon={MessageCircle} title="Cookies and analytics">
        <p>We use no advertising cookies. Our cart is stored in your browser. Privacy-friendly analytics, if enabled, count page views, cart adds and completed orders without cookies or personal details, and respect your browser Do Not Track choice.</p>
      </Block>
    </Shell>
  );
}

export function Terms() {
  return (
    <Shell eyebrow="Terms" title="Terms of service" description="The rules for buying products and asking for help with services." seoPath="/terms">
      <Block icon={FileText} title="Orders and prices">
        <p>Prices are in Rwandan francs (RWF) and include VAT where applicable. Stock, discounts and totals are confirmed on our server when you place the order.</p>
        <p>If a price or stock changed before you submitted, we tell you before you pay and you can review the order again.</p>
      </Block>
      <Block icon={Truck} title="Delivery">
        <p>Delivery fees and times depend on your zone and are shown at checkout. Give the delivery code to the rider only after you have received your goods.</p>
      </Block>
      <Block icon={HelpCircle} title="Digital services">
        <p>BARAKA helps you with online services as a private business. We are not an official government platform and not an official representative of Irembo, RRA, RDB, RSSB, RURA or any government institution.</p>
        <p>The price for help depends on the service you need. We confirm it with you before any work starts. Official fees charged by institutions are separate.</p>
      </Block>
      <Block icon={ShieldCheck} title="Accounts">
        <p>Keep your password private. Tell us at once if you think someone else used your account. We can suspend accounts that are used for fraud.</p>
      </Block>
    </Shell>
  );
}

export function Contact() {
  const storeQ = useApi("/public/store", null, { staleTime: 300_000 });
  const settings = useMemo(() => Object.fromEntries((storeQ.data?.settings || []).map((s) => [s.key, s.value])), [storeQ.data]);
  const phone = settings.business_phone || "";
  const wa = phone ? `https://wa.me/${phone.replace(/[^0-9]/g, "")}` : "";
  return (
    <Shell eyebrow="Contact" title="Contact us" description="Call us, write on WhatsApp or send a support ticket. We reply during working hours." seoPath="/contact">
      <div className="grid gap-4 sm:grid-cols-2">
        <MaskReveal className="card-flat shadow-depth1">
          <h2 className="flex items-center gap-2 text-base font-bold"><Phone className="h-5 w-5 text-brand" aria-hidden="true" />Call us</h2>
          {phone ? <a href={`tel:${phone.replace(/\s/g, "")}`} className="btn-primary btn-sm mt-3">{phone}</a> : <p className="mt-2 text-sm text-ink-muted">Phone number is being updated. Open a support ticket and we will call you.</p>}
        </MaskReveal>
        <MaskReveal delay={0.08} className="card-flat shadow-depth1">
          <h2 className="flex items-center gap-2 text-base font-bold"><MessageCircle className="h-5 w-5 text-brand" aria-hidden="true" />WhatsApp</h2>
          {wa ? <a href={wa} target="_blank" rel="noreferrer" className="btn-outline btn-sm mt-3">Chat on WhatsApp</a> : <p className="mt-2 text-sm text-ink-muted">WhatsApp is available when a business phone number is set.</p>}
        </MaskReveal>
        <MaskReveal delay={0.16} className="card-flat shadow-depth1 sm:col-span-2">
          <h2 className="flex items-center gap-2 text-base font-bold"><Mail className="h-5 w-5 text-brand" aria-hidden="true" />Messages and tickets</h2>
          <p className="mt-2 text-sm text-ink-muted">Open a ticket on the <Link to="/support" className="link">Support page</Link> and we will reply there. Signed-in customers can also send messages on each service request.</p>
          {settings.business_address && <p className="mt-2 text-sm text-ink-muted">{settings.business_address}</p>}
          <Link to="/support" className="btn-outline btn-sm mt-3">Go to support <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
        </MaskReveal>
      </div>
      <div className="mt-2 grid gap-4 sm:grid-cols-3">
        {[[Truck, "Delivery across Rwanda", "Fees shown at checkout."], [Wallet, "MTN MoMo, Airtel Money", "Or cash on delivery."], [ShieldCheck, "Genuine products", "Warranty shown on each page."]].map(([Icon, t, d]) => (
          <div key={t} className={cn("card-flat text-center shadow-depth1")}>
            <Icon className="mx-auto h-5 w-5 text-brand" aria-hidden="true" />
            <p className="mt-2 text-sm font-bold">{t}</p>
            <p className="text-xs text-ink-muted">{d}</p>
          </div>
        ))}
      </div>
    </Shell>
  );
}

export function About() {
  return (
    <Shell eyebrow="About" title="About BARAKA RWANDA" description="A Rwandan shop for affordable electronics and friendly help with online services." seoPath="/about">
      <Block icon={ShoppingBag} title="What we sell">
        <p>Phones, radios, telecommands, solar LED lights, torches, multi-sockets, power banks and accessories. Every product page shows the real stock, the condition and the price in RWF.</p>
        <p>We deliver across Rwanda. The delivery fee and time for your area are shown at checkout before you pay.</p>
      </Block>
      <Block icon={Sparkles} title="What we help with">
        <p>Irembo, RRA, RDB, RSSB, RURA, bank agent services, Mobile Money and utility bills. Send a request and we confirm the price before any work starts.</p>
        <p>BARAKA is a private assistance service. We are not an official government platform and not an official representative of Irembo, RRA, RSSB, RDB, RURA or any government institution. Official fees paid to institutions are separate.</p>
      </Block>
      <Block icon={ShieldCheck} title="How we work">
        <p>Pay with MTN Mobile Money, Airtel Money or cash on delivery. Payments are confirmed on our server, never only in the browser.</p>
        <p>Your privacy matters. Read the <Link to="/privacy" className="link">privacy policy</Link> and the <Link to="/terms" className="link">terms of service</Link>.</p>
      </Block>
      <Block icon={MessageCircle} title="Talk to us">
        <p>Use the <Link to="/contact" className="link">contact page</Link> or open a ticket on the <Link to="/support" className="link">support page</Link>. We reply during working hours.</p>
      </Block>
    </Shell>
  );
}

export { ChevronDown };
