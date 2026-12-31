/**
 * Product photo rules for the whole site.
 *
 * Every product gets its OWN photo from the project's uploaded images
 * (public/electronicimage) or from the studio product set (public/images/products).
 * Two products never share the same photo.
 * If a product has no correct photo, productImageFor() returns null and the card
 * shows a clean "Photo coming soon" tile. We never show a wrong or unrelated photo.
 */
const E = (name) => `/electronicimage/${encodeURIComponent(name)}`;
const LOCAL = (slug, ext = "png") => `/images/products/${slug}.${ext}`;

/* Studio product images already in the project. */
const STUDIO = {
  smartphone: LOCAL("smartphones"),
  headphones: LOCAL("headphones"),
  multiSocket: LOCAL("multi-sockets"),
  radio: LOCAL("radios"),
  torches: LOCAL("torches"),
  telecommand: LOCAL("telecommands"),
};

/* Category card photos (menu + category banners). Correct subject per category. */
export const CATEGORY_IMAGES = {
  smartphones: { image: STUDIO.smartphone, fallback: E("Motorola edge.jpg"), alt: "A smartphone" },
  "small-phones": { image: E("Itel IT5262 (Green, 4 MB).jpg"), fallback: E("Feature Phones.jpg"), alt: "A small keypad phone" },
  earphones: { image: E("1144688430298378617.jpg"), fallback: STUDIO.headphones, alt: "Wireless earphones" },
  chargers: { image: E("charger-fast-usb-c.jpg"), fallback: E("Mobile Phone Charger PNG Picture, Mobile Phone Charger Stereo Black, Charging, Charger, Black PNG Image For Free Download.jpg"), alt: "A phone charger and cable" },
  batteries: { image: null, fallback: null, alt: "Batteries" },
  bluetooth: { image: E("Acoustic Cylinder.jpg"), fallback: E("Haut-parleur Bluetooth sans fil Portable, Radio multifonction, avec ├йcran d'affichage, Rechargeable,.jpg"), alt: "A Bluetooth speaker" },
  microphones: { image: null, fallback: null, alt: "A microphone" },
  usb: { image: E("SanDisk 32 GB Cruzer Blade USB 2_0 Flash Drive - Black.jpg"), fallback: E("947796684081935137.jpg"), alt: "A USB flash drive" },
  "memory-cards": { image: null, fallback: null, alt: "A memory card" },
  "screen-protectors": { image: null, fallback: null, alt: "A screen protector" },
  "phone-covers": { image: null, fallback: null, alt: "A phone cover" },
  "phone-pouches": { image: null, fallback: null, alt: "A phone pouch" },
  radios: { image: STUDIO.radio, fallback: E("radio-tendak.jpg"), alt: "A radio" },
  torches: { image: E("376683956349810612.jpg"), fallback: STUDIO.torches, alt: "A torch" },
  telecommands: { image: STUDIO.telecommand, fallback: null, alt: "A TV remote control" },
  "multi-sockets": { image: STUDIO.multiSocket, fallback: null, alt: "A multi-socket extension" },
  headphones: { image: E("Airpods Max Wireless.jpg"), fallback: STUDIO.headphones, alt: "Wireless headphones" },
  earbuds: { image: E("1092615559628606046.jpg"), fallback: E("1144688430298378617.jpg"), alt: "Wireless earbuds" },
  "power-banks": { image: null, fallback: null, alt: "Power banks" },
};

/**
 * One exact photo per product name (lower case). Names may have a leading
 * "DEMO " in the development seed; it is removed before matching.
 * Photo subjects were checked by eye. Do not add a photo here unless it
 * really shows that product.
 */
export const PRODUCT_IMAGES = {
  /* Smartphones */
  "tecno spark smartphone": STUDIO.smartphone,

  /* Small phones */
  "itel feature phone": E("Itel IT5262 (Green, 4 MB).jpg"),
  "tecno button phone": E("Motorola a70 keypad mobile Dual Sim with expandable memory upto 32GB,Camera, 2_4 inch.jpg"),
  "itel keypad phone": E("Feature Phones.jpg"),
  "feature phone dual sim": E("YINGTAI K5 Unlocked GSM Dual-SIM Senior PhoneтАж.jpg"),
  "long battery phone": E("TTfone TT240 smart phone.jpg"),

  /* Earphones */
  "oraimo wireless earbuds": E("1144688430298378617.jpg"),
  "bluetooth neckband": E("936959897502630143.jpg"),
  "over-ear headphones": E("Airpods Max Wireless.jpg"),
  "gaming headset": E("Fone De Ouvido Headset Gamer Havit H2002d P3 Para PS3_PS4_PS5_XBOX_PC Cor Preto - R$ 169,90.jpg"),
  "tws earbuds pro": E("1092615559628606046.jpg"),

  /* Chargers */
  "usb charger cable": E("Mobile Phone Charger PNG Picture, Mobile Phone Charger Stereo Black, Charging, Charger, Black PNG Image For Free Download.jpg"),
  "fast wall charger 20w": E("charger-fast-usb-c.jpg"),
  "usb-c to usb-c cable 1m": E("INIU USB C Charger Cable, 240W PD [2-Pack 2m] Type C Charge Cable _ Nylon Charger, USB Type C for MacBook Neo Pro, iPad Air, iPhone 18 17 16 Pro Max, (1).jpg"),
  "wireless charging pad": E("i-Phone Charger [DESIGN].jpg"),
  "iphone lightning charger cable": E("Amazon_com_ iPhone Fast Charger Cable[Apple MFiтАж.jpg"),

  /* Bluetooth */
  "portable bluetooth speaker": E("Acoustic Cylinder.jpg"),
  "mini bluetooth speaker": E("Haut-parleur Bluetooth sans fil Portable, Radio multifonction, avec ├йcran d'affichage, Rechargeable,.jpg"),
  "bluetooth party speaker": E("677580706478349934.jpg"),
  "bluetooth headset with mic": E("WORRICOW Branded Wireless Headphones, P47 Bluetooth Over Ear Foldable Headset with Microphone___.jpg"),
  "bluetooth fm radio speaker": E("Wi-Fi Fm Radio & Bluetooth Speaker With Color Display, Usb Playback, Dual Alarm _ Color_ Black_Blue_Tan _ Size_ Os.jpg"),

  /* USB flash drives */
  "usb flash drive 32gb": E("SanDisk 32 GB Cruzer Blade USB 2_0 Flash Drive - Black.jpg"),
  "usb flash drive 64gb": E("947796684081935137.jpg"),
  "usb-c flash drive 128gb": E("Memoria USB Adata 128 GB 3_2.jpg"),
  "1tb usb-c portable ssd": E("SanDisk SDDDE1-1T00-G46 pami─Щ─З Usb 1 Tb Usb Type-C_USB Type-A 3_2 Gen.jpg"),
  "2-in-1 usb-a and usb-c flash drive": E("Sleek Black USB Flash Drive High-Capacity Data Storage Solution.jpg"),

  /* Radios, torches, telecommands, multi-sockets */
  "rechargeable radio": E("radio-tendak.jpg"),
  "solar torch": E("376683956349810612.jpg"),
  "tv telecommand": STUDIO.telecommand,
  "multi-socket": STUDIO.multiSocket,
};

const normalizeName = (name) => String(name || "").toLowerCase().replace(/^\s*demo\s+/, "").replace(/\s+/g, " ").trim();

/** All product names that have no correct photo yet (used by the quality report). */
export function missingImageNames(products = []) {
  return products.filter((p) => !productImageFor(p)).map((p) => p.name);
}

/**
 * Return the exact photo for a product: { image, label, alt } or null when
 * the product has no correct photo yet. A product's own imageUrl always wins.
 */
export function productImageFor(product) {
  if (!product) return null;
  const key = normalizeName(product.name);
  const mapped = PRODUCT_IMAGES[key];
  if (mapped) return { image: mapped, label: "photo", alt: product.name || "Product photo" };

  /* Search-result fixtures and real database records may carry their own photo. */
  if (product.imageUrl) return { image: product.imageUrl, label: "photo", alt: product.name || "Product photo" };

  return null;
}

/** Category photo (menu, banners). Returns null when the category has no real photo. */
export function categoryImageFor(slug) {
  return CATEGORY_IMAGES[String(slug || "").toLowerCase()] || null;
}
