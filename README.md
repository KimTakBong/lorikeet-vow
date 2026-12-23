# Lorikeet Vow — Undangan Digital

Bagian dari suite **Lorikeet** (Flow · Sell · Publish · Engage · **Vow**).

MVP website jualan undangan pernikahan online: **Rp100.000/pasangan**, desain custom harga chat admin.
Static HTML/CSS/JS vanilla, tanpa build step, tanpa dependency, tanpa backend.

## Jalanin lokal

```bash
cd undangan-digital
python3 -m http.server 8000
# buka http://localhost:8000
```

Test: `node test.mjs`

Live: https://lorikeet-vow.outrageous-scene.workers.dev (Cloudflare Workers
static assets, akun Outrageous Scene). Deploy ulang: salin file site ke
`dist/` lalu `CLOUDFLARE_ACCOUNT_ID=<akun Outrageous Scene> wrangler deploy`.

## Cara kerja

- `index.html` — landing jualan + demo 9 template.
- `builder.html` — form data pasangan + daftar tamu, live preview, hasil link per tamu
  (salin / share WhatsApp).
- `undangan.html` — halaman undangan tamu. Data di-encode di URL hash (`#d=...&to=Nama`),
  jadi link langsung jalan tanpa database. Nama tamu tampil di cover.
- 9 template beda bahasa desain: Klasik Elegan, Minimal Modern, Botanical
  (ditulis sendiri) + Ulems Klasik, Mauve Romantis, Album Musik, Korea Minimal,
  Rustic Floral, Sinema Malam (adaptasi open source MIT — atribusi di
  `THIRD-PARTY.md`). Registry template satu sumber di `assets/data.js`
  (`TEMPLATES`): landing, builder, dan undangan membaca dari situ.

## Shortcut MVP (sengaja)

- Data di URL → link panjang, tidak ada link pendek, RSVP/ucapan tidak tersimpan
  (RSVP diarahkan ke WhatsApp pasangan).
- Upgrade saat jualan beneran: Cloudflare Workers + D1 untuk link pendek
  (`/u/abc123`), RSVP & ucapan tersimpan, foto pasangan asli, musik.
- Nomor WhatsApp admin di landing masih placeholder — cari `TODO` di `index.html`.
- Galeri masih placeholder gradient; foto pasangan menyusul di versi berbayar/backend.
