// Entry point Cloudflare Workers (static assets + logika agen).
// Logika yang sama juga dipakai Cloudflare Pages lewat folder functions/.
import { onRequest as markdownMiddleware } from "../functions/_middleware.js";
import { onRequest as mcp } from "../functions/mcp.js";
import { search } from "./search.js";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/mcp") return mcp({ request, env });
    if (url.pathname === "/.well-known/search") return search(request, env);
    return markdownMiddleware({ request, env, next: () => env.ASSETS.fetch(request) });
  },
};
