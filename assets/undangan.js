function mulai(d, penerima) {
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.scrollTo(0, 0);
  const tpl = TEMPLATE_IDS.includes(d.template) ? d.template : "klasik";
  document.body.className = "t-" + tpl + " locked";
  document.title = `Undangan ${d.priaPanggilan} & ${d.wanitaPanggilan}`;

  const fmtTgl = (iso) => iso ? new Date(iso + "T00:00:00").toLocaleDateString("id-ID",
    { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : "";
  const fmtJam = (j) => j ? j.replace(":", ".") + " WIB" : "";
  const mapsUrl = (link, alamat) => /^https:\/\//.test(link || "") ? link
    : "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(alamat || "");
  const leaf = `<svg class="orn" viewBox="0 0 100 24" aria-hidden="true"><path d="M2 12 Q25 2 50 12 T98 12" fill="none" stroke="currentColor"/><circle cx="50" cy="12" r="3" fill="currentColor"/></svg>`;

  // Editorial Premium (flagship, ditulis sendiri): foto Unsplash, pola sampul
  // majalah. Foto contoh — pasangan final mengganti dengan foto mereka.
  const ed = tpl === "editorial";
  const premium = ["editorial", "story", "split", "ticket", "chat", "film", "blacktie", "deco", "ivory", "starlight", "garden", "velvet", "bali", "sakura", "med", "gazette"].includes(tpl);
  // Foto upload pasangan: /foto/<slug>/<kunci> (short link) atau blob URL
  // pratinjau builder. Kosong -> foto contoh Unsplash.
  const fotoUp = (k) => d.fotoPreview?.[k] ||
    (d.foto?.[k] && slugAktif ? `/foto/${slugAktif}/${k}` : "");
  const FOTO_CONTOH = {
    editorial: "1537633552985-df8429e8048b", blacktie: "1519741497674-611481863552",
    deco: "1519225421980-715cb0215aed", ivory: "1583939003579-730e3918a45a",
    starlight: "1511285560929-80b456fea0bc", garden: "1469371670807-013ccf25f16a",
    velvet: "1519225421980-715cb0215aed", bali: "1591604466107-ec97de577aff",
    sakura: "1520854221256-17451cc331bf", med: "1522673607200-164d1b6ce486",
    gazette: "1587271407850-8d438ca9fdf2",
    story: "1519741497674-611481863552", split: "1469371670807-013ccf25f16a",
    ticket: "1511285560929-80b456fea0bc", chat: "1522673607200-164d1b6ce486",
    film: "1478720568477-152d9b164e26" };
  const foto = (id, w) => `https://images.unsplash.com/photo-${id}?w=${w}&q=80&auto=format&fit=crop`;
  const bersih = (s) => String(s || "").replace(/[^A-Za-z0-9]/g, "");
  const hashtag = "#" + bersih(d.priaPanggilan) + bersih(d.wanitaPanggilan) + "Sah";
  const tglBesar = (d.resepsiTanggal || d.akadTanggal || "").split("-").reverse().join(" · ");

  function acara(judul, tgl, jam, selesai, tempat, alamat, maps) {
    if (!tgl && !tempat) return "";
    return `<div class="card reveal"><h3>${judul}</h3>${leaf}
      <p class="tgl">${esc(fmtTgl(tgl))}</p>
      <p>${esc(fmtJam(jam))}${selesai ? " – " + esc(fmtJam(selesai)) : ""}</p>
      <p class="tempat">${esc(tempat)}</p><p class="alamat">${esc(alamat)}</p>
      ${alamat || maps ? `<a class="btn ghost" target="_blank" rel="noopener" href="${esc(mapsUrl(maps, tempat + " " + alamat))}">Lihat Lokasi</a>` : ""}
    </div>`;
  }

  const waNum = String(d.waRsvp || "").replace(/\D/g, "").replace(/^0/, "62");
  const rsvpBtn = (label, teks) => waNum
    ? `<a class="btn" target="_blank" rel="noopener" href="https://wa.me/${waNum}?text=${encodeURIComponent(teks)}">${label}</a>` : "";

  // ===== 5 pola Premium beda STRUKTUR/INTERAKSI (bukan tema warna) =====
  const UX = ["story", "split", "ticket", "chat", "film"];
  const isUX = UX.includes(tpl);
  const galeriUp = [0,1,2,3,4,5,6,7].map((i) => fotoUp("g" + i)).filter(Boolean);
  const CONTOH_POOL = ["1583939003579-730e3918a45a","1465495976277-4387d4b0b4c6",
    "1511285560929-80b456fea0bc","1529634806980-85c3dd6d34ac","1591604466107-ec97de577aff",
    "1469371670807-013ccf25f16a","1519225421980-715cb0215aed","1606800052052-a08af7148866"];
  const galeriList = galeriUp.length ? galeriUp : CONTOH_POOL.map((id) => foto(id, 700));
  const heroFoto = fotoUp("utama") || foto(FOTO_CONTOH[tpl] || CONTOH_POOL[0], 1000);
  const poolFoto = [heroFoto, galeriList[0], galeriList[1], galeriList[2], galeriList[3]];
  const namaTamu = esc(penerima || "Tamu Undangan");
  const countHTML = (cls = "") => `<div class="count ${cls}" role="timer" aria-label="Hitung mundur acara">
    ${["Hari","Jam","Menit","Detik"].map((u) => `<div><b data-cd="${u}">0</b><span>${u}</span></div>`).join("")}</div>`;
  const calHTML = (cls = "row") => `<div class="${cls}">
    <button class="btn ghost" id="ics" type="button">Simpan ke Kalender</button>
    <a class="btn ghost" id="gcal" target="_blank" rel="noopener" href="#">Google Calendar</a></div>`;
  const evHTML = (judul, tgl, jam, selesai, tempat, alamat, maps, cls = "ux-ev") =>
    (!tgl && !tempat) ? "" : `<article class="${cls}"><h3>${judul}</h3>
      <p class="ux-ev-tgl">${esc(fmtTgl(tgl))}</p>
      <p>${esc(fmtJam(jam))}${selesai ? " – " + esc(fmtJam(selesai)) : ""}</p>
      <p class="tempat">${esc(tempat)}</p><p class="alamat">${esc(alamat)}</p>
      ${alamat || maps ? `<a class="btn ghost" target="_blank" rel="noopener" href="${esc(mapsUrl(maps, tempat + " " + alamat))}">Lihat Lokasi</a>` : ""}</article>`;
  const keduaAcara = (cls) =>
    evHTML("Akad Nikah", d.akadTanggal, d.akadJam, "", d.akadTempat, d.akadAlamat, d.akadMaps, cls) +
    evHTML("Resepsi", d.resepsiTanggal, d.resepsiJam, d.resepsiSelesai, d.resepsiTempat, d.resepsiAlamat, d.resepsiMaps, cls);
  const personHTML = (siapa, nama, panggilan, ortu, label, cls = "ux-person") => `<div class="${cls}">
    ${fotoUp(siapa) ? `<img src="${esc(fotoUp(siapa))}" alt="Foto ${esc(nama)}" loading="lazy">`
      : `<span class="ux-mono" aria-hidden="true">${esc((panggilan || "?")[0])}</span>`}
    <h3>${esc(nama)}</h3>${ortu ? `<p>${label} dari<br>${esc(ortu)}</p>` : ""}</div>`;
  const mempelaiHTML = (cls = "ux-couple") => `<div class="${cls}">
    ${personHTML("pria", d.pria, d.priaPanggilan, d.ortuPria, "Putra")}
    <span class="ux-amp" aria-hidden="true">&amp;</span>
    ${personHTML("wanita", d.wanita, d.wanitaPanggilan, d.ortuWanita, "Putri")}</div>`;
  const quoteHTML = d.kutipan ? `<blockquote class="ux-quote">“${esc(d.kutipan)}”${
    d.sumberKutipan ? `<cite>— ${esc(d.sumberKutipan)}</cite>` : ""}</blockquote>` : "";
  const envelopeHTML = (cls = "ux-envelope") => d.rekening ? `<div class="${cls}">
    <h3>Amplop Digital</h3><p>Doa restu Anda adalah hadiah terindah. Bila berkenan memberi tanda kasih:</p>
    <p class="tempat">${esc(d.bank)}</p><p class="rek" id="rek">${esc(d.rekening)}</p>
    <p>a.n. ${esc(d.atasNama)}</p>
    <button class="btn ghost" id="salin-rek" type="button">Salin Nomor</button></div>` : "";
  const rsvpHTML = (hadir = "Hadir", absen = "Berhalangan", cls = "row") => waNum
    ? `<div class="${cls}">${rsvpBtn(hadir, `Hadir, insya Allah. Saya ${penerima || ""} akan hadir di pernikahan ${d.priaPanggilan} & ${d.wanitaPanggilan}.`)}
       ${rsvpBtn(absen, `Berhalangan hadir. Mohon maaf, saya ${penerima || ""} belum bisa hadir. Doa terbaik untuk ${d.priaPanggilan} & ${d.wanitaPanggilan}.`)}</div>`
    : `<p>Merupakan suatu kehormatan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.</p>`;
  const salamHTML = `<p class="salam">Assalamu'alaikum Warahmatullahi Wabarakatuh</p>
    <p>Dengan memohon rahmat dan ridha Allah SWT, kami bermaksud menyelenggarakan pernikahan putra-putri kami:</p>`;
  const penutupHTML = `<p>Atas kehadiran dan doa restunya, kami mengucapkan terima kasih.</p>
    <p class="salam">Wassalamu'alaikum Warahmatullahi Wabarakatuh</p>
    <p>Kami yang berbahagia,</p><h2 class="ux-names-sm">${esc(d.priaPanggilan)} &amp; ${esc(d.wanitaPanggilan)}</h2>
    ${d.ortuPria || d.ortuWanita ? `<p class="note">beserta keluarga besar kedua mempelai</p>` : ""}`;
  const bukaBtn = (label) => `<button class="btn big" id="buka" type="button">${label}</button>
    <p class="maaf">*Mohon maaf apabila ada kesalahan penulisan nama dan gelar</p>`;

  function uxHTML() {
    if (tpl === "story") {
      const babak = ["Sampul", "Mempelai", "Acara", "Galeri", "RSVP"];
      return `<div class="ux-story">
        <div class="story-progress" role="tablist" aria-label="Babak undangan">
          ${babak.map((b, i) => `<button type="button" class="story-seg${i === 0 ? " on" : ""}"
            data-ke="${i}" aria-label="Ke babak ${b}"><span></span></button>`).join("")}
        </div>
        <div class="story-track" id="story-track" tabindex="0" aria-label="Undangan per babak, geser atau pakai tombol panah">
          <section class="story-panel story-cover" id="cover">
            <img class="ux-bg" src="${esc(heroFoto)}" alt="Foto ${esc(d.priaPanggilan)} dan ${esc(d.wanitaPanggilan)}" fetchpriority="high">
            <p class="kicker">The Wedding of</p>
            <h1 class="ux-names">${esc(d.priaPanggilan)} <span>&amp;</span> ${esc(d.wanitaPanggilan)}</h1>
            <p class="cover-tgl">${esc(fmtTgl(d.resepsiTanggal || d.akadTanggal))}</p>
            <p class="kepada">Kepada Yth. Bapak/Ibu/Saudara/i</p><p class="penerima">${namaTamu}</p>
            ${bukaBtn("Buka Undangan")}
            <p class="story-hint" aria-hidden="true">Tap kanan / geser untuk lanjut →</p>
          </section>
          <section class="story-panel story-isi">
            ${salamHTML}${quoteHTML}${mempelaiHTML()}
          </section>
          <section class="story-panel story-isi">
            <h2 class="h">Menghitung Hari</h2>${countHTML()}${calHTML()}
            <h2 class="h">Waktu &amp; Tempat</h2>${keduaAcara()}
          </section>
          <section class="story-panel story-isi">
            <h2 class="h">Galeri</h2>
            <div class="story-galeri">${galeriList.map((u) =>
              `<figure><img src="${esc(u)}" alt="Foto galeri pasangan" loading="lazy"></figure>`).join("")}</div>
            ${galeriUp.length ? "" : `<p class="note">Foto contoh — diganti foto kalian.</p>`}
          </section>
          <section class="story-panel story-isi">
            ${envelopeHTML()}
            <h2 class="h">Konfirmasi Kehadiran</h2>${rsvpHTML()}
            <div class="story-penutup">${penutupHTML}</div>
          </section>
        </div>
        <button type="button" class="story-nav prev" id="story-prev" aria-label="Babak sebelumnya">‹</button>
        <button type="button" class="story-nav next" id="story-next" aria-label="Babak berikutnya">›</button>
      </div>`;
    }
    if (tpl === "split") {
      const bab = ["Sampul", "Mempelai", "Acara", "Galeri", "Penutup"];
      return `<div class="ux-split">
        <aside class="split-media" aria-hidden="true">
          ${poolFoto.map((u, i) => `<img class="split-img${i === 0 ? " on" : ""}" data-split-img="${i}"
            src="${esc(u)}" alt="" ${i ? 'loading="lazy"' : 'fetchpriority="high"'}>`).join("")}
          <p class="split-caption">${esc(d.priaPanggilan)} &amp; ${esc(d.wanitaPanggilan)} · ${esc(tglBesar)}</p>
        </aside>
        <div class="split-main">
          <nav class="split-nav" aria-label="Bab undangan">
            ${bab.map((b, i) => `<a href="#split-${i}" data-split-nav="${i}"${i === 0 ? ' class="on"' : ""}>${b}</a>`).join("")}
          </nav>
          <section class="split-sec split-cover" id="cover" data-split="0">
            <p class="kicker">The Wedding of</p>
            <h1 class="ux-names">${esc(d.priaPanggilan)} <span>&amp;</span> ${esc(d.wanitaPanggilan)}</h1>
            <p class="cover-tgl">${esc(fmtTgl(d.resepsiTanggal || d.akadTanggal))}</p>
            <p class="kepada">Kepada Yth. Bapak/Ibu/Saudara/i</p><p class="penerima">${namaTamu}</p>
            ${bukaBtn("Buka Undangan")}
          </section>
          <section class="split-sec" id="split-1" data-split="1">
            ${salamHTML}${quoteHTML}${mempelaiHTML()}
          </section>
          <section class="split-sec" id="split-2" data-split="2">
            <h2 class="h">Menghitung Hari</h2>${countHTML()}${calHTML("row split-row")}
            <h2 class="h">Waktu &amp; Tempat</h2>${keduaAcara()}
          </section>
          <section class="split-sec" id="split-3" data-split="3">
            <h2 class="h">Galeri</h2>
            <div class="split-galeri">${galeriList.map((u) =>
              `<figure><img src="${esc(u)}" alt="Foto galeri pasangan" loading="lazy"></figure>`).join("")}</div>
            ${galeriUp.length ? "" : `<p class="note">Foto contoh — diganti foto kalian.</p>`}
          </section>
          <section class="split-sec" id="split-4" data-split="4">
            ${envelopeHTML()}
            <h2 class="h">Konfirmasi Kehadiran</h2>${rsvpHTML("Hadir", "Berhalangan", "row split-row")}
            <div class="split-penutup">${penutupHTML}</div>
          </section>
        </div>
      </div>`;
    }
    if (tpl === "ticket") {
      const kode = (bersih(d.priaPanggilan).slice(0, 3) + bersih(d.wanitaPanggilan).slice(0, 3)).toUpperCase() || "VOW";
      const tiketAcara = (judul, tgl, jam, selesai, tempat, alamat, maps) =>
        (!tgl && !tempat) ? "" : `<article class="ticket-card">
          <div class="ticket-main"><p class="ticket-kicker">${judul}</p>
            <h3>${esc(tempat)}</h3><p class="alamat">${esc(alamat)}</p>
            ${alamat || maps ? `<a class="btn ghost" target="_blank" rel="noopener" href="${esc(mapsUrl(maps, tempat + " " + alamat))}">Lihat Lokasi</a>` : ""}
          </div>
          <div class="ticket-stub"><span>Tanggal</span><b>${esc(fmtTgl(tgl))}</b>
            <span>Jam</span><b>${esc(fmtJam(jam))}${selesai ? " – " + esc(fmtJam(selesai)) : ""}</b>
            <span class="ticket-barcode" aria-hidden="true"></span></div>
        </article>`;
      return `<div class="ux-ticket">
        <section class="ticket-cover" id="cover">
          <article class="ticket-card ticket-hero">
            <div class="ticket-main">
              <img class="ticket-foto" src="${esc(heroFoto)}" alt="Foto ${esc(d.priaPanggilan)} dan ${esc(d.wanitaPanggilan)}" fetchpriority="high">
              <p class="ticket-kicker">Boarding Pass · The Wedding of</p>
              <h1 class="ux-names">${esc(d.priaPanggilan)} <span>&amp;</span> ${esc(d.wanitaPanggilan)}</h1>
              <div class="ticket-grid">
                <div><span>Penumpang</span><b>${namaTamu}</b></div>
                <div><span>Tanggal</span><b>${esc(fmtTgl(d.resepsiTanggal || d.akadTanggal))}</b></div>
                <div><span>Gate</span><b>${esc(d.resepsiTempat || d.akadTempat)}</b></div>
                <div><span>Kursi</span><b>VIP · ${esc(hashtag)}</b></div>
              </div>
              ${bukaBtn("Ambil Boarding Pass")}
            </div>
            <div class="ticket-stub">
              <span>Flight</span><b>${esc(kode)}-2027</b>
              <span>Boarding</span><b>${esc(fmtJam(d.akadJam))}</b>
              <span>Seat</span><b>1A · 1B</b>
              <span class="ticket-barcode" aria-hidden="true"></span>
              <small>Sobek di sini ✂</small>
            </div>
          </article>
        </section>
        <section class="ticket-sec reveal">${salamHTML}${quoteHTML}
          <p class="ticket-kicker">Penumpang Kehormatan</p>${mempelaiHTML()}
        </section>
        <section class="ticket-sec reveal">
          <p class="ticket-kicker">Departure Board</p>
          <h2 class="h">Keberangkatan Dalam</h2>
          ${countHTML("ticket-count")}${calHTML()}
        </section>
        <section class="ticket-sec reveal">
          <p class="ticket-kicker">Jadwal Penerbangan</p><h2 class="h">Waktu &amp; Tempat</h2>
          ${tiketAcara("Akad Nikah", d.akadTanggal, d.akadJam, "", d.akadTempat, d.akadAlamat, d.akadMaps)}
          ${tiketAcara("Resepsi", d.resepsiTanggal, d.resepsiJam, d.resepsiSelesai, d.resepsiTempat, d.resepsiAlamat, d.resepsiMaps)}
        </section>
        <section class="ticket-sec reveal">
          <p class="ticket-kicker">Galeri Perjalanan</p><h2 class="h">Geser Strip Foto</h2>
          <div class="ticket-strip" tabindex="0" aria-label="Strip galeri, geser menyamping">
            ${galeriList.map((u) => `<figure><img src="${esc(u)}" alt="Foto galeri pasangan" loading="lazy"></figure>`).join("")}
          </div>
          ${galeriUp.length ? "" : `<p class="note">Foto contoh — diganti foto kalian.</p>`}
        </section>
        <section class="ticket-sec reveal">
          ${envelopeHTML("ux-envelope ticket-tag")}
          <p class="ticket-kicker">Check-in</p><h2 class="h">Konfirmasi Kehadiran</h2>
          ${rsvpHTML("Check-in · Hadir", "Batal Terbang · Berhalangan")}
          <div class="ticket-penutup">${penutupHTML}</div>
        </section>
      </div>`;
    }
    if (tpl === "chat") {
      const bubble = (sisi, isi, cls = "") =>
        `<div class="chat-row ${sisi} reveal"><div class="chat-bubble ${cls}">${isi}</div></div>`;
      const fotoBubble = (u, cap) => bubble("kiri",
        `<img class="chat-foto" src="${esc(u)}" alt="Foto ${esc(cap)}" loading="lazy"><p>${esc(cap)}</p>`, "chat-foto-bubble");
      const lokasiBubble = (judul, tgl, jam, selesai, tempat, alamat, maps) =>
        (!tgl && !tempat) ? "" : bubble("kiri", `<p class="chat-loc-kicker">📍 ${judul}</p>
          <h3>${esc(tempat)}</h3><p>${esc(fmtTgl(tgl))}<br>${esc(fmtJam(jam))}${selesai ? " – " + esc(fmtJam(selesai)) : ""}</p>
          <p class="alamat">${esc(alamat)}</p>
          ${alamat || maps ? `<a class="btn ghost" target="_blank" rel="noopener" href="${esc(mapsUrl(maps, tempat + " " + alamat))}">Buka Maps</a>` : ""}`,
          "chat-loc");
      return `<div class="ux-chat">
        <header class="chat-head">
          <span class="chat-avatar" aria-hidden="true">${esc((d.priaPanggilan || "?")[0])}${esc((d.wanitaPanggilan || "?")[0])}</span>
          <div><b>${esc(d.priaPanggilan)} &amp; ${esc(d.wanitaPanggilan)}</b>
          <small><span class="chat-dot" aria-hidden="true"></span> online · ${esc(hashtag)}</small></div>
        </header>
        <main class="chat-area" id="cover">
          <p class="chat-date"><span>${esc(fmtTgl(d.resepsiTanggal || d.akadTanggal))}</span></p>
          ${bubble("kiri", `<p class="chat-sys">Undangan pernikahan untuk</p>
            <h1 class="chat-names">${esc(d.priaPanggilan)} &amp; ${esc(d.wanitaPanggilan)}</h1>
            <p>Kepada Yth. Bapak/Ibu/Saudara/i<br><b>${namaTamu}</b></p>
            ${bukaBtn("Mulai Chat")}`, "chat-undangan")}
          ${bubble("kanan", `<p>Hai! Akhirnya hari yang kami tunggu datang juga 🥹</p>`)}
          ${fotoBubble(heroFoto, `${d.priaPanggilan} & ${d.wanitaPanggilan}`)}
          ${bubble("kiri", salamHTML)}
          ${d.kutipan ? bubble("kiri", quoteHTML) : ""}
          ${bubble("kanan", `<p>Kenalin dulu ya, ini kami:</p>`)}
          ${bubble("kiri", mempelaiHTML("ux-couple chat-couple"))}
          ${bubble("kanan", `<p>Hitung mundur menuju hari-H:</p>${countHTML("chat-count")}${calHTML("row chat-row-btn")}`)}
          ${lokasiBubble("Akad Nikah", d.akadTanggal, d.akadJam, "", d.akadTempat, d.akadAlamat, d.akadMaps)}
          ${lokasiBubble("Resepsi", d.resepsiTanggal, d.resepsiJam, d.resepsiSelesai, d.resepsiTempat, d.resepsiAlamat, d.resepsiMaps)}
          ${bubble("kanan", `<p>Beberapa foto kami:</p>`)}
          <div class="chat-galeri reveal">${galeriList.slice(0, 6).map((u) =>
            `<figure><img src="${esc(u)}" alt="Foto galeri pasangan" loading="lazy"></figure>`).join("")}</div>
          ${galeriUp.length ? "" : `<p class="note chat-note">Foto contoh — diganti foto kalian.</p>`}
          ${d.rekening ? bubble("kiri", envelopeHTML("ux-envelope chat-envelope")) : ""}
          <div class="chat-row kiri chat-typing-row" aria-hidden="true">
            <div class="chat-bubble chat-typing"><span></span><span></span><span></span></div>
          </div>
          ${bubble("kiri", `<p>Kamu bisa hadir nggak? Balas di bawah ya 👇</p>`)}
          <div class="chat-quick reveal">${rsvpHTML("✓ Hadir", "✕ Berhalangan", "row chat-quick-row")}</div>
          ${bubble("kiri", penutupHTML)}
        </main>
        <footer class="chat-input" aria-hidden="true">
          <span class="chat-input-box">Ketik pesan…</span><span class="chat-send">➤</span>
        </footer>
      </div>`;
    }
    // film
    const frame = (isi, cls = "") => `<section class="film-frame ${cls}">${isi}</section>`;
    return `<div class="ux-film">
      <div class="film-strip" id="film-strip" tabindex="0" aria-label="Strip film undangan, geser menyamping">
        ${frame(`<div class="film-poster" id="cover">
            <img class="ux-bg" src="${esc(heroFoto)}" alt="Foto ${esc(d.priaPanggilan)} dan ${esc(d.wanitaPanggilan)}" fetchpriority="high">
            <p class="kicker">Sebuah Film Tentang</p>
            <h1 class="ux-names">${esc(d.priaPanggilan)} <span>&amp;</span> ${esc(d.wanitaPanggilan)}</h1>
            <p class="cover-tgl">${esc(fmtTgl(d.resepsiTanggal || d.akadTanggal))}</p>
            <p class="kepada">Undangan untuk</p><p class="penerima">${namaTamu}</p>
            ${bukaBtn("▶ Putar Film")}
            <p class="film-hint" aria-hidden="true">Geser strip untuk babak berikutnya →</p>
          </div>`, "film-frame-cover")}
        ${frame(`<div class="film-isi">${salamHTML}${quoteHTML}
            <p class="film-kicker">Dibintangi</p>${mempelaiHTML()}</div>`)}
        ${frame(`<div class="film-isi film-leader">
            <p class="film-kicker">Hitung Mundur</p>
            <div class="film-circles" aria-hidden="true"><span>3</span><span>2</span><span>1</span></div>
            ${countHTML("film-count")}${calHTML()}
            <h2 class="h">Waktu &amp; Tempat</h2>${keduaAcara()}
          </div>`)}
        ${galeriList.map((u, i) => frame(
          `<figure class="film-foto"><img src="${esc(u)}" alt="Foto galeri pasangan" loading="lazy">
           <figcaption>Scene ${String(i + 1).padStart(2, "0")}${galeriUp.length ? "" : " · foto contoh"}</figcaption></figure>`,
          "film-frame-foto")).join("")}
        ${frame(`<div class="film-isi">
            ${envelopeHTML()}
            <p class="film-kicker">Konfirmasi Kehadiran</p>
            <h2 class="h">Kamu Nonton Langsung?</h2>${rsvpHTML()}
          </div>`)}
        ${frame(`<div class="film-isi film-credits">
            <div class="film-roll">${penutupHTML}
              <p class="film-credit-line">Disutradarai oleh takdir<br>
              Diproduksi oleh keluarga besar kedua mempelai<br>${esc(hashtag)}</p>
            </div>
          </div>`, "film-frame-credits")}
      </div>
      <div class="film-controls">
        <button type="button" class="film-nav" id="film-prev" aria-label="Frame sebelumnya">‹</button>
        <span class="film-pos" id="film-pos" aria-live="polite"></span>
        <button type="button" class="film-nav" id="film-next" aria-label="Frame berikutnya">›</button>
      </div>
    </div>`;
  }

  document.getElementById("app").innerHTML = isUX ? uxHTML() : `
  <section class="cover" id="cover">
    ${premium ? `<img class="ed-hero" src="${esc(fotoUp("utama") || foto(FOTO_CONTOH[tpl], 1000))}" alt="Foto ${esc(d.priaPanggilan)} dan ${esc(d.wanitaPanggilan)}" fetchpriority="high">` : ""}
    ${ed ? `<p class="ed-topbar"><span>The Wedding Issue</span><span>${esc(tglBesar)}</span></p>` : ""}
    ${!premium && fotoUp("utama") ? `<img class="cover-foto" src="${esc(fotoUp("utama"))}" alt="Foto ${esc(d.priaPanggilan)} dan ${esc(d.wanitaPanggilan)}" fetchpriority="high">` : ""}
    ${tpl === "album" ? `<div class="album-art" aria-hidden="true">${esc((d.priaPanggilan || "?")[0])}&amp;${esc((d.wanitaPanggilan || "?")[0])}</div>` : ""}
    <p class="kicker">The Wedding of</p>
    <h1 class="names">${esc(d.priaPanggilan)} <span class="amp">&amp;</span> ${esc(d.wanitaPanggilan)}</h1>
    <p class="cover-tgl">${esc(fmtTgl(d.resepsiTanggal || d.akadTanggal))}</p>
    ${leaf}
    <p class="kepada">Kepada Yth.<br>Bapak/Ibu/Saudara/i</p>
    <p class="penerima">${esc(penerima || "Tamu Undangan")}</p>
    <button class="btn big" id="buka" type="button">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>
      Buka Undangan</button>
    <p class="maaf">*Mohon maaf apabila ada kesalahan penulisan nama dan gelar</p>
    ${ed ? `<p class="ed-hashtag">${esc(hashtag)}</p>` : ""}
  </section>

  ${ed ? `<div class="marquee" aria-hidden="true"><div class="marquee-track">${`<span>${esc(d.priaPanggilan)} &amp; ${esc(d.wanitaPanggilan)}</span><span class="mq-dot">✦</span><span>${esc(hashtag)}</span><span class="mq-dot">✦</span>`.repeat(4)}</div></div>` : ""}

  <section class="sec reveal">
    <p class="salam">Assalamu'alaikum Warahmatullahi Wabarakatuh</p>
    <p>Dengan memohon rahmat dan ridha Allah SWT, kami bermaksud menyelenggarakan pernikahan putra-putri kami:</p>
    ${d.kutipan ? `<blockquote>“${esc(d.kutipan)}”${d.sumberKutipan ? `<cite>— ${esc(d.sumberKutipan)}</cite>` : ""}</blockquote>` : ""}
  </section>

  ${ed ? `<section class="ed-fullbleed plx reveal">
    <img src="${esc(fotoUp("g0") || foto("1519741497674-611481863552", 1000))}" alt="Foto pasangan pengantin" loading="lazy">
    <p class="ed-fb-date">${esc(tglBesar)}</p>
    <p class="ed-fb-cap">Save the date</p>
  </section>` : ""}

  <section class="sec reveal mempelai" id="mempelai">
    <div class="person">${fotoUp("pria") ? `<img class="person-foto" src="${esc(fotoUp("pria"))}" alt="Foto ${esc(d.pria)}" loading="lazy">` : `<div class="mono" aria-hidden="true">${esc((d.priaPanggilan || "?")[0])}</div>`}
      <h2 class="script">${esc(d.pria)}</h2>
      ${d.ortuPria ? `<p>Putra dari<br>${esc(d.ortuPria)}</p>` : ""}</div>
    <div class="amp-big" aria-hidden="true">&amp;</div>
    <div class="person">${fotoUp("wanita") ? `<img class="person-foto" src="${esc(fotoUp("wanita"))}" alt="Foto ${esc(d.wanita)}" loading="lazy">` : `<div class="mono" aria-hidden="true">${esc((d.wanitaPanggilan || "?")[0])}</div>`}
      <h2 class="script">${esc(d.wanita)}</h2>
      ${d.ortuWanita ? `<p>Putri dari<br>${esc(d.ortuWanita)}</p>` : ""}</div>
  </section>

  <section class="sec reveal">
    <h2 class="h">Menghitung Hari</h2>${leaf}
    <div class="count" role="timer" aria-label="Hitung mundur acara">
      ${["Hari", "Jam", "Menit", "Detik"].map((u) => `<div><b data-cd="${u}">0</b><span>${u}</span></div>`).join("")}
    </div>
    <div class="row">
      <button class="btn ghost" id="ics" type="button">Simpan ke Kalender</button>
      <a class="btn ghost" id="gcal" target="_blank" rel="noopener" href="#">Google Calendar</a>
    </div>
  </section>

  <section class="sec" id="acara">
    <h2 class="h reveal">Waktu &amp; Tempat</h2>
    ${acara("Akad Nikah", d.akadTanggal, d.akadJam, "", d.akadTempat, d.akadAlamat, d.akadMaps)}
    ${acara("Resepsi", d.resepsiTanggal, d.resepsiJam, d.resepsiSelesai, d.resepsiTempat, d.resepsiAlamat, d.resepsiMaps)}
  </section>

  <section class="sec reveal" id="galeri">
    <h2 class="h">Galeri</h2>${leaf}
    ${(() => {
      const up = [0,1,2,3,4,5,6,7].map((i) => fotoUp("g" + i)).filter(Boolean);
      if (up.length) return `<div class="galeri foto-galeri">${up.map((u) =>
        `<figure class="reveal"><img src="${esc(u)}" alt="Foto galeri ${esc(d.priaPanggilan)} dan ${esc(d.wanitaPanggilan)}" loading="lazy"></figure>`).join("")}</div>`;
      if (premium) return `<div class="galeri ed-galeri">
      ${[["1583939003579-730e3918a45a", "Pasangan berciuman di tengah taburan confetti"],
         ["1465495976277-4387d4b0b4c6", "Tangan pasangan dengan cincin dan buket"],
         ["1511285560929-80b456fea0bc", "Pasangan melepas balon di pesta pernikahan"],
         ["1529634806980-85c3dd6d34ac", "Tangan mempelai dengan cincin kawin"],
         ["1591604466107-ec97de577aff", "Pasangan pengantin di tepi danau"],
         ["1469371670807-013ccf25f16a", "Lorong pernikahan dengan rangkaian bunga"],
         ["1519225421980-715cb0215aed", "Meja resepsi dengan dekorasi bunga"],
         ["1606800052052-a08af7148866", "Sepasang cincin kawin emas"]]
        .map(([id, alt]) => `<figure class="reveal"><img src="${foto(id, 700)}" alt="${alt}" loading="lazy"></figure>`).join("")}
    </div>
    <p class="note">Foto contoh — diganti foto kalian saat membuat undangan.</p>`;
      return `<div class="galeri" aria-hidden="true">${"<div></div>".repeat(6)}</div>
    <p class="note">Upload foto kalian di builder, tampil di sini.</p>`;
    })()}
  </section>

  ${d.rekening ? `<section class="sec reveal">
    <h2 class="h">Amplop Digital</h2>${leaf}
    <p>Doa restu Anda adalah hadiah terindah. Bila berkenan memberi tanda kasih:</p>
    <div class="card"><p class="tempat">${esc(d.bank)}</p>
      <p class="rek" id="rek">${esc(d.rekening)}</p><p>a.n. ${esc(d.atasNama)}</p>
      <button class="btn ghost" id="salin-rek" type="button">Salin Nomor</button></div>
  </section>` : ""}

  <section class="sec reveal">
    <h2 class="h">Konfirmasi Kehadiran</h2>${leaf}
    ${waNum ? `<p>Kabari kami lewat WhatsApp ya:</p>
      <div class="row">${rsvpBtn("Hadir", `Hadir, insya Allah. Saya ${penerima || ""} akan hadir di pernikahan ${d.priaPanggilan} & ${d.wanitaPanggilan}.`)}
      ${rsvpBtn("Berhalangan", `Berhalangan hadir. Mohon maaf, saya ${penerima || ""} belum bisa hadir. Doa terbaik untuk ${d.priaPanggilan} & ${d.wanitaPanggilan}.`)}</div>`
    : `<p>Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.</p>`}
  </section>

  <section class="sec reveal penutup" id="penutup">
    ${premium ? `<img class="ed-penutup-bg" src="${esc(fotoUp("utama") || foto("1532712938310-34cb3982ef74", 1000))}" alt="" aria-hidden="true" loading="lazy">` : ""}
    ${leaf}
    <p>Atas kehadiran dan doa restunya, kami mengucapkan terima kasih.</p>
    <p class="salam">Wassalamu'alaikum Warahmatullahi Wabarakatuh</p>
    <p>Kami yang berbahagia,</p>
    <h2 class="script">${esc(d.priaPanggilan)} &amp; ${esc(d.wanitaPanggilan)}</h2>
    ${d.ortuPria || d.ortuWanita ? `<p class="note">beserta keluarga besar kedua mempelai</p>` : ""}
  </section>`;

  if (tpl === "ulems") {
    const nav = document.createElement("nav");
    nav.className = "bottomnav"; nav.setAttribute("aria-label", "Navigasi undangan");
    nav.innerHTML = [["#cover","Sampul"],["#mempelai","Mempelai"],["#acara","Acara"],["#galeri","Galeri"],["#penutup","Penutup"]]
      .map(([h, t]) => `<a href="${h}">${t}</a>`).join("");
    document.body.appendChild(nav);
  }

  // Musik latar YouTube: API dimuat di awal, play HANYA setelah tamu klik
  // Buka Undangan (autoplay policy). ID divalidasi ulang — data dari URL.
  const musikId = parseYouTubeId(d.musik);
  const musikStart = Number.isInteger(d.musikStart) ? d.musikStart : 0;
  const musikEnd = Number.isInteger(d.musikEnd) && d.musikEnd > musikStart ? d.musikEnd : 0;
  let ytPlayer = null, undanganDibuka = false;
  if (musikId) {
    const wrap = document.createElement("div");
    wrap.innerHTML = `
      <div id="yt-player" aria-hidden="true"></div>
      <button class="musik-btn" id="musik-btn" type="button" hidden
              aria-pressed="false" aria-label="Putar musik latar">
        <span class="musik-disc" aria-hidden="true">
          <svg class="ic-play" viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
          <svg class="ic-pause" viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>
        </span>
        <span class="musik-label">Musik<small>via YouTube</small></span>
      </button>`;
    document.body.appendChild(wrap);
    const btn = document.getElementById("musik-btn");
    const setMain = (main) => {
      btn.classList.toggle("playing", main);
      btn.setAttribute("aria-pressed", main ? "true" : "false");
      btn.setAttribute("aria-label", main ? "Jeda musik latar" : "Putar musik latar");
    };
    window.onYouTubeIframeAPIReady = () => {
      ytPlayer = new YT.Player("yt-player", {
        width: 200, height: 200, host: "https://www.youtube-nocookie.com", videoId: musikId,
        playerVars: { autoplay: 0, controls: 0, loop: 1, playlist: musikId, playsinline: 1, rel: 0, origin: location.origin },
        events: {
          onReady: (e) => {
            e.target.setVolume(60);
            if (musikStart) e.target.seekTo(musikStart, true);
            if (undanganDibuka) e.target.playVideo();
            // Loop section pilihan pasangan: sampai titik akhir -> balik.
            if (musikEnd) setInterval(() => {
              if (ytPlayer?.getPlayerState?.() === 1 &&
                  ytPlayer.getCurrentTime() >= musikEnd)
                ytPlayer.seekTo(musikStart, true);
            }, 400);
          },
          onStateChange: (e) => setMain(e.data === 1),
          // Video diblokir embed/pemilik: undangan tetap jalan, tombol hilang.
          onError: (e) => { console.warn("YT musik error", e.data); btn.hidden = true; ytPlayer = null; },
        },
      });
      btn.hidden = false;
    };
    const api = document.createElement("script");
    api.src = "https://www.youtube.com/iframe_api";
    api.onerror = () => { btn.hidden = true; };
    document.head.appendChild(api);
    btn.addEventListener("click", () => {
      if (!ytPlayer) return;
      ytPlayer.getPlayerState() === 1 ? ytPlayer.pauseVideo() : ytPlayer.playVideo();
    });
  }

  // Cover: kunci scroll sampai dibuka.
  document.getElementById("buka").addEventListener("click", () => {
    undanganDibuka = true;
    if (ytPlayer?.playVideo) {
      if (musikStart && ytPlayer.getCurrentTime() < musikStart) ytPlayer.seekTo(musikStart, true);
      ytPlayer.playVideo();
    }
    document.body.classList.remove("locked");
    document.getElementById("cover").classList.add("opened");
    const halus = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    if (tpl === "story") keBabak(1);
    else if (tpl === "film") keFrame(1);
    else if (tpl === "split") document.getElementById("split-1")?.scrollIntoView({ behavior: halus });
    else if (tpl === "chat") document.querySelector(".chat-area")?.scrollBy({ top: innerHeight * 0.7, behavior: halus });
    else window.scrollTo({ top: innerHeight * 0.92, behavior: halus });
  });

  // Countdown ke resepsi (fallback akad).
  const target = new Date(`${d.resepsiTanggal || d.akadTanggal}T${d.resepsiJam || d.akadJam || "00:00"}:00`);
  const tick = () => {
    let s = Math.max(0, Math.floor((target - Date.now()) / 1000));
    const v = { Hari: Math.floor(s / 86400), Jam: Math.floor(s / 3600) % 24, Menit: Math.floor(s / 60) % 60, Detik: s % 60 };
    document.querySelectorAll("[data-cd]").forEach((el) => (el.textContent = v[el.dataset.cd]));
  };
  tick(); setInterval(tick, 1000);

  // Kalender: .ics download + Google Calendar link.
  const dt = (date) => date.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const end = new Date(target.getTime() + 2 * 3600 * 1000);
  const judul = `Pernikahan ${d.priaPanggilan} & ${d.wanitaPanggilan}`;
  document.getElementById("gcal").href = "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" +
    encodeURIComponent(judul) + "&dates=" + dt(target) + "/" + dt(end) +
    "&location=" + encodeURIComponent(d.resepsiTempat + ", " + d.resepsiAlamat);
  document.getElementById("ics").addEventListener("click", () => {
    const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "BEGIN:VEVENT", "UID:" + Date.now() + "@undangan",
      "DTSTART:" + dt(target), "DTEND:" + dt(end), "SUMMARY:" + judul,
      "LOCATION:" + d.resepsiTempat + ", " + d.resepsiAlamat, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    a.download = "undangan.ics"; a.click(); URL.revokeObjectURL(a.href);
  });

  const salin = document.getElementById("salin-rek");
  if (salin) salin.addEventListener("click", async () => {
    await navigator.clipboard.writeText(d.rekening);
    salin.textContent = "Tersalin ✓"; setTimeout(() => (salin.textContent = "Salin Nomor"), 2000);
  });

  // Parallax halus foto full-bleed (editorial), mati saat reduced-motion.
  if (ed && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const imgs = document.querySelectorAll(".plx img");
    let ticking = false;
    const geser = () => {
      imgs.forEach((img) => {
        const r = img.parentElement.getBoundingClientRect();
        const off = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
        img.style.transform = `translateY(${(-off * 36).toFixed(1)}px) scale(1.18)`;
      });
      ticking = false;
    };
    addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(geser); } }, { passive: true });
    geser();
  }


  // Interaksi pola UX beda struktur.
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function snapNav(track, itemSel, onPos) {
    if (!track) return () => {};
    const items = [...track.querySelectorAll(itemSel)];
    const ke = (i) => {
      const t = items[Math.max(0, Math.min(items.length - 1, i))];
      if (t) track.scrollTo({ left: t.offsetLeft - track.offsetLeft,
        behavior: reducedMotion ? "auto" : "smooth" });
    };
    let raf = false;
    track.addEventListener("scroll", () => {
      if (raf) return; raf = true;
      requestAnimationFrame(() => {
        raf = false;
        const tengah = track.scrollLeft + track.clientWidth / 2;
        let dekat = 0, jarak = Infinity;
        items.forEach((el, i) => {
          const d = Math.abs(el.offsetLeft - track.offsetLeft + el.clientWidth / 2 - tengah);
          if (d < jarak) { jarak = d; dekat = i; }
        });
        onPos(dekat, items.length);
      });
    }, { passive: true });
    track.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      const kini = items.findIndex((el) => el.classList.contains("aktif"));
      ke((kini < 0 ? 0 : kini) + (e.key === "ArrowRight" ? 1 : -1));
    });
    onPos(0, items.length);
    return ke;
  }
  let keBabak = () => {}, keFrame = () => {};
  if (tpl === "story") {
    const segs = [...document.querySelectorAll(".story-seg")];
    let pos = 0;
    keBabak = snapNav(document.getElementById("story-track"), ".story-panel", (i) => {
      pos = i;
      document.querySelectorAll(".story-panel").forEach((el, j) =>
        el.classList.toggle("aktif", i === j));
      segs.forEach((el, j) => el.classList.toggle("on", j <= i));
    });
    segs.forEach((el) => el.addEventListener("click", () => {
      if (!document.body.classList.contains("locked")) keBabak(+el.dataset.ke);
    }));
    document.getElementById("story-next").addEventListener("click", () => {
      if (!document.body.classList.contains("locked")) keBabak(pos + 1);
    });
    document.getElementById("story-prev").addEventListener("click", () => keBabak(pos - 1));
  }
  if (tpl === "film") {
    const posEl = document.getElementById("film-pos");
    let pos = 0;
    keFrame = snapNav(document.getElementById("film-strip"), ".film-frame", (i, n) => {
      pos = i;
      document.querySelectorAll(".film-frame").forEach((el, j) =>
        el.classList.toggle("aktif", i === j));
      if (posEl) posEl.textContent = `Frame ${i + 1} / ${n}`;
    });
    document.getElementById("film-next").addEventListener("click", () => {
      if (!document.body.classList.contains("locked")) keFrame(pos + 1);
    });
    document.getElementById("film-prev").addEventListener("click", () => keFrame(pos - 1));
  }
  if (tpl === "split") {
    const ioSplit = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      const i = e.target.dataset.split;
      document.querySelectorAll("[data-split-img]").forEach((img) =>
        img.classList.toggle("on", img.dataset.splitImg === i));
      document.querySelectorAll("[data-split-nav]").forEach((a) =>
        a.classList.toggle("on", a.dataset.splitNav === i));
    }), { rootMargin: "-45% 0px -45% 0px" });
    document.querySelectorAll("[data-split]").forEach((el) => ioSplit.observe(el));
  }

  // Scroll reveal.
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { threshold: 0.15 });
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
}

// Dua sumber data: short link /i/<slug>?to=Nama (dari D1 lewat API) atau
// link lama format hash /undangan#d=...&to=Nama (tetap jalan).
const slug = location.pathname.match(/^\/i\/([a-z0-9-]+)$/)?.[1];
const slugAktif = slug;
if (slug) {
  const penerima = new URLSearchParams(location.search).get("to") || "";
  fetch(`/api/undangan/${slug}`)
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(({ data }) => mulai({ ...DEMO, ...data }, penerima))
    .catch(() => {
      document.body.className = "t-klasik";
      document.getElementById("app").innerHTML =
        `<section class="sec" style="padding-top:20vh;text-align:center">
           <h2>Undangan tidak ditemukan</h2>
           <p>Link-nya mungkin salah ketik atau sudah tidak aktif.</p>
           <p><a href="/">Ke Lorikeet Vow</a></p></section>`;
    });
} else {
  // Preview builder cuma ganti hash iframe: tanpa ini tampilan tidak update.
  addEventListener("hashchange", () => location.reload());
  const params = new URLSearchParams(location.hash.slice(1));
  let d = { ...DEMO };
  try { if (params.get("d")) d = { ...DEMO, ...decodeData(params.get("d")) }; } catch (e) { /* link rusak: tampilkan demo */ }
  mulai(d, params.get("to") || "");
}
