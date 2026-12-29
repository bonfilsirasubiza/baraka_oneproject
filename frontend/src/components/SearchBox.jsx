import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { History, Loader2, Search, X } from "lucide-react";
import { useApi } from "../lib/api";
import { searchHistory, useSearchHistory } from "../lib/client";
import { money } from "../lib/format";
import { cn } from "../lib/cn";

/**
 * Search field with live suggestions from the real product API.
 * Keyboard: ArrowDown / ArrowUp move, Enter opens the highlighted product or
 * runs the search, Escape closes the list. History is kept in localStorage.
 */
export default function SearchBox({ className, autoFocus = false, onDone }) {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const start = params.get("q") ?? "";
  const [q, setQ] = useState(start);
  const [debounced, setDebounced] = useState(start);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const box = useRef(null);
  const history = useSearchHistory();

  useEffect(() => { const t = setTimeout(() => setDebounced(q.trim()), 250); return () => clearTimeout(t); }, [q]);

  const enabled = debounced.length >= 2;
  const suggest = useApi("/products", { q: debounced, size: 5 }, { enabled, staleTime: 30_000 });
  const items = enabled ? suggest.data?.items ?? [] : [];
  const total = suggest.data?.total ?? items.length;

  useEffect(() => {
    const onDoc = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    document.addEventListener("pointerdown", onDoc);
    return () => document.removeEventListener("pointerdown", onDoc);
  }, []);

  const close = () => { setOpen(false); setActive(-1); };

  const run = (term) => {
    const t = term.trim();
    if (!t) return;
    searchHistory.add(t);
    setQ(t);
    close();
    onDone?.();
    navigate(`/shop?q=${encodeURIComponent(t)}`);
  };

  const openProduct = (id) => {
    searchHistory.add(q);
    close();
    onDone?.();
    navigate(`/product/${id}`);
  };

  const onKeyDown = (e) => {
    if (e.key === "Escape") { close(); return; }
    if (!open || !enabled) return;
    const count = items.length + 1; // products + "see all"
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => (a + 1) % count); }
    if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => (a <= 0 ? count - 1 : a - 1)); }
    if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      if (active < items.length) openProduct(items[active].id);
      else run(q);
    }
  };

  const showHistory = open && debounced.length < 2 && history.length > 0;
  const showSuggest = open && enabled;

  return (
    <div ref={box} className={cn("relative w-full", className)}>
      <form role="search" onSubmit={(e) => { e.preventDefault(); run(q); }} className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
        <input
          type="search"
          value={q}
          autoFocus={autoFocus}
          onChange={(e) => { setQ(e.target.value); setOpen(true); setActive(-1); }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder={t("search.placeholder")}
          aria-label={t("search.label")}
          role="combobox"
          aria-expanded={showSuggest || showHistory}
          aria-controls="search-suggestions"
          aria-autocomplete="list"
          className="input h-12 pl-9 pr-10"
        />
        {q && (
          <button type="button" aria-label={t("search.clear")} onClick={() => { setQ(""); close(); }}
            className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-control text-ink-muted hover:bg-elevated hover:text-ink">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </form>

      {(showSuggest || showHistory) && (
        <div id="search-suggestions" role="listbox" aria-label={t("search.suggestions")}
          className="absolute inset-x-0 top-full z-dropdown mt-2 overflow-hidden rounded-card border border-line bg-card p-1.5 text-ink shadow-e3">
          {showHistory && (
            <>
              <p className="flex items-center justify-between px-3 py-1.5 text-2xs font-bold uppercase tracking-wider text-ink-muted">
                <span className="flex items-center gap-1.5"><History className="h-3.5 w-3.5" aria-hidden="true" />{t("search.recent")}</span>
                <button type="button" className="font-semibold normal-case text-brand hover:underline" onClick={() => { searchHistory.clear(); close(); }}>{t("common.clear")}</button>
              </p>
              {history.map((h) => (
                <button key={h} type="button" role="option" aria-selected="false" onClick={() => run(h)}
                  className="flex w-full items-center gap-2 rounded-control px-3 py-2 text-left text-sm hover:bg-elevated">
                  <History className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />{h}
                </button>
              ))}
            </>
          )}
          {showSuggest && (
            <>
              {suggest.isPending && (
                <p role="status" className="flex items-center gap-2 px-3 py-3 text-sm text-ink-muted"><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />{t("search.searching")}</p>
              )}
              {suggest.isError && <p role="alert" className="px-3 py-3 text-sm text-danger">{t("search.error")}</p>}
              {suggest.isSuccess && items.length === 0 && (
                <p className="px-3 py-3 text-sm text-ink-muted">{t("search.noMatch", { q: debounced })}</p>
              )}
              {items.map((p, i) => (
                <button key={p.id} type="button" role="option" aria-selected={active === i}
                  onMouseEnter={() => setActive(i)} onClick={() => openProduct(p.id)}
                  className={cn("flex w-full items-center gap-3 rounded-control px-2.5 py-2 text-left", active === i ? "bg-elevated" : "hover:bg-elevated")}>
                  <span className="h-10 w-10 shrink-0 overflow-hidden rounded-control bg-elevated">
                    {p.imageUrl && <img src={p.imageUrl} alt="" loading="lazy" className="h-full w-full object-cover" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{p.name}</span>
                    <span className="block text-2xs text-ink-muted">{p.category}</span>
                  </span>
                  <span className="shrink-0 text-sm font-bold tabular-nums">{money(p.discountPrice ?? p.price)}</span>
                </button>
              ))}
              {suggest.isSuccess && items.length > 0 && (
                <button type="button" role="option" aria-selected={active === items.length}
                  onMouseEnter={() => setActive(items.length)} onClick={() => run(q)}
                  className={cn("flex w-full items-center justify-between rounded-control px-3 py-2 text-sm font-bold text-brand", active === items.length ? "bg-elevated" : "hover:bg-elevated")}>
                  {t("search.seeAll", { total, q: debounced })}
                </button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
