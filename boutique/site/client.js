// Site client : portant animé, tenues avec un point par pièce, catalogue, fiche article,
// commande WhatsApp. Se met à jour tout seul quand le gérant modifie la boutique dans l'éditeur.
(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  let data = Store.load();
  let lang = localStorage.getItem("boutique:lang") || "fr";
  let view = (data.outfits || []).length ? "runway" : "rail";
  let railCat = "all";
  let allCat = "all";

  const T = () => window.I18N[lang];
  const sold = () => data.items.filter(Store.available);

  // ---------- langue ----------
  function applyLang() {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    $$("#client [data-t]").forEach((el) => { el.textContent = T()[el.dataset.t]; });
    $$(".langs button").forEach((b) => b.classList.toggle("on", b.dataset.lang === lang));
    const tag = data.shop.tagline;
    $("#shopName").textContent = data.shop.name;
    $("#tagline").textContent = (tag && (tag[lang] || tag.fr)) || data.shop.city || "";
    document.title = data.shop.name;
    Store.ask = T().askPrice;
    $("#mockBar").hidden = !data.shop.mockup;
    $("#mockBar").textContent = data.shop.mockup ? T().mockBar(data.shop.name) : "";
    // Bandeau (photo de la façade), couleurs de la marque, Instagram et livraison
    const sh = data.shop;
    $("#cover").hidden = !sh.cover;
    if (sh.cover) $("#coverImg").src = sh.cover; // la façade montre déjà l'enseigne : pas de nom par-dessus
    document.body.classList.toggle("has-cover", !!sh.cover);
    const th = sh.theme || {};
    ["bg", "paper", "ink", "accent"].forEach((k) => th[k] ? document.documentElement.style.setProperty("--" + k, th[k]) : document.documentElement.style.removeProperty("--" + k));
    document.documentElement.style.setProperty("--brand-font", th.font || "var(--serif)");
    if (th.fontCss && !document.getElementById("brandFont")) {
      const l = document.createElement("link"); l.id = "brandFont"; l.rel = "stylesheet"; l.href = th.fontCss; document.head.appendChild(l);
    }
    const ig = String(sh.instagram || "").replace(/^@/, "");
    $("#shopInfo").innerHTML = [
      ig ? `<a href="https://www.instagram.com/${encodeURIComponent(ig)}/" target="_blank" rel="noopener">@${esc(ig)}</a>` : "",
      sh.delivery ? esc(T().delivery) : "",
      sh.address ? esc(sh.address) : "",
    ].filter(Boolean).join(" · ");
  }
  $$(".langs button").forEach((b) => b.addEventListener("click", () => {
    lang = b.dataset.lang;
    localStorage.setItem("boutique:lang", lang);
    renderAll();
  }));

  // ---------- onglets ----------
  function show(v) {
    view = v;
    $$("#client .tabs button").forEach((b) => b.classList.toggle("on", b.dataset.view === v));
    $$(".view").forEach((s) => s.classList.toggle("on", s.id === "v-" + v));
    if (v === "rail") requestAnimationFrame(updateRail);
    if (v === "runway") { layoutRunway(); kickRunway(); }
  }
  $$("#client .tabs button").forEach((b) => b.addEventListener("click", () => show(b.dataset.view)));

  function chips(el, current, onPick) {
    const cats = ["all", ...new Set(sold().map((i) => i.cat))];
    el.innerHTML = cats.map((c) => `<button class="chip ${c === current ? "on" : ""}" data-c="${c}">${esc(T().cats[c] || c)}</button>`).join("");
    $$(".chip", el).forEach((b) => b.addEventListener("click", () => onPick(b.dataset.c)));
  }

  // ---------- le portant ----------
  let railItems = [];
  function renderRail() {
    chips($("#railCats"), railCat, (c) => { railCat = c; renderRail(); $("#rail").scrollTo({ left: 0 }); });
    railItems = sold().filter((i) => railCat === "all" || i.cat === railCat);
    $("#rail").innerHTML = railItems.map((it, n) => `
      <div class="hang" data-id="${it.id}" data-n="${n}">
        <div class="pivot">
          ${it.photo && !it.cutout ? `<svg class="clip" viewBox="0 0 60 44" aria-hidden="true"><path d="M30 2 q8 0 8 8 q0 6-8 8 v8" fill="none" stroke="#6d6458" stroke-width="2.4" stroke-linecap="round"/><rect x="18" y="26" width="24" height="16" rx="2" fill="#3b3833"/></svg>` : ""}
          ${it.photo && !it.cutout || it.noHook ? "" : `<svg class="hook" viewBox="0 0 60 40" aria-hidden="true"><path d="M30 2 q8 0 8 8 q0 6-8 8 v6 M4 38 L30 24 L56 38" fill="none" stroke="#6d6458" stroke-width="2.4" stroke-linecap="round"/></svg>`}
          <div class="turn ${it.photo && !it.cutout ? "photo" : ""} ${it.cutout ? "cut" : ""}">
            ${it.isNew ? `<span class="badge">${esc(T().new)}</span>` : ""}
            <div class="garment">${Store.visual(it)}</div>
          </div>
        </div>
      </div>`).join("") || `<p class="empty">${esc(T().empty)}</p>`;
    $$("#rail .hang").forEach((h) => h.addEventListener("click", () => {
      const rect = h.getBoundingClientRect();
      const stage = $("#rail").getBoundingClientRect();
      const centred = Math.abs(rect.left + rect.width / 2 - (stage.left + stage.width / 2)) < rect.width / 3;
      if (centred) {
        // l'article fait un tour sur son cintre, puis sa fiche s'ouvre
        const t = $(".garment", h); t.classList.remove("twirl"); void t.offsetWidth; t.classList.add("twirl");
        setTimeout(() => openItem(h.dataset.id), 420);
      } else h.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }));
    requestAnimationFrame(updateRail);
  }

  // Chaque cintre a son propre ressort : le glissé lui donne une impulsion, plus forte au centre.
  let current = -1, lastX = null;
  const springs = new Map();
  function updateRail() {
    const rail = $("#rail");
    const hangs = $$(".hang", rail);
    if (!hangs.length || view !== "rail") return;
    const r = rail.getBoundingClientRect();
    const mid = r.left + r.width / 2;
    let best = 0, bestD = Infinity;
    hangs.forEach((h, n) => {
      const hr = h.getBoundingClientRect();
      const d = (hr.left + hr.width / 2 - mid) / hr.width; // en largeurs d'article
      const a = Math.min(Math.abs(d), 3);
      const turn = $(".turn", h);
      // L'article au centre s'avance et se met de face ; les autres tournent et reculent.
      turn.style.transform = `translateZ(${-a * 150}px) rotateY(${Math.max(-70, Math.min(70, -d * 42))}deg) scale(${1.08 - Math.min(a, 1) * 0.16})`;
      h.style.opacity = String(1 - Math.min(a, 2.4) * 0.28);
      h.style.zIndex = String(100 - Math.round(a * 10));
      if (Math.abs(d) < bestD) { bestD = Math.abs(d); best = n; }
    });
    const x = hangs[0].getBoundingClientRect().left;
    const dx = lastX === null ? 0 : x - lastX;
    lastX = x;
    let moving = false;
    hangs.forEach((h, n) => {
      const sp = springs.get(h) || { a: 0, v: 0 };
      const hr = h.getBoundingClientRect();
      const d = Math.abs((hr.left + hr.width / 2 - mid) / hr.width);
      sp.v += dx * (0.07 / (1 + d * 0.6)) - sp.a * (0.09 + (n % 3) * 0.012); // raideur un peu différente par cintre
      sp.v *= 0.9; sp.a = Math.max(-18, Math.min(18, sp.a + sp.v));
      springs.set(h, sp);
      $(".pivot", h).style.transform = `rotateZ(${sp.a.toFixed(2)}deg)`;
      if (Math.abs(sp.a) > 0.05 || Math.abs(sp.v) > 0.05) moving = true;
    });
    if (best !== current) {
      current = best;
      const it = railItems[best];
      hangs.forEach((h, n) => h.classList.toggle("centre", n === best));
      $("#railName").textContent = it.name;
      $("#railPrice").textContent = Store.price(data, it.price);
      $("#railCount").textContent = `${String(best + 1).padStart(2, "0")} / ${String(railItems.length).padStart(2, "0")}`;
    }
    if (moving || dx) requestAnimationFrame(updateRail);
  }
  $("#rail").addEventListener("scroll", () => requestAnimationFrame(updateRail), { passive: true });
  window.addEventListener("resize", () => requestAnimationFrame(updateRail));
  $("#railView").addEventListener("click", () => railItems[current] && openItem(railItems[current].id));

  // ---------- le défilé : anneau 3D de tenues, piloté par le défilement ----------
  let rwLooks = [], rwPos = 0, rwTarget = 0, rwFront = -1, rwRaf = 0;
  function renderRunway() {
    rwLooks = data.outfits.map((o) => ({ o, st: Store.outfitState(data, o) })).filter((x) => x.st.visible);
    $("#rwStage").innerHTML = rwLooks.map(({ o, st }, i) => `
      <button class="rw-card" data-i="${i}" aria-label="${esc(o.title)}">
        ${o.photo ? `<img src="${o.photo}" alt="" draggable="false">` : lookHTML(o, st)}
      </button>`).join("") + `<div class="rw-floor"></div>`;
    $$("#rwStage .rw-card").forEach((c) => c.addEventListener("click", () => {
      const i = Number(c.dataset.i);
      if (i === rwFront) openLook(rwLooks[i].o.id);
      else scrollRunwayTo(i);
    }));
    rwFront = -1;
    layoutRunway();
  }
  function layoutRunway() {
    const n = Math.max(rwLooks.length, 1);
    const tabs = $("#client .tabs"), bar = $("#mockBar");
    const top = tabs.getBoundingClientRect().height + (bar.hidden ? 0 : bar.getBoundingClientRect().height);
    $("#rwSticky").style.top = top + "px";
    $("#rwSticky").style.height = `calc(100svh - ${top}px)`;
    $("#runway").style.height = `calc(100svh - ${top}px + ${(n - 1) * 42}svh)`;
  }
  function runwayProgress() {
    const r = $("#runway").getBoundingClientRect();
    const sticky = $("#rwSticky").getBoundingClientRect();
    const span = r.height - sticky.height;
    return span > 0 ? Math.min(1, Math.max(0, (parseFloat($("#rwSticky").style.top) - r.top) / span)) : 0;
  }
  function scrollRunwayTo(i) {
    const r = $("#runway").getBoundingClientRect();
    const span = r.height - $("#rwSticky").getBoundingClientRect().height;
    const n = Math.max(rwLooks.length - 1, 1);
    window.scrollTo({ top: window.scrollY + r.top - parseFloat($("#rwSticky").style.top) + (i / n) * span, behavior: "smooth" });
  }
  function kickRunway() { if (!rwRaf) rwRaf = requestAnimationFrame(tickRunway); }
  function tickRunway() {
    rwRaf = 0;
    if (view !== "runway" || !rwLooks.length) return;
    const n = rwLooks.length;
    rwTarget = runwayProgress() * (n - 1);
    rwPos += (rwTarget - rwPos) * 0.14;                       // inertie
    const W = $("#rwStage").clientWidth;
    const R = Math.min(W * 0.62, 460);                        // rayon de l'anneau
    const step = (2 * Math.PI) / Math.max(n, 5);
    const t = performance.now() / 1000;
    $$("#rwStage .rw-card").forEach((c, i) => {
      const th = (i - rwPos) * step;
      const x = Math.sin(th) * R, z = (Math.cos(th) - 1) * R;
      const front = Math.max(0, Math.cos(th));
      const bob = Math.sin(t * 1.6 + i) * 4 * front;           // la tenue de face « respire »
      // Toujours face à la caméra (comme dans le modèle), légère rotation pour la profondeur
      c.style.transform = `translate3d(${x}px, ${bob}px, ${z}px) rotateY(${(-th * 18).toFixed(1)}deg)`;
      c.style.zIndex = String(1000 + Math.round(z));
      c.style.opacity = String(Math.cos(th) < -0.2 ? 0 : 0.25 + 0.75 * front);
      c.classList.toggle("front", Math.abs(i - rwPos) < 0.5);
    });
    const f = Math.min(n - 1, Math.max(0, Math.round(rwPos)));
    if (f !== rwFront) {
      rwFront = f;
      const { o, st } = rwLooks[f];
      const ok = st.pieces.filter(Store.available);
      const info = $(".rw-info");
      info.classList.remove("swap"); void info.offsetWidth; info.classList.add("swap");
      $("#rwTitle").textContent = o.title;
      $("#rwMeta").textContent = `${ok.length} ${T().pieces} · ${Store.price(data, Store.total(ok))}`;
      $("#rwCount").textContent = `${String(f + 1).padStart(2, "0")} / ${String(n).padStart(2, "0")}`;
    }
    rwRaf = requestAnimationFrame(tickRunway);
  }
  $("#rwOpen").addEventListener("click", () => rwLooks[rwFront] && openLook(rwLooks[rwFront].o.id));
  // Glisser horizontalement sur la scène fait aussi tourner l'anneau.
  (() => {
    const st = $("#rwStage"); let sx = null, moved = 0;
    st.addEventListener("pointerdown", (e) => { sx = e.clientX; moved = 0; });
    st.addEventListener("pointermove", (e) => {
      if (sx === null) return;
      const dx = e.clientX - sx; sx = e.clientX; moved += Math.abs(dx);
      if (moved > 6) window.scrollBy(0, -dx * 2.2 * (lang === "ar" ? -1 : 1));
    });
    ["pointerup", "pointercancel", "pointerleave"].forEach((ev) => st.addEventListener(ev, () => (sx = null)));
    st.addEventListener("click", (e) => { if (moved > 10) { e.stopPropagation(); e.preventDefault(); } }, true);
  })();
  window.addEventListener("scroll", () => { if (view === "runway") kickRunway(); }, { passive: true });
  window.addEventListener("resize", () => { layoutRunway(); kickRunway(); });

  // Une tenue en grand, avec ses points : on touche une pièce pour la voir seule.
  function openLook(oid) {
    const o = data.outfits.find((x) => x.id === oid);
    const st = Store.outfitState(data, o);
    openSheet(`<div class="look-sheet">${lookHTML(o, st)}</div>
      <div class="info">
        <div class="row"><h2>${esc(o.title)}</h2><b class="price">${Store.price(data, Store.total(st.pieces.filter(Store.available)))}</b></div>
        <p class="hint" style="text-align:start">${esc(T().tapPiece)}</p>
        <button class="btn" id="lookAll">${esc(T().takeAll)}</button>
      </div>`);
    $$(".look-sheet .pin").forEach((b) => b.addEventListener("click", () => { closeSheet(); setTimeout(() => openItem(b.dataset.id), 280); }));
    $("#lookAll").addEventListener("click", () => { closeSheet(); setTimeout(() => openOutfit(oid), 280); });
  }

  // ---------- les tenues ----------
  const lookHTML = (o, st) => Store.lookHTML(o, st, T().soldOut);

  function renderOutfits() {
    const list = data.outfits.map((o) => ({ o, st: Store.outfitState(data, o) })).filter((x) => x.st.visible);
    $("#outfitList").innerHTML = list.map(({ o, st }) => {
      const ok = st.pieces.filter(Store.available);
      const total = Store.total(ok);
      return `<article class="outfit" id="o-${o.id}">
        ${lookHTML(o, st)}
        <div class="outfit-meta">
          <h3>${esc(o.title)}</h3>
          <span>${ok.length} ${esc(T().pieces)} · ${Store.price(data, total)}</span>
        </div>
        <button class="btn" data-all="${o.id}">${esc(T().takeAll)}</button>
      </article>`;
    }).join("") || `<p class="empty">${esc(T().empty)}</p>`;
    $$("#outfitList .pin").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); openItem(b.dataset.id); }));
    $$("#outfitList [data-all]").forEach((b) => b.addEventListener("click", () => openOutfit(b.dataset.all)));
  }

  // ---------- tout voir ----------
  function renderGrid() {
    chips($("#allCats"), allCat, (c) => { allCat = c; renderGrid(); });
    const items = sold().filter((i) => allCat === "all" || i.cat === allCat);
    $("#grid").innerHTML = items.map((it) => `
      <button class="card" data-id="${it.id}">
        ${it.isNew ? `<span class="badge">${esc(T().new)}</span>` : ""}
        <div class="garment">${Store.visual(it)}</div>
        <b>${esc(it.name)}</b><span>${Store.price(data, it.price)}</span>
      </button>`).join("") || `<p class="empty">${esc(T().empty)}</p>`;
    $$("#grid .card").forEach((b) => b.addEventListener("click", () => openItem(b.dataset.id)));
  }

  // ---------- fiche ----------
  function openSheet(html) {
    $("#sheetBody").innerHTML = html;
    $("#sheet").hidden = false;
    requestAnimationFrame(() => $("#sheet").classList.add("open"));
    $(".sheet-close").setAttribute("aria-label", T().close);
  }
  function closeSheet() {
    $("#sheet").classList.remove("open");
    setTimeout(() => { $("#sheet").hidden = true; $("#sheetBody").innerHTML = ""; }, 260);
  }
  $$("[data-close]").forEach((el) => el.addEventListener("click", closeSheet));
  document.addEventListener("keydown", (e) => e.key === "Escape" && closeSheet());

  // Lien WhatsApp réel (les pages intégrées refusent window.open) : l'adresse suit les choix du client.
  // Maquette pour une boutique qui n'a pas encore validé : pas de vraie commande.
  const isMock = () => !!data.shop.mockup;
  function mockClick(a) {
    a.addEventListener("click", (e) => {
      if (!isMock()) return;
      e.preventDefault(); e.stopImmediatePropagation();
      a.textContent = T().mockOrder;
    }, true);
  }
  function waHref(text) {
    const num = String(data.shop.whatsapp || "").replace(/\D/g, "");
    return `https://wa.me/${num}?text=${encodeURIComponent(text.replace(/[\u2066\u2069]/g, ""))}`;
  }

  function openItem(id) {
    const it = Store.byId(data, id);
    if (!Store.available(it)) return;
    let colorIdx = 0, size = null;
    const looks = Store.outfitsWith(data, id);
    openSheet(`
      <div class="viewer" id="viewer">
        ${it.video
          ? `<video id="spinVideo" src="${it.video}" muted playsinline preload="auto"></video>`
          : it.photo && !it.photoBack
            ? `<div class="tilt ${it.cutout ? "cut" : ""}" id="tilt">${Store.visual(it)}<i class="sheen"></i></div>` // une seule photo : on l'incline en 3D
            : `<div class="spin" id="spin"><div class="face front">${Store.visual(it, "front")}</div><div class="face back">${Store.visual(it, "back")}</div></div>`}
        <p class="hint">${esc(T().turn)}</p>
      </div>
      <div class="info">
        <div class="row"><h2>${esc(it.name)}</h2><b class="price">${Store.price(data, it.price)}</b></div>
        ${it.colors && it.colors.length ? `<div class="label">${esc(T().color)} · <span id="colorName">${esc(it.colors[0].name)}</span></div>
          <div class="swatches">${it.colors.map((c, n) => `<button class="swatch ${n ? "" : "on"}" data-n="${n}" style="--c:${c.hex}" aria-label="${esc(c.name)}"></button>`).join("")}</div>` : ""}
        ${it.sizes && it.sizes.length ? `<div class="label">${esc(T().size)}</div>
          <div class="sizes">${it.sizes.map((z) => `<button class="size" data-s="${esc(z.s)}" ${z.ok ? "" : "disabled"}>${esc(z.s)}</button>`).join("")}</div>` : ""}
        <a class="btn wa" id="orderBtn" target="_blank" rel="noopener">${esc(T().order)}</a>
        ${looks.length ? `<div class="label">${esc(T().inOutfits)}</div>
          <div class="mini-looks">${looks.map((o) => `<button data-o="${o.id}">${lookHTML(o, Store.outfitState(data, o))}<span>${esc(o.title)}</span></button>`).join("")}</div>` : ""}
      </div>`);

    // Rotation : on fait tourner le vêtement au doigt (photo face/dos) ou on fait défiler la vidéo IA.
    const viewer = $("#viewer");
    const spin = $("#spin"), video = $("#spinVideo"), tilt = $("#tilt");
    let angle = 0, startX = null, startA = 0, tiltY = 0, tiltX = 0, startY = 0;
    const setTilt = (ry, rx) => {
      tiltY = Math.max(-38, Math.min(38, ry)); tiltX = Math.max(-14, Math.min(14, rx));
      tilt.style.transform = `rotateY(${tiltY}deg) rotateX(${tiltX}deg)`;
      tilt.style.setProperty("--sx", `${50 + tiltY * 1.4}%`);
    };
    if (tilt) {
      viewer.addEventListener("pointerdown", (e) => { tilt.classList.add("held"); startX = e.clientX; startY = e.clientY; viewer.setPointerCapture(e.pointerId); });
      viewer.addEventListener("pointermove", (e) => { if (startX !== null) setTilt((e.clientX - startX) * 0.35, -(e.clientY - startY) * 0.15); });
      const rel = () => { startX = null; tilt.classList.remove("held"); setTilt(0, 0); };
      viewer.addEventListener("pointerup", rel); viewer.addEventListener("pointercancel", rel);
    }
    const setAngle = (a) => {
      angle = a;
      if (spin) spin.style.transform = `rotateY(${a}deg)`;
      if (video && video.duration) video.currentTime = ((((a % 360) + 360) % 360) / 360) * (video.duration - 0.05);
    };
    if (!tilt) viewer.addEventListener("pointerdown", (e) => { startX = e.clientX; startA = angle; viewer.setPointerCapture(e.pointerId); viewer.classList.add("grab"); });
    if (!tilt) viewer.addEventListener("pointermove", (e) => { if (startX !== null) setAngle(startA + (e.clientX - startX) * (lang === "ar" ? -0.8 : 0.8)); });
    const end = () => {
      startX = null; viewer.classList.remove("grab");
      if (spin) { const snap = Math.round(angle / 180) * 180; spin.style.transition = "transform .5s cubic-bezier(.2,.8,.2,1)"; setAngle(snap); setTimeout(() => spin && (spin.style.transition = ""), 520); }
    };
    if (!tilt) { viewer.addEventListener("pointerup", end); viewer.addEventListener("pointercancel", end); }
    // Petit tour d'invitation à l'ouverture.
    if (spin) setTimeout(() => { spin.style.transition = "transform .9s cubic-bezier(.3,.7,.2,1)"; spin.style.transform = "rotateY(-28deg)";
      setTimeout(() => { spin.style.transform = "rotateY(0deg)"; setTimeout(() => (spin.style.transition = ""), 900); }, 700); }, 250);

    const orderBtn = $("#orderBtn");
    const needsSize = it.sizes && it.sizes.length;
    const updateOrder = () => {
      const col = it.colors && it.colors[colorIdx] ? it.colors[colorIdx].name : "";
      if (isMock()) orderBtn.removeAttribute("href");
      else orderBtn.href = waHref(T().msgItem(it.name, col, size, it.price == null ? null : Store.price(data, it.price)));
    };
    updateOrder();
    $$(".swatch").forEach((b) => b.addEventListener("click", () => {
      colorIdx = Number(b.dataset.n);
      $$(".swatch").forEach((x) => x.classList.toggle("on", x === b));
      $("#colorName").textContent = it.colors[colorIdx].name;
      if (spin && !it.photo) { $(".front", spin).innerHTML = Store.visual(it, "front", colorIdx); $(".back", spin).innerHTML = Store.visual(it, "back", colorIdx); }
      updateOrder();
    }));
    $$(".size").forEach((b) => b.addEventListener("click", () => {
      size = b.dataset.s;
      $$(".size").forEach((x) => x.classList.toggle("on", x === b));
      updateOrder();
    }));
    mockClick(orderBtn);
    orderBtn.addEventListener("click", (e) => {
      if (needsSize && !size) {
        e.preventDefault();
        const s = $(".sizes"); s.classList.remove("shake"); void s.offsetWidth; s.classList.add("shake");
        orderBtn.textContent = T().pickSize;
        setTimeout(() => (orderBtn.textContent = T().order), 1400);
      }
    });
    $$(".mini-looks button").forEach((b) => b.addEventListener("click", () => {
      closeSheet(); show("outfits");
      setTimeout(() => { const el = document.getElementById("o-" + b.dataset.o); el && el.scrollIntoView({ behavior: "smooth", block: "start" }); }, 280);
    }));
  }

  function openOutfit(oid) {
    const o = data.outfits.find((x) => x.id === oid);
    const st = Store.outfitState(data, o);
    const picks = {};
    const okPieces = st.pieces.filter(Store.available);
    openSheet(`
      <div class="info">
        <h2>${esc(o.title)}</h2>
        <ul class="pieces">
          ${st.pieces.map((p) => {
            const gone = !Store.available(p);
            return `<li class="${gone ? "gone" : ""}">
              <button class="thumb" data-id="${p.id}" ${gone ? "disabled" : ""}>${Store.visual(p)}</button>
              <div>
                <b>${esc(p.name)}</b> <span>${Store.price(data, p.price)}</span>
                ${gone ? `<small>${esc(T().missingNote)}</small>` :
                  (p.sizes && p.sizes.length ? `<div class="sizes small" data-p="${p.id}">${p.sizes.map((z) => `<button class="size" data-s="${esc(z.s)}" ${z.ok ? "" : "disabled"}>${esc(z.s)}</button>`).join("")}</div>` : "")}
              </div></li>`;
          }).join("")}
        </ul>
        <div class="row total"><span>${esc(T().total)}</span><b>${Store.price(data, Store.total(okPieces))}</b></div>
        <a class="btn wa" id="orderAll" target="_blank" rel="noopener">${esc(T().order)}</a>
      </div>`);
    const orderAll = $("#orderAll");
    const updateAll = () => {
      const sum = Store.total(okPieces);
      const lines = okPieces.map((p) => `• ${p.name}${picks[p.id] ? ` (${T().size} ${picks[p.id]})` : ""}${p.price == null ? "" : ` : ${Store.price(data, p.price)}`}`);
      if (isMock()) { orderAll.removeAttribute("href"); return; }
      orderAll.href = waHref([T().msgOutfit(o.title), ...lines, sum == null ? "" : `${T().total} : ${Store.price(data, sum)}`].filter(Boolean).join("\n"));
    };
    updateAll();
    $$(".pieces .sizes").forEach((box) => $$(".size", box).forEach((b) => b.addEventListener("click", () => {
      picks[box.dataset.p] = b.dataset.s;
      $$(".size", box).forEach((x) => x.classList.toggle("on", x === b));
      updateAll();
    })));
    $$(".pieces .thumb").forEach((b) => b.addEventListener("click", () => { closeSheet(); setTimeout(() => openItem(b.dataset.id), 280); }));
    mockClick(orderAll);
    orderAll.addEventListener("click", (e) => {
      const missing = okPieces.filter((p) => p.sizes && p.sizes.length && !picks[p.id]);
      if (!missing.length) return;
      e.preventDefault();
      missing.forEach((p) => { const s = $(`.sizes[data-p="${p.id}"]`); s.classList.remove("shake"); void s.offsetWidth; s.classList.add("shake"); });
    });
  }

  // ---------- tout ----------
  const io = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { rootMargin: "0px 0px -8% 0px" }) : null;
  function reveal() {
    $$("#outfitList .outfit, #grid .card").forEach((el, i) => {
      el.classList.add("rv"); el.style.transitionDelay = `${(i % 4) * 70}ms`;
      io ? io.observe(el) : el.classList.add("in");
    });
  }
  window.addEventListener("scroll", () => {
    const img = $("#coverImg"); if (!img || $("#cover").hidden) return;
    const y = Math.min(window.scrollY, 600);
    img.style.transform = `translateY(${y * 0.35}px) scale(${1 + y / 2400})`;
  }, { passive: true });

  function renderAll() {
    applyLang();
    current = -1;
    renderRunway(); renderRail(); renderOutfits(); renderGrid(); reveal();
    show(view);
  }
  // Le gérant modifie la boutique (ici ou dans un autre onglet) : le site suit en direct.
  const refresh = () => { data = Store.load(); renderAll(); };
  window.addEventListener("storage", (e) => { if (e.key === Store.key) refresh(); });
  window.ClientApp = { refresh };
})();
