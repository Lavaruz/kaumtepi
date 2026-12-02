# Kaum Tepi

Situs resmi Kaum Tepi (@kaumtepi), media kecil tentang budaya baca. dari tepi kami bermula.

Situs statis satu halaman, tanpa build step, dirancang untuk **Cloudflare Pages** (gratis). Pages Functions dipakai untuk dua hal yang tidak bisa dilakukan file statis: negosiasi Markdown untuk agen AI dan server MCP.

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
  api/site.json              # data situs: rubrik, Rak Kalian, Drop 01
  .well-known/
    api-catalog              # RFC 9727
    mcp/server-card.json     # MCP Server Card
    agent-skills/            # Agent Skills discovery + SKILL.md
  og-image.jpg, favicon.svg, icon-*.png, site.webmanifest, 404.html
  img/                       # aset Instagram yang dipakai ulang
functions/
  _middleware.js             # Accept: text/markdown -> /index.md
  mcp.js                     # server MCP di /mcp (streamable HTTP, baca-saja)
wrangler.toml
```

## Deploy ke Cloudflare Pages (domain kaumtepi.work)

1. Cloudflare dashboard > Workers & Pages > Create > Pages > Connect to Git, pilih repo `Lavaruz/kaumtepi`, branch `main`.
2. Framework preset: **None**. Build command: kosongkan. Build output directory: `public`. Save and Deploy.
3. Tambahkan domain `kaumtepi.work` ke Cloudflare (Add a site, paket Free), lalu ganti nameserver di registrar domain ke nameserver Cloudflare.
4. Di project Pages: Custom domains > Set up a custom domain > `kaumtepi.work`. Ulangi untuk `www.kaumtepi.work`.
5. Arahkan `www` ke domain utama: Rules > Redirect Rules, `www.kaumtepi.work/*` ke `https://kaumtepi.work/${1}` (301).
6. Tes: buka situs, lalu `curl -H "Accept: text/markdown" https://kaumtepi.work/` harus mengembalikan Markdown.
7. Daftarkan ke Google Search Console dan kirim `https://kaumtepi.work/sitemap.xml`.
8. Cek skor di https://isitagentready.com/ dengan `kaumtepi.work`.

Tes lokal: `npx wrangler pages dev public`.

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

- Harga Drop 01 masih perkiraan.
- Gaya penulisan: tidak memakai em dash.
