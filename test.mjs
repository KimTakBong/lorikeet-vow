import assert from "node:assert";
import { createRequire } from "node:module";
const { DEMO, TEMPLATES, TEMPLATE_IDS, encodeData, decodeData, esc, inviteUrl } = createRequire(import.meta.url)("./assets/data.js");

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
assert.ok(url.startsWith("https://contoh.id/undangan.html#d="));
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
console.log(`OK: encode-decode, escape, link penerima, ${TEMPLATE_IDS.length} template terdaftar`);
