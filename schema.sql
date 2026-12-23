-- Lorikeet Vow short link: satu baris per undangan, ditulis sekali saat
-- builder membuat link. Tidak ada write per pageview (quota D1 bersama).
CREATE TABLE IF NOT EXISTS undangan (
  slug TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
