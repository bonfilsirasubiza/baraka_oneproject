import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, Link2, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { api, errorText, useAction, useApi } from "../../lib/api";
import { cn } from "../../lib/cn";
import { ConfirmDialog } from "../../components/ui";

/** A full http(s) link, or a path returned by POST /admin/images. */
const URL_RE = /^(https?:\/\/\S+|\/api\/v1\/public\/images\/[A-Za-z0-9._-]+)$/;
const MAX_PHOTOS = 12;

/** Gallery photos of a saved product: add by link or upload, change order, remove. */
export default function ProductGallery({ productId }) {
  const base = `/admin/resources/products/${productId}/images`;
  const { data: photos = [], isLoading, isError, error } = useApi(base);
  const [url, setUrl] = useState("");
  const [removing, setRemoving] = useState(null);
  const fileRef = useRef(null);
  const add = useAction((body) => api.post(base, body), () => { setUrl(""); toast.success("Photo added to the gallery"); });
  const upload = useAction(async (file) => {
    const form = new FormData();
    form.append("file", file);
    const up = await api.post("/admin/images", form);
    return api.post(base, { url: up.data.url });
  }, () => toast.success("Photo uploaded and added to the gallery"));
  const move = useAction((ids) => api.put(`${base}/order`, { ids }), () => toast.success("Photo order saved"));
  const remove = useAction((id) => api.del(`${base}/${id}`), () => { setRemoving(null); toast.success("Photo removed"); });
  const busy = add.isPending || upload.isPending || move.isPending || remove.isPending;
  const full = photos.length >= MAX_PHOTOS;

  const submitUrl = (e) => {
    e.preventDefault();
    const v = url.trim();
    if (!URL_RE.test(v)) { toast.error("Enter a link that starts with http:// or https://, or upload a photo."); return; }
    add.mutate({ url: v });
  };

  const pickFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { toast.error("Image must be 5 MB or smaller."); return; }
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) { toast.error("Use a PNG, JPEG or WebP image."); return; }
    upload.mutate(file);
  };

  const shift = (index, dir) => {
    const ids = photos.map((p) => Number(p.id));
    const next = index + dir;
    if (next < 0 || next >= ids.length) return;
    [ids[index], ids[next]] = [ids[next], ids[index]];
    move.mutate(ids);
  };

  const actionError = [add, upload, move, remove].find((a) => a.isError)?.error;

  return (
    <section className="mt-6 border-t border-line pt-5" aria-labelledby="gallery-title">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id="gallery-title" className="text-sm font-bold">Gallery photos</h3>
        <span className="text-xs text-ink-muted">{photos.length} of {MAX_PHOTOS}</span>
      </div>
      <p className="mt-1 text-xs text-ink-muted">Gallery photos show after the main photo (the image URL field above) on the product page. Use the arrow buttons to change their order.</p>

      {actionError && <p role="alert" className="mt-3 rounded-control bg-danger/10 px-3 py-2 text-sm text-danger">{errorText(actionError)}</p>}

      {isLoading ? (
        <div className="mt-3 space-y-2" aria-label="Loading gallery photos">
          {[0, 1].map((i) => <div key={i} className="skeleton h-20 w-full rounded-control" />)}
        </div>
      ) : isError ? (
        <p role="alert" className="mt-3 rounded-control bg-danger/10 px-3 py-2 text-sm text-danger">{errorText(error)}</p>
      ) : photos.length === 0 ? (
        <p className="mt-3 rounded-control border border-dashed border-line px-3 py-4 text-center text-xs text-ink-muted">No gallery photos yet. Add a link or upload a photo below.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {photos.map((photo, i) => (
            <li key={photo.id} className="flex items-center gap-3 rounded-control border border-line bg-elevated/50 p-2">
              <img src={photo.url} alt={`Gallery photo ${i + 1}`} loading="lazy" decoding="async" className="h-16 w-16 shrink-0 rounded-control bg-elevated object-cover" />
              <span className="min-w-0 flex-1 break-words text-xs text-ink-muted">{photo.url}</span>
              <div className="flex shrink-0 items-center gap-1">
                <button type="button" className="btn-icon" aria-label={`Move photo ${i + 1} up`} title="Move up" disabled={busy || i === 0} onClick={() => shift(i, -1)}><ArrowUp className="h-4 w-4" aria-hidden="true" /></button>
                <button type="button" className="btn-icon" aria-label={`Move photo ${i + 1} down`} title="Move down" disabled={busy || i === photos.length - 1} onClick={() => shift(i, 1)}><ArrowDown className="h-4 w-4" aria-hidden="true" /></button>
                <button type="button" className="btn-icon hover:bg-danger/10 hover:text-danger" aria-label={`Remove photo ${i + 1}`} title="Remove" disabled={busy} onClick={() => setRemoving(photo)}><Trash2 className="h-4 w-4" aria-hidden="true" /></button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <form className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end" noValidate onSubmit={submitUrl}>
        <div className="min-w-0 flex-1">
          <label htmlFor={`gallery-url-${productId}`} className="label">Add photo by link</label>
          <input id={`gallery-url-${productId}`} className="input" inputMode="url" placeholder="https://example.com/photo.jpg" value={url} onChange={(e) => setUrl(e.target.value)} disabled={full || upload.isPending || add.isPending} />
        </div>
        <button type="submit" className={cn("btn-outline btn-sm shrink-0")} disabled={busy || full}><Link2 className="h-3.5 w-3.5" aria-hidden="true" />Add link</button>
      </form>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <label className={cn("btn-outline btn-sm cursor-pointer", (busy || full) && "pointer-events-none opacity-50")}>
          <Upload className="h-3.5 w-3.5" aria-hidden="true" />{upload.isPending ? "Uploading…" : "Upload photo"}
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" disabled={busy || full} onChange={pickFile} aria-label="Upload a gallery photo" />
        </label>
        <span className="text-xs text-ink-muted">PNG, JPEG or WebP, up to 5 MB.</span>
      </div>
      {full && <p className="mt-2 text-xs text-ink-muted">This product has the maximum of {MAX_PHOTOS} gallery photos. Remove one to add another.</p>}

      <ConfirmDialog open={!!removing} title="Remove photo?" message={removing ? `Remove this gallery photo from product #${productId}? The file on the server is not deleted.` : ""} confirmLabel="Remove photo" busy={remove.isPending} onClose={() => setRemoving(null)} onConfirm={() => remove.mutate(removing.id)} />
    </section>
  );
}
