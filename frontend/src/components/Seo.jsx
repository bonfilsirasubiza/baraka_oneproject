import { useEffect } from "react";

const SITE = "BARAKA RWANDA";
const BASE = (import.meta.env.VITE_SITE_URL || "https://baraka.rw").replace(/\/$/, "");

function setMeta(key, content, isProperty = false) {
  if (content == null) return;
  let el = document.head.querySelector(`meta[${isProperty ? "property" : "name"}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(isProperty ? "property" : "name", key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

/**
 * Per-page SEO: title, description, Open Graph / Twitter share tags,
 * canonical link and optional JSON-LD structured data.
 * Use `jsonLd` only with real data (price, stock, real reviews).
 */
export default function Seo({ title, description, image = "/og-image.png", path, type = "website", jsonLd }) {
  useEffect(() => {
    const fullTitle = title ? `${title} | ${SITE}` : `${SITE} | Electronics & Digital Services`;
    document.title = fullTitle;
    setMeta("description", description);
    setMeta("og:title", fullTitle, true);
    setMeta("og:description", description, true);
    setMeta("og:type", type, true);
    setMeta("og:image", image, true);
    setMeta("twitter:title", fullTitle);
    setMeta("twitter:description", description);
    setMeta("twitter:image", image);

    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (path) {
      if (!canonical) { canonical = document.createElement("link"); canonical.rel = "canonical"; document.head.appendChild(canonical); }
      canonical.href = `${BASE}${path}`;
    } else if (canonical) {
      canonical.remove();
    }

    let script;
    if (jsonLd) {
      script = document.createElement("script");
      script.type = "application/ld+json";
      script.text = JSON.stringify(jsonLd);
      document.head.appendChild(script);
    }
    return () => {
      if (script) script.remove();
      if (path && canonical) canonical.remove();
    };
  }, [title, description, image, path, type, jsonLd]);
  return null;
}
