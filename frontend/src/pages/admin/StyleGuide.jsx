import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, Eye, FileText, Home, Search, ShieldCheck, ShoppingBag, TriangleAlert, Users } from "lucide-react";
import { Badge, Eyebrow, PageHeader } from "../../components/ui";

const swatches = [
  ["Primary (light / dark)", "#0B6E4F / #34D399"],
  ["Accent (light / dark)", "#F5A524 / #FBBF4D"],
  ["Background (light / dark)", "#FAFAF7 / #0F1512"],
  ["Surface (light / dark)", "#FFFFFF / #18211D"],
  ["Text (light / dark)", "#111827 / #F3F4F6"],
  ["Muted (light / dark)", "#4B5563 / #A7B0AA"],
  ["Border (light / dark)", "#E5E7EB / #2A3630"],
  ["Error (light / dark)", "#B42318 / #F97066"],
];

export default function StyleGuide() {
  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Design system" title="Style guide" subtitle="The shared visual rules for BARAKA screens: green primary, amber accent, calm surfaces and readable type in light and dark mode." />

      <section className="card" aria-labelledby="style-colors">
        <h2 id="style-colors" className="h2">Colors</h2>
        <p className="text-sm text-ink-muted">Use tokens only (bg-brand, bg-accent, bg-surface, bg-card, text-ink, text-ink-muted, border-line). Never hard-code hex values in components.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {swatches.map(([label, hex]) => (
            <div key={label} className="flex items-center gap-3 rounded-control border border-line p-3">
              <span className="h-10 w-10 rounded-control border border-line" style={{ background: hex }} aria-hidden="true" />
              <span><span className="block text-sm font-bold">{label}</span><span className="block text-xs text-ink-muted">{hex}</span></span>
            </div>
          ))}
        </div>
      </section>

      <section className="card" aria-labelledby="style-type">
        <h2 id="style-type" className="h2">Typography</h2>
        <h3 className="h1 mt-4">Heading 1 · 36-60px</h3>
        <h4 className="h2 mt-4">Heading 2 · 24-36px</h4>
        <p className="mt-4 text-base font-bold">Body · 16px</p>
        <p className="text-sm text-ink-muted">Labels · 14px, medium weight. Metadata may use 12px when it supports a main action.</p>
      </section>

      <section className="card" aria-labelledby="style-actions">
        <h2 id="style-actions" className="h2">Actions and badges</h2>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button type="button" className="btn-primary">Primary action</button>
          <button type="button" className="btn-outline">Secondary action</button>
          <button type="button" className="btn-ghost">Tertiary action</button>
          <button type="button" className="btn-danger">Destructive action</button>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Badge value="PENDING" /><Badge value="PAID" /><Badge value="ACTIVE" /><Badge value="CANCELLED" />
        </div>
      </section>

      <section className="card" aria-labelledby="style-states">
        <h2 id="style-states" className="h2">States</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <div className="rounded-control border border-success/30 bg-success/10 p-3 text-sm"><CheckCircle2 className="h-5 w-5" /><p className="mt-2 font-bold">Success</p><p className="text-ink-muted">Saved successfully.</p></div>
          <div className="rounded-control border border-line bg-elevated p-3 text-sm"><TriangleAlert className="h-5 w-5" /><p className="mt-2 font-bold">Empty</p><p className="text-ink-muted">Nothing to show yet.</p></div>
          <div className="rounded-control border border-danger/30 bg-danger/10 p-3 text-sm"><TriangleAlert className="h-5 w-5 text-danger" /><p className="mt-2 font-bold">Error</p><p className="text-ink-muted">Check the details and try again.</p></div>
        </div>
      </section>

      <section className="card" aria-labelledby="style-icons">
        <h2 id="style-icons" className="h2">Icons</h2>
        <p className="text-sm text-ink-muted">Use lucide icons with a 1.75 stroke. Keep icon-only controls labelled for assistive technology.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {[Home, ShoppingBag, Search, Users, FileText, ShieldCheck, Eye, ArrowRight].map((Icon, i) => (
            <span key={i} className="grid h-11 w-11 place-items-center rounded-control border border-line bg-elevated"><Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" /></span>
          ))}
        </div>
        <Link to="/admin" className="btn-outline btn-sm mt-5">Back to dashboard</Link>
      </section>

      <section className="card" aria-labelledby="style-layout">
        <h2 id="style-layout" className="h2">Layout</h2>
        <div className="mt-4 space-y-3 text-sm text-ink-muted">
          <div><Eyebrow>Spacing</Eyebrow><p>Use 4px steps. Cards use 16px padding and 24px between major sections.</p></div>
          <div><Eyebrow>Surfaces</Eyebrow><p>Surfaces use bg-card on bg-surface with a border-line edge and a soft shadow on hover. Both themes come from tokens.</p></div>
          <div><Eyebrow>Accessibility</Eyebrow><p>Keep text at 16px or larger, maintain labels on inputs, and show focus rings on keyboard navigation.</p></div>
        </div>
      </section>
    </div>
  );
}
