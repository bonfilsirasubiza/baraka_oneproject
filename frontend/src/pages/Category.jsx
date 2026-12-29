import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, SearchX } from "lucide-react";
import { useApi } from "../lib/api";
import { CATEGORY_BY_SLUG } from "../data/categories";
import { productImageFor } from "../data/images";
import ProductCard from "../components/ProductCard";
import { Empty, GridSkeleton, Query } from "../components/ui";
import { cn } from "../lib/cn";
import Seo from "../components/Seo";

/** Product text used for subcategory matching. Never invents details. */
function productText(p) {
  return `${p.name || ""} ${p.description || ""} ${p.specifications || ""} ${p.compatibleModels || ""}`.toLowerCase();
}

export default function Category() {
  const { slug } = useParams();
  const meta = CATEGORY_BY_SLUG[slug];
  const store = useApi("/public/store", null, { staleTime: 300_000 }).data;
  const catId = useMemo(() => store?.categories?.find((c) => c.slug === slug)?.id, [store, slug]);
  const [sub, setSub] = useState("");
  const q = useApi("/products", { category: catId, size: 48 }, { enabled: Boolean(catId) });

  if (!meta) {
    return (
      <>
        <Seo title="Category not found" description="The category you asked for does not exist." path={`/category/${slug}`} />
        <Empty icon={SearchX} message="This category does not exist."
          action={<Link to="/shop" className="btn-primary btn-sm mt-2">Browse shop</Link>} />
      </>
    );
  }

  const Icon = meta.icon;
  const img = productImageFor({ categorySlug: slug, category: meta.name, name: meta.name });
  const items = q.data?.items ?? [];
  const filtered = sub ? items.filter((p) => productText(p).includes(sub.toLowerCase())) : items;

  return (
    <>
      <Seo title={meta.name} description={meta.tagline} path={`/category/${slug}`} />

      {/* Banner */}
      <section className="relative overflow-hidden rounded-modal border border-line bg-brand text-on-brand shadow-depth2">
        <div className="absolute inset-0 opacity-20" aria-hidden="true">
          {img?.image && <img src={img.image} alt="" className="h-full w-full object-cover" />}
        </div>
        <div className="relative flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-10">
          <div className="max-w-xl">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-accent text-on-accent">
              <Icon className="h-6 w-6" aria-hidden="true" />
            </span>
            <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{meta.name}</h1>
            <p className="mt-2 text-base text-on-brand/90">{meta.tagline}</p>
            <p className="mt-1 text-sm text-on-brand/75">{meta.description}</p>
          </div>
          <Link to="/shop" className="btn-outline btn-sm self-start border-on-brand/40 text-on-brand hover:bg-on-brand/10">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All products
          </Link>
        </div>
      </section>

      {/* Subcategory filters */}
      <section className="section" aria-label="Subcategory filters">
        {meta.groups.map((group) => (
          <div key={group.label} className="mt-4 first:mt-0">
            <p className="label">{group.label}</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label={group.label}>
              {group.options.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setSub(sub === opt ? "" : opt)}
                  aria-pressed={sub === opt}
                  className={cn(
                    "min-h-10 rounded-full border px-3.5 py-1.5 text-sm font-medium transition",
                    sub === opt ? "border-accent bg-accent text-on-accent" : "border-line bg-card hover:border-accent",
                  )}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        ))}
        {sub && (
          <button type="button" className="mt-4 text-xs font-bold text-brand hover:underline" onClick={() => setSub("")}>
            Clear filter: {sub}
          </button>
        )}
      </section>

      {/* Product grid */}
      <Query q={q} skeleton={<GridSkeleton count={8} />}>
        {(d) => {
          const list = sub ? d.items.filter((p) => productText(p).includes(sub.toLowerCase())) : d.items;
          if (d.items.length === 0) {
            return <Empty icon={SearchX} message="No products in this category yet."
              action={<Link to="/shop" className="btn-primary btn-sm mt-2">Browse all products</Link>} />;
          }
          if (list.length === 0) {
            return <Empty icon={SearchX} message={`No products match "${sub}" in this category.`}
              action={<button type="button" className="btn-outline btn-sm mt-2" onClick={() => setSub("")}>Clear filter</button>} />;
          }
          return (
            <>
              <p className="mb-3 text-xs text-ink-muted">Showing {list.length} product{list.length === 1 ? "" : "s"}</p>
              <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {list.map((p) => <ProductCard key={p.id} p={p} />)}
              </div>
            </>
          );
        }}
      </Query>
    </>
  );
}
