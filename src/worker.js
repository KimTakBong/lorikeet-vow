// Lorikeet Vow Worker: short link undangan (D1) + redirect URL lama .html.
// Static asset tetap dilayani Cloudflare; Worker cuma jalan di /api/*,
// /i/*, dan path .html lama (run_worker_first di wrangler.toml).
// Tidak ada write per pageview: D1 ditulis sekali saat undangan dibuat.

const TEMPLATES = ["editorial", "story", "split", "ticket", "chat", "film",
  "blacktie", "deco", "ivory", "starlight",
  "garden", "velvet", "bali", "sakura", "med", "gazette",
  "klasik", "modern", "botanical", "ulems", "mauve", "album", "korea",
  "rustic", "sinema"];
const FIELDS = ["template", "pria", "priaPanggilan", "wanita", "wanitaPanggilan",
  "ortuPria", "ortuWanita", "kutipan", "sumberKutipan", "akadTanggal", "akadJam",
  "akadTempat", "akadAlamat", "akadMaps", "resepsiTanggal", "resepsiJam",
  "resepsiSelesai", "resepsiTempat", "resepsiAlamat", "resepsiMaps", "bank",
  "rekening", "atasNama", "waRsvp", "musik"];
const MAX_BODY = 4 * 1024 * 1024; // termasuk foto base64 terkompresi
const FOTO_KEYS = ["utama", "pria", "wanita",
  ...Array.from({ length: 8 }, (_, i) => "g" + i)];
const MAX_FOTO = 400 * 1024, MAX_FOTO_TOTAL = 2.5 * 1024 * 1024;

export function slugify(s) {
  return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 24) || "undangan";
}

export function makeSlug(data, rand = () => {
  const abjad = "abcdefghjkmnpqrstuvwxyz23456789"; // tanpa karakter mirip
  return [...crypto.getRandomValues(new Uint8Array(4))].map((b) => abjad[b % abjad.length]).join("");
}) {
  const nama = [slugify(data.priaPanggilan), slugify(data.wanitaPanggilan)]
    .filter((s) => s !== "undangan").join("-").slice(0, 32) || "undangan";
  return `${nama}-${rand()}`;
}

// Validasi ketat: ini endpoint publik, jangan simpan sampah.
export function validateData(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const d = {};
  for (const k of FIELDS) {
    const v = input[k] ?? "";
    if (typeof v !== "string" || v.length > 2000) return null;
    d[k] = v.trim();
  }
  if (!TEMPLATES.includes(d.template)) return null;
  if (!d.priaPanggilan || !d.wanitaPanggilan) return null;
  if (d.musik && !/^[A-Za-z0-9_-]{11}$/.test(d.musik)) return null;
  // Section lagu (detik, opsional): akhir harus setelah mulai.
  for (const k of ["musikStart", "musikEnd"]) {
    const v = input[k];
    if (v === undefined || v === null || v === "") { d[k] = ""; continue; }
    if (!Number.isInteger(v) || v < 0 || v > 6 * 3600) return null;
    d[k] = v;
  }
  if (d.musikEnd !== "" && d.musikEnd <= (d.musikStart || 0)) return null;
  return d;
}

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const json = (obj, status = 200) => new Response(JSON.stringify(obj),
  { status, headers: { "content-type": "application/json; charset=utf-8" } });

// Foto: JPEG base64 hasil kompresi browser. R2 belum aktif di akun
// (butuh enable dashboard), jadi simpan di D1 tabel foto, serve /foto/*.
export function validateFotos(input) {
  if (input === undefined) return [];
  if (!Array.isArray(input) || input.length > FOTO_KEYS.length) return null;
  const seen = new Set(); let total = 0; const out = [];
  for (const f of input) {
    if (!f || !FOTO_KEYS.includes(f.key) || seen.has(f.key)) return null;
    if (typeof f.data !== "string" || !f.data.startsWith("/9j/")) return null; // magic JPEG
    if (!/^[A-Za-z0-9+/=]+$/.test(f.data)) return null;
    const bytes = Math.floor(f.data.length * 3 / 4);
    if (bytes > MAX_FOTO) return null;
    total += bytes; if (total > MAX_FOTO_TOTAL) return null;
    seen.add(f.key); out.push({ key: f.key, data: f.data });
  }
  return out;
}

async function buatUndangan(req, env) {
  const body = await req.text();
  if (body.length > MAX_BODY) return json({ error: "Data undangan terlalu besar." }, 413);
  let input;
  try { input = JSON.parse(body); } catch { return json({ error: "Data tidak valid." }, 400); }
  const d = validateData(input?.data ?? input);
  if (!d) return json({ error: "Data undangan tidak valid — cek nama mempelai & template." }, 400);
  const fotos = validateFotos(input?.fotos);
  if (!fotos) return json({ error: "Foto tidak valid / terlalu besar (maks 11 foto, total 2,5MB)." }, 400);
  if (fotos.length) d.foto = Object.fromEntries(fotos.map((f) => [f.key, 1]));
  for (let coba = 0; coba < 5; coba++) {
    const slug = makeSlug(d);
    try {
      const stmts = [env.DB.prepare("INSERT INTO undangan (slug, data) VALUES (?, ?)")
        .bind(slug, JSON.stringify(d))];
      for (const f of fotos) stmts.push(env.DB.prepare(
        "INSERT INTO foto (slug, kunci, data) VALUES (?, ?, ?)").bind(slug, f.key, f.data));
      await env.DB.batch(stmts);
      return json({ slug, url: `/i/${slug}` }, 201);
    } catch (e) {
      if (!/unique|constraint/i.test(String(e))) throw e; // tabrakan slug: coba kode lain
    }
  }
  return json({ error: "Gagal membuat link, coba lagi." }, 500);
}

async function ambilUndangan(env, slug) {
  const row = await env.DB.prepare("SELECT data FROM undangan WHERE slug = ?").bind(slug).first();
  return row ? JSON.parse(row.data) : null;
}

const halaman404 = () => new Response(
  `<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8">
   <meta name="viewport" content="width=device-width, initial-scale=1">
   <title>Undangan tidak ditemukan — Lorikeet Vow</title></head>
   <body style="font-family:Georgia,serif;text-align:center;padding:20vh 24px;color:#3d2c29">
   <h1>Undangan tidak ditemukan</h1>
   <p>Link-nya mungkin salah ketik atau sudah tidak aktif.</p>
   <p><a href="/" style="color:#b3541e">Ke Lorikeet Vow</a></p></body></html>`,
  { status: 404, headers: { "content-type": "text/html; charset=utf-8" } });

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const path = url.pathname;

    // URL lama ber-.html -> versi bersih, query dipertahankan
    // (hash tidak sampai server; browser meneruskannya sendiri saat redirect).
    if (path.endsWith(".html")) {
      const bersih = path === "/index.html" ? "/" : path.slice(0, -5);
      return Response.redirect(url.origin + bersih + url.search, 301);
    }

    if (path === "/api/undangan" && req.method === "POST") return buatUndangan(req, env);

    const apiSlug = path.match(/^\/api\/undangan\/([a-z0-9-]+)$/)?.[1];
    if (apiSlug && req.method === "GET") {
      const d = await ambilUndangan(env, apiSlug);
      return d ? json({ data: d }) : json({ error: "Undangan tidak ditemukan." }, 404);
    }

    const fotoM = path.match(/^\/foto\/([a-z0-9-]+)\/(utama|pria|wanita|g[0-7])$/);
    if (fotoM && req.method === "GET") {
      const row = await env.DB.prepare("SELECT data FROM foto WHERE slug = ? AND kunci = ?")
        .bind(fotoM[1], fotoM[2]).first();
      if (!row) return new Response("Foto tidak ditemukan", { status: 404 });
      const bytes = Uint8Array.from(atob(row.data), (c) => c.charCodeAt(0));
      return new Response(bytes, { headers: {
        "content-type": "image/jpeg",
        "cache-control": "public, max-age=31536000, immutable" } });
    }

    const slug = path.match(/^\/i\/([a-z0-9-]+)$/)?.[1];
    if (slug && req.method === "GET") {
      const d = await ambilUndangan(env, slug);
      if (!d) return halaman404();
      const asset = await env.ASSETS.fetch(new URL("/undangan.html", url));
      const judul = `Undangan ${d.priaPanggilan} & ${d.wanitaPanggilan} — Lorikeet Vow`;
      const html = (await asset.text())
        .replace(/<title>[^<]*<\/title>/, `<title>${esc(judul)}</title>`)
        .replace("</head>",
          `<meta property="og:title" content="${esc(judul)}">` +
          `<meta property="og:description" content="Undangan pernikahan digital ${esc(d.priaPanggilan)} &amp; ${esc(d.wanitaPanggilan)}">` +
          (d.foto?.utama ? `<meta property="og:image" content="${url.origin}/foto/${slug}/utama">` : "") +
          `<link rel="canonical" href="${url.origin}/i/${slug}"></head>`);
      return new Response(html, { headers: { "content-type": "text/html; charset=utf-8" } });
    }

    // Halaman bersih -> file asset-nya (html_handling none, Worker yang atur
    // biar redirect .html konsisten 301, bukan 307 bawaan assets).
    const halaman = { "/": "/index.html", "/builder": "/builder.html", "/undangan": "/undangan.html" }[path];
    if (halaman) return env.ASSETS.fetch(new URL(halaman, url));

    return env.ASSETS.fetch(req);
  },
};
