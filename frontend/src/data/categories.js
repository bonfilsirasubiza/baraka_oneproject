/**
 * The eight main shop categories.
 * Each has an icon, a short description, a banner image and subcategory filters.
 * Product photos come from the same uploaded set in images.js (category image fallback).
 * Subcategory filters match words in the product name, description or specifications,
 * so no product data is invented.
 */
import { Zap, Mic, Headphones, Battery, Shield, Briefcase, CaseUpper, Smartphone, Bluetooth, Usb, MemoryStick } from "lucide-react";
import { CATEGORY_IMAGES } from "./images";

const E = (name) => `/electronicimage/${encodeURIComponent(name)}`;

export const CATEGORIES = [
  {
    slug: "chargers",
    name: "Chargers",
    icon: Zap,
    tagline: "Fast and reliable power for every phone.",
    description: "Wall chargers, cables and other chargers for your phone.",
    banner: E("charger-fast-usb-c.jpg"),
    groups: [
      { label: "Wall", options: ["standard", "fast", "USB-A", "USB-C", "multi-port"] },
      { label: "Cables", options: ["USB-C", "Micro-USB", "Lightning", "3-in-1"] },
      { label: "Other", options: ["car", "wireless", "desktop"] },
    ],
  },
  {
    slug: "microphones",
    name: "Microphones",
    icon: Mic,
    tagline: "Clear sound for calls, recording and performance.",
    description: "Microphones for calls, recording and performance.",
    banner: E("Airpods Max Wireless.jpg"),
    groups: [
      { label: "Connection", options: ["USB", "USB-C", "Lightning", "3.5mm", "XLR", "wireless"] },
      { label: "Type", options: ["condenser", "dynamic", "lapel", "handheld", "desktop", "shotgun"] },
      { label: "Use", options: ["studio", "gaming", "phone", "interview", "church", "events"] },
    ],
  },
  {
    slug: "earphones",
    name: "Earphones",
    icon: Headphones,
    tagline: "Enjoy your music and calls.",
    description: "Wired and wireless earphones, headphones and headsets.",
    banner: E("JBL Waterproof Earbuds.jpg"),
    groups: [
      { label: "Wired", options: ["3.5mm", "USB-C", "Lightning"] },
      { label: "Wireless", options: ["Bluetooth earbuds", "neckband"] },
      { label: "Over-ear", options: ["headphones", "headsets"] },
    ],
  },
  {
    slug: "batteries",
    name: "Batteries",
    icon: Battery,
    tagline: "Long-lasting energy for all your devices.",
    description: "Phone batteries, household batteries and special batteries.",
    banner: E("power-bank-anker-zolo.jpg"),
    groups: [
      { label: "Phone", options: ["button-phone", "smartphone"] },
      { label: "Household", options: ["AA", "AAA", "C", "D", "9V"] },
      { label: "Special", options: ["rechargeable", "button-cell"] },
    ],
  },
  {
    slug: "screen-protectors",
    name: "Screen Protectors",
    icon: Shield,
    tagline: "Protect your screen from scratches and cracks.",
    description: "Tempered glass, full cover, privacy, matte and film protectors.",
    banner: E("Best mobile phone.jpg"),
    groups: [
      { label: "Glass", options: ["tempered glass", "full cover", "privacy", "matte"] },
      { label: "Film", options: ["flexible film"] },
      { label: "Camera", options: ["camera lens protector"] },
    ],
  },
  {
    slug: "phone-pouches",
    name: "Phone Pouches",
    icon: Briefcase,
    tagline: "Carry your phone safely and in style.",
    description: "Waist, belt, neck, crossbody and sleeve pouches.",
    banner: E("Best mobile phone.jpg"),
    groups: [
      { label: "Type", options: ["waist", "belt", "neck", "crossbody", "sleeve"] },
      { label: "Material", options: ["leather", "fabric", "waterproof"] },
    ],
  },
  {
    slug: "phone-covers",
    name: "Phone Covers",
    icon: CaseUpper,
    tagline: "Style and protection for your phone.",
    description: "Silicone, transparent, leather, flip, wallet and shockproof covers.",
    banner: E("Best mobile phone.jpg"),
    groups: [
      { label: "Style", options: ["silicone", "transparent", "leather", "hard"] },
      { label: "Type", options: ["flip", "wallet", "shockproof"] },
    ],
  },
  {
    slug: "bluetooth",
    name: "Bluetooth",
    icon: Bluetooth,
    tagline: "Wireless sound and hands-free calling.",
    description: "Bluetooth speakers, headsets and hands-free kits for your phone.",
    banner: E("Acoustic Cylinder.jpg"),
    groups: [
      { label: "Type", options: ["speaker", "headset", "earphone", "hands-free"] },
      { label: "Use", options: ["home", "car", "outdoor", "office"] },
    ],
  },
  {
    slug: "usb",
    name: "USB Flash Drives",
    icon: Usb,
    tagline: "Store and carry your files anywhere.",
    description: "USB flash drives and pendrives in different sizes and ports.",
    banner: E("SanDisk 32 GB Cruzer Blade USB 2_0 Flash Drive - Black.jpg"),
    groups: [
      { label: "Port", options: ["USB-A", "USB-C", "2-in-1"] },
      { label: "Capacity", options: ["16GB", "32GB", "64GB", "128GB", "256GB", "1TB"] },
    ],
  },
  {
    slug: "memory-cards",
    name: "Memory Cards",
    icon: MemoryStick,
    tagline: "More space for photos, music and apps.",
    description: "microSD and memory cards for phones, radios, cameras and speakers.",
    banner: E("Memoria USB Adata 128 GB 3_2.jpg"),
    groups: [
      { label: "Capacity", options: ["8GB", "16GB", "32GB", "64GB", "128GB", "256GB"] },
      { label: "Type", options: ["microSD", "microSDHC", "microSDXC"] },
    ],
  },
  {
    slug: "small-phones",
    name: "Small Phones",
    icon: Smartphone,
    tagline: "Simple, strong and affordable.",
    description: "Button phones and basic feature phones.",
    banner: E("Best mobile phone.jpg"),
    groups: [
      { label: "Type", options: ["button phone", "feature phone"] },
      { label: "Feature", options: ["dual-SIM", "long battery"] },
    ],
  },
];

export const CATEGORY_BY_SLUG = Object.fromEntries(CATEGORIES.map((c) => [c.slug, c]));

/** Fallback image object for the category card and banner. */
export function categoryBanner(slug) {
  const m = CATEGORY_IMAGES[slug];
  if (m) return m;
  return null;
}
