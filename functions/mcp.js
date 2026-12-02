// Server MCP baca-saja (streamable HTTP, tanpa sesi, tanpa autentikasi).
// Spesifikasi: https://modelcontextprotocol.io/specification
const SUPPORTED = ["2025-11-25", "2025-06-18", "2025-03-26"];
const SERVER_INFO = { name: "kaumtepi", title: "Kaum Tepi", version: "1.0.0", websiteUrl: "https://kaumtepi.pages.dev/" };

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Protocol-Version, Mcp-Session-Id",
};

const TOOLS = [
  {
    name: "get_rubrik",
    title: "Rubrik Kaum Tepi",
    description: "Daftar enam rubrik Kaum Tepi (catatan, panduan, rak kalian, toko kecil, receh, barang) beserta deskripsi dan formatnya.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "get_rak_kalian",
    title: "Cara kirim Rak Kalian",
    description: "Langkah dan templat teks untuk mengirim foto rak buku ke rubrik Rak Kalian lewat DM Instagram @kaumtepi.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "get_drop",
    title: "Info Drop 01",
    description: "Info rilisan Drop 01 (Seri Catatan Pinggir): barang, status, dan perkiraan harga dalam rupiah. Harga masih perkiraan.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "get_page_markdown",
    title: "Isi situs dalam Markdown",
    description: "Seluruh isi halaman utama Kaum Tepi dalam Markdown.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
];

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json", ...CORS } });
const ok = (id, result) => ({ jsonrpc: "2.0", id, result });
const fail = (id, code, message) => ({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });

async function asset(env, origin, path) {
  const r = await env.ASSETS.fetch(new URL(path, origin));
  if (!r.ok) throw new Error("Aset tidak ditemukan: " + path);
  return r;
}

async function callTool(name, env, origin) {
  if (name === "get_page_markdown") {
    return (await asset(env, origin, "/index.md")).text();
  }
  const site = await (await asset(env, origin, "/api/site.json")).json();
  if (name === "get_rubrik") return site.rubrik;
  if (name === "get_rak_kalian") return site.rak_kalian;
  if (name === "get_drop") return site.drop_01;
  return undefined;
}

async function handle(msg, env, origin) {
  if (!msg || msg.jsonrpc !== "2.0" || typeof msg.method !== "string") return fail(msg && msg.id, -32600, "Invalid Request");
  const isNotification = msg.id === undefined || msg.id === null;
  const { id, method, params = {} } = msg;

  switch (method) {
    case "initialize": {
      const asked = params.protocolVersion;
      return ok(id, {
        protocolVersion: SUPPORTED.includes(asked) ? asked : SUPPORTED[0],
        capabilities: { tools: { listChanged: false }, resources: { listChanged: false } },
        serverInfo: SERVER_INFO,
        instructions: "Server baca-saja untuk Kaum Tepi, media budaya baca berbahasa Indonesia. Pakai get_rubrik, get_rak_kalian, get_drop, atau get_page_markdown.",
      });
    }
    case "ping":
      return ok(id, {});
    case "tools/list":
      return ok(id, { tools: TOOLS });
    case "tools/call": {
      const tool = TOOLS.find((t) => t.name === params.name);
      if (!tool) return fail(id, -32602, "Alat tidak dikenal: " + params.name);
      try {
        const data = await callTool(tool.name, env, origin);
        const text = typeof data === "string" ? data : JSON.stringify(data, null, 2);
        return ok(id, {
          content: [{ type: "text", text }],
          ...(typeof data === "string" ? {} : { structuredContent: Array.isArray(data) ? { items: data } : data }),
          isError: false,
        });
      } catch (e) {
        return ok(id, { content: [{ type: "text", text: String(e.message || e) }], isError: true });
      }
    }
    case "resources/list":
      return ok(id, {
        resources: [
          { uri: origin + "/index.md", name: "beranda", title: "Kaum Tepi (Markdown)", mimeType: "text/markdown" },
          { uri: origin + "/api/site.json", name: "data-situs", title: "Data situs Kaum Tepi", mimeType: "application/json" },
        ],
      });
    case "resources/read": {
      const uri = String(params.uri || "");
      const path = uri.startsWith(origin) ? uri.slice(origin.length) : uri;
      if (path !== "/index.md" && path !== "/api/site.json") return fail(id, -32002, "Resource tidak ditemukan");
      const text = await (await asset(env, origin, path)).text();
      return ok(id, { contents: [{ uri, mimeType: path.endsWith(".md") ? "text/markdown" : "application/json", text }] });
    }
    default:
      if (isNotification) return null;
      return fail(id, -32601, "Method tidak dikenal: " + method);
  }
}

export async function onRequest({ request, env }) {
  const origin = new URL(request.url).origin;
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (request.method === "GET") {
    // Tanpa aliran SSE dari server; arahkan ke kartu server.
    return new Response("Server MCP Kaum Tepi. Kirim JSON-RPC lewat POST. Kartu: /.well-known/mcp/server-card.json", {
      status: 405,
      headers: { Allow: "POST, OPTIONS", "Content-Type": "text/plain; charset=utf-8", ...CORS },
    });
  }
  if (request.method !== "POST") return new Response(null, { status: 405, headers: { Allow: "POST, GET, OPTIONS", ...CORS } });

  let body;
  try {
    body = await request.json();
  } catch {
    return json(fail(null, -32700, "Parse error"), 400);
  }

  if (Array.isArray(body)) {
    const out = (await Promise.all(body.map((m) => handle(m, env, origin)))).filter(Boolean);
    return out.length ? json(out) : new Response(null, { status: 202, headers: CORS });
  }
  const res = await handle(body, env, origin);
  return res ? json(res) : new Response(null, { status: 202, headers: CORS });
}
