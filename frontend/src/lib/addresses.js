import { useSyncExternalStore } from "react";

const KEY = "baraka.addresses";
const listeners = new Set();
const read = () => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
};
let list = read();
const emit = () => listeners.forEach((l) => l());
const save = (next) => {
  list = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage not available */ }
  emit();
};

/**
 * Saved delivery addresses kept in this browser. The address is copied to the
 * checkout form; the server still recalculates delivery on checkout.
 */
export const addresses = {
  get: () => list,
  add(a) {
    const entry = {
      id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
      label: (a.label || "").trim() || "My address",
      contactName: a.contactName || "",
      contactPhone: a.contactPhone || "",
      zoneId: a.zoneId || "",
      province: a.province || "",
      district: a.district || "",
      sector: a.sector || "",
      cell: a.cell || "",
      village: a.village || "",
      landmark: a.landmark || "",
      address: a.address || "",
      isDefault: list.length === 0 ? true : Boolean(a.isDefault),
    };
    save(entry.isDefault ? [entry, ...list.map((x) => ({ ...x, isDefault: false }))] : [...list, entry]);
    return entry;
  },
  remove(id) {
    const next = list.filter((x) => x.id !== id);
    if (next.length && !next.some((x) => x.isDefault)) next[0] = { ...next[0], isDefault: true };
    save(next);
  },
  makeDefault(id) { save(list.map((x) => ({ ...x, isDefault: x.id === id }))); },
  clear() { save([]); },
  defaultAddress: () => list.find((x) => x.isDefault) ?? list[0] ?? null,
  subscribe: (l) => (listeners.add(l), () => listeners.delete(l)),
};

export function useAddresses() {
  return useSyncExternalStore(addresses.subscribe, addresses.get);
}
