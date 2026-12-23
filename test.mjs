import assert from "node:assert";
import { createRequire } from "node:module";
const { DEMO, encodeData, decodeData, esc, inviteUrl } = createRequire(import.meta.url)("./assets/data.js");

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

console.log("OK: encode-decode, escape, link penerima");
