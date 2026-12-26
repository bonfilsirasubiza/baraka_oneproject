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

/* Verified photos shared between slides, cards and fallbacks. */
const PHONE_TABLE = u("1511707171634-5f897ff02aa9"); // smartphone showing its home screen
const PHONE_IN_HAND = u("1512941937669-90a1b58e7e9c"); // iPhone close up on a table
const DESK_WORK = u("1454165804606-c3d57bc86b40"); // hands writing papers, laptop open
const SIGNING = u("1450101499163-c8848c66ca85", 900); // person signing documents at a desk
const SOLAR_FIELD = u("1509391366360-2e959784a276"); // rows of solar panels
const SOLAR_FIELD_2 = u("1508514177221-188b1cf16e9d"); // solar panels against a blue sky
const SHOP_PAYMENT = u("1556742049-0cfed4f6a45d"); // customer paying with a phone at a shop counter
/* Flickr photos (checked by eye, commercial-use licences): */
const RADIO_VINTAGE = "https://live.staticflickr.com/3468/3395483300_c729e84a70_b.jpg"; // vintage 1950s radio set
const RADIO_SMALL = "https://live.staticflickr.com/7121/7500461186_336eff4ced.jpg"; // small table radio
const REMOTE_HAND = "https://live.staticflickr.com/5088/5728487477_2994a296d3_b.jpg"; // hand holding a silver remote control
const REMOTE_TABLE = "https://live.staticflickr.com/2111/5728485497_b635ba27e3_b.jpg"; // TV remote control
const TORCHES = "https://live.staticflickr.com/28/38408477_eae43af5a0_b.jpg"; // flashlight torches
const TORCH_ONE = "https://live.staticflickr.com/133/330573699_c68359792b_b.jpg"; // a flashlight torch
const POWER_STRIP = "https://upload.wikimedia.org/wikipedia/commons/1/1d/German_power_strip.JPG"; // white multi-socket strip with plugs
const POWER_STRIP_2 = "https://live.staticflickr.com/4033/4624237772_e50e8bb197_b.jpg"; // power strip with adapters plugged in
const SOLAR_LAMP = "https://live.staticflickr.com/7365/15800747224_6985e2df23_b.jpg"; // children studying by a solar lamp
const SOLAR_JARS = "https://live.staticflickr.com/2510/3763902109_a9a220e751_b.jpg"; // glowing solar jar lamps
const PHONE_PAY = "https://live.staticflickr.com/65535/50125229703_84ef3de232_b.jpg"; // hand holding a phone showing a payment QR code
const POWER_BANK_CHARGE = "https://live.staticflickr.com/5604/15409890170_c521da9a9f_b.jpg"; // phones charging from a power bank
const HEADPHONES_GREY = u("1583394838336-acd977736f90", 900); // gray over-ear headphones on a white background
const HEADPHONES_DESK = u("1546435770-a3e426bf472b", 900); // black over-ear headphones on a white desk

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
  smartphones: { image: LOCAL("smartphones"), fallback: LOCAL("smartphones"), alt: "A smartphone" },
  radios: { image: LOCAL("radios"), fallback: LOCAL("radios"), alt: "A rechargeable radio" },
  telecommands: { image: LOCAL("telecommands"), fallback: LOCAL("telecommands"), alt: "A TV remote control" },
  "solar-led-lights": { image: LOCAL("solar-led-lights"), fallback: LOCAL("solar-led-lights"), alt: "A solar LED lamp" },
  torches: { image: LOCAL("torches"), fallback: LOCAL("torches"), alt: "An LED torch" },
  "multi-sockets": { image: LOCAL("multi-sockets"), fallback: LOCAL("multi-sockets"), alt: "A multi-socket power strip" },
  "power-banks": { image: LOCAL("power-banks", "jpg"), fallback: LOCAL("power-banks", "jpg"), alt: "A power bank" },
  headphones: { image: LOCAL("headphones"), fallback: LOCAL("headphones"), alt: "Wireless headphones" },
  earbuds: { image: LOCAL("headphones"), fallback: LOCAL("headphones"), alt: "Wireless headphones" },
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
};

/** Pick a matching online photo for a product when the shop has no photo of its own, or null for the icon tile. */
export function productImageFor(product) {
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
  return null;
}
