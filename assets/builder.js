(function () {
  const form = document.getElementById("form");
  const preview = document.getElementById("preview");
  // Cloudflare clean-URL: /builder.html redirect ke /builder, jadi base
  // harus dari direktori URL sekarang, bukan potong ".html" (preview 404).
  const base = new URL(".", location.href).href;

  document.getElementById("tpl-pick").innerHTML = TEMPLATES.map(([id, nama, , grup], i) =>
    `<label><input type="radio" name="template" value="${id}"${i === 0 ? " checked" : ""}><span class="sw sw-${id}"></span>${nama}${grup === "premium" ? " ✦ Premium" : ""}</label>`).join("");

  document.getElementById("musik-pick").innerHTML =
    `<label><input type="radio" name="musikPilihan" value=""><span class="sw sw-tanpa" aria-hidden="true">✕</span>Tanpa musik</label>` +
    MUSIK_PRESETS.map(([id, nama]) =>
      `<label><input type="radio" name="musikPilihan" value="${id}"${id === DEMO.musik ? " checked" : ""}><span class="sw sw-musik" aria-hidden="true">♪</span>${esc(nama)}</label>`).join("") +
    `<label><input type="radio" name="musikPilihan" value="custom"><span class="sw sw-musik" aria-hidden="true">↗</span>Link YouTube sendiri…</label>`;

  // Prefill contoh biar langsung kelihatan bentuknya; user tinggal ganti.
  for (const [k, v] of Object.entries(DEMO)) {
    const el = form.elements[k];
    if (el && el.type !== "radio") el.value = v;
  }
  form.elements.penerima.value = "Budi Santoso\nKeluarga Besar H. Ahmad\nRina & Partner";

  // --- Foto pasangan: kompres di browser (maks 1600px, target <=300KB),
  // preview pakai object URL lokal, kirim base64 saat buat link. ---
  const FOTO_SLOT = [["utama", "Foto utama / cover"], ["pria", "Foto mempelai pria"],
    ["wanita", "Foto mempelai wanita"]];
  const fotos = {}; // key -> {blob, url, kb}
  const fotoError = document.getElementById("foto-error");
  const fotoNote = document.getElementById("foto-note");
  const setFotoError = (msg) => { fotoError.textContent = msg; fotoError.hidden = !msg; };
  const totalFotoKb = () => Object.values(fotos).reduce((a, f) => a + f.kb, 0);
  const updateFotoNote = () => {
    const n = Object.keys(fotos).length;
    fotoNote.textContent = n ? `${n} foto terpilih, total ${Math.round(totalFotoKb())}KB setelah kompres (maks total 2,5MB).` : "";
  };
  async function kompres(file) {
    if (!file.type.startsWith("image/")) throw new Error(`"${file.name}" bukan file gambar.`);
    if (file.size > 25 * 1024 * 1024) throw new Error(`"${file.name}" kegedean (maks 25MB sebelum kompres).`);
    const bmp = await createImageBitmap(file).catch(() => { throw new Error(`"${file.name}" tidak bisa dibaca sebagai gambar.`); });
    const skala = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * skala); canvas.height = Math.round(bmp.height * skala);
    canvas.getContext("2d").drawImage(bmp, 0, 0, canvas.width, canvas.height);
    for (const q of [0.82, 0.7, 0.58, 0.45]) {
      const blob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", q));
      if (blob && (blob.size <= 300 * 1024 || q === 0.45)) return blob;
    }
    throw new Error("Gagal mengompres foto.");
  }
  async function tambahFoto(key, file) {
    const blob = await kompres(file);
    if (fotos[key]) URL.revokeObjectURL(fotos[key].url);
    fotos[key] = { blob, url: URL.createObjectURL(blob), kb: blob.size / 1024 };
  }
  function renderFoto() {
    document.getElementById("foto-grid").innerHTML = FOTO_SLOT.map(([key, label]) => `
      <div class="foto-slot"><b>${label}</b>
        ${fotos[key] ? `<img src="${fotos[key].url}" alt="Pratinjau ${label.toLowerCase()}">
          <small>${Math.round(fotos[key].kb)}KB setelah kompres</small>
          <button class="btn ghost small" type="button" data-hapus-foto="${key}">Hapus</button>`
        : `<div class="kosong">Belum ada foto</div>`}
        <label class="btn ghost small">${fotos[key] ? "Ganti foto" : "Upload foto"}
          <input type="file" accept="image/*" data-foto="${key}" hidden></label>
      </div>`).join("");
    const galeri = [0,1,2,3,4,5,6,7].map((i) => "g" + i).filter((k) => fotos[k]);
    document.getElementById("galeri-thumbs").innerHTML = galeri.map((k) => `
      <figure><img src="${fotos[k].url}" alt="Foto galeri">
        <button class="foto-hapus" type="button" data-hapus-foto="${k}" aria-label="Hapus foto galeri">×</button>
        <figcaption>${Math.round(fotos[k].kb)}KB</figcaption></figure>`).join("");
    updateFotoNote();
  }
  document.getElementById("foto-grid").addEventListener("change", async (e) => {
    const key = e.target.dataset?.foto; if (!key || !e.target.files[0]) return;
    try { setFotoError(""); await tambahFoto(key, e.target.files[0]); }
    catch (ex) { setFotoError(ex.message); }
    renderFoto(); refresh();
  });
  document.getElementById("foto-galeri").addEventListener("change", async (e) => {
    setFotoError("");
    for (const file of e.target.files) {
      const kosong = [0,1,2,3,4,5,6,7].map((i) => "g" + i).find((k) => !fotos[k]);
      if (!kosong) { setFotoError("Galeri maks 8 foto."); break; }
      try { await tambahFoto(kosong, file); }
      catch (ex) { setFotoError(ex.message); break; }
    }
    e.target.value = ""; renderFoto(); refresh();
  });
  form.addEventListener("click", (e) => {
    const key = e.target.dataset?.hapusFoto; if (!key) return;
    URL.revokeObjectURL(fotos[key].url); delete fotos[key];
    renderFoto(); refresh();
  });
  renderFoto();

  const musikPilihan = () => form.querySelector("[name=musikPilihan]:checked")?.value || "";
  const musikId = () => musikPilihan() === "custom"
    ? parseYouTubeId(form.elements.musikUrl.value) : musikPilihan();

  // Validasi link custom: pesan nempel di field-nya, bukan cuma di submit.
  const musikError = document.getElementById("musik-error");
  const cekMusik = () => {
    const custom = musikPilihan() === "custom";
    document.getElementById("musik-custom-wrap").hidden = !custom;
    const salah = custom && !parseYouTubeId(form.elements.musikUrl.value);
    musikError.textContent = salah
      ? "Link itu bukan link YouTube yang valid. Contoh: https://www.youtube.com/watch?v=2Vv-BfVoq4g atau https://youtu.be/2Vv-BfVoq4g" : "";
    musikError.hidden = !salah;
    form.elements.musikUrl.setAttribute("aria-invalid", salah ? "true" : "false");
    return !salah;
  };

  const sectionError = document.getElementById("musik-section-error");
  const cekSection = () => {
    const a = form.elements.musikStart.value.trim(), b = form.elements.musikEnd.value.trim();
    const start = parseWaktu(a), end = parseWaktu(b);
    let msg = "";
    if ((a && start === null) || (b && end === null)) msg = "Format waktu harus menit:detik, mis. 0:45.";
    else if (end !== null && end <= (start ?? 0)) msg = "Waktu 'Sampai' harus setelah 'Putar dari'.";
    sectionError.textContent = msg; sectionError.hidden = !msg;
    return !msg;
  };

  const read = () => {
    const d = {};
    for (const el of form.elements) {
      if (!el.name || ["penerima", "musikPilihan", "musikUrl"].includes(el.name)) continue;
      if (el.type === "radio" && !el.checked) continue;
      d[el.name] = el.value.trim();
    }
    d.musik = musikId() || "";
    d.musikStart = parseWaktu(form.elements.musikStart.value) ?? "";
    d.musikEnd = parseWaktu(form.elements.musikEnd.value) ?? "";
    return d;
  };

  // Dengarkan preset/link terpilih lewat YouTube IFrame API (lazy, sekali klik).
  const btnDengar = document.getElementById("musik-preview");
  let ytPlayer = null, ytSiap = null;
  const setDengar = (main) => {
    btnDengar.textContent = main ? "⏸ Berhenti" : "▶ Dengarkan";
    btnDengar.setAttribute("aria-pressed", main ? "true" : "false");
  };
  let sectionTimer = null;
  const putarSection = () => {
    const start = parseWaktu(form.elements.musikStart.value) ?? 0;
    const end = parseWaktu(form.elements.musikEnd.value);
    clearInterval(sectionTimer);
    ytPlayer.seekTo(start, true); ytPlayer.playVideo();
    if (end) sectionTimer = setInterval(() => {
      if (ytPlayer?.getPlayerState?.() === 1 && ytPlayer.getCurrentTime() >= end)
        ytPlayer.seekTo(start, true);
    }, 400);
  };
  btnDengar.addEventListener("click", () => {
    if (!cekSection()) return;
    const id = musikId();
    if (!id) { cekMusik(); document.getElementById("musik-note").textContent = "Pilih lagu dulu ya."; return; }
    if (ytPlayer?.getPlayerState?.() === 1) { clearInterval(sectionTimer); ytPlayer.pauseVideo(); return; }
    btnDengar.textContent = "Memuat…";
    ytSiap ??= new Promise((resolve, reject) => {
      window.onYouTubeIframeAPIReady = resolve;
      const s = document.createElement("script");
      s.src = "https://www.youtube.com/iframe_api"; s.onerror = reject;
      document.head.appendChild(s);
    });
    ytSiap.then(() => {
      if (!ytPlayer) {
        ytPlayer = new YT.Player("musik-player", {
          width: 200, height: 200, host: "https://www.youtube-nocookie.com", videoId: id,
          playerVars: { autoplay: 0, controls: 0, loop: 1, playlist: id, playsinline: 1, rel: 0, origin: location.origin },
          events: {
            onReady: (e) => { e.target.setVolume(60); putarSection(); },
            onStateChange: (e) => setDengar(e.data === 1),
            onError: () => { setDengar(false); document.getElementById("musik-note").textContent = "Video ini tidak bisa diputar di luar YouTube — coba lagu lain."; },
          },
        });
      } else if (ytPlayer.getVideoData?.().video_id === id) putarSection();
      else { ytPlayer.loadVideoById({ videoId: id, startSeconds: parseWaktu(form.elements.musikStart.value) ?? 0 }); }
    }).catch(() => { setDengar(false); document.getElementById("musik-note").textContent = "Gagal memuat YouTube — cek koneksi internet."; });
  });

  let timer;
  const refresh = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const first = form.elements.penerima.value.split("\n").map((s) => s.trim()).filter(Boolean)[0] || "";
      const d = read();
      const fp = Object.fromEntries(Object.entries(fotos).map(([k, f]) => [k, f.url]));
      if (Object.keys(fp).length) d.fotoPreview = fp;
      preview.src = inviteUrl(base, d, first);
    }, 400);
  };
  form.addEventListener("input", () => { cekMusik(); cekSection(); refresh(); });
  form.addEventListener("change", (e) => {
    if (e.target.name === "musikPilihan") { ytPlayer?.pauseVideo?.(); setDengar(false); }
  });
  cekMusik();
  refresh();

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const err = document.getElementById("error");
    if (!cekMusik()) { form.elements.musikUrl.focus(); return; }
    if (!cekSection()) { form.elements.musikStart.focus(); return; }
    if (totalFotoKb() > 2500) { setFotoError("Total foto lebih dari 2,5MB — kurangi/hapus sebagian."); return; }
    const missing = [...form.querySelectorAll("[required]")].filter((el) => !el.value.trim());
    if (missing.length) {
      err.textContent = "Masih ada kolom wajib yang kosong — cek yang ditandai ya.";
      err.hidden = false;
      missing.forEach((el) => el.setAttribute("aria-invalid", "true"));
      missing[0].focus();
      return;
    }
    err.hidden = true;
    const data = read();
    const guests = form.elements.penerima.value.split("\n").map((s) => s.trim()).filter(Boolean);
    // Link pendek dari server (slug tersimpan di D1); API gagal -> error
    // jelas + fallback link panjang format hash, jangan diam-diam gagal.
    let links;
    try {
      const fotoPayload = await Promise.all(Object.entries(fotos).map(async ([key, f]) => ({
        key, data: await new Promise((res) => {
          const r = new FileReader();
          r.onload = () => res(String(r.result).split(",")[1]); r.readAsDataURL(f.blob);
        }) })));
      const r = await fetch("/api/undangan", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ data, fotos: fotoPayload }),
      });
      const hasil = await r.json().catch(() => ({}));
      if (!r.ok || !hasil.slug) throw new Error(hasil.error || `Server error ${r.status}`);
      links = guests.map((nama) => ({
        nama, url: `${base}i/${hasil.slug}?to=${encodeURIComponent(nama)}`,
      }));
    } catch (ex) {
      err.textContent = `Link pendek gagal dibuat (${ex.message}). Di bawah ini link panjang cadangan — tetap bisa dipakai.`;
      err.hidden = false;
      links = guests.map((nama) => ({ nama, url: inviteUrl(base, data, nama) }));
    }

    document.getElementById("links").innerHTML = links.map(({ nama, url }) => `
      <li><div><b>${esc(nama)}</b><small>${esc(url)}</small></div>
        <button class="btn small ghost" type="button" data-copy="${esc(url)}">Salin</button>
        <a class="btn small" target="_blank" rel="noopener"
           href="https://wa.me/?text=${encodeURIComponent(
             `Assalamu'alaikum, ${nama}. Dengan hormat kami mengundang Bapak/Ibu/Saudara/i ke pernikahan ${data.priaPanggilan} & ${data.wanitaPanggilan}. Detail undangan: ${url}`)}">WhatsApp</a>
      </li>`).join("");
    document.getElementById("hasil").hidden = false;
    document.getElementById("hasil").scrollIntoView({ behavior: "smooth" });

    document.querySelectorAll("[data-copy]").forEach((b) => b.addEventListener("click", async () => {
      await navigator.clipboard.writeText(b.dataset.copy);
      b.textContent = "Tersalin ✓"; setTimeout(() => (b.textContent = "Salin"), 2000);
    }));
    document.getElementById("salin-semua").onclick = async (ev) => {
      await navigator.clipboard.writeText(links.map((l) => `${l.nama}: ${l.url}`).join("\n"));
      ev.target.textContent = "Semua Tersalin ✓";
      setTimeout(() => (ev.target.textContent = "Salin Semua Link"), 2000);
    };
  });
})();
