import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQueries } from "@tanstack/react-query";
import { X } from "lucide-react";
import { catalogApi } from "../services";
import { money, stockLabel } from "../lib/format";
import { useCompare } from "../lib/client";
import { Badge, Empty, PageHeader, Skeleton } from "../components/ui";
import { addToCart } from "../components/ProductCard";
import { ProductImage, RatingStars } from "../components/ProductImage";
import Seo from "../components/Seo";

export function Compare() {
  const { t } = useTranslation();
  const { ids, remove, clear } = useCompare();
  const results = useQueries({
    queries: ids.map((id) => ({ queryKey: [`/products/${id}`, null], queryFn: () => catalogApi.product(id), retry: false })),
  });
  if (ids.length === 0) {
    return <><Seo title={t("shop.compareTitle")} description="Compare products side by side at BARAKA RWANDA." path="/compare" /><PageHeader title={t("shop.compareTitle")} /><Empty message={t("shop.compareEmpty")} action={<Link to="/shop" className="btn-primary btn-sm">{t("common.browseProducts")}</Link>} /></>;
  }
  const loading = results.some((r) => r.isPending);
  const products = results.map((r) => r.data).filter(Boolean);
  const errors = results.filter((r) => r.isError).length;
  const rows = [
    [t("shop.rowPrice"), (p) => <span className="font-extrabold">{money(p.discountPrice ?? p.price)}{p.discountPrice != null && <s className="ml-1 block text-xs font-normal text-ink-muted">{money(p.price)}</s>}</span>],
    [t("shop.condition"), (p) => <Badge value={p.condition} />],
    [t("shop.brand"), (p) => p.brand || "—"],
    [t("shop.category"), (p) => p.category || "—"],
    [t("shop.rating"), (p) => p.rating != null ? <RatingStars value={p.rating} /> : t("common.noReviews")],
    [t("shop.rowAvailability"), (p) => { const s = stockLabel(p.available); return <span className={s.inStock ? "text-success" : "text-danger"}>{s.text}</span>; }],
    [t("shop.rowWarranty"), (p) => p.warrantyMonths > 0 ? t("shop.months", { n: p.warrantyMonths }) : t("shop.none")],
    ["SKU", (p) => p.sku],
  ];
  return (
    <>
      <PageHeader title={t("shop.compareTitle")} subtitle={t("shop.compareSelected", { n: ids.length })}>
        <button type="button" className="btn-outline btn-sm" onClick={clear}>{t("shop.clearComparison")}</button>
      </PageHeader>
      {errors > 0 && <p className="mb-3 rounded-control bg-warning/10 px-3 py-2 text-xs text-warning">{t("shop.compareErrors", { n: errors })}</p>}
      {loading ? <div className="space-y-3"><Skeleton className="h-28 w-full" /><Skeleton className="h-60 w-full" /></div> : products.length === 0 ? <Empty message={t("shop.compareNone")} /> : (
        <div className="overflow-x-auto rounded-card border border-line bg-card shadow-e1">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-elevated">
                <th scope="col" className="sticky left-0 z-10 w-28 bg-elevated p-3 text-2xs font-bold uppercase text-ink-muted">{t("shop.rowProduct")}</th>
                {products.map((p) => (
                  <td key={p.id} className="min-w-40 p-3 align-top">
                    <div className="relative">
                      <button type="button" className="absolute right-0 top-0 z-10 grid h-11 w-11 place-items-center rounded-full bg-elevated text-ink-muted hover:text-danger" aria-label={`Remove ${p.name}`} onClick={() => remove(p.id)}><X className="h-3.5 w-3.5" /></button>
                      <Link to={`/product/${p.id}`} className="mx-auto block h-24 w-24 overflow-hidden rounded-control bg-elevated p-1"><ProductImage product={p} /></Link>
                      <Link to={`/product/${p.id}`} className="mt-2 line-clamp-2 block text-center text-sm font-bold hover:text-brand">{p.name}</Link>
                    </div>
                  </td>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, render]) => (
                <tr key={label} className="border-t border-line/70">
                  <th scope="row" className="sticky left-0 z-10 bg-card p-3 text-xs font-bold text-ink-muted">{label}</th>
                  {products.map((p) => <td key={p.id} className="p-3 align-top">{render(p)}</td>)}
                </tr>
              ))}
              <tr className="border-t border-line/70">
                <th scope="row" className="sticky left-0 z-10 bg-card p-3 text-xs font-bold text-ink-muted">{t("common.addToCart")}</th>
                {products.map((p) => {
                  const inStock = stockLabel(p.available).inStock;
                  return <td key={p.id} className="p-3"><button type="button" className="btn-primary btn-sm w-full" disabled={!inStock} onClick={() => addToCart(p)}>{inStock ? t("common.addToCart") : t("stock.out")}</button></td>;
                })}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
