# Kaum Tepi

Situs resmi Kaum Tepi (@kaumtepi), media kecil tentang budaya baca. dari tepi kami bermula.

Situs statis satu halaman, tanpa build step, dideploy ke **Cloudflare Workers** (gratis). Kode Worker kecil dipakai untuk dua hal yang tidak bisa dilakukan file statis: negosiasi Markdown untuk agen AI dan server MCP.

## Struktur

```
public/                      # semua file yang disajikan
  index.html                 # landing page
  index.md                   # isi halaman dalam Markdown (untuk agen AI)
  llms.txt, llms-full.txt    # ringkasan untuk LLM
  robots.txt                 # aturan crawler + Content Signals
  sitemap.xml
  _headers                   # header HTTP (Link, Content-Type, CORS, cache)
  openapi.json               # deskripsi API baca-saja
  api/site.json              # data situs: rubrik, Rak Kalian, status barang
  .well-known/
    api-catalog              # RFC 9727
    mcp/server-card.json     # MCP Server Card
    agent-skills/            # Agent Skills discovery + SKILL.md
  og-image.jpg, favicon.svg, icon-*.png, site.webmanifest, 404.html
  img/                       # aset Instagram yang dipakai ulang
functions/
  _middleware.js             # Accept: text/markdown -> /index.md (dipakai Worker dan Pages)
  mcp.js                     # server MCP di /mcp (streamable HTTP, baca-saja)
src/worker.js                # entry point Worker
wrangler.toml                # konfigurasi Worker + static assets
```

## Deploy ke Cloudflare Workers (domain kaumtepi.work)

Repo ini siap untuk Cloudflare Workers (static assets + `src/worker.js`). Pengaturan ada di `wrangler.toml`, jadi tidak perlu isi apa pun di dashboard selain menghubungkan repo.

1. Cloudflare dashboard > Workers & Pages > Create > Import a repository, pilih `Lavaruz/kaumtepi`.
2. Build command: kosongkan. Deploy command: `npx wrangler deploy` (bawaan). Root directory: `/`.
3. Setelah deploy berhasil, buka Worker `kaumtepi` > Settings > Domains & Routes > Add > Custom domain: `kaumtepi.work`. Ulangi untuk `www.kaumtepi.work`. Domain harus sudah ada di akun Cloudflare yang sama (nameserver sudah diarahkan ke Cloudflare).
4. Arahkan `www` ke domain utama: Rules > Redirect Rules, `www.kaumtepi.work/*` ke `https://kaumtepi.work/${1}` (301).
5. Tes: `curl -H "Accept: text/markdown" https://kaumtepi.work/` harus mengembalikan Markdown.
6. Google Search Console: tambahkan domain dan kirim `https://kaumtepi.work/sitemap.xml`.
7. Cek skor di https://isitagentready.com/.

Tes lokal: `npx wrangler dev`.

Folder `functions/` juga membuat repo ini tetap bisa dipakai di Cloudflare Pages (build output `public`) kalau suatu saat pindah.

Kalau `SKILL.md` berubah, hitung ulang digest di `public/.well-known/agent-skills/index.json`:

```sh
sha256sum public/.well-known/agent-skills/kaumtepi/SKILL.md
```

## Formulir Surat dari Tepi

Formulir belum tersambung ke layanan email. Isi atribut `data-endpoint` di `<form id="f">` dengan URL penerima JSON (Formspree, Buttondown, atau Worker sendiri). Setelah terisi, catatan "Prototipe" otomatis hilang.

## Kesiapan agen AI (isitagentready.com)

| Pemeriksaan | Status |
|---|---|
| robots.txt + aturan bot AI | ada, semua crawler AI utama diizinkan |
| Content Signals | `ai-train=yes, search=yes, ai-input=yes` (ubah di `robots.txt` kalau tidak mau dipakai untuk pelatihan) |
| Sitemap | ada |
| Link response header | ada di `/` (api-catalog, service-desc, alternate markdown, sitemap) |
| Markdown content negotiation | ada lewat `functions/_middleware.js` |
| llms.txt | ada |
| API Catalog | ada |
| MCP Server Card + server MCP | ada |
| Agent Skills | ada |
| WebMCP | ada, alat didaftarkan lewat `navigator.modelContext` |
| OAuth / OAuth Protected Resource | sengaja tidak dibuat: situs tidak punya login atau API berautentikasi |
| Web Bot Auth | opsional untuk situs konten |
| DNS-AID | diatur di DNS domain, bukan di repo |
| Commerce (x402, UCP, ACP) | tidak dihitung dalam skor |

## SEO

Meta title dan description, canonical, hreflang `id`, Open Graph dan Twitter card dengan gambar 1200x630, JSON-LD (`Organization`, `WebSite`, `WebPage`, `ItemList` rubrik, `FAQPage`), HTML semantik (`main`, `header`, `section`, `footer`), alt text, ukuran gambar eksplisit, lazy loading, preload gambar hero, dan halaman 404.

## Catatan konten

- Rubrik barang masih "segera"; belum ada harga di situs.
- Gaya penulisan: tidak memakai em dash.
