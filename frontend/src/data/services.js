/**
 * All digital services shown on the site. Kept in sync with the database
 * (digital_services): Irembo, RRA, RDB, RSSB, RURA, Bank Agent, Mobile Money
 * and Utility bills. Plain data only, so the mock API can import it too.
 * Every service has its own link: /services?service=<slug>.
 */
export const SERVICES = [
  { slug: "irembo", key: "irembo", name: "Irembo", page: "irembo" },
  { slug: "rra", key: "rra", name: "RRA", page: "rra" },
  { slug: "rdb", key: "rdb", name: "RDB", page: "rdb" },
  { slug: "rssb", key: "rssb", name: "RSSB", page: "rssb" },
  { slug: "rura", key: "rura", name: "RURA", page: "rura" },
  { slug: "bank-agent", key: "bank", name: "Bank Agent", page: "bank-agent" },
  { slug: "mobile-money", key: "momo", name: "Mobile Money", page: "mobile-money" },
  { slug: "utility-bills", key: "utility", name: "Utility bills", page: "utility-bills" },
];

export const SERVICE_SLUG_BY_NAME = Object.fromEntries(SERVICES.map((s) => [s.name.toLowerCase(), s.slug]));

/** Turn a service name ("Utility bills") or key ("utility") into its URL slug. */
export function serviceSlug(nameOrKey) {
  const raw = String(nameOrKey || "").trim().toLowerCase();
  const byName = SERVICE_SLUG_BY_NAME[raw];
  if (byName) return byName;
  const byKey = SERVICES.find((s) => s.key === raw || s.slug === raw);
  return byKey ? byKey.slug : raw.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function serviceBySlug(slug) {
  const s = String(slug || "").toLowerCase();
  return SERVICES.find((x) => x.slug === s || x.key === s) || null;
}

export const serviceLink = (nameOrKey) => {
  const slug = serviceSlug(nameOrKey);
  return slug ? `/services?service=${slug}` : "/services";
};
