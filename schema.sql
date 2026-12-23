-- Lorikeet Vow short link: satu baris per undangan, ditulis sekali saat
-- builder membuat link. Tidak ada write per pageview (quota D1 bersama).
CREATE TABLE IF NOT EXISTS undangan (
  slug TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Foto pasangan: JPEG base64 terkompresi browser (R2 belum aktif di akun).
-- Maks 11 baris/undangan, ditulis sekali saat link dibuat.
CREATE TABLE IF NOT EXISTS foto (
  slug TEXT NOT NULL,
  kunci TEXT NOT NULL,
  data TEXT NOT NULL,
  PRIMARY KEY (slug, kunci)
);
