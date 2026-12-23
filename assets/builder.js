(function () {
  const form = document.getElementById("form");
  const preview = document.getElementById("preview");
  // Cloudflare clean-URL: /builder.html redirect ke /builder, jadi base
  // harus dari direktori URL sekarang, bukan potong ".html" (preview 404).
  const base = new URL(".", location.href).href;

  document.getElementById("tpl-pick").innerHTML = TEMPLATES.map(([id, nama], i) =>
    `<label><input type="radio" name="template" value="${id}"${i === 0 ? " checked" : ""}><span class="sw sw-${id}"></span>${nama}</label>`).join("");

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

  const read = () => {
    const d = {};
    for (const el of form.elements) {
      if (!el.name || ["penerima", "musikPilihan", "musikUrl"].includes(el.name)) continue;
      if (el.type === "radio" && !el.checked) continue;
      d[el.name] = el.value.trim();
    }
    d.musik = musikId() || "";
    return d;
  };

  // Dengarkan preset/link terpilih lewat YouTube IFrame API (lazy, sekali klik).
  const btnDengar = document.getElementById("musik-preview");
  let ytPlayer = null, ytSiap = null;
  const setDengar = (main) => {
    btnDengar.textContent = main ? "⏸ Berhenti" : "▶ Dengarkan";
    btnDengar.setAttribute("aria-pressed", main ? "true" : "false");
  };
  btnDengar.addEventListener("click", () => {
    const id = musikId();
    if (!id) { cekMusik(); document.getElementById("musik-note").textContent = "Pilih lagu dulu ya."; return; }
    if (ytPlayer?.getPlayerState?.() === 1) { ytPlayer.pauseVideo(); return; }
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
            onReady: (e) => { e.target.setVolume(60); e.target.playVideo(); },
            onStateChange: (e) => setDengar(e.data === 1),
            onError: () => { setDengar(false); document.getElementById("musik-note").textContent = "Video ini tidak bisa diputar di luar YouTube — coba lagu lain."; },
          },
        });
      } else { ytPlayer.loadVideoById(id); ytPlayer.playVideo(); }
    }).catch(() => { setDengar(false); document.getElementById("musik-note").textContent = "Gagal memuat YouTube — cek koneksi internet."; });
  });

  let timer;
  const refresh = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const first = form.elements.penerima.value.split("\n").map((s) => s.trim()).filter(Boolean)[0] || "";
      preview.src = inviteUrl(base, read(), first);
    }, 400);
  };
  form.addEventListener("input", () => { cekMusik(); refresh(); });
  form.addEventListener("change", (e) => {
    if (e.target.name === "musikPilihan") { ytPlayer?.pauseVideo?.(); setDengar(false); }
  });
  cekMusik();
  refresh();

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const err = document.getElementById("error");
    if (!cekMusik()) { form.elements.musikUrl.focus(); return; }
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
      const r = await fetch("/api/undangan", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ data }),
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
