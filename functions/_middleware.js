// Negosiasi konten Markdown untuk agen AI (Accept: text/markdown).
// Halaman HTML punya kembaran Markdown: "/" -> "/index.md".
const MD_TWIN = { "/": "/index.md", "/index.html": "/index.md" };

const LINK =
  '</.well-known/api-catalog>; rel="api-catalog", ' +
  '</openapi.json>; rel="service-desc"; type="application/openapi+json", ' +
  '</llms.txt>; rel="service-doc"; type="text/plain", ' +
  '</index.md>; rel="alternate"; type="text/markdown", ' +
  '</sitemap.xml>; rel="sitemap"; type="application/xml", ' +
  '</.well-known/ai-catalog.json>; rel="describedby"; type="application/json", ' +
  '</.well-known/search?q={query}>; rel="search"; type="text/markdown"';

function wantsMarkdown(request) {
  const accept = (request.headers.get("Accept") || "").toLowerCase();
  if (!accept.includes("text/markdown")) return false;
  // Hormati q-value: Markdown dipilih jika q-nya tidak lebih rendah dari text/html.
  const q = (type) => {
    const part = accept.split(",").map((s) => s.trim()).find((s) => s.startsWith(type));
    if (!part) return -1;
    const m = part.match(/;\s*q=([0-9.]+)/);
    return m ? parseFloat(m[1]) : 1;
  };
  return q("text/markdown") >= q("text/html");
}

export async function onRequest(context) {
  const { request, env, next } = context;
  const url = new URL(request.url);
  const twin = MD_TWIN[url.pathname];

  if (twin && (request.method === "GET" || request.method === "HEAD") && wantsMarkdown(request)) {
    const md = await env.ASSETS.fetch(new URL(twin, url.origin));
    const body = request.method === "HEAD" ? null : await md.text();
    return new Response(body, {
      status: 200,
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Vary": "Accept",
        "Link": LINK + `, <${url.origin}${url.pathname}>; rel="canonical"`,
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "public, max-age=300",
        "X-Markdown-Tokens": String(Math.ceil((body || "").length / 4)),
      },
    });
  }

  const res = await next();
  if (twin) {
    const out = new Response(res.body, res);
    out.headers.set("Vary", "Accept");
    if (!out.headers.get("Link")) out.headers.set("Link", LINK);
    return out;
  }
  return res;
}
