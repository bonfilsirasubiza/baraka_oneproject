import { useLocation } from "react-router-dom";
import { Skeleton, ProductSkeleton } from "./ui";
import { cn } from "../lib/cn";

/* Shared page skeletons. Each one follows the size and position of the real
 * page so content fades in without a layout jump. All blocks use the same
 * 1.4s shimmer (.skeleton). */

const Line = ({ className }) => <Skeleton className={cn("h-4", className)} />;
const Card = ({ className, children }) => <div className={cn("card-flat", className)} aria-hidden="true">{children}</div>;

function SectionHead({ className }) {
  return (
    <div className={cn("space-y-2", className)} aria-hidden="true">
      <Skeleton className="h-3 w-24 rounded-full" />
      <Skeleton className="h-8 w-56 max-w-[70%]" />
      <Skeleton className="h-4 w-80 max-w-full" />
    </div>
  );
}

function ServiceCardSkeleton() {
  return (
    <Card className="flex h-full flex-col p-5" >
      <Skeleton className="h-14 w-14 rounded-full" />
      <Skeleton className="mt-4 h-5 w-2/3" />
      <Line className="mt-2 w-full" />
      <Line className="mt-1.5 w-5/6" />
      <Skeleton className="mt-4 h-4 w-24" />
      <Skeleton className="mt-1.5 h-3 w-32" />
      <Skeleton className="mt-4 h-9 w-28 rounded-control" />
    </Card>
  );
}

function ServiceGridSkeleton({ count = 8, className }) {
  return (
    <div className={cn("grid gap-4 sm:grid-cols-2 lg:grid-cols-4", className)} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => <ServiceCardSkeleton key={i} />)}
    </div>
  );
}

export function HomeSkeleton() {
  return (
    <div role="status" aria-busy="true" aria-label="Loading page" className="space-y-14">
      {/* Hero: panel with text on the left and product cutout on the right */}
      <div className="-mx-4 -mt-6 overflow-hidden bg-surface sm:-mx-8 lg:-mx-12" aria-hidden="true">
        <div className="mx-auto grid w-full max-w-page items-center gap-8 px-4 py-10 sm:px-8 sm:py-14 lg:grid-cols-[1.02fr_0.98fr] lg:gap-12 lg:px-12 lg:py-16">
          <div className="space-y-4">
            <Skeleton className="h-8 w-44 rounded-full" />
            <Skeleton className="h-12 w-full max-w-lg sm:h-14" />
            <Skeleton className="h-12 w-4/5 max-w-md sm:h-14" />
            <Line className="w-full max-w-xl" />
            <Line className="w-3/4 max-w-md" />
            <div className="flex flex-col gap-3 pt-3 xs:flex-row">
              <Skeleton className="h-12 w-full rounded-control xs:w-40" />
              <Skeleton className="h-12 w-full rounded-control xs:w-44" />
            </div>
            <Skeleton className="mt-2 h-4 w-72 max-w-full" />
          </div>
          <div className="flex items-center justify-center">
            <Skeleton className="aspect-square w-full max-w-lg rounded-modal" />
          </div>
        </div>
      </div>

      {/* What we offer: 3 cards */}
      <section aria-hidden="true">
        <SectionHead />
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Card key={i} className="flex h-full flex-col p-5">
              <Skeleton className="h-12 w-12 rounded-full" />
              <Skeleton className="mt-4 h-5 w-1/2" />
              <Line className="mt-2 w-full" />
              <Line className="mt-1.5 w-5/6" />
              <Line className="mt-1.5 w-2/3" />
              <Skeleton className="mt-3 h-3 w-20" />
            </Card>
          ))}
        </div>
      </section>

      {/* Featured products */}
      <section aria-hidden="true">
        <div className="flex items-end justify-between gap-3">
          <SectionHead />
          <Skeleton className="h-9 w-28 rounded-control" />
        </div>
        <div className="mt-6 grid grid-cols-1 items-stretch gap-3 min-[480px]:grid-cols-2 sm:gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => <ProductSkeleton key={i} />)}
        </div>
      </section>

      {/* Offers */}
      <section aria-hidden="true">
        <SectionHead />
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Card key={i} className="flex min-h-[11rem] flex-col gap-2 p-5">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-5 w-3/4" />
              <Line className="w-2/3" />
              <div className="mt-auto flex items-center justify-between pt-3">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-6 w-24" />
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* Digital services */}
      <section aria-hidden="true">
        <SectionHead />
        <ServiceGridSkeleton count={8} className="mt-6" />
      </section>


      {/* Trust points */}
      <section aria-hidden="true">
        <SectionHead />
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Card key={i} className="flex min-h-[10.5rem] flex-col p-4">
              <Skeleton className="h-11 w-11 rounded-full" />
              <Skeleton className="mt-3 h-5 w-1/2" />
              <Line className="mt-2 w-full" />
              <Line className="mt-1.5 w-3/4" />
              <Skeleton className="mt-auto h-3 w-24" />
            </Card>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section aria-hidden="true">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-10">
          <div className="space-y-2">
            <Skeleton className="h-3 w-24 rounded-full" />
            <Skeleton className="h-8 w-56" />
            <Line className="w-80 max-w-full" />
            <div className="mt-4 flex gap-2">
              <Skeleton className="h-9 w-28 rounded-control" />
              <Skeleton className="h-9 w-28 rounded-control" />
            </div>
          </div>
          <div className="space-y-3">
            {Array.from({ length: 5 }, (_, i) => <Card key={i} className="p-4"><Skeleton className="h-5 w-3/4" /><Line className="mt-2 w-full" /></Card>)}
          </div>
        </div>
      </section>
    </div>
  );
}

export function ShopSkeleton({ filters = true }) {
  return (
    <div role="status" aria-busy="true" aria-label="Loading shop" aria-hidden="true">
      <Skeleton className="h-4 w-40" />
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
        <div className="w-full max-w-xl space-y-2">
          <Skeleton className="h-10 w-64 max-w-full" />
          <Line className="w-80 max-w-full" />
          <Skeleton className="mt-3 h-11 w-full rounded-control" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-11 w-24 rounded-control lg:hidden" />
          <Skeleton className="hidden h-11 w-24 rounded-control sm:block" />
          <Skeleton className="h-11 w-32 rounded-control" />
        </div>
      </div>
      <div className="mb-3 mt-4 flex gap-2 overflow-hidden">
        {Array.from({ length: 7 }, (_, i) => <Skeleton key={i} className="h-11 w-24 shrink-0 rounded-full" />)}
      </div>
      <div className={cn("mt-4 grid gap-6", filters && "lg:grid-cols-[15rem_minmax(0,1fr)]")}>
        {filters && (
          <aside className="hidden lg:block">
            <Card className="sticky top-36 space-y-5">
              <div className="flex justify-between"><Skeleton className="h-4 w-24" /><Skeleton className="h-3 w-16" /></div>
              <div className="space-y-2">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-8 w-full" />)}</div>
              <Skeleton className="h-11 w-full rounded-control" />
              <div className="space-y-2"><Skeleton className="h-3 w-16" /><Skeleton className="h-11 w-full rounded-control" /></div>
            </Card>
          </aside>
        )}
        <div className="min-w-0">
          <div className="mb-3 flex items-center gap-2">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-6 w-20 rounded-full" />
            <Skeleton className="h-3 w-28" />
          </div>
          <div className="grid grid-cols-1 items-stretch gap-3 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }, (_, i) => <ProductSkeleton key={i} />)}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProductPageSkeleton() {
  return (
    <div role="status" aria-busy="true" aria-label="Loading product" aria-hidden="true">
      <Skeleton className="h-4 w-48" />
      <div className="mt-4 grid gap-6 lg:grid-cols-2 lg:gap-8">
        <div className="space-y-3">
          <Skeleton className="aspect-square w-full rounded-card" />
          <div className="flex gap-2">
            {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-16 w-16 rounded-control" />)}
          </div>
        </div>
        <div className="space-y-3">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-9 w-11/12" />
          <Skeleton className="h-9 w-2/3" />
          <div className="flex gap-2"><Skeleton className="h-4 w-28" /><Skeleton className="h-5 w-16 rounded-full" /></div>
          <Skeleton className="h-10 w-40" />
          <div className="space-y-2 pt-2"><Line className="w-full" /><Line className="w-11/12" /><Line className="w-4/5" /></div>
          <div className="flex gap-2 pt-2"><Skeleton className="h-12 w-28 rounded-control" /><Skeleton className="h-12 flex-1 rounded-control" /><Skeleton className="h-12 w-12 rounded-control" /></div>
          <div className="grid gap-2 pt-2 sm:grid-cols-2">
            <Skeleton className="h-16 w-full rounded-card" /><Skeleton className="h-16 w-full rounded-card" />
          </div>
          <div className="space-y-2 pt-3"><Skeleton className="h-6 w-40" /><Skeleton className="h-20 w-full rounded-card" /></div>
        </div>
      </div>
    </div>
  );
}

export function CartSkeleton() {
  return (
    <div role="status" aria-busy="true" aria-label="Loading cart" aria-hidden="true">
      <Skeleton className="h-10 w-52" />
      <Line className="mt-2 w-64" />
      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Card key={i} className="flex gap-4 p-4">
              <Skeleton className="h-24 w-24 shrink-0 rounded-control sm:h-28 sm:w-28" />
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-28" />
                <div className="mt-auto flex items-center justify-between gap-2">
                  <Skeleton className="h-10 w-28 rounded-control" />
                  <Skeleton className="h-5 w-20" />
                </div>
              </div>
            </Card>
          ))}
        </div>
        <Card className="flex h-fit flex-col gap-3 p-5">
          <Skeleton className="h-6 w-40" />
          <div className="space-y-2 pt-2"><Line className="w-full" /><Line className="w-5/6" /><Line className="w-3/4" /></div>
          <Skeleton className="mt-2 h-11 w-full rounded-control" />
          <Skeleton className="h-11 w-full rounded-control" />
          <Skeleton className="mx-auto h-3 w-40" />
        </Card>
      </div>
    </div>
  );
}

export function CheckoutSkeleton() {
  return (
    <div role="status" aria-busy="true" aria-label="Loading checkout" aria-hidden="true">
      <Skeleton className="h-10 w-48" />
      <Line className="mt-2 w-72 max-w-full" />
      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-4">
          <div className="flex gap-2">
            {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-10 flex-1 rounded-control" />)}
          </div>
          <Card className="space-y-4 p-5">
            <Skeleton className="h-6 w-44" />
            <div className="grid gap-4 sm:grid-cols-2">
              {Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="space-y-2"><Skeleton className="h-3.5 w-24" /><Skeleton className="h-11 w-full rounded-control" /></div>
              ))}
            </div>
            <div className="space-y-2"><Skeleton className="h-3.5 w-20" /><Skeleton className="h-20 w-full rounded-control" /></div>
            <div className="flex justify-between gap-3 pt-2">
              <Skeleton className="h-11 w-24 rounded-control" />
              <Skeleton className="h-11 w-32 rounded-control" />
            </div>
          </Card>
        </div>
        <Card className="flex h-fit flex-col gap-3 p-5">
          <Skeleton className="h-6 w-40" />
          <div className="space-y-2"><Line className="w-full" /><Line className="w-5/6" /><Line className="w-3/4" /></div>
          <Skeleton className="mt-2 h-11 w-full rounded-control" />
          <Skeleton className="h-11 w-full rounded-control" />
        </Card>
      </div>
    </div>
  );
}

export function ServicesSkeleton({ grid = true } = {}) {
  if (!grid) return <ServiceGridSkeleton count={6} className="md:grid-cols-3" />;
  return (
    <div role="status" aria-busy="true" aria-label="Loading services" aria-hidden="true">
      <Skeleton className="h-3 w-24 rounded-full" />
      <Skeleton className="mt-3 h-10 w-72 max-w-full" />
      <Line className="mt-2 w-96 max-w-full" />
      <div className="mb-6 mt-5 flex items-start gap-3 rounded-card border border-line bg-elevated p-4">
        <Skeleton className="h-5 w-5 shrink-0 rounded-full" />
        <div className="flex-1 space-y-2"><Line className="w-full" /><Line className="w-2/3" /></div>
      </div>
      <ServiceGridSkeleton count={6} className="sm:grid-cols-2 lg:grid-cols-3" />
      <div className="mt-8 grid gap-3 md:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => <Card key={i} className="h-24 p-4"><Skeleton className="h-4 w-1/2" /><Line className="mt-2 w-full" /><Line className="mt-1.5 w-3/4" /></Card>)}
      </div>
    </div>
  );
}

function AccountRows({ rows = 4 }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 rounded-card border border-line bg-card p-4">
          <Skeleton className="h-12 w-12 shrink-0 rounded-control" />
          <div className="flex-1 space-y-2"><Skeleton className="h-4 w-1/3" /><Skeleton className="h-3 w-1/2" /></div>
          <Skeleton className="h-6 w-20 rounded-full" />
        </div>
      ))}
    </div>
  );
}

/** Content area of the account tabs (the heading above it stays real). */
export function AccountSkeleton({ tab = "overview" }) {
  const isOverview = tab === "overview";
  return (
    <div role="status" aria-busy="true" aria-label="Loading account" aria-hidden="true" className="animate-content-fade">
      {isOverview ? (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => <Card key={i} className="h-24 p-4"><Skeleton className="h-3 w-16" /><Skeleton className="mt-3 h-7 w-20" /></Card>)}
          </div>
          <div className="grid gap-5 lg:grid-cols-2">
            <Card className="space-y-3"><div className="flex justify-between"><Skeleton className="h-5 w-36" /><Skeleton className="h-4 w-16" /></div><AccountRows rows={3} /></Card>
            <Card className="space-y-3"><div className="flex justify-between"><Skeleton className="h-5 w-44" /><Skeleton className="h-4 w-16" /></div>{Array.from({ length: 3 }, (_, i) => <div key={i} className="space-y-2"><Skeleton className="h-4 w-2/3" /><Skeleton className="h-3 w-full" /><Skeleton className="h-3 w-1/3" /></div>)}</Card>
          </div>
        </div>
      ) : tab === "profile" ? (
        <div className="grid gap-5 lg:grid-cols-2">
          {Array.from({ length: 2 }, (_, i) => (
            <Card key={i} className="space-y-4 p-5">
              <Skeleton className="h-6 w-44" />
              <div className="grid gap-4 sm:grid-cols-2">{Array.from({ length: 4 }, (_, j) => <div key={j} className="space-y-2"><Skeleton className="h-3.5 w-20" /><Skeleton className="h-11 w-full rounded-control" /></div>)}</div>
              <Skeleton className="h-10 w-32 rounded-control" />
            </Card>
          ))}
        </div>
      ) : tab === "wallet" ? (
        <div className="max-w-2xl space-y-5">
          <Card className="h-36 p-5"><Skeleton className="h-4 w-28" /><Skeleton className="mt-4 h-9 w-44" /></Card>
          <Card className="space-y-4 p-5"><Skeleton className="h-5 w-36" /><div className="grid gap-3 sm:grid-cols-2"><Skeleton className="h-11 w-full rounded-control" /><Skeleton className="h-11 w-full rounded-control" /></div><Skeleton className="h-10 w-28 rounded-control" /></Card>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3"><Skeleton className="h-6 w-40" /><Skeleton className="h-9 w-28 rounded-control" /></div>
          <AccountRows rows={5} />
        </div>
      )}
    </div>
  );
}

/** Small card skeleton used inside a single account section query. */
export function AccountPanelSkeleton({ className }) {
  return (
    <div role="status" aria-busy="true" aria-label="Loading" aria-hidden="true" className={cn("space-y-4", className)}>
      <Card className="h-32 p-5"><Skeleton className="h-4 w-28" /><Skeleton className="mt-4 h-8 w-40" /></Card>
      <AccountRows rows={3} />
    </div>
  );
}

/** Order / request detail page skeleton. */
export function AccountDetailSkeleton() {
  return (
    <div role="status" aria-busy="true" aria-label="Loading details" aria-hidden="true" className="mx-auto max-w-3xl space-y-4 animate-content-fade">
      <Skeleton className="h-4 w-40" />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-2"><Skeleton className="h-8 w-56" /><Skeleton className="h-4 w-72 max-w-full" /></div>
        <Skeleton className="h-8 w-28 rounded-full" />
      </div>
      <Card className="space-y-4 p-5">
        <Skeleton className="h-6 w-44" />
        {Array.from({ length: 4 }, (_, i) => <div key={i} className="flex items-center gap-3"><Skeleton className="h-6 w-6 rounded-full" /><Skeleton className="h-4 w-32" /><Skeleton className="ml-auto h-3 w-20" /></div>)}
      </Card>
      <Card className="space-y-3 p-5">
        <Skeleton className="h-6 w-28" />
        {Array.from({ length: 2 }, (_, i) => <div key={i} className="flex items-center gap-3"><Skeleton className="h-16 w-16 rounded-control" /><div className="flex-1 space-y-2"><Skeleton className="h-4 w-2/3" /><Skeleton className="h-3 w-1/3" /></div><Skeleton className="h-4 w-20" /></div>)}
      </Card>
      <Card className="space-y-2 p-5"><Skeleton className="h-5 w-40" /><Line className="w-full" /><Line className="w-3/4" /></Card>
    </div>
  );
}

/** Full frame for /account while its route chunk loads: sidebar, top bar and content. */
export function AccountShellSkeleton() {
  return (
    <div className="flex h-screen w-full overflow-hidden bg-surface" style={{ height: "100dvh" }} role="status" aria-busy="true" aria-label="Loading account" aria-hidden="true">
      <aside className="hidden h-full w-64 shrink-0 border-r border-line bg-card p-3 lg:block">
        <div className="flex items-center gap-2 border-b border-line px-1 pb-3">
          <Skeleton className="h-9 w-9 rounded-xl" /><div className="space-y-1.5"><Skeleton className="h-3 w-24" /><Skeleton className="h-3 w-14 rounded-full" /></div>
        </div>
        <div className="mt-3 space-y-1.5">
          {Array.from({ length: 8 }, (_, i) => <div key={i} className="flex items-center gap-2.5 px-2 py-2"><Skeleton className="h-5 w-5 rounded-control" /><Skeleton className="h-4 w-28" /></div>)}
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-line bg-card px-4 sm:px-6">
          <div className="flex items-center gap-2"><Skeleton className="h-9 w-9 rounded-xl lg:hidden" /><Skeleton className="h-5 w-36" /></div>
          <div className="flex items-center gap-2"><Skeleton className="h-9 w-9 rounded-full" /><Skeleton className="h-8 w-8 rounded-full" /></div>
        </div>
        <div className="min-h-0 flex-1 overflow-hidden p-4 sm:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-2"><Skeleton className="h-8 w-48" /><Skeleton className="h-4 w-72 max-w-full" /></div>
            <Skeleton className="h-9 w-32 rounded-control" />
          </div>
          <AccountSkeleton tab="overview" />
        </div>
      </div>
    </div>
  );
}

export function GenericPageSkeleton() {
  return (
    <div role="status" aria-busy="true" aria-label="Loading page" aria-hidden="true" className="space-y-5">
      <Skeleton className="h-3 w-24 rounded-full" />
      <Skeleton className="h-10 w-72 max-w-full" />
      <Line className="w-96 max-w-full" />
      <div className="grid gap-4 md:grid-cols-2">
        {Array.from({ length: 4 }, (_, i) => <Card key={i} className="h-40 space-y-3 p-5"><Skeleton className="h-10 w-10 rounded-full" /><Skeleton className="h-5 w-1/2" /><Line className="w-full" /><Line className="w-3/4" /></Card>)}
      </div>
    </div>
  );
}

/** Suspense fallback inside the site layout: picks the skeleton for the current route. */
export function RouteSkeleton() {
  const { pathname } = useLocation();
  if (pathname === "/") return <HomeSkeleton />;
  if (pathname === "/shop" || pathname === "/wishlist" || pathname === "/compare" || pathname === "/promotions" || pathname.startsWith("/category/")) return <ShopSkeleton />;
  if (pathname.startsWith("/product/")) return <ProductPageSkeleton />;
  if (pathname === "/cart") return <CartSkeleton />;
  if (pathname === "/checkout") return <CheckoutSkeleton />;
  if (pathname === "/services" || pathname === "/support") return <ServicesSkeleton />;
  if (pathname.startsWith("/orders/") || pathname.startsWith("/requests/")) return <AccountDetailSkeleton />;
  return <GenericPageSkeleton />;
}

export { AccountRows, AccountSkeleton as default };
