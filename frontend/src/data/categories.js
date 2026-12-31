/**
 * Shop categories and their subcategories.
 * Order and content match the shared rules in src/lib/catalog.js.
 * Power banks are removed from the shop (see EXCLUDED_CATEGORY_SLUGS).
 * Subcategory values are plain words that appear in the product name or
 * description, so the same value works in the navbar menu and the shop filters.
 */
import { Zap, Mic, Headphones, Battery, Shield, Briefcase, CaseUpper, Smartphone, Bluetooth, Usb, MemoryStick,
  Radio, SlidersHorizontal, Flashlight, PlugZap, Package } from "lucide-react";
import { CATEGORY_IMAGES } from "./images";

const E = (name) => `/electronicimage/${encodeURIComponent(name)}`;

/* Readable subcategory label from its filter value. */
export function subLabel(value) {
  if (!value) return "";
  const v = String(value);
  if (/^(AA|AAA|USB|TV|GaN|FM)/.test(v) || /^[A-Z0-9]{1,4}$/.test(v)) return v;
  return v.charAt(0).toUpperCase() + v.slice(1);
}

export const CATEGORIES = [
  {
    slug: "smartphones",
    name: "Smartphones",
    icon: Smartphone,
    tagline: "New phones with clear specs and warranty.",
    description: "Smartphones from trusted brands, delivered across Rwanda.",
    banner: CATEGORY_IMAGES.smartphones.image,
    groups: [{ label: "Brand", options: ["Tecno"] }],
  },
  {
    slug: "small-phones",
    name: "Small phones",
    icon: Smartphone,
    tagline: "Simple, strong and affordable keypad phones.",
    description: "Button phones and basic feature phones with long battery life.",
    banner: E("Feature Phones.jpg"),
    groups: [
      { label: "Brand", options: ["Itel", "Tecno"] },
      { label: "Type", options: ["button phone", "feature phone", "keypad", "dual SIM"] },
      { label: "Feature", options: ["long battery", "basic phone"] },
    ],
  },
  {
    slug: "earphones",
    name: "Earphones",
    icon: Headphones,
    tagline: "Enjoy your music and calls.",
    description: "Wireless earbuds, wired earphones, neckbands, headphones and headsets.",
    banner: CATEGORY_IMAGES.earphones.image,
    groups: [
      { label: "Wireless", options: ["earbuds", "neckband", "bluetooth"] },
      { label: "Wired", options: ["wired", "USB-C"] },
      { label: "Over-ear", options: ["headphones", "headset"] },
    ],
  },
  {
    slug: "chargers",
    name: "Chargers",
    icon: Zap,
    tagline: "Fast and reliable power for every phone.",
    description: "Wall chargers, cables and wireless charging for your phone.",
    banner: CATEGORY_IMAGES.chargers.image,
    groups: [
      { label: "Wall", options: ["wall charger", "wireless charging", "GaN"] },
      { label: "Cables", options: ["cable", "lightning"] },
      { label: "Other", options: ["car charger"] },
    ],
  },
  {
    slug: "batteries",
    name: "Batteries",
    icon: Battery,
    tagline: "Long-lasting energy for all your devices.",
    description: "Phone batteries, household batteries and special batteries.",
    banner: null,
    groups: [
      { label: "Household", options: ["AA batteries", "AAA", "9V"] },
      { label: "Phone", options: ["smartphone battery"] },
      { label: "Special", options: ["rechargeable", "button cell"] },
    ],
  },
  {
    slug: "bluetooth",
    name: "Bluetooth",
    icon: Bluetooth,
    tagline: "Wireless sound and hands-free calling.",
    description: "Bluetooth speakers, headsets and hands-free kits for your phone.",
    banner: CATEGORY_IMAGES.bluetooth.image,
    groups: [
      { label: "Speakers", options: ["portable", "mini", "party", "FM radio"] },
      { label: "Headsets", options: ["headset", "neckband", "hands-free"] },
    ],
  },
  {
    slug: "microphones",
    name: "Microphones",
    icon: Mic,
    tagline: "Clear sound for calls, recording and performance.",
    description: "Microphones for calls, recording and performance.",
    banner: null,
    groups: [
      { label: "Type", options: ["lapel", "lavalier", "condenser", "desktop", "karaoke"] },
      { label: "Connection", options: ["USB", "wireless"] },
    ],
  },
  {
    slug: "usb",
    name: "USB flash drives",
    icon: Usb,
    tagline: "Store and carry your files anywhere.",
    description: "USB flash drives, portable SSDs and pendrives in different sizes and ports.",
    banner: CATEGORY_IMAGES.usb.image,
    groups: [
      { label: "Capacity", options: ["32GB", "64GB", "128GB", "256GB", "1TB"] },
      { label: "Port", options: ["USB-C", "2-in-1"] },
    ],
  },
  {
    slug: "memory-cards",
    name: "Memory cards",
    icon: MemoryStick,
    tagline: "More space for photos, music and apps.",
    description: "microSD and memory cards for phones, radios, cameras and speakers.",
    banner: null,
    groups: [
      { label: "Capacity", options: ["8GB microSD", "16GB", "32GB", "64GB", "128GB", "256GB"] },
      { label: "Type", options: ["microSD"] },
    ],
  },
  {
    slug: "screen-protectors",
    name: "Screen protectors",
    icon: Shield,
    tagline: "Protect your screen from scratches and cracks.",
    description: "Tempered glass, full cover, privacy, matte and film protectors.",
    banner: null,
    groups: [
      { label: "Glass", options: ["tempered glass", "full cover", "privacy", "matte", "9H"] },
      { label: "Film", options: ["hydrogel"] },
      { label: "Camera", options: ["camera lens"] },
    ],
  },
  {
    slug: "phone-covers",
    name: "Phone covers",
    icon: CaseUpper,
    tagline: "Style and protection for your phone.",
    description: "Silicone, transparent, leather, flip, wallet and shockproof covers.",
    banner: null,
    groups: [
      { label: "Style", options: ["silicone", "transparent", "leather", "hard shell"] },
      { label: "Type", options: ["flip", "wallet", "shockproof", "case", "cover"] },
    ],
  },
  {
    slug: "phone-pouches",
    name: "Phone pouches",
    icon: Briefcase,
    tagline: "Carry your phone safely and in style.",
    description: "Waist, belt, neck, crossbody and sleeve pouches.",
    banner: null,
    groups: [
      { label: "Type", options: ["waist", "belt", "neck", "crossbody", "sleeve"] },
      { label: "Feature", options: ["waterproof"] },
    ],
  },
  {
    slug: "radios",
    name: "Radios",
    icon: Radio,
    tagline: "Clear reception at home and at work.",
    description: "Rechargeable radios with clear sound.",
    banner: CATEGORY_IMAGES.radios.image,
    groups: [{ label: "Type", options: ["rechargeable"] }],
  },
  {
    slug: "torches",
    name: "Torches",
    icon: Flashlight,
    tagline: "Light for home, travel and work.",
    description: "Solar and rechargeable torches.",
    banner: CATEGORY_IMAGES.torches.image,
    groups: [{ label: "Type", options: ["solar"] }],
  },
  {
    slug: "telecommands",
    name: "Telecommands",
    icon: SlidersHorizontal,
    tagline: "Replacement remote controls.",
    description: "TV telecommands for home use.",
    banner: CATEGORY_IMAGES.telecommands.image,
    groups: [{ label: "Use", options: ["TV"] }],
  },
  {
    slug: "multi-sockets",
    name: "Multi-sockets",
    icon: PlugZap,
    tagline: "Charge and power several devices at once.",
    description: "Multi-socket extension boards for home and office.",
    banner: CATEGORY_IMAGES["multi-sockets"].image,
    groups: [],
  },
];

export const CATEGORY_BY_SLUG = Object.fromEntries(CATEGORIES.map((c) => [c.slug, c]));

export const CATEGORY_ICON = Object.fromEntries(CATEGORIES.map((c) => [c.name.toLowerCase(), c.icon]));

export function categoryBanner(slug) {
  const m = CATEGORY_IMAGES[slug];
  if (m?.image) return m;
  const meta = CATEGORY_BY_SLUG[slug];
  return meta?.banner ? { image: meta.banner, alt: meta.name } : null;
}

export { Package };
