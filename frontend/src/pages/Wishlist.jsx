import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Heart, ShoppingCart, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useApi } from "../lib/api";
import { stockLabel } from "../lib/format";
import { useWishlistToggle } from "../lib/wishlist";
import { Empty, GridSkeleton, PageHeader, Query } from "../components/ui";
import { ProductGrid } from "../components/ProductCard";
import Seo from "../components/Seo";

function addToCartNoOpen(p) {
  // Uses cart directly to avoid opening the drawer once per item.
  import("../lib/cart").then(({ cart }) => cart.add(p));
}

export function Wishlist() {
  const { t } = useTranslation();
  const q = useApi("/wishlist");
  const { toggle } = useWishlistToggle();
  return (
    <>
      <Seo title="My wishlist" description="Items you saved for later at BARAKA RWANDA." path="/wishlist" />
      <PageHeader title={t("shop.wishlistTitle")} subtitle={t("shop.wishlistSub")}>
        {q.data?.length > 0 && (
          <button type="button" className="btn-primary btn-sm" onClick={() => {
            let added = 0;
            q.data.forEach((p) => { if (stockLabel(p.available).inStock) { added += 1; addToCartNoOpen(p); } });
            if (added) toast.success(t("shop.wishlistAdded", { n: added })); else toast.error(t("shop.wishlistNoStock"));
          }}><ShoppingCart className="h-4 w-4" />{t("shop.addAll")}</button>
        )}
      </PageHeader>
      <Query q={q} skeleton={<GridSkeleton count={4} />}>
        {(list) => list.length === 0 ? <Empty icon={Heart} message={t("shop.wishlistEmpty")} action={<Link to="/shop" className="btn-primary btn-sm">{t("common.browseProducts")}</Link>} /> : (
          <>
            <ProductGrid products={list} />
            <div className="mt-4 flex flex-wrap gap-2">
              {list.map((p) => <button key={p.id} type="button" className="btn-danger btn-sm" onClick={() => toggle(p)}><Trash2 className="h-3.5 w-3.5" />{t("common.remove")} {p.name}</button>)}
            </div>
          </>
        )}
      </Query>
    </>
  );
}
