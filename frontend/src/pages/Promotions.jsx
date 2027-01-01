import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Zap } from "lucide-react";
import { useApi } from "../lib/api";
import { promoText } from "../lib/format";
import { Countdown, FlashSaleStrip, timedPromotions } from "../components/FlashSale";
import { Empty, GridSkeleton, PageHeader, Query } from "../components/ui";
import ProductCard from "../components/ProductCard";
import { ProductImage } from "../components/ProductImage";
import Seo from "../components/Seo";

export function Promotions() {
  const { t } = useTranslation();
  const q = useApi("/public/store");
  return (
    <>
      <Seo title="Promotions and offers" description="Real, active discounts on selected electronics at BARAKA RWANDA while stock lasts." path="/promotions" />
      <PageHeader eyebrow={t("shop.promoEyebrow")} title={t("shop.promoTitle")} subtitle={t("shop.promoSub")} />
      <Query q={q} skeleton={<GridSkeleton count={8} />}>
        {(s) => {
          const seen = new Set();
          const offers = [...s.featured, ...s.latest, ...s.bestSellers].filter((p) => {
            if (p.discountPrice == null || seen.has(p.id)) return false;
            seen.add(p.id); return true;
          });
          const banners = s.ads.filter((a) => a.placement !== "HOME_HERO");
          const campaigns = timedPromotions(s.promotions);
          return (
            <>
              <FlashSaleStrip campaigns={s.promotions} className="mb-6" />
              {campaigns.length > 0 && (
                <section aria-label="Active offers" className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {campaigns.map((c) => (
                    <article key={c.id} className="offer-sweep card-flat flex flex-col gap-2 border-accent/30 bg-gradient-to-br from-brand/10 via-card to-accent/10">
                      <p className="flex items-center gap-1.5 text-2xs font-bold uppercase tracking-wider text-brand"><Zap className="h-3.5 w-3.5" />{c.scope === "ALL" ? t("shop.scopeAll") : c.scope === "CATEGORY" ? t("shop.scopeCategory") : t("shop.scopeProduct")}</p>
                      <h2 className="text-base font-extrabold leading-snug">{c.name}</h2>
                      <p className="text-sm text-ink-muted">{t("shop.promoApplied", { promo: promoText(c) })}</p>
                      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
                        <span className="text-2xs font-bold uppercase tracking-wider text-ink-muted">{t("flash.endsIn")}</span>
                        <Countdown to={c.endsAt} />
                      </div>
                    </article>
                  ))}
                </section>
              )}
              {banners.length > 0 && (
                <div className="mb-6 grid gap-3 md:grid-cols-2">
                  {banners.map((a) => (
                    <div key={a.id} className="card-flat flex items-center gap-4 bg-gradient-to-r from-brand/10 to-accent/10">
                      <div className="h-20 w-24 shrink-0 overflow-hidden rounded-control bg-elevated"><ProductImage product={{ name: a.headline, imageUrl: a.imageUrl }} /></div>
                      <div><p className="text-2xs font-bold uppercase text-warning">{t("shop.sponsored")}</p><h2 className="font-bold">{a.headline}</h2><p className="text-sm text-ink-muted">{a.message}</p></div>
                    </div>
                  ))}
                </div>
              )}
              {offers.length === 0 ? <Empty message={t("shop.promoEmpty")} action={<Link to="/shop" className="btn-primary btn-sm">{t("shop.browseAll")}</Link>} /> : (
                <>
                  <p className="mb-3 text-sm text-ink-muted">{t("shop.onOffer", { n: offers.length })}</p>
                  <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                    {offers.map((p, i) => <ProductCard key={p.id} p={p} index={i} />)}
                  </div>
                </>
              )}
            </>
          );
        }}
      </Query>
    </>
  );
}
