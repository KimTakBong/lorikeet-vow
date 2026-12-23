import assert from "node:assert";
import { createRequire } from "node:module";
const { DEMO, TEMPLATES, TEMPLATE_IDS, MUSIK_PRESETS, parseYouTubeId, encodeData, decodeData, esc, inviteUrl } = createRequire(import.meta.url)("./assets/data.js");

// Encode-decode bolak-balik, termasuk karakter Indonesia & emoji.
const data = { ...DEMO, pria: "Raka éè & Sinta 💍", kutipan: "kasih <sayang> \"selamanya\"" };
assert.deepEqual(decodeData(encodeData(data)), data);

// Encoded aman di URL hash (base64url, tanpa +/=).
assert.match(encodeData(data), /^[A-Za-z0-9_-]+$/);

// Escape anti-XSS dari URL params.
assert.equal(esc('<script>alert("x")</script>'), "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;");
assert.equal(esc("Rina & Partner"), "Rina &amp; Partner");

// Link per penerima membawa nama ter-encode.
const url = inviteUrl("https://contoh.id/", DEMO, "Keluarga H. Ahmad & Istri");
assert.ok(url.startsWith("https://contoh.id/undangan#d="));
assert.ok(url.includes("&to=Keluarga%20H.%20Ahmad%20%26%20Istri"));

// Registry template: id unik, tiap id punya tema CSS + kartu landing + swatch builder.
import { readFileSync } from "node:fs";
assert.equal(new Set(TEMPLATE_IDS).size, TEMPLATE_IDS.length);
const undanganCss = readFileSync("./assets/undangan.css", "utf8");
const appCss = readFileSync("./assets/app.css", "utf8");
for (const id of TEMPLATE_IDS) {
  assert.ok(undanganCss.includes(`.t-${id} `) || undanganCss.includes(`.t-${id}{`), `tema undangan hilang: ${id}`);
  assert.ok(appCss.includes(`.tpl-${id} `), `kartu landing hilang: ${id}`);
  assert.ok(appCss.includes(`.sw-${id}`), `swatch builder hilang: ${id}`);
  assert.ok(TEMPLATES.find((t) => t[0] === id)[1].length > 2, `nama template kosong: ${id}`);
}
// Musik: parse ID dari semua bentuk link YouTube, tolak yang bukan.
assert.equal(parseYouTubeId("https://www.youtube.com/watch?v=2Vv-BfVoq4g&t=42s"), "2Vv-BfVoq4g");
assert.equal(parseYouTubeId("https://youtu.be/2Vv-BfVoq4g?si=abc"), "2Vv-BfVoq4g");
assert.equal(parseYouTubeId("https://www.youtube.com/shorts/2Vv-BfVoq4g"), "2Vv-BfVoq4g");
assert.equal(parseYouTubeId("https://music.youtube.com/watch?v=2Vv-BfVoq4g"), "2Vv-BfVoq4g");
assert.equal(parseYouTubeId("https://m.youtube.com/watch?v=2Vv-BfVoq4g"), "2Vv-BfVoq4g");
assert.equal(parseYouTubeId("2Vv-BfVoq4g"), "2Vv-BfVoq4g");
for (const jelek of ["", "https://vimeo.com/12345678901", "https://youtube.com/watch?v=pendek",
  "https://youtu.be/", "bukan link", "https://youtube.com.evil.com/watch?v=2Vv-BfVoq4g"])
  assert.equal(parseYouTubeId(jelek), null, `harusnya ditolak: ${jelek}`);
for (const [id, nama] of MUSIK_PRESETS) {
  assert.match(id, /^[A-Za-z0-9_-]{11}$/);
  assert.ok(nama.length > 3);
}
// Field musik ikut encode-decode; undangan lama tanpa musik tetap valid.
assert.equal(decodeData(encodeData({ ...DEMO, musik: "viW0M5R2BLo" })).musik, "viW0M5R2BLo");
assert.equal(parseYouTubeId(undefined), null);

// Regresi preview putih: Cloudflare clean-URL /builder (tanpa .html) —
// base builder harus tetap direktori root, bukan ".../builder" nempel.
for (const href of ["https://lorikeet-vow.outrageous-scene.workers.dev/builder",
  "https://lorikeet-vow.outrageous-scene.workers.dev/builder.html"])
  assert.ok(inviteUrl(new URL(".", href).href, DEMO, "Budi")
    .startsWith("https://lorikeet-vow.outrageous-scene.workers.dev/undangan#d="), href);
assert.ok(readFileSync("./assets/builder.js", "utf8").includes('new URL(".", location.href)'),
  "builder.js harus hitung base dari direktori URL (clean-URL aman)");

// Short link: slug nama pasangan + kode acak, validasi data server.
const { slugify, makeSlug, validateData } = await import("./src/worker.js");
assert.equal(slugify("Raka Pradana!"), "raka-pradana");
assert.equal(makeSlug(DEMO, () => "x7k2"), "raka-sinta-x7k2");
assert.match(makeSlug(DEMO), /^raka-sinta-[a-z0-9]{4}$/);
assert.equal(validateData(DEMO).template, "editorial");
assert.equal(validateData({ ...DEMO, template: "ngawur" }), null);
assert.equal(validateData({ ...DEMO, priaPanggilan: "" }), null);
assert.equal(validateData({ ...DEMO, musik: "bukan-id" }), null);
assert.equal(validateData({ ...DEMO, kutipan: "x".repeat(2001) }), null);
assert.equal(validateData("bukan objek"), null);
assert.equal(validateData({ ...DEMO, jahat: "<script>" }).jahat, undefined);

console.log(`OK: encode-decode, escape, link penerima, ${TEMPLATE_IDS.length} template, musik YouTube, base clean-URL, slug+validasi short link`);
