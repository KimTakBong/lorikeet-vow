// Data undangan di-encode di URL hash: tanpa backend, link langsung jalan.
// shortcut: link panjang & RSVP tidak tersimpan; upgrade ke Cloudflare D1/Workers
// saat jualan beneran butuh link pendek + RSVP/ucapan tersimpan.
// Registry template: satu sumber buat landing, builder, dan validasi undangan.
// Template adaptasi open source MIT: atribusi lengkap di THIRD-PARTY.md.
const TEMPLATES = [
  ["editorial", "Editorial Premium", "Sampul majalah: foto full-bleed, tipografi raksasa, marquee hashtag, galeri foto asli."],
  ["klasik", "Klasik Elegan", "Pink & gold, huruf script romantis, bingkai emas."],
  ["modern", "Minimal Modern", "Hitam-putih, tipografi besar, tegas dan kekinian."],
  ["botanical", "Botanical", "Sage & cream, ornamen daun, tenang dan alami."],
  ["ulems", "Ulems Klasik", "Gaya undangan digital terpopuler Indonesia, navigasi bawah."],
  ["mauve", "Mauve Romantis", "Mauve lembut dan script klasik, manis tanpa berlebihan."],
  ["album", "Album Musik", "Undangan rasa album streaming: cover, play, daftar lagu acara."],
  ["korea", "Korea Minimal", "Putih bersih, pink sangat muda, lega dan elegan ala Korea."],
  ["rustic", "Rustic Floral", "Bunga liar dan nuansa kayu, hangat ala pesta kebun."],
  ["sinema", "Sinema Malam", "Gelap sinematik, huruf besar dramatis bak poster film."],
];
const TEMPLATE_IDS = TEMPLATES.map((t) => t[0]);

// Preset musik: video ID YouTube terverifikasi oEmbed 200 (bisa di-embed)
// 2026-12-24. Yang disimpan di data undangan cuma ID 11 char ini.
const MUSIK_PRESETS = [
  ["2Vv-BfVoq4g", "Perfect — Ed Sheeran"],
  ["rtOvBOTyX00", "A Thousand Years — Christina Perri"],
  ["450p7goxZqg", "All of Me — John Legend"],
  ["viW0M5R2BLo", "Akad — Payung Teduh"],
  ["vGJTaP6anOU", "Can't Help Falling in Love — Elvis Presley"],
  ["7maJOI3QMu0", "River Flows in You — Yiruma (piano)"],
];

// Ambil video ID dari link YouTube (watch/youtu.be/shorts/embed/live/music)
// atau ID mentah. Selain itu null — jangan tebak-tebak.
function parseYouTubeId(input) {
  const s = String(input || "").trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
  let u;
  try { u = new URL(s); } catch (e) { return null; }
  const host = u.hostname.replace(/^(www|m)\./, "");
  let id = "";
  if (host === "youtu.be") id = u.pathname.split("/")[1] || "";
  else if (host === "youtube.com" || host === "music.youtube.com") {
    if (u.pathname === "/watch") id = u.searchParams.get("v") || "";
    else id = (u.pathname.match(/^\/(shorts|embed|live)\/([^/]+)/) || [])[2] || "";
  } else return null;
  return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
}

const DEMO = {
  template: "editorial",
  pria: "Raka Pradana", priaPanggilan: "Raka",
  wanita: "Sinta Maharani", wanitaPanggilan: "Sinta",
  ortuPria: "Bapak H. Bambang Pradana & Ibu Hj. Ratna Pradana",
  ortuWanita: "Bapak Ir. Dedi Maharani & Ibu Dra. Lilis Maharani",
  kutipan: "Dan di antara tanda-tanda kebesaran-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri, agar kamu cenderung dan merasa tenteram kepadanya, dan Dia menjadikan di antaramu rasa kasih dan sayang.",
  sumberKutipan: "QS. Ar-Rum: 21",
  akadTanggal: "2027-02-14", akadJam: "08:00", akadTempat: "Masjid Agung Al-Azhar",
  akadAlamat: "Jl. Sisingamangaraja, Kebayoran Baru, Jakarta Selatan", akadMaps: "",
  resepsiTanggal: "2027-02-14", resepsiJam: "11:00", resepsiSelesai: "13:00",
  resepsiTempat: "Gedung Serbaguna Melati",
  resepsiAlamat: "Jl. Melati Raya No. 10, Jakarta Selatan", resepsiMaps: "",
  bank: "BCA", rekening: "1234567890", atasNama: "Raka Pradana",
  waRsvp: "",
  musik: "2Vv-BfVoq4g",
};

function encodeData(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

function decodeData(str) {
  const b64 = str.replaceAll("-", "+").replaceAll("_", "/");
  const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

// Semua input user datang dari URL: wajib escape sebelum masuk innerHTML.
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function inviteUrl(base, data, penerima) {
  return `${base}undangan.html#d=${encodeData(data)}&to=${encodeURIComponent(penerima || "")}`;
}

if (typeof module !== "undefined") module.exports = { DEMO, TEMPLATES, TEMPLATE_IDS, MUSIK_PRESETS, parseYouTubeId, encodeData, decodeData, esc, inviteUrl };
