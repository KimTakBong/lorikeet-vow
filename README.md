# Lorikeet Vow — Undangan Digital

Bagian dari suite **Lorikeet** (Flow · Sell · Publish · Engage · **Vow**).

MVP website jualan undangan pernikahan online. Price list: **Template Rp100.000/pasangan**, **Flagship Rp199.000/pasangan** (Editorial Premium), **Custom Rp399.000–499.000** (penawaran via chat admin). Sekali bayar, link aktif selamanya.
Static HTML/CSS/JS vanilla tanpa build step/dependency + Cloudflare Worker
tipis (`src/worker.js`) buat short link undangan di D1.

## Jalanin lokal

```bash
cd undangan-digital
python3 -m http.server 8000
# buka http://localhost:8000
```

Test: `node test.mjs`

Live: https://lorikeet-vow.outrageous-scene.workers.dev (Cloudflare Workers
static assets + D1 `lorikeet-vow`, akun Outrageous Scene). Deploy ulang:
salin file site ke `dist/`, lalu
`CLOUDFLARE_ACCOUNT_ID=<akun Outrageous Scene> wrangler deploy`.
Schema D1: `schema.sql` (apply: `wrangler d1 execute lorikeet-vow --remote --file=schema.sql`).
URL bersih semua: `/`, `/builder`, `/undangan`, `/i/<slug>` — URL lama
ber-`.html` di-redirect 301 Worker ke versi bersihnya.

## Cara kerja

- `index.html` — landing jualan editorial (hero foto, animasi reveal/marquee,
  price list 3 tier) + demo 10 template.
- `/builder` — form data pasangan + daftar tamu, live preview, hasil link
  PENDEK per tamu (`/i/raka-sinta-x7k2?to=Nama+Tamu`, salin / share WhatsApp).
  Musik latar: tanpa musik / 6 preset / link YouTube sendiri
  (watch/youtu.be/shorts/music), bisa didengarkan dulu di builder.
- `/i/<slug>` — undangan tersimpan di D1 (satu baris per undangan, ditulis
  sekali saat link dibuat; TIDAK ada write per pageview — quota D1 bersama
  akun 100k rows written/hari). Nama tamu dari `?to=`, tampil di cover.
  API: `POST /api/undangan` (validasi ketat, payload maks 32KB),
  `GET /api/undangan/<slug>`. Link lama format hash `/undangan#d=...&to=Nama`
  tetap jalan dan jadi fallback kalau API gagal.
- 10 template beda bahasa desain: Editorial Premium (flagship, ditulis sendiri:
  sampul majalah foto full-bleed Unsplash, marquee hashtag, parallax, galeri
  masonry foto asli), Klasik Elegan, Minimal Modern, Botanical (ditulis sendiri)
  + Ulems Klasik, Mauve Romantis, Album Musik, Korea Minimal, Rustic Floral,
  Sinema Malam (adaptasi open source MIT — atribusi di `THIRD-PARTY.md`). Registry template satu sumber di `assets/data.js`
  (`TEMPLATES`): landing, builder, dan undangan membaca dari situ.

## Musik latar (YouTube)

Data undangan cuma menyimpan video ID (11 char) di field `musik`. Di halaman
tamu, YouTube IFrame API resmi dimuat dan musik mulai loop saat tamu klik
"Buka Undangan" (autoplay policy browser), volume 60, tombol floating
play/pause + atribusi "via YouTube". Undangan lama tanpa field `musik`
tetap jalan. Batasnya: butuh internet, dan kalau pemilik video mematikan
embed, musik tidak bunyi dan tombolnya hilang sendiri (undangan tetap
normal). Iklan YouTube bisa muncul tergantung video/akun tamu. Bukan
upload MP3 — audio tidak pernah diunduh/diekstrak.

## Shortcut MVP (sengaja)

- RSVP/ucapan tidak tersimpan (RSVP diarahkan ke WhatsApp pasangan).
- Undangan tersimpan belum bisa diedit setelah link dibuat (buat link baru).
- Endpoint buat undangan publik: validasi + cap payload saja, belum ada
  rate-limit/captcha — pantau spam sebelum promosi besar.
- Upgrade saat jualan beneran: Cloudflare Workers + D1 untuk link pendek
  (`/u/abc123`), RSVP & ucapan tersimpan, foto pasangan asli.
- Nomor WhatsApp admin di landing masih placeholder — cari `TODO` di `index.html`.
- Galeri Editorial Premium memakai foto contoh Unsplash; template lain masih
  placeholder gradient. Foto pasangan asli menyusul di versi berbayar/backend.
