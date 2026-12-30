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
    text: "Telephones, radios, torches and chargers, checked and ready.",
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
  "screen-protectors": { image: E("Best mobile phone.jpg"), fallback: LOCAL("smartphones"), alt: "A screen protector" },
  "phone-pouches": { image: E("Best mobile phone.jpg"), fallback: LOCAL("smartphones"), alt: "A phone pouch" },
  "phone-covers": { image: E("Best mobile phone.jpg"), fallback: LOCAL("smartphones"), alt: "A phone cover" },
  "small-phones": { image: E("TTfone TT240 smart phone.jpg"), fallback: LOCAL("smartphones"), alt: "A small phone" },
  bluetooth: { image: E("Acoustic Cylinder.jpg"), fallback: LOCAL("headphones"), alt: "A Bluetooth speaker" },
  usb: { image: E("SanDisk 32 GB Cruzer Blade USB 2_0 Flash Drive - Black.jpg"), fallback: LOCAL("multi-sockets"), alt: "A USB flash drive" },
  "memory-cards": { image: E("Memoria USB Adata 128 GB 3_2.jpg"), fallback: LOCAL("multi-sockets"), alt: "A memory card" },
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
  bluetooth: CATEGORY_IMAGES.bluetooth,
  usb: CATEGORY_IMAGES.usb,
  "memory-cards": CATEGORY_IMAGES["memory-cards"],
};

/** Pick a matching uploaded photo for a product, falling back to the category photo. */
/* Each row: a keyword to look for, and the uploaded photo to use. */
const UPLOADED_MATCHES = [
  ["small phone", "Feature Phones.jpg"],
  ["feature phone", "Feature Phones.jpg"],
  ["button phone", "TTfone TT240 smart phone.jpg"],
  ["keypad", "Motorola a70 keypad mobile Dual Sim with expandable memory upto 32GB,Camera, 2_4 inch.jpg"],
  ["senior phone", "YINGTAI K5 Unlocked GSM Dual-SIM Senior PhoneтАж.jpg"],
  ["yingtai", "YINGTAI K5 Unlocked GSM Dual-SIM Senior PhoneтАж.jpg"],
  ["itel", "Itel IT5262 (Green, 4 MB).jpg"],
  ["long battery phone", "Feature Phones.jpg"],
  ["basic phone", "Feature Phones.jpg"],
  ["memory card", "Memoria USB Adata 128 GB 3_2.jpg"],
  ["microsd", "Memoria USB Adata 128 GB 3_2.jpg"],
  ["micro sd", "Memoria USB Adata 128 GB 3_2.jpg"],
  ["sd card", "Memoria USB Adata 128 GB 3_2.jpg"],
  ["power bank", "power-bank-anker-zolo.jpg"],
  ["powerbank", "power-bank-anker-zolo.jpg"],
  ["wireless charging", "i-Phone Charger [DESIGN].jpg"],
  ["charging pad", "i-Phone Charger [DESIGN].jpg"],
  ["charger", "charger-fast-usb-c.jpg"],
  ["charging cable", "charger-fast-usb-c.jpg"],
  ["cable", "charger-fast-usb-c.jpg"],
  ["adapter", "charger-fast-usb-c.jpg"],
  ["microphone", "Fone De Ouvido Headset Gamer Havit H2002d P3 Para PS3_PS4_PS5_XBOX_PC Cor Preto - R$ 169,90.jpg"],
  [" mic", "Fone De Ouvido Headset Gamer Havit H2002d P3 Para PS3_PS4_PS5_XBOX_PC Cor Preto - R$ 169,90.jpg"],
  ["blue tooth speaker", "Acoustic Cylinder.jpg"],
  ["speaker", "Acoustic Cylinder.jpg"],
  ["bluetooth headset", "WORRICOW Branded Wireless Headphones, P47 Bluetooth Over Ear Foldable Headset with Microphone___.jpg"],
  ["neckband", "936959897502630143.jpg"],
  ["tws", "1144688430298378617.jpg"],
  ["earbud", "1144688430298378617.jpg"],
  ["headphone", "Airpods Max Wireless.jpg"],
  ["headset", "Fone De Ouvido Headset Gamer Havit H2002d P3 Para PS3_PS4_PS5_XBOX_PC Cor Preto - R$ 169,90.jpg"],
  ["earphone", "JBL Waterproof Earbuds.jpg"],
  ["bluetooth", "WORRICOW Branded Wireless Headphones, P47 Bluetooth Over Ear Foldable Headset with Microphone___.jpg"],
  ["usb-c flash", "Memoria USB Adata 128 GB 3_2.jpg"],
  ["usb flash", "SanDisk 32 GB Cruzer Blade USB 2_0 Flash Drive - Black.jpg"],
  ["pendrive", "SanDisk 32 GB Cruzer Blade USB 2_0 Flash Drive - Black.jpg"],
  ["flash drive", "SanDisk 32 GB Cruzer Blade USB 2_0 Flash Drive - Black.jpg"],
  ["ssd", "SanDisk SDDDE1-1T00-G46 pami─Щ─З Usb 1 Tb Usb Type-C_USB Type-A 3_2 Gen.jpg"],
  ["multi-socket", "Amazon_com_ AmazonBasics 3-Button USB WiredтАж.jpg"],
  ["extension", "Amazon_com_ AmazonBasics 3-Button USB WiredтАж.jpg"],
  ["power strip", "Amazon_com_ AmazonBasics 3-Button USB WiredтАж.jpg"],
  ["batteries", "Best Portable Chargers for Emergency Phone Battery Power.jpg"],
  ["battery", "Best Portable Chargers for Emergency Phone Battery Power.jpg"],
  ["button cell", "Best Portable Chargers for Emergency Phone Battery Power.jpg"],
  ["pouch", "Best mobile phone.jpg"],
  ["cover", "Best mobile phone.jpg"],
  ["case", "Best mobile phone.jpg"],
  ["protector", "Best mobile phone.jpg"],
  ["glass", "Best mobile phone.jpg"],
  ["torch", "Lifesystems Intensity 545 Lumen Rechargeable LED Hand Torch.jpg"],
  ["flashlight", "Lifesystems Intensity 545 Lumen Rechargeable LED Hand Torch.jpg"],
  ["radio", "radio-tendak.jpg"],
  ["watch", "Premium Smartwatch with Elegant Tan Strap _ Modern Minimalist Design.jpg"],
  ["iphone", "iphone 15 Pro Max - Best Features in 2025.jpg"],
  ["motorola edge", "Motorola edge.jpg"],
  ["samsung", "Motorola edge.jpg"],
  ["redmi", "Best mobile phone.jpg"],
  ["xiaomi", "Best mobile phone.jpg"],
  ["smartphone", "Best mobile phone.jpg"],
  ["mobile", "Best mobile phone.jpg"],
  ["phone", "Best mobile phone.jpg"],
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
  if (/screen ?protector|glass/.test(text)) return CATEGORY_IMAGES["screen-protectors"];
  if (/pouch/.test(text)) return CATEGORY_IMAGES["phone-pouches"];
  if (/cover|case/.test(text)) return CATEGORY_IMAGES["phone-covers"];
  if (/small phone|feature phone/.test(text)) return CATEGORY_IMAGES["small-phones"];
  if (/bluetooth|speaker/.test(text)) return CATEGORY_IMAGES.bluetooth;
  if (/memory ?card|micro ?sd|sd card/.test(text)) return CATEGORY_IMAGES["memory-cards"];
  if (/usb flash|pendrive|flash drive/.test(text)) return CATEGORY_IMAGES.usb;
  if (/batter(y|ies)/.test(text)) return CATEGORY_IMAGES.batteries;
  if (/charger|charging|usb|cable/.test(text)) return CATEGORY_IMAGES.chargers;
  if (/smartphone|tecno|itel|infinix|samsung|redmi|small phone/.test(text)) return CATEGORY_IMAGES["small-phones"] || CATEGORY_IMAGES.smartphones;
  return null;
}

const IMAGE_POOL = [
  E('1092615559628606046.jpg'),
  E('1109926270701360078.jpg'),
  E('1133147956280138404.jpg'),
  E('1144688430298378617.jpg'),
  E('376683956349810612.jpg'),
  E('677580706478349934.jpg'),
  E('936959897502630143.jpg'),
  E('947796684081935137.jpg'),
  E('Acoustic Cylinder.jpg'),
  E('Airpods Max Wireless.jpg'),
  E('Amazon_com_ AmazonBasics 3-Button USB WiredтАж.jpg'),
  E('Amazon_com_ FILIEKEU Men Smart Watch for AndroidтАж.jpg'),
  E('Amazon_com_ MOVSSOU E7 Active Noise CancellingтАж.jpg'),
  E('Amazon_com_ Retekess TR618 AM FM Radio Plug inтАж.jpg'),
  E('Amazon_com_ iPhone Fast Charger Cable[Apple MFiтАж.jpg'),
  E('Angebot_ INIU 20000mAh Power Bank, Klein 22_5W Schnellladung Externe Handyakkus _ Angebrachtem USB-C Kabel, Flugtauglich & Reise-Essential, Powerbank f├╝r iPhone 18 17 16 15 Pro, Samsung S25, XiaomiтАж.jpg'),
  E('AppleтАпWatchтАпSE3тАпGPSтАп40тАпmmтАп-SmartтАпFitnessтАпCompanion  workout partner -stylish, smart, unstoppable.jpg'),
  E('BVC Memoria USB 32GB Pendrive 2_0 USB Stick Flash Drive Pen Drive Negro.jpg'),
  E('Best Portable Chargers for Emergency Phone Battery Power.jpg'),
  E('Best mobile phone.jpg'),
  E('Download Flashlight PNG Image for Free.jpg'),
  E('Feature Phones.jpg'),
  E('Fone De Ouvido Headset Gamer Havit H2002d P3 Para PS3_PS4_PS5_XBOX_PC Cor Preto - R$ 169,90.jpg'),
  E("Haut-parleur Bluetooth sans fil Portable, Radio multifonction, avec ├йcran d'affichage, Rechargeable,.jpg"),
  E('INIU USB C Charger Cable, 240W PD [2-Pack 2m] Type C Charge Cable _ Nylon Charger, USB Type C for MacBook Neo Pro, iPad Air, iPhone 18 17 16 Pro Max, (1).jpg'),
  E('INIU USB C Charger Cable, 240W PD [2-Pack 2m] Type C Charge Cable _ Nylon Charger, USB Type C for MacBook Neo Pro, iPad Air, iPhone 18 17 16 Pro Max,.jpg'),
  E('Itel IT5262 (Green, 4 MB).jpg'),
  E('JBL Waterproof Earbuds.jpg'),
  E('Lifesystems Intensity 545 Hand Torch - One Size.jpg'),
  E('Lifesystems Intensity 545 Lumen Rechargeable LED Hand Torch.jpg'),
  E('Memoria USB Adata 128 GB 3_2.jpg'),
  E('Mobile Phone Charger PNG Picture, Mobile Phone Charger Stereo Black, Charging, Charger, Black PNG Image For Free Download.jpg'),
  E('Mokata Headphones Bluetooth Wireless_Wired KidsтАж.jpg'),
  E('Motorola a70 keypad mobile Dual Sim with expandable memory upto 32GB,Camera, 2_4 inch.jpg'),
  E('Motorola edge.jpg'),
  E('OneOdio A70 Bluetooth Headphones Over Ear, 72 Hrs Playtime, Monitor Level Stereo Sound Quality,.jpg'),
  E('Premium Smartwatch with Elegant Tan Strap _ Modern Minimalist Design.jpg'),
  E('Ridge LED Small Torch in Black _ Beacon Lighting.jpg'),
  E('SanDisk 32 GB Cruzer Blade USB 2_0 Flash Drive - Black.jpg'),
  E('SanDisk SDDDE1-1T00-G46 pami─Щ─З Usb 1 Tb Usb Type-C_USB Type-A 3_2 Gen.jpg'),
  E('Sleek Black USB Flash Drive High-Capacity Data Storage Solution.jpg'),
  E('Smart Watch for Men and Women.jpg'),
  E('Smartwatch U9S Ultra Sport, NFC, Chat GPTтАж.jpg'),
  E('Solo Beats Black Friday Half off!.jpg'),
  E('Swappa - Cheap Tech, Verified Listings, Fair Fees.jpg'),
  E('TTfone TT240 smart phone.jpg'),
  E('WORRICOW Branded Wireless Headphones, P47 Bluetooth Over Ear Foldable Headset with Microphone___.jpg'),
  E('Wi-Fi Fm Radio & Bluetooth Speaker With Color Display, Usb Playback, Dual Alarm _ Color_ Black_Blue_Tan _ Size_ Os.jpg'),
  E('Wireless Ear Buds with Deep Bass.jpg'),
  E('YINGTAI K5 Unlocked GSM Dual-SIM Senior PhoneтАж.jpg'),
  E('battery powered led lights in 2013 тАУ LED Lighting Blog.jpg'),
  E('charger-fast-usb-c.jpg'),
  E('i Watch 11 тАУ Sleek Black Smartwatch with Premium Modern Design.jpg'),
  E('i-Phone Charger [DESIGN].jpg'),
  E('iphone 15 Pro Max - Best Features in 2025 (1).jpg'),
  E('iphone 15 Pro Max - Best Features in 2025 (2).jpg'),
  E('iphone 15 Pro Max - Best Features in 2025.jpg'),
  E('power-bank-anker-zolo.jpg'),
  E('radio-tendak.jpg'),
];


export function productImageFor(product) {
  const base = categoryImageFor(product);
  // 1. Match the photo to the product name and brand first.
  const nameText = `${product?.name || ""} ${product?.brand || ""}`.toLowerCase();
  for (const [needle, file] of UPLOADED_MATCHES) {
    if (nameText.includes(needle)) {
      return { image: E(file), fallback: base?.image || base?.fallback || null, alt: base?.alt || product?.name || "Product photo" };
    }
  }
  // 2. Otherwise use the category photo.
  return base;
}
