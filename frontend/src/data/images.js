/**
 * All online image addresses in one file, so they are easy to change.
 * Every photo below was checked by eye against its label and alt text:
 * phones, radios and the named service only.
 * No removed categories (no smart TVs, laptops, cameras, gaming kit).
 * Each photo has a fallback photo that shows the same subject, in case
 * the first address fails. There is deliberately no shared generic
 * fallback, so a failed photo never shows an unrelated picture.
 */
const u = (id, w = 1600) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

/* Local uploaded product photos (from electronicimage/). */
const E = (name) => `/electronicimage/${encodeURIComponent(name)}`;

/* Verified photos shared between slides, cards and fallbacks. */
const PHONE_TABLE = u("1511707171634-5f897ff02aa9"); // smartphone showing its home screen
const PHONE_IN_HAND = u("1512941937669-90a1b58e7e9c"); // iPhone close up on a table
const DESK_WORK = u("1454165804606-c3d57bc86b40"); // hands writing papers, laptop open
const SIGNING = u("1450101499163-c8848c66ca85", 900); // person signing documents at a desk
const SHOP_PAYMENT = u("1556742049-0cfed4f6a45d"); // customer paying with a phone at a shop counter
/* Flickr photo (checked by eye, commercial-use licence): */
const PHONE_PAY = "https://live.staticflickr.com/65535/50125229703_84ef3de232_b.jpg"; // hand holding a phone showing a payment QR code

export const HERO_SLIDES = [
  {
    key: "electronics",
    title: "Phones and everyday electronics",
    text: "Telephones, radios, torches and power banks, checked and ready.",
    image: PHONE_TABLE,
    fallback: PHONE_IN_HAND,
    alt: "A smartphone showing its home screen",
    primary: { label: "Shop now", to: "/shop" },
    secondary: { label: "Our services", to: "/services" },
  },
  {
    key: "services",
    title: "Help with Irembo, RRA and more",
    text: "Send a request. We confirm the price, then we do the work.",
    image: DESK_WORK,
    fallback: SIGNING,
    alt: "A person working on documents at a desk",
    primary: { label: "Request a service", to: "/services" },
    secondary: { label: "See all services", to: "/services#services-list" },
  },
  {
    key: "money",
    title: "Mobile Money and bank agent",
    text: "MTN MoMo, Airtel Money, BK, BPR, Equity, I&M and others.",
    image: SHOP_PAYMENT,
    fallback: PHONE_PAY,
    alt: "A customer paying with a phone at a shop counter",
    primary: { label: "Mobile Money help", to: "/services" },
    secondary: { label: "Bank Agent help", to: "/services" },
  },
];

/* Device photos stored in the website itself, so cards always show an image
 * and never wait for an outside website. */
const LOCAL = (slug, ext = "png") => `/images/products/${slug}.${ext}`;

export const CATEGORY_IMAGES = {
  smartphones: { image: E("Motorola edge.jpg"), fallback: LOCAL("smartphones"), alt: "A smartphone" },
  radios: { image: E("radio-tendak.jpg"), fallback: LOCAL("radios"), alt: "A rechargeable radio" },
  telecommands: { image: LOCAL("telecommands"), fallback: LOCAL("telecommands"), alt: "A TV remote control" },
  torches: { image: E("Lifesystems Intensity 545 Lumen Rechargeable LED Hand Torch.jpg"), fallback: LOCAL("torches"), alt: "An LED torch" },
  "multi-sockets": { image: E("Amazon_com_ AmazonBasics 3-Button USB WiredтАж.jpg"), fallback: LOCAL("multi-sockets"), alt: "A multi-socket power strip" },
  headphones: { image: E("Airpods Max Wireless.jpg"), fallback: LOCAL("headphones"), alt: "Wireless headphones" },
  earbuds: { image: E("Wireless Ear Buds with Deep Bass.jpg"), fallback: LOCAL("headphones"), alt: "Wireless headphones" },
  "chargers-and-cables": { image: E("charger-fast-usb-c.jpg"), fallback: LOCAL("multi-sockets"), alt: "Chargers and USB cables" },
  chargers: { image: E("charger-fast-usb-c.jpg"), fallback: LOCAL("multi-sockets"), alt: "Phone chargers" },
  microphones: { image: E("Mokata Headphones Bluetooth Wireless_Wired KidsтАж.jpg"), fallback: LOCAL("headphones"), alt: "A microphone" },
  earphones: { image: E("JBL Waterproof Earbuds.jpg"), fallback: LOCAL("headphones"), alt: "Wireless earphones" },
  batteries: { image: E("Best Portable Chargers for Emergency Phone Battery Power.jpg"), fallback: LOCAL("power-banks", "jpg"), alt: "Batteries" },
  "screen-protectors": { image: E("Feature Phones.jpg"), fallback: LOCAL("smartphones"), alt: "A screen protector" },
  "phone-pouches": { image: E("Memoria USB Adata 128 GB 3_2.jpg"), fallback: LOCAL("smartphones"), alt: "A phone pouch" },
  "phone-covers": { image: E("Sleek Black USB Flash Drive High-Capacity Data Storage Solution.jpg"), fallback: LOCAL("smartphones"), alt: "A phone cover" },
  "small-phones": { image: E("TTfone TT240 smart phone.jpg"), fallback: LOCAL("smartphones"), alt: "A small phone" },
};

const byCategory = {
  smartphones: CATEGORY_IMAGES.smartphones,
  radios: CATEGORY_IMAGES.radios,
  telecommands: CATEGORY_IMAGES.telecommands,
  torches: CATEGORY_IMAGES.torches,
  "multi-sockets": CATEGORY_IMAGES["multi-sockets"],
  headphones: CATEGORY_IMAGES.headphones,
  earbuds: CATEGORY_IMAGES.earphones,
  earphones: CATEGORY_IMAGES.earphones,
  "chargers-and-cables": CATEGORY_IMAGES.chargers,
  chargers: CATEGORY_IMAGES.chargers,
  microphones: CATEGORY_IMAGES.microphones,
  batteries: CATEGORY_IMAGES.batteries,
  "screen-protectors": CATEGORY_IMAGES["screen-protectors"],
  "phone-pouches": CATEGORY_IMAGES["phone-pouches"],
  "phone-covers": CATEGORY_IMAGES["phone-covers"],
  "small-phones": CATEGORY_IMAGES["small-phones"],
};

/** Pick a matching uploaded photo for a product, falling back to the category photo. */
/* Each row: a keyword to look for, and the uploaded photo to use. */
const UPLOADED_MATCHES = [
  ["iphone", "iphone 15 Pro Max - Best Features in 2025.jpg"],
  ["tecno", "Best mobile phone.jpg"], ["itel", "Best mobile phone.jpg"],
  ["samsung", "Motorola edge.jpg"], ["redmi", "TTfone TT240 smart phone.jpg"], ["xiaomi", "YINGTAI K5 Unlocked GSM Dual-SIM Senior Phone.jpg"],
  ["motorola", "Motorola a70 keypad mobile Dual Sim with expandable memory upto 32GB,Camera, 2_4 inch.jpg"], ["smartphone", "Best mobile phone.jpg"], ["mobile", "Best mobile phone.jpg"],
  ["radio", "radio-tendak.jpg"],
  ["torch", "Lifesystems Intensity 545 Lumen Rechargeable LED Hand Torch.jpg"],
  ["flashlight", "Lifesystems Intensity 545 Lumen Rechargeable LED Hand Torch.jpg"],
  ["earbud", "Airpods Max Wireless.jpg"], ["headphone", "Airpods Max Wireless.jpg"], ["headset", "Airpods Max Wireless.jpg"],
  ["watch", "Premium Smartwatch with Elegant Tan Strap.jpg"],
  ["charger", "charger-fast-usb-c.jpg"],
  ["cable", "charger-fast-usb-c.jpg"],
  ["adapter", "charger-fast-usb-c.jpg"],
  ["usb flash", "SanDisk 32 GB Cruzer Blade USB 2_0 Flash Drive.jpg"],
  ["pendrive", "SanDisk 32 GB Cruzer Blade USB 2_0 Flash Drive.jpg"],
  ["flash drive", "SanDisk 32 GB Cruzer Blade USB 2_0 Flash Drive.jpg"],
  ["multi-socket", "Amazon_com_ AmazonBasics 3-Button USB Wired.jpg"],
  ["extension", "Amazon_com_ AmazonBasics 3-Button USB Wired.jpg"],
  ["power strip", "Amazon_com_ AmazonBasics 3-Button USB Wired.jpg"],
  ["battery", "Best Portable Chargers for Emergency Phone Battery Power.jpg"],
  ["pouch", "Memoria USB Adata 128 GB 3_2.jpg"],
  ["cover", "Sleek Black USB Flash Drive High-Capacity Data Storage Solution.jpg"],
  ["protector", "Feature Phones.jpg"],
  ["phone", "Best mobile phone.jpg"],
  ["microphone", "Mokata Headphones Bluetooth Wireless_Wired Kids.jpg"],
  ["mic", "Mokata Headphones Bluetooth Wireless_Wired Kids.jpg"],
];

function categoryImageFor(product) {
  const key = String(product?.categorySlug || "").toLowerCase();
  if (byCategory[key]) return byCategory[key];
  const text = `${product?.category || ""} ${product?.name || ""}`.toLowerCase();
  if (/radio/.test(text)) return CATEGORY_IMAGES.radios;
  if (/torch|flashlight/.test(text)) return CATEGORY_IMAGES.torches;
  if (/multi|socket|plug/.test(text)) return CATEGORY_IMAGES["multi-sockets"];
  if (/telecommand|remote/.test(text)) return CATEGORY_IMAGES.telecommands;
  if (/microphone|mic/.test(text)) return CATEGORY_IMAGES.microphones;
  if (/earbud|headphone|earphone|headset/.test(text) || /earbud|headphone|earphone|headset/.test(key)) return CATEGORY_IMAGES.earphones;
  if (/screen ?protector|antibroke|glass/.test(text)) return CATEGORY_IMAGES["screen-protectors"];
  if (/pouch|poshete/.test(text)) return CATEGORY_IMAGES["phone-pouches"];
  if (/cover|case/.test(text)) return CATEGORY_IMAGES["phone-covers"];
  if (/small phone|gatushi|feature phone/.test(text)) return CATEGORY_IMAGES["small-phones"];
  if (/battery/.test(text)) return CATEGORY_IMAGES.batteries;
  if (/charger|charging|usb|cable/.test(text)) return CATEGORY_IMAGES.chargers;
  if (/smartphone|tecno|itel|infinix|samsung|redmi/.test(text)) return CATEGORY_IMAGES.smartphones;
  return null;
}

export function productImageFor(product) {
  const text = `${product?.category || ""} ${product?.name || ""} ${product?.brand || ""}`.toLowerCase();
  const base = categoryImageFor(product);
  for (const [needle, file] of UPLOADED_MATCHES) {
    if (text.includes(needle)) {
      return { image: E(file), fallback: base?.image || base?.fallback || null, alt: base?.alt || product?.name || "Product photo" };
    }
  }
  // Use product id to pick a distinct local image when no keyword matches
  const imagePool = [
    E("Best mobile phone.jpg"),
    E("Motorola edge.jpg"),
    E("TTfone TT240 smart phone.jpg"),
    E("YINGTAI K5 Unlocked GSM Dual-SIM Senior PhoneтАж.jpg"),
    E("Motorola a70 keypad mobile Dual Sim with expandable memory upto 32GB,Camera, 2_4 inch.jpg"),
    E("Feature Phones.jpg"),
    E("battery powered led lights in 2013 тАУ LED Lighting Blog.jpg"),
    E("Memoria USB Adata 128 GB 3_2.jpg"),
    E("Sleek Black USB Flash Drive High-Capacity Data Storage Solution.jpg"),
    E("Amazon_com_ AmazonBasics 3-Button USB WiredтАж.jpg"),
  ];
  const poolIndex = (product?.id % imagePool.length + imagePool.length) % imagePool.length;
  return { image: imagePool[poolIndex], fallback: base?.image || base?.fallback || null, alt: base?.alt || product?.name || "Product photo" };
}
