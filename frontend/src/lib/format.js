import i18n from "../i18n";

const rwf = new Intl.NumberFormat("en-RW", { maximumFractionDigits: 0 });
/** One shared price formatter: "RWF 25,000". No decimals. */
export const money = (v) => `RWF ${rwf.format(Number(v ?? 0))}`;
export const when = (v) => (v ? new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Kigali" }).format(new Date(v)) : "");
export const day = (v) => (v ? new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Africa/Kigali" }).format(new Date(v)) : "");

const NAMES = { COD: "Cash on delivery", MTN_MOMO: "MTN Mobile Money", AIRTEL_MONEY: "Airtel Money", BANK_TRANSFER: "Bank transfer", CASH: "Cash", POS: "Counter sale", PDF: "PDF", CARD: "Card" };
/** Turns codes such as OUT_FOR_DELIVERY into words. Uses the locale text when a key exists. */
export const words = (v) => {
  const key = String(v ?? "");
  const fallback = NAMES[key] ?? key.replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase().replace(/^./, (c) => c.toUpperCase());
  return i18n.t(`words.${key}`, { defaultValue: fallback });
};
export const PHONE = /^\+2507[0-9]{8}$/;
export const initials = (name) => String(name ?? "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "B";
export const percentOff = (price, discount) => (discount != null && Number(price) > 0 ? Math.round((1 - Number(discount) / Number(price)) * 100) : 0);
/** Plain description of an automatic promotion (from GET /public/store). */
export const promoText = (pr) => {
  if (!pr) return "";
  const base = pr.kind === "PERCENT" ? i18n.t("promo.percent", { v: Number(pr.value) })
    : pr.kind === "FIXED" ? i18n.t("promo.fixed", { amount: money(pr.value) })
      : i18n.t("promo.bogo");
  return Number(pr.minOrder) > 0 ? i18n.t("promo.withMin", { base, min: money(pr.minOrder) }) : base;
};
export const stockLabel = (available) => {
  const n = Number(available ?? 0);
  if (n < 1) return { text: i18n.t("stock.out"), tone: "danger", inStock: false };
  if (n <= 3) return { text: i18n.t("stock.onlyLeft", { n }), tone: "warning", inStock: true };
  return { text: i18n.t("stock.in"), tone: "success", inStock: true };
};
