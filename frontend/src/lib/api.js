import axios from "axios";
import { toast } from "sonner";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api/v1";
export const http = axios.create({ baseURL: API_BASE, withCredentials: true });
let token = null;
let refreshing = null;
let onExpired = () => {};
export const setToken = (t) => { token = t; };
export const setExpiredHandler = (fn) => { onExpired = fn; };

http.interceptors.request.use((c) => {
  if (token) c.headers.Authorization = `Bearer ${token}`;
  return c;
});

/** Only one refresh runs at a time: the server revokes a session whose refresh token is replayed. */
export function refreshSession() {
  refreshing ??= axios.post(`${API_BASE}/auth/refresh`, null, { withCredentials: true })
    .then((r) => { token = r.data.data.accessToken; return r.data.data; })
    .finally(() => { refreshing = null; });
  return refreshing;
}

http.interceptors.response.use(undefined, async (error) => {
  const { config, response } = error;
  if (response?.status === 401 && token && !config._retried && !config.url.startsWith("/auth/")) {
    config._retried = true;
    try {
      await refreshSession();
      return http(config);
    } catch {
      token = null;
      onExpired();
    }
  }
  return Promise.reject(error);
});

export const errorText = (e) => e?.response?.data?.message || (e?.response ? `Request failed (${e.response.status})` : "Cannot reach the server. Check your connection.");
const unwrap = (r) => r.data.data;
export const api = {
  get: (url, params) => http.get(url, { params }).then(unwrap),
  post: (url, body, config) => http.post(url, body, config).then((r) => r.data),
  put: (url, body) => http.put(url, body).then((r) => r.data),
  del: (url) => http.delete(url).then((r) => r.data),
};

export const useApi = (url, params, options) => useQuery({ queryKey: [url, params ?? null], queryFn: () => api.get(url, params), ...options });

/** Mutation that refreshes all server data afterwards, so stock and order views never go stale. Shows a loading toast while it runs, then an error toast on failure. */
export function useAction(fn, onDone) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onMutate: () => ({ toastId: toast.loading("Working…") }),
    onSuccess: (data, vars, ctx) => {
      if (ctx?.toastId) toast.dismiss(ctx.toastId);
      client.invalidateQueries();
      onDone?.(data, vars);
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.toastId) toast.dismiss(ctx.toastId);
      toast.error(errorText(err));
    },
  });
}

export async function download(url, filename, params) {
  const r = await http.get(url, { params, responseType: "blob" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(r.data);
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}
