export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    // Serve static assets directly.
    let res = await env.ASSETS.fetch(request);
    if (res.status !== 404) return res;
    // SPA fallback for client-side routes.
    if (!url.pathname.startsWith("/assets/") && !url.pathname.includes(".")) {
      res = await env.ASSETS.fetch(new Request(new URL("/index.html", request.url), request));
    }
    return res;
  },
};
