import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, ArrowRight, Bookmark, Check, Loader2, Package, ShieldCheck, ShoppingBag, Store, Trash2, Truck, Wallet } from "lucide-react";
import { errorText, useApi, useAction } from "../lib/api";
import { analytics } from "../lib/analytics";
import { orderApi } from "../services";
import { money, words, PHONE } from "../lib/format";
import { cart, useCart } from "../lib/cart";
import { useAuth } from "../lib/auth";
import { provinces, districtsOf, sectorsOf, provinceOfDistrict } from "../lib/rwanda";
import { addresses } from "../lib/addresses";
import { cn } from "../lib/cn";
import { Empty, Stepper } from "../components/ui";
import { ProductImage } from "../components/ProductImage";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import TiltCard from "../components/TiltCard";
import { AnimatedCounter } from "../components/Reveal";
import { CheckoutSkeleton } from "../components/PageSkeletons";

export function Cart() {
  const { t } = useTranslation();
  const { items, saved, total, count } = useCart();
  const reduce = useReducedMotion();
  if (!items.length && !saved.length) {
    return <><Empty icon={ShoppingBag} message={t("cart.empty")} action={<Link className="btn-primary btn-sm" to="/shop">{t("common.browseProducts")}</Link>} /></>;
  }
  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
        <div><h1 className="h1">{t("cart.yourCart")}</h1><p className="mt-1 text-sm text-ink-muted">{t("cart.inCart", { count })}</p></div>
        <Link to="/shop" className="btn-outline btn-sm"><ArrowLeft className="h-4 w-4" />{t("cart.continue")}</Link>
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-3">
          {items.length === 0 ? <Empty message={t("cart.emptyShort")} /> : <AnimatePresence initial={false}>{items.map((i) => (
            <motion.article layout key={i.productId} initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? undefined : { opacity: 0, height: 0, marginBottom: 0 }} transition={{ type: "spring", stiffness: 320, damping: 28 }} className="card-flat flex gap-4 p-3.5 hover:shadow-depth2">
              <Link to={`/product/${i.productId}`} className="h-20 w-20 shrink-0 overflow-hidden rounded-control bg-elevated"><ProductImage product={{ name: i.name, category: i.category, imageUrl: i.image }} /></Link>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link to={`/product/${i.productId}`} className="line-clamp-2 text-sm font-bold hover:text-brand">{i.name}</Link>
                    <p className="mt-0.5 text-xs text-ink-muted">{t("common.each", { price: money(i.price) })}{i.max ? ` · ${t("cart.available", { n: i.max })}` : ""}</p>
                  </div>
                  <strong className="shrink-0 text-sm tabular-nums">{money(i.price * i.quantity)}</strong>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <div className="flex items-center rounded-control border border-line">
                    <button type="button" className="btn-icon h-8 w-8" aria-label={t("cart.decreaseFor", { name: i.name })} onClick={() => cart.setQuantity(i.productId, i.quantity - 1)}>−</button>
                    <span className="w-8 text-center text-sm font-bold tabular-nums" aria-live="polite"><motion.span key={i.quantity} initial={reduce ? false : { y: 6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="inline-block">{i.quantity}</motion.span></span>
                    <button type="button" className="btn-icon h-8 w-8" aria-label={t("cart.increaseFor", { name: i.name })} onClick={() => { const changed = i.quantity >= i.max; cart.setQuantity(i.productId, i.quantity + 1); if (changed) return; }} disabled={i.quantity >= i.max}>+</button>
                  </div>
                  <button type="button" className="flex items-center gap-1 text-xs font-semibold text-ink-muted hover:text-brand" onClick={() => cart.moveToSaved(i.productId)}><Bookmark className="h-3.5 w-3.5" />{t("cart.saveForLater")}</button>
                  <button type="button" className="flex items-center gap-1 text-xs font-semibold text-danger hover:underline" onClick={() => cart.remove(i.productId)}><Trash2 className="h-3.5 w-3.5" />{t("common.remove")}</button>
                </div>
              </div>
            </motion.article>
          ))}</AnimatePresence>}

          {saved.length > 0 && (
            <section className="pt-3">
              <h2 className="mb-2 text-sm font-bold">Saved for later ({saved.length})</h2>
              <ul className="space-y-2">
                {saved.map((i) => (
                  <li key={i.productId} className="card-flat flex items-center gap-3 p-2.5 text-sm">
                    <span className="h-12 w-12 shrink-0 overflow-hidden rounded-control bg-elevated"><ProductImage product={{ name: i.name, category: i.category, imageUrl: i.image }} /></span>
                    <span className="min-w-0 flex-1 truncate font-semibold">{i.name}</span>
                    <span className="text-xs font-bold">{money(i.price)}</span>
                    <button type="button" className="btn-outline btn-sm" onClick={() => cart.restore(i.productId)}>{t("cart.moveToCart")}</button>
                    <button type="button" className="btn-icon h-8 w-8 text-danger" aria-label={t("cart.removeSaved", { name: i.name })} onClick={() => cart.removeSaved(i.productId)}><Trash2 className="h-3.5 w-3.5" /></button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <TiltCard max={4} className="rounded-card lg:sticky lg:top-36">
        <aside className="card-flat h-fit shadow-depth1">
          <h2 className="mb-3 text-base font-bold">{t("cart.summary")}</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-ink-muted">{t("cart.itemsSubtotal")}</dt><dd className="font-semibold">{money(total)}</dd></div>
            <div className="flex justify-between"><dt className="text-ink-muted">{t("cart.delivery")}</dt><dd className="text-ink-muted">{t("cart.atCheckout")}</dd></div>
            <div className="flex justify-between"><dt className="text-ink-muted">{t("cart.discounts")}</dt><dd className="text-ink-muted">{t("cart.atCheckout")}</dd></div>
            <div className="flex justify-between border-t border-line pt-2 text-base"><dt className="font-bold">{t("cart.estimatedTotal")}</dt><dd className="font-extrabold tabular-nums"><AnimatedCounter value={total} format={money} duration={500} /></dd></div>
          </dl>
          <p className="mt-2 text-2xs text-ink-muted">{t("cart.finalNote")}</p>
          <Link to="/checkout" className={cn("btn-primary mt-4 w-full", !items.length && "pointer-events-none opacity-50")}>{t("cart.proceed")} <ArrowRight className="h-4 w-4" /></Link>
          <Link to="/shop" className="btn-ghost btn-sm mt-2 w-full">{t("cart.continue")}</Link>
        </aside>
        </TiltCard>
      </div>
    </>
  );
}

const baseSchema = z.object({
  contactName: z.string().trim().min(2, "Enter your full name"),
  contactPhone: z.string().trim().regex(PHONE, "Use the format +2507XXXXXXXX"),
  zoneId: z.string(),
  province: z.string(),
  district: z.string(),
  sector: z.string(),
  cell: z.string(),
  village: z.string(),
  landmark: z.string(),
  address: z.string(),
  paymentMethod: z.string().min(1, "Choose a payment method"),
  coupon: z.string(),
  terms: z.boolean().refine((v) => v === true, "Please accept the terms and conditions"),
});

export function Checkout() {
  const { t } = useTranslation();
  const schema = useMemo(() => baseSchema.extend({
    contactName: z.string().trim().min(2, t("co.errName")),
    contactPhone: z.string().trim().regex(PHONE, t("co.errPhone")),
    paymentMethod: z.string().min(1, t("co.errPayment")),
    terms: z.boolean().refine((v) => v === true, t("co.errTerms")),
  }), [t]);
  const fieldError = (err) => err && <p role="alert" className="mt-1 text-xs font-medium text-danger">{err.message}</p>;
  const { items, total } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const store = useApi("/public/store");
  const walletQ = useApi("/wallet", null, { enabled: !!user });
  const walletEnabled = walletQ.data?.enabled === true;
  const walletBalance = Number(walletQ.data?.balance ?? 0);
  const [step, setStep] = useState(0);
  const [advancing, setAdvancing] = useState(false);
  const [dir, setDir] = useState(1);
  const [saveAddr, setSaveAddr] = useState(false);
  const key = useRef(crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`);
  const steps = [t("co.stepContact"), t("co.stepDelivery"), t("co.stepPayment"), t("co.stepReview")];

  const defaults = useMemo(() => {
    const d = user?.district ?? "";
    const prov = provinceOfDistrict(d);
    return { contactName: user?.fullName ?? "", contactPhone: user?.phone ?? "", zoneId: "", province: prov, district: prov ? d : "", sector: "", cell: "", village: "", landmark: "", address: "", paymentMethod: "", coupon: "", terms: false };
  }, [user]);

  const { register, watch, setValue, trigger, getValues, reset, formState: { errors } } = useForm({ resolver: zodResolver(schema), defaultValues: defaults, mode: "onTouched" });
  const DRAFT_KEY = "baraka.checkout.draft";
  const goTopUp = () => { try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ values: getValues(), step: 2 })); } catch { /* storage not available */ } };
  const zoneId = watch("zoneId");
  const province = watch("province");
  const district = watch("district");
  const sector = watch("sector");
  const zone = store.data?.zones?.find((z) => String(z.id) === zoneId);
  const isPickup = zoneId === "";
  const methods = useMemo(() => [
    ...(walletEnabled ? [["TEST_WALLET", t("co.mWallet")]] : []),
    ["MTN_MOMO", t("co.mMomo")],
    ["AIRTEL_MONEY", t("co.mAirtel")],
    ...(isPickup ? [["CASH", t("co.mCash")]] : (zone?.codAllowed ? [["COD", t("co.mCod")]] : [])),
  ], [isPickup, zone, walletEnabled, t]);

  /* Return from the wallet top-up page: restore the checkout form and open the payment step. */
  useEffect(() => {
    if (!items.length) return;
    try {
      const raw = sessionStorage.getItem(DRAFT_KEY);
      if (!raw) {
        /* No checkout draft: fill delivery fields from the saved default address, if there is one. */
        const saved = addresses.defaultAddress();
        if (saved && saved.province && saved.district && saved.sector) {
          reset({ ...defaults, zoneId: saved.zoneId || "", province: saved.province, district: saved.district, sector: saved.sector, cell: saved.cell || "", village: saved.village || "", landmark: saved.landmark || "", address: saved.address || "" });
        }
        return;
      }
      sessionStorage.removeItem(DRAFT_KEY);
      const draft = JSON.parse(raw);
      if (draft?.values) reset({ ...defaults, ...draft.values });
      setStep(2);
    } catch { /* ignore a bad draft */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { if (user) { setValue("contactName", getValues("contactName") || user.fullName || ""); setValue("contactPhone", getValues("contactPhone") || user.phone || ""); } }, [user, setValue, getValues]);
  useEffect(() => { if (step === 2 && !getValues("paymentMethod") && methods.length) setValue("paymentMethod", methods[0][0]); }, [step, methods, setValue, getValues]);

  const place = useAction(
    (body) => orderApi.checkout(body, key.current),
    (r) => { cart.clear(); analytics.orderCompleted(r.data.number); navigate(`/orders/${r.data.id}?new=1`); },
  );

  useEffect(() => { analytics.checkoutStart(); }, []);

  if (!store.isPending && store.isError) return <div className="card mx-auto max-w-md text-center text-sm"><p className="mb-3">{errorText(store.error)}</p><button type="button" className="btn-outline btn-sm" onClick={store.refetch}>{t("common.tryAgain")}</button></div>;
  if (store.isPending) return <CheckoutSkeleton />;

  if (!items.length) {
    return (
      <>
        <Empty icon={ShoppingBag} message={t("co.empty")} action={<Link className="btn-primary btn-sm" to="/shop">{t("common.browseProducts")}</Link>} />
      </>
    );
  }

  const next = async () => {
    if (advancing) return;
    setAdvancing(true);
    try {
      const names = [["contactName", "contactPhone"], ["zoneId", "province", "district", "sector", "address"], ["paymentMethod"], ["terms"]][step];
      const ok = await trigger(names);
      if (!ok) return;
      if (step === 1 && !isPickup && (!province || !district || !sector || !getValues("address").trim())) return;
      if (step < 3) { setDir(1); setStep(step + 1); }
    } finally { setAdvancing(false); }
  };

  const submit = () => {
    const v = getValues();
    const parts = [v.address.trim(), v.cell.trim() && `Cell ${v.cell.trim()}`, v.village.trim() && `Village ${v.village.trim()}`, v.landmark.trim() && `Near ${v.landmark.trim()}`, `${v.sector} sector`, `${v.district} district`, `${v.province} province`];
    const fullAddress = zone ? parts.filter(Boolean).join(", ") : null;
    if (saveAddr && zone) {
      addresses.add({ contactName: v.contactName.trim(), contactPhone: v.contactPhone.trim(), zoneId, province: v.province, district: v.district, sector: v.sector, cell: v.cell.trim(), village: v.village.trim(), landmark: v.landmark.trim(), address: v.address.trim(), label: `${v.sector}, ${v.district}` });
    }
    place.mutate({
      contactName: v.contactName.trim(), contactPhone: v.contactPhone.trim(), paymentMethod: v.paymentMethod,
      zoneId: zone ? Number(zone.id) : null, address: fullAddress, coupon: v.coupon.trim() || null,
      items: items.map(({ productId, quantity }) => ({ productId, quantity })),
    });
  };

  const deliveryFee = zone && !(zone.freeOver != null && total >= zone.freeOver) ? Number(zone.fee) : 0;
  const missingAddress = !isPickup && step === 1 && !errors.address && (!province || !district || !sector || !watch("address")?.trim());

  return (
    <>
      <div className="mb-5">
        <h1 className="h1">{t("cart.checkout")}</h1>
        <p className="mt-1 text-sm text-ink-muted">{t("co.subtitle")}</p>
      </div>
      <div className="mb-5"><Stepper steps={steps} current={step} /></div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="card-flat">
          <form onSubmit={(e) => e.preventDefault()} noValidate>
            <AnimatePresence mode="wait" initial={false} custom={dir}>
              <motion.div key={step} role="tabpanel" aria-label={t("co.stepAria", { step: steps[step] })} initial={{ opacity: 0, x: dir * 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -16 }} transition={{ duration: 0.25, ease: "easeOut" }}>
            {step === 0 && (
              <div className="space-y-4">
                <h2 className="h2">{t("co.contactTitle")}</h2>
                <div>
                  <label htmlFor="contactName" className="label">{t("co.fullName")} <span className="text-danger">*</span></label>
                  <input id="contactName" autoComplete="name" className={cn("input", errors.contactName && "border-danger")} {...register("contactName")} />
                  {fieldError(errors.contactName)}
                </div>
                <div>
                  <label htmlFor="contactPhone" className="label">{t("co.phone")} <span className="text-danger">*</span></label>
                  <input id="contactPhone" type="tel" inputMode="tel" autoComplete="tel" placeholder="+2507XXXXXXXX" className={cn("input", errors.contactPhone && "border-danger")} {...register("contactPhone")} />
                  {fieldError(errors.contactPhone)}
                  <p className="mt-1 text-xs text-ink-muted">{t("co.phoneHint")}</p>
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="space-y-4">
                <h2 className="h2">{t("co.stepDelivery")}</h2>
                <div>
                  <label htmlFor="zoneId" className="label">{t("co.receiveQ")}</label>
                  <select id="zoneId" className="input" {...register("zoneId")}>
                    <option value="">{t("co.pickupFree")}</option>
                    {(store.data?.zones ?? []).map((z) => <option key={z.id} value={String(z.id)}>{z.name} — {money(z.fee)}{z.freeOver != null ? ` · ${t("co.freeOver", { amount: money(z.freeOver) })}` : ""} · {t("co.days", { n: z.etaDays })}</option>)}
                  </select>
                </div>
                {!isPickup && (
                  <>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div>
                        <label htmlFor="province" className="label">{t("co.province")} <span className="text-danger">*</span></label>
                        <select id="province" className="input" {...register("province")} onChange={(e) => { setValue("province", e.target.value); setValue("district", ""); setValue("sector", ""); }}>
                          <option value="">{t("co.choose")}</option>
                          {provinces.map((p) => <option key={p} value={p}>{p}</option>)}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="district" className="label">{t("co.district")} <span className="text-danger">*</span></label>
                        <select id="district" className="input" disabled={!province} {...register("district")} onChange={(e) => { setValue("district", e.target.value); setValue("sector", ""); }}>
                          <option value="">{province ? t("co.choose") : t("co.pickProvince")}</option>
                          {districtsOf(province).map((d) => <option key={d} value={d}>{d}</option>)}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="sector" className="label">{t("co.sector")} <span className="text-danger">*</span></label>
                        <select id="sector" className="input" disabled={!district} {...register("sector")}>
                          <option value="">{district ? t("co.choose") : t("co.pickDistrict")}</option>
                          {sectorsOf(province, district).map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </div>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div>
                        <label htmlFor="cell" className="label">{t("co.cell")}</label>
                        <input id="cell" className="input" autoComplete="address-level4" {...register("cell")} />
                      </div>
                      <div>
                        <label htmlFor="village" className="label">{t("co.village")}</label>
                        <input id="village" className="input" {...register("village")} />
                      </div>
                      <div>
                        <label htmlFor="landmark" className="label">{t("co.landmark")}</label>
                        <input id="landmark" className="input" placeholder={t("co.landmarkPh")} {...register("landmark")} />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="address" className="label">{t("co.address")} <span className="text-danger">*</span></label>
                      <textarea id="address" rows={2} className={cn("input", errors.address && "border-danger")} placeholder={t("co.addressPh")} {...register("address")} />
                      {fieldError(errors.address)}
                    </div>
                    <label className="flex items-start gap-2 text-sm">
                      <input type="checkbox" className="mt-0.5 h-4 w-4 accent-brand" checked={saveAddr} onChange={(e) => setSaveAddr(e.target.checked)} />
                      <span>{t("co.saveAddr")}</span>
                    </label>
                    {missingAddress && <p role="alert" className="text-xs font-medium text-danger">{t("co.missingAddr")}</p>}
                    {zone && (
                      <p className="flex items-start gap-2 rounded-control bg-elevated px-3 py-2 text-xs text-ink-muted">
                        <Truck className="mt-0.5 h-4 w-4 shrink-0 text-brand" />{t("co.zoneInfo", { zone: zone.name, fee: money(zone.fee) })}{zone.freeOver != null && total >= zone.freeOver ? t("co.zoneFree") : ""}{t("co.zoneEta", { n: zone.etaDays })}{zone.codAllowed ? t("co.codAvail") : ""}
                      </p>
                    )}
                  </>
                )}
                {isPickup && <p className="flex items-start gap-2 rounded-control bg-elevated px-3 py-2 text-xs text-ink-muted"><Store className="mt-0.5 h-4 w-4 shrink-0 text-brand" />{t("co.pickupNote")}</p>}
              </div>
            )}

            {step === 2 && (
              <div className="space-y-3">
                <h2 className="h2">{t("co.payTitle")}</h2>
                <p className="text-xs text-ink-muted">{t("co.payHint")}</p>
                <div className="grid gap-2">
                  {methods.map(([value, label]) => (
                    <label key={value} className={cn("flex cursor-pointer items-center gap-3 rounded-card border p-3 text-sm transition", watch("paymentMethod") === value ? "border-brand bg-brand/5" : "border-line hover:border-brand/40")}>
                      <input type="radio" value={value} className="accent-brand" {...register("paymentMethod")} />
                      <span className="font-semibold">{label}</span>
                      {value === "TEST_WALLET" && <span className="ml-auto text-2xs text-ink-muted">{t("co.testMoney")}</span>}
                      {value === "COD" && <span className="ml-auto text-2xs text-ink-muted">{t("co.payRider")}</span>}
                    </label>
                  ))}
                </div>
                {watch("paymentMethod") === "TEST_WALLET" && (
                  <div className="rounded-control bg-warning/15 px-3 py-2 text-xs">
                    <p>{t("co.testBalPre")} <b>{money(walletBalance)}</b> {t("co.testOf")} <b>{t("co.testMoneyShort")}</b>. {t("co.orderTotal", { amount: money(total + deliveryFee) })}</p>
                    <p className="mt-1">
                      <Link to="/account?tab=wallet&return=checkout" onClick={goTopUp} className="link inline-flex items-center gap-1 font-bold"><Wallet className="h-3.5 w-3.5" />{t("co.topUp")}</Link>
                      {walletBalance < total + deliveryFee && <span className="ml-1 font-semibold text-danger">{t("co.tooLow")}</span>}
                    </p>
                  </div>
                )}
                {["MTN_MOMO", "AIRTEL_MONEY"].includes(watch("paymentMethod")) && <p className="rounded-control bg-elevated px-3 py-2 text-xs text-ink-muted">{t("co.sandbox")}</p>}
                {fieldError(errors.paymentMethod)}
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <h2 className="h2">{t("co.reviewTitle")}</h2>
                <dl className="grid gap-2 rounded-card bg-elevated p-3 text-sm sm:grid-cols-2">
                  <div><dt className="text-xs text-ink-muted">{t("co.contact")}</dt><dd className="font-semibold">{watch("contactName")} · {watch("contactPhone")}</dd></div>
                  <div><dt className="text-xs text-ink-muted">{t("co.payment")}</dt><dd className="font-semibold">{words(watch("paymentMethod"))}</dd></div>
                  <div className="sm:col-span-2"><dt className="text-xs text-ink-muted">{t("co.stepDelivery")}</dt><dd className="font-semibold">{zone ? [watch("address"), watch("cell") && t("co.partCell", { v: watch("cell") }), watch("village") && t("co.partVillage", { v: watch("village") }), watch("landmark") && t("co.partNear", { v: watch("landmark") }), t("co.partSector", { v: watch("sector") }), t("co.partDistrict", { v: watch("district") }), t("co.partProvince", { v: watch("province") }), `(${zone.name})`].filter(Boolean).join(", ") : t("co.pickupStore")}</dd></div>
                </dl>
                <ul className="divide-y divide-line rounded-card border border-line">
                  {items.map((i) => (
                    <li key={i.productId} className="flex items-center gap-3 p-3 text-sm">
                      <span className="h-11 w-11 shrink-0 overflow-hidden rounded-control bg-elevated"><ProductImage product={{ name: i.name, category: i.category, imageUrl: i.image }} /></span>
                      <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{i.name}</span><span className="text-xs text-ink-muted">{i.quantity} × {money(i.price)}</span></span>
                      <strong>{money(i.price * i.quantity)}</strong>
                    </li>
                  ))}
                </ul>
                <div>
                  <label htmlFor="coupon" className="label">{t("co.coupon")}</label>
                  <input id="coupon" className="input" placeholder={t("co.couponPh")} {...register("coupon")} />
                  <p className="mt-1 text-2xs text-ink-muted">{t("co.couponHint")}</p>
                </div>
                <label className="flex items-start gap-2 text-sm">
                  <input type="checkbox" className="mt-0.5 h-4 w-4 accent-brand" {...register("terms")} />
                  <span>{t("co.termsPre")} <Link to="/support#terms" className="link">{t("co.termsLink")}</Link>.</span>
                </label>
                {fieldError(errors.terms)}
                {place.isError && <p role="alert" className="rounded-control bg-danger/10 px-3 py-2 text-sm text-danger">{errorText(place.error)}</p>}
                <p className="text-2xs text-ink-muted">{t("co.submitNote")}</p>
              </div>
            )}

              </motion.div>
            </AnimatePresence>
            <div className="mt-6 flex items-center justify-between gap-3 border-t border-line pt-4">
              {step > 0 ? <button type="button" className="btn-outline" onClick={() => { setDir(-1); setStep(step - 1); }}><ArrowLeft className="h-4 w-4" />{t("co.back")}</button> : <Link to="/cart" className="btn-ghost btn-sm"><ArrowLeft className="h-4 w-4" />{t("co.backToCart")}</Link>}
              {step < 3 ? (
                <button type="button" className="btn-primary" onClick={next} disabled={advancing} aria-busy={advancing}>
                  {advancing && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}{t("co.continue")} <ArrowRight className="h-4 w-4" aria-hidden="true" /></button>
              ) : (
                <button type="button" className="btn-primary" disabled={place.isPending} onClick={submit}>
                  {place.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}{place.isPending ? t("co.placing") : t("co.placeOrder", { amount: money(total + deliveryFee) })}
                </button>
              )}
            </div>
          </form>
        </div>

        <aside className="card-flat h-fit lg:sticky lg:top-36">
          <h2 className="mb-3 flex items-center gap-2 text-base font-bold"><Package className="h-4 w-4 text-brand" />{t("cart.summary")}</h2>
          <ul className="max-h-64 space-y-2 overflow-y-auto text-sm">
            {items.map((i) => <li key={i.productId} className="flex justify-between gap-2"><span className="min-w-0 truncate text-ink-muted">{i.quantity} × {i.name}</span><span className="shrink-0 font-semibold">{money(i.price * i.quantity)}</span></li>)}
          </ul>
          <dl className="mt-3 space-y-1.5 border-t border-line pt-3 text-sm">
            <div className="flex justify-between"><dt className="text-ink-muted">{t("cart.subtotal")}</dt><dd>{money(total)}</dd></div>
            <div className="flex justify-between"><dt className="text-ink-muted">{t("cart.delivery")}{zone ? ` (${zone.name})` : ""}</dt><dd>{zone ? money(deliveryFee) : t("co.freePickup")}</dd></div>
            <div className="flex justify-between text-base font-extrabold"><dt>{t("cart.estimatedTotal")}</dt><dd>{money(total + deliveryFee)}</dd></div>
          </dl>
          <p className="mt-2 flex items-start gap-1.5 text-2xs text-ink-muted"><ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />{t("co.recalc")}</p>
        </aside>
      </div>
    </>
  );
}

