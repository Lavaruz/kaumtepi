// Search for Agents: GET /.well-known/search?q={query} -> hasil Markdown.
const BASE = "https://kaumtepi.work";

const norm = (s) => s.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}\s]/gu, " ");

export async function search(request, env) {
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") || "").trim().slice(0, 200);
  const headers = {
    "Content-Type": "text/markdown; charset=utf-8",
    "Accept-Query": "text/plain",
    "Access-Control-Allow-Origin": "*",
    "Cache-Control": "public, max-age=300",
    "Vary": "Accept",
  };
  const front = `---\nagent:\n  endpoint: ${BASE}/.well-known/search?q={query}\n  method: GET\n  instructions: Ganti {query} dengan kata kunci. Hasil berupa Markdown.\n  documentation: ${BASE}/llms.txt\n---\n\n`;

  const md = await (await env.ASSETS.fetch(new URL("/index.md", url.origin))).text();
  const body = md.replace(/^---[\s\S]*?\n---\n/, "");
  const sections = body.split(/\n(?=## )/).map((block) => {
    const title = (block.match(/^##?\s+(.+)/) || [, "Kaum Tepi"])[1].trim();
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    return { title, slug, text: block.replace(/^##?\s+.+\n/, "").trim() };
  });

  const terms = norm(q).split(/\s+/).filter((t) => t.length > 1);
  let results = [];
  if (terms.length) {
    results = sections
      .map((s) => {
        const hay = norm(s.title + " " + s.text);
        const score = terms.reduce((n, t) => n + (hay.split(t).length - 1) + (norm(s.title).includes(t) ? 5 : 0), 0);
        return { ...s, score };
      })
      .filter((s) => s.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
  }

  let out = front + `# Search results for: ${q || "(kosong)"}\n\n`;
  if (!q) out += "Tambahkan parameter `q`, misalnya `/.well-known/search?q=rak+kalian`.\n";
  else if (!results.length) out += "Tidak ada hasil. Coba kata lain, misalnya: rubrik, rak kalian, toko kecil, barang.\n";
  else
    out += results
      .map((r, i) => {
        let t = r.text.length > 900 ? r.text.slice(0, 900) + "..." : r.text;
        if ((t.match(/```/g) || []).length % 2) t += "\n```";
        return `## ${i + 1}. ${r.title}\n\nSumber: ${BASE}/index.md#${r.slug}\n\n${t}\n`;
      })
      .join("\n");

  return new Response(request.method === "HEAD" ? null : out, { status: 200, headers });
}
