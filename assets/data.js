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

if (typeof module !== "undefined") module.exports = { DEMO, TEMPLATES, TEMPLATE_IDS, encodeData, decodeData, esc, inviteUrl };
