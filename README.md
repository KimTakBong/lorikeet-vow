# Lorikeet Vow — Undangan Digital

Bagian dari suite **Lorikeet** (Flow · Sell · Publish · Engage · **Vow**).

MVP website jualan undangan pernikahan online. Price list: **Template Rp100.000/pasangan**, **Flagship Rp199.000/pasangan** (16 template Premium), **Custom Rp399.000–499.000** (penawaran via chat admin). Sekali bayar, link aktif selamanya.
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

- `index.html` — landing clean smooth tanpa foto orang (blob gradien, mockup
  undangan CSS, radius besar, animasi reveal/marquee) + katalog 25 template
  (16 Premium + 9 Template), price list 3 tier.
- `/builder` — form data pasangan + daftar tamu, live preview, hasil link
  PENDEK per tamu (`/i/raka-sinta-x7k2?to=Nama+Tamu`, salin / share WhatsApp).
  Musik latar: tanpa musik / 6 preset / link YouTube sendiri
  (watch/youtu.be/shorts/music) + pilih section lagu (dari–sampai mm:ss,
  di-loop), bisa didengarkan dulu di builder. Upload foto: utama, mempelai
  pria/wanita, galeri maks 8 — dikompres di browser (maks 1600px, target
  ≤300KB/foto, total ≤2,5MB), preview langsung.
- `/i/<slug>` — undangan tersimpan di D1 (satu baris per undangan, ditulis
  sekali saat link dibuat; TIDAK ada write per pageview — quota D1 bersama
  akun 100k rows written/hari). Nama tamu dari `?to=`, tampil di cover.
  API: `POST /api/undangan` (validasi ketat; foto JPEG base64 maks 11,
  total ≤2,5MB, disimpan tabel D1 `foto` karena R2 belum aktif di akun —
  enable R2 via dashboard untuk pindah), `GET /api/undangan/<slug>`,
  `GET /foto/<slug>/<kunci>` (cache immutable 1 tahun). Link lama format hash `/undangan#d=...&to=Nama`
  tetap jalan dan jadi fallback kalau API gagal.
- 25 template: 16 Premium — 5 pola beda STRUKTUR/INTERAKSI (Story Slides
  tap/swipe babak full-screen + progress segmen, Split Sticky foto sticky
  berganti per bab, Ticket Pass boarding pass + departure board + RSVP
  check-in, Chat Story percakapan chat + RSVP balas pesan, Film Strip
  horizontal bersprocket + credit roll; semua original, pola UX umum) +
  Editorial Premium, Garden Party, Royal Velvet,
  Tropical Bali original + Black Tie Monochrome, Art Deco Gala, Ivory Arch,
  Starlight Night, Sakura Kyoto, Mediterranean Coast, Vintage Gazette
  adaptasi bahasa desain MIT; foto full-bleed + galeri masonry/arch sesuai
  tema) dan 9 Template (Klasik Elegan, Minimal
  Modern, Botanical original + Ulems Klasik, Mauve Romantis, Album Musik,
  Korea Minimal, Rustic Floral, Sinema Malam adaptasi MIT — `THIRD-PARTY.md`).
  Semua memakai foto upload pasangan; kosong = foto contoh Unsplash (premium)
  / placeholder gradient (standar). Registry template satu sumber di `assets/data.js`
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
- Upgrade berikutnya: RSVP & ucapan tersimpan, edit undangan, rate-limit.
- Nomor WhatsApp admin di landing masih placeholder — cari `TODO` di `index.html`.
- Foto tersimpan di D1 (base64), bukan R2/object storage: cukup untuk
  ≤2,5MB/undangan; pindah R2 setelah di-enable di dashboard Cloudflare.
