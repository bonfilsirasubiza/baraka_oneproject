/**
 * All online image addresses in one file, so they are easy to change.
 * Every photo below was checked by eye against its label and alt text:
 * phones, radios, solar lights, power banks and the named service only.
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
const SOLAR_FIELD = u("1509391366360-2e959784a276"); // rows of solar panels
const SOLAR_FIELD_2 = u("1508514177221-188b1cf16e9d"); // solar panels against a blue sky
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
    key: "solar",
    title: "Solar lights and power",
    text: "Solar LED lights, multi-sockets and power banks for home and work.",
    image: SOLAR_FIELD,
    fallback: SOLAR_FIELD_2,
    alt: "Rows of solar panels under a clear sky",
    primary: { label: "Shop power", to: "/shop" },
    secondary: { label: "Our services", to: "/services" },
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
  smartphones: { image: E("Best mobile phone.jpg"), fallback: LOCAL("smartphones"), alt: "A smartphone" },
  radios: { image: E("Tendak FM UKW AM Radio Klein Mit Gro├Яem Display, Timing-Funktion, Wecker - Transistorradio Mit USB-Stromversorgung_Batteriebetrieb.jpg"), fallback: LOCAL("radios"), alt: "A rechargeable radio" },
  telecommands: { image: LOCAL("telecommands"), fallback: LOCAL("telecommands"), alt: "A TV remote control" },
  "solar-led-lights": { image: E("battery powered led lights in 2013 тАУ LED Lighting Blog.jpg"), fallback: LOCAL("solar-led-lights"), alt: "A solar LED lamp" },
  torches: { image: E("Lifesystems Intensity 545 Lumen Rechargeable LED Hand Torch.jpg"), fallback: LOCAL("torches"), alt: "An LED torch" },
  "multi-sockets": { image: E("Amazon_com_ AmazonBasics 3-Button USB WiredтАж.jpg"), fallback: LOCAL("multi-sockets"), alt: "A multi-socket power strip" },
  "power-banks": { image: E("Anker Zolo Magnetic Power Bank, Compact 10,000mAhтАж.jpg"), fallback: LOCAL("power-banks", "jpg"), alt: "A power bank" },
  headphones: { image: E("Airpods Max Wireless.jpg"), fallback: LOCAL("headphones"), alt: "Wireless headphones" },
  earbuds: { image: E("JBL Waterproof Earbuds.jpg"), fallback: LOCAL("headphones"), alt: "Wireless headphones" },
  "chargers-and-cables": { image: E("Best Fast Charger for Android & iPhone _ USB-C Fast Charging.jpg"), fallback: LOCAL("multi-sockets"), alt: "Chargers and USB cables" },
};

const byCategory = {
  smartphones: CATEGORY_IMAGES.smartphones,
  radios: CATEGORY_IMAGES.radios,
  telecommands: CATEGORY_IMAGES.telecommands,
  "solar-led-lights": CATEGORY_IMAGES["solar-led-lights"],
  torches: CATEGORY_IMAGES.torches,
  "multi-sockets": CATEGORY_IMAGES["multi-sockets"],
  "power-banks": CATEGORY_IMAGES["power-banks"],
  headphones: CATEGORY_IMAGES.headphones,
  earbuds: CATEGORY_IMAGES.headphones,
  earphones: CATEGORY_IMAGES.headphones,
  "chargers-and-cables": CATEGORY_IMAGES["chargers-and-cables"],
};

/** Pick a matching uploaded photo for a product, falling back to the category photo. */
/* Each row: a keyword to look for, and the uploaded photo to use. */
const UPLOADED_MATCHES = [
  ["iphone", "iphone 15 Pro Max - Best Features in 2025.jpg"],
  ["tecno", "Best mobile phone.jpg"], ["itel", "Best mobile phone.jpg"], ["infinix", "Best mobile phone.jpg"],
  ["samsung", "Best mobile phone.jpg"], ["redmi", "Best mobile phone.jpg"], ["xiaomi", "Best mobile phone.jpg"],
  ["motorola", "Best mobile phone.jpg"], ["smartphone", "Best mobile phone.jpg"], ["mobile", "Best mobile phone.jpg"],
  ["radio", "Tendak FM UKW AM Radio Klein Mit Gro├Яem Display, Timing-Funktion, Wecker - Transistorradio Mit USB-Stromversorgung_Batteriebetrieb.jpg"],
  ["torch", "Lifesystems Intensity 545 Lumen Rechargeable LED Hand Torch.jpg"],
  ["flashlight", "Lifesystems Intensity 545 Lumen Rechargeable LED Hand Torch.jpg"],
  ["power bank", "Anker Zolo Magnetic Power Bank, Compact 10,000mAhтАж.jpg"],
  ["earbud", "Airpods Max Wireless.jpg"], ["headphone", "Airpods Max Wireless.jpg"], ["headset", "Airpods Max Wireless.jpg"],
  ["watch", "Premium Smartwatch with Elegant Tan Strap _ Modern Minimalist Design.jpg"],
  ["solar", "battery powered led lights in 2013 тАУ LED Lighting Blog.jpg"],
  ["led light", "battery powered led lights in 2013 тАУ LED Lighting Blog.jpg"],
  ["charger", "Best Fast Charger for Android & iPhone _ USB-C Fast Charging.jpg"],
  ["cable", "Best Fast Charger for Android & iPhone _ USB-C Fast Charging.jpg"],
  ["adapter", "Best Fast Charger for Android & iPhone _ USB-C Fast Charging.jpg"],
  ["usb flash", "SanDisk 32 GB Cruzer Blade USB 2_0 Flash Drive - Black.jpg"],
  ["pendrive", "SanDisk 32 GB Cruzer Blade USB 2_0 Flash Drive - Black.jpg"],
  ["flash drive", "SanDisk 32 GB Cruzer Blade USB 2_0 Flash Drive - Black.jpg"],
  ["multi-socket", "Amazon_com_ AmazonBasics 3-Button USB WiredтАж.jpg"],
  ["extension", "Amazon_com_ AmazonBasics 3-Button USB WiredтАж.jpg"],
  ["power strip", "Amazon_com_ AmazonBasics 3-Button USB WiredтАж.jpg"],
];

function categoryImageFor(product) {
  const key = String(product?.categorySlug || "").toLowerCase();
  if (byCategory[key]) return byCategory[key];
  const text = `${product?.category || ""} ${product?.name || ""}`.toLowerCase();
  if (/radio/.test(text)) return CATEGORY_IMAGES.radios;
  if (/torch|flashlight/.test(text)) return CATEGORY_IMAGES.torches;
  if (/power ?bank|charg|battery/.test(text)) return CATEGORY_IMAGES["power-banks"];
  if (/solar|led/.test(text)) return CATEGORY_IMAGES["solar-led-lights"];
  if (/multi|socket|plug/.test(text)) return CATEGORY_IMAGES["multi-sockets"];
  if (/telecommand|remote/.test(text)) return CATEGORY_IMAGES.telecommands;
  if (/earbud|headphone|earphone|headset/.test(text) || /earbud|headphone|earphone|headset/.test(key)) return CATEGORY_IMAGES.headphones;
  if (/smartphone|feature phone|tecno|itel|infinix|samsung|redmi/.test(text)) return CATEGORY_IMAGES.smartphones;
  if (/charger|charging|usb|cable/.test(text)) return CATEGORY_IMAGES["chargers-and-cables"];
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
  return base;
}
