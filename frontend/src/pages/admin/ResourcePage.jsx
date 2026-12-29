import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { ArrowDown, ArrowUp, Download, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api, useApi, useAction } from "../../lib/api";
import { money, words } from "../../lib/format";
import { useAuth } from "../../lib/auth";
import { Alert, Badge, ConfirmDialog, ErrorState, Loading, Modal, PageHeader, Pager, Query, Table } from "../../components/ui";
import { Form } from "../../components/Form";
import ProductGallery from "./ProductGallery";
import { RESOURCES } from "./resources";

/** Loads the choices for foreign-key selects. */
function useOptions(fields) {
  const needs = new Set(fields.map((f) => f.source).filter(Boolean));
  const store = useApi("/public/store", null, { enabled: ["categories", "brands", "services"].some((s) => needs.has(s)) }).data;
  const stock = useApi("/admin/inventory", { q: "", page: 0 }, { enabled: needs.has("products") || needs.has("warehouses"), retry: false }).data;
  const suppliers = useApi("/admin/resources/suppliers", { size: 100 }, { enabled: needs.has("suppliers"), retry: false }).data;
  const lists = { categories: store?.categories, brands: store?.brands, services: store?.services, products: stock?.products, warehouses: stock?.warehouses, suppliers: suppliers?.items };
  return fields.map((f) => (f.source ? { ...f, options: (lists[f.source] ?? []).map((o) => ({ value: String(o.id), label: o.name })) } : f));
}

function Editor({ name, def, row, onClose }) {
  const base = row.id ? def.fields.filter((f) => f.name !== "openingStock") : def.fields;
  const fields = useOptions(base);
  const save = useAction((v) => (row.id ? api.put(`/admin/resources/${name}/${row.id}`, v) : api.post(`/admin/resources/${name}`, v)), () => { toast.success(row.id ? "Record updated" : "Record created"); onClose(); });
  const ready = fields.every((f) => !f.source || f.options.length || !f.required);
  return (
    <Modal title={`${row.id ? "Edit" : def.addLabel ?? `New ${def.title.replace(/s$/, "")}`}`} onClose={onClose} size="lg">
      {!ready && <p className="mb-3 rounded-control border border-warning/40 bg-warning/10 px-3 py-2 text-xs text-ink-muted">Loading choices. If a list stays empty, add those records first.</p>}
      <Form key={String(ready)} fields={fields} values={row} action={save} onSubmit={(v) => save.mutate(v)} submitLabel={row.id ? "Save changes" : "Create record"} />
      {name === "products" && (row.id
        ? <ProductGallery productId={row.id} />
        : <p className="mt-5 rounded-control border border-dashed border-line px-3 py-3 text-xs text-ink-muted">Gallery photos: create the product first. Then open Edit to add gallery photos.</p>)}
    </Modal>
  );
}

function ReceiveModal({ row, onClose, onReceive, busy }) {
  const [n, setN] = useState(String(row.quantity - row.receivedQty));
  return (
    <Modal title="Receive goods" onClose={onClose} size="sm">
      <p className="mb-3 text-sm text-ink-muted">Purchase order #{row.id}: {row.quantity} ordered, {row.receivedQty} already received.</p>
      <label className="label" htmlFor="recv-qty">Quantity received</label>
      <input id="recv-qty" type="number" min="1" max={row.quantity - row.receivedQty} className="input" value={n} onChange={(e) => setN(e.target.value)} />
      <div className="mt-4 flex justify-end gap-2">
        <button type="button" className="btn-outline btn-sm" onClick={onClose}>Cancel</button>
        <button type="button" className="btn-primary btn-sm" disabled={busy || Number(n) < 1} onClick={() => onReceive(Number(n))}>Receive into stock</button>
      </div>
    </Modal>
  );
}

function Page({ name, def }) {
  const { can } = useAuth();
  const [params, setParams] = useSearchParams();
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState(params.get("q") ?? "");
  const [sort, setSort] = useState({ sort: "id", dir: "desc" });
  const [filters, setFilters] = useState({});
  const [selected, setSelected] = useState(() => new Set());
  const [bulkConfirm, setBulkConfirm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [removing, setRemoving] = useState(null);
  const [receiving, setReceiving] = useState(null);
  const [deciding, setDeciding] = useState(null);

  // The selected filters only: empty values are left out of the request.
  const activeFilters = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== "" && v != null));
  const q = useApi(`/admin/resources/${name}`, { q: search, page, ...sort, ...activeFilters }, { placeholderData: (p) => p });
  const clearSelection = () => setSelected(new Set());
  const remove = useAction((id) => api.del(`/admin/resources/${name}/${id}`), () => { setRemoving(null); clearSelection(); toast.success("Record deactivated"); });
  const bulkRemove = useAction((ids) => Promise.all(ids.map((id) => api.del(`/admin/resources/${name}/${id}`))), () => { setBulkConfirm(false); clearSelection(); toast.success("Selected records deactivated"); });
  const publish = useAction(({ id, published }) => api.put(`/admin/resources/${name}/${id}`, { published }), (_d, v) => toast.success(v.published ? "Published" : "Unpublished"));
  const receive = useAction(({ id, quantity }) => api.post(`/admin/inventory/purchases/${id}/receive`, { quantity }), () => { setReceiving(null); toast.success("Goods received into stock"); });
  const decide = useAction(({ id, approve }) => api.post(`/admin/expenses/${id}/decision`, { approve }), () => { setDeciding(null); toast.success("Decision saved"); });

  useEffect(() => {
    if (params.get("new") === "1" && can(def.create ?? def.permission)) {
      setEditing({});
      const next = new URLSearchParams(params); next.delete("new"); setParams(next, { replace: true });
    }
  }, [params, setParams, can, def]);

  const rows = q.data?.items ?? [];
  const keys = def.columns ?? def.fields.slice(0, 5).map((f) => f.name);
  const canEdit = can(def.update ?? def.permission);
  const canRemove = !def.noDelete && can(def.remove ?? def.permission);
  const allChecked = rows.length > 0 && rows.every((r) => selected.has(r.id));
  const toggleRow = (id) => setSelected((prev) => { const next = new Set(prev); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  const toggleAll = () => setSelected(allChecked ? new Set() : new Set(rows.map((r) => r.id)));
  const setFilter = (key, value) => { setFilters((f) => ({ ...f, [key]: value })); setPage(0); clearSelection(); };
  const changePage = (p) => { setPage(p); clearSelection(); };

  const show = (key, v) => {
    if (key === "imageUrl" || key === "image") {
      if (!v) return <span className="text-ink-muted">—</span>;
      return <img src={v} alt="" loading="lazy" className="h-10 w-10 rounded-control bg-elevated object-cover" />;
    }
    if (typeof v === "boolean") return <Badge value={v ? "Yes" : "No"} tone={v ? "green" : "grey"} />;
    if (key === "status" || key === "condition") return <Badge value={v} />;
    if (/price|cost|amount|fee|budget|spend/i.test(key) && v != null) return money(v);
    if (key === "preferredDate" && v) return String(v).slice(0, 10);
    return String(v ?? "");
  };
  const columns = [
    ...(canRemove ? [{
      key: "__select", label: (
        <input type="checkbox" className="h-4 w-4 accent-brand" aria-label="Select all rows on this page" checked={allChecked} onChange={toggleAll} />
      ), render: (r) => (
        <input type="checkbox" className="h-4 w-4 accent-brand" aria-label={`Select record ${r.id}`} checked={selected.has(r.id)} onChange={() => toggleRow(r.id)} />
      ),
    }] : []),
    ...keys.map((key) => ({
      key, label: (
        <button type="button" className="inline-flex items-center gap-1 uppercase hover:text-brand" onClick={() => setSort({ sort: key.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`), dir: sort.dir === "asc" ? "desc" : "asc" })}>
          {words(key)}{sort.sort === key.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`) && (sort.dir === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />)}
        </button>
      ), render: (r) => show(key, r[key]),
    })),
    {
      key: "actions", label: "Actions", render: (r) => (
        <div className="flex flex-wrap gap-1">
          {canEdit && <button type="button" className="btn-outline btn-sm" onClick={() => { remove.reset(); setEditing(r); }}>Edit</button>}
          {name === "products" && can("PRODUCT_UPDATE") && <button type="button" className="btn-outline btn-sm" disabled={publish.isPending} onClick={() => publish.mutate({ id: r.id, published: !r.published })}>{r.published ? "Unpublish" : "Publish"}</button>}
          {name === "digital-services" && can("CONTENT_MANAGE") && <button type="button" className="btn-outline btn-sm" disabled={publish.isPending} onClick={() => publish.mutate({ id: r.id, published: !r.published })}>{r.published ? "Unpublish" : "Publish"}</button>}
          {canRemove && <button type="button" className="btn-danger btn-sm" onClick={() => setRemoving(r)}>Deactivate</button>}
          {name === "purchases" && can("STOCK_IN") && ["ORDERED", "PARTIAL"].includes(r.status) && <button type="button" className="btn-primary btn-sm" onClick={() => setReceiving(r)}>Receive goods</button>}
          {name === "expenses" && can("EXPENSE_APPROVE") && r.status === "PENDING" && (
            <>
              <button type="button" className="btn-primary btn-sm" onClick={() => setDeciding({ r, approve: true })}>Approve</button>
              <button type="button" className="btn-danger btn-sm" onClick={() => setDeciding({ r, approve: false })}>Reject</button>
            </>
          )}
        </div>
      ),
    },
  ];

  const exportCsv = () => {
    if (!rows.length) return;
    const head = keys;
    const csv = [head.join(","), ...rows.map((r) => head.map((k) => `"${String(r[k] ?? "").replace(/"/g, '""')}"`).join(","))].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a"); a.href = url; a.download = `${name}.csv`; a.click(); URL.revokeObjectURL(url);
    toast.success("Exported current page as CSV");
  };

  return (
    <>
      <PageHeader eyebrow="Manage records" title={def.title} subtitle={`${q.data?.total ?? "…"} record${q.data?.total === 1 ? "" : "s"} in total`}>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
          <input className="input min-h-11 w-full pl-9 sm:w-56" aria-label="Search records" placeholder="Search records" value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); clearSelection(); }} />
        </div>
        <button type="button" className="btn-outline btn-sm" onClick={exportCsv} disabled={!rows.length}><Download className="h-3.5 w-3.5" aria-hidden="true" />Export CSV</button>
        {can(def.create ?? def.permission) && <button type="button" className="btn-primary btn-sm" onClick={() => { remove.reset(); setEditing({}); }}><Plus className="h-4 w-4" aria-hidden="true" />{def.addLabel ?? "Add new"}</button>}
      </PageHeader>

      {def.filters?.length > 0 && (
        <div className="mb-3 flex flex-wrap items-end gap-2">
          {def.filters.map((flt) => (
            <label key={flt.name} className="text-xs font-semibold text-ink-muted">
              {flt.label ?? words(flt.name)}
              <select className="input mt-1 block min-h-11 w-44" value={filters[flt.name] ?? ""} onChange={(e) => setFilter(flt.name, e.target.value)}>
                <option value="">All</option>
                {flt.options.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
          ))}
          {Object.keys(activeFilters).length > 0 && (
            <button type="button" className="btn-ghost btn-sm" onClick={() => { setFilters({}); setPage(0); clearSelection(); }}>Clear filters</button>
          )}
        </div>
      )}

      {selected.size > 0 && (
        <div role="region" aria-label="Bulk actions" className="mb-3 flex flex-wrap items-center gap-2 rounded-control border border-line bg-elevated px-3 py-2 text-sm">
          <span className="font-semibold">{selected.size} selected</span>
          {canRemove && <button type="button" className="btn-danger btn-sm" disabled={bulkRemove.isPending} onClick={() => setBulkConfirm(true)}><Trash2 className="h-3.5 w-3.5" aria-hidden="true" />Deactivate selected</button>}
          <button type="button" className="btn-ghost btn-sm" onClick={clearSelection}>Clear selection</button>
        </div>
      )}

      {[remove, bulkRemove, receive, decide, publish].map((a, i) => <Alert key={i} action={a} />)}
      <Query q={q} skeleton={<Loading label="Loading records" />}>
        {(d) => <><Table rows={d.items} columns={columns} empty="No records found." rowKey={(r) => r.id} /><Pager data={d} page={page} setPage={changePage} /></>}
      </Query>

      {editing && <Editor name={name} def={def} row={editing} onClose={() => setEditing(null)} />}
      {removing && <ConfirmDialog open title="Deactivate record?" message={`Deactivate ${def.title.replace(/s$/, "").toLowerCase()} #${removing.id}? It will no longer appear in active lists. History is kept.`} confirmLabel="Deactivate" busy={remove.isPending} onClose={() => setRemoving(null)} onConfirm={() => remove.mutate(removing.id)} />}
      <ConfirmDialog open={bulkConfirm} title={`Deactivate ${selected.size} record${selected.size === 1 ? "" : "s"}?`} message="The selected records will no longer appear in active lists. Their history is kept. You can turn them back on later by editing the record." confirmLabel="Deactivate selected" busy={bulkRemove.isPending} onClose={() => setBulkConfirm(false)} onConfirm={() => bulkRemove.mutate([...selected])} />
      {receiving && <ReceiveModal row={receiving} busy={receive.isPending} onClose={() => setReceiving(null)} onReceive={(quantity) => receive.mutate({ id: receiving.id, quantity })} />}
      <ConfirmDialog open={!!deciding} title={deciding?.approve ? "Approve expense?" : "Reject expense?"} tone={deciding?.approve ? "primary" : "danger"} message={deciding ? `${deciding.approve ? "Approve" : "Reject"} ${money(deciding.r.amount ?? 0)} (${deciding.r.category ?? "expense"})?` : ""} confirmLabel="Confirm" busy={decide.isPending} onClose={() => setDeciding(null)} onConfirm={() => decide.mutate({ id: deciding.r.id, approve: deciding.approve })} />
    </>
  );
}

export default function ResourcePage() {
  const { name } = useParams();
  const { can } = useAuth();
  const def = RESOURCES[name];
  if (!def) return <ErrorState message="Page not found." />;
  if (!can(def.permission)) return <ErrorState message="You do not have permission to view this page." />;
  return <Page key={name} name={name} def={def} />;
}
