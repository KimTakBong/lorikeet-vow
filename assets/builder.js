(function () {
  const form = document.getElementById("form");
  const preview = document.getElementById("preview");
  const base = location.href.replace(/builder\.html.*$/, "");

  document.getElementById("tpl-pick").innerHTML = TEMPLATES.map(([id, nama], i) =>
    `<label><input type="radio" name="template" value="${id}"${i === 0 ? " checked" : ""}><span class="sw sw-${id}"></span>${nama}</label>`).join("");

  // Prefill contoh biar langsung kelihatan bentuknya; user tinggal ganti.
  for (const [k, v] of Object.entries(DEMO)) {
    const el = form.elements[k];
    if (el && el.type !== "radio") el.value = v;
  }
  form.elements.penerima.value = "Budi Santoso\nKeluarga Besar H. Ahmad\nRina & Partner";

  const read = () => {
    const d = {};
    for (const el of form.elements) {
      if (!el.name || el.name === "penerima") continue;
      if (el.type === "radio" && !el.checked) continue;
      d[el.name] = el.value.trim();
    }
    return d;
  };

  let timer;
  const refresh = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const first = form.elements.penerima.value.split("\n").map((s) => s.trim()).filter(Boolean)[0] || "";
      preview.src = inviteUrl(base, read(), first);
    }, 400);
  };
  form.addEventListener("input", refresh);
  refresh();

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const err = document.getElementById("error");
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
    const links = guests.map((nama) => ({ nama, url: inviteUrl(base, data, nama) }));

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
