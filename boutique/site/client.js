// Site client, sur une seule page comme les modèles :
//   1. le portant (Molimao) : barre fixe, cintres, l'article du centre de face, les voisins de profil ;
//   2. la file de looks (Carusel) : section épinglée, le scroll fait avancer la file en diagonale,
//      ressort à amortissement critique (K = 95, pas de rebond), le look de devant s'ouvre avec des points numérotés ;
//   3. toute la boutique. Fiche article et commande WhatsApp. Suit en direct les modifications du gérant.
(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  let data = Store.load();
  let lang = localStorage.getItem("boutique:lang") || "fr";
  let allCat = "all";
  const T = () => window.I18N[lang];
  const sold = () => data.items.filter(Store.available);
  const lookHTML = (o, st) => Store.lookHTML(o, st, T().soldOut);

  // ---------- langue, marque, bandeau ----------
  function applyLang() {
    const sh = data.shop;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    $$("#client [data-t]").forEach((el) => { const v = T()[el.dataset.t]; if (typeof v === "string") el.textContent = v; });
    $$(".langs button").forEach((b) => b.classList.toggle("on", b.dataset.lang === lang));
    $("#shopName").textContent = sh.name;
    document.title = sh.name;
    Store.ask = T().askPrice;
    $("#mockBar").hidden = !sh.mockup;
    $("#mockBar").textContent = sh.mockup ? T().mockBar(sh.name) : "";
    document.body.classList.toggle("is-mock", !!sh.mockup);
    const ig = String(sh.instagram || "").replace(/^@/, "");
    $("#railCity").textContent = [sh.name, sh.city || (ig && "@" + ig)].filter(Boolean).join(" / ");
    $("#exploreBtn").textContent = T().explore(sh.name) + " ↗";
    $("#cover").hidden = !sh.cover;
    if (sh.cover) $("#coverImg").src = sh.cover;
    const th = sh.theme || {};
    ["bg", "paper", "ink", "accent"].forEach((k) => th[k] ? document.documentElement.style.setProperty("--" + k, th[k]) : document.documentElement.style.removeProperty("--" + k));
    document.documentElement.style.setProperty("--brand-font", th.font || "var(--sans)");
    if (th.fontCss && !document.getElementById("brandFont")) {
      const l = document.createElement("link"); l.id = "brandFont"; l.rel = "stylesheet"; l.href = th.fontCss; document.head.appendChild(l);
    }
    const tag = sh.tagline && (sh.tagline[lang] || sh.tagline.fr);
    // Bandeau du bas (comme « From Sarajevo, with love. ✦ Designed & produced in BiH. ») : uniquement des infos vraies de la boutique
    const bits = [sh.delivery ? T().delivery : "", tag || ""].filter(Boolean);
    $("#band").innerHTML = bits.map(esc).join(' <span aria-hidden="true">✦</span> ');
    $("#band").hidden = !bits.length;
    const info = [
      ig ? `<a href="https://www.instagram.com/${encodeURIComponent(ig)}/" target="_blank" rel="noopener">@${esc(ig)}</a>` : "",
      sh.delivery ? esc(T().delivery) : "",
      sh.address ? esc(sh.address) : "",
    ].filter(Boolean).join(" · ");
    $("#shopInfo").innerHTML = info;
    $("#menuInfo").innerHTML = info;
  }
  $$(".langs button").forEach((b) => b.addEventListener("click", () => {
    lang = b.dataset.lang;
    localStorage.setItem("boutique:lang", lang);
    renderAll();
  }));

  // ---------- menu ----------
  const headH = () => $("#mmHead").getBoundingClientRect().height + ($("#mockBar").hidden ? 0 : $("#mockBar").getBoundingClientRect().height);
  const goTo = (id) => { const el = document.getElementById(id); scrollTo({ top: el.getBoundingClientRect().top + scrollY - headH() + 1, behavior: "smooth" }); };
  const menu = (open) => { $("#menu").hidden = !open; $("#menuBtn").classList.toggle("on", open); };
  $("#menuBtn").addEventListener("click", () => menu($("#menu").hidden));
  $$("#menu [data-go]").forEach((b) => b.addEventListener("click", () => { menu(false); goTo(b.dataset.go); }));
  $("#shopBtn").addEventListener("click", () => goTo("sec-shop"));
  $("#exploreBtn").addEventListener("click", () => goTo($("#sec-looks").hidden ? "sec-shop" : "sec-looks"));

  // ---------- 1. le portant ----------
  const HANGER = `<svg class="hanger" viewBox="0 0 120 54" aria-hidden="true"><path d="M60 3 q10 0 10 10 q0 8-10 10 v8" fill="none" stroke="#a3a3a3" stroke-width="3" stroke-linecap="round"/><path d="M7 49 Q60 22 113 49" fill="none" stroke="#b9875a" stroke-width="7" stroke-linecap="round"/><path d="M7 49 Q60 22 113 49" fill="none" stroke="#d6a879" stroke-width="2" stroke-linecap="round" transform="translate(0 -2)"/></svg>`;
  const CLIP = (h) => `<svg class="clipper" viewBox="0 0 40 ${h}" aria-hidden="true"><path d="M20 3 q8 0 8 8 q0 6-8 8 v${h - 33}" fill="none" stroke="#a3a3a3" stroke-width="2.4" stroke-linecap="round"/><rect x="12" y="${h - 16}" width="16" height="14" rx="2" fill="#2a2a2a"/></svg>`;
  let railItems = [], current = -1, lastX = null;
  const springs = new Map();
  const shelf = () => data.shop.display === "etagere";
  function renderRail() {
    $("#sec-rail").classList.toggle("shelf", shelf());
    $("#railKicker").textContent = shelf() ? T().onShelf : T().onRail;
    railItems = sold();
    $("#rail").innerHTML = railItems.map((it, n) => {
      const garment = it.cutout && !it.noHook; // vrai vêtement détouré : cintre en bois, sinon pince
      return `<div class="mm-hang ${garment ? "g" : it.cutout ? "obj" : "pc"}" data-n="${n}" data-id="${it.id}">
        <div class="mm-pivot">${shelf() ? "" : garment ? HANGER : CLIP(it.cutout ? 56 : 44)}
          <div class="mm-turn">${it.isNew ? `<span class="badge">${esc(T().new)}</span>` : ""}<div class="garment">${Store.visual(it)}</div></div>
        </div></div>`;
    }).join("") || `<p class="empty">${esc(T().empty)}</p>`;
    $$("#rail .mm-hang").forEach((h) => h.addEventListener("click", () => {
      if (Number(h.dataset.n) === current) openItem(h.dataset.id);
      else h.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }));
    current = -1;
    requestAnimationFrame(updateRail);
  }
  function updateRail() {
    const rail = $("#rail"), hangs = $$(".mm-hang", rail);
    if (!hangs.length) return;
    const r = rail.getBoundingClientRect(), mid = r.left + r.width / 2;
    const x0 = hangs[0].getBoundingClientRect().left, dx = lastX === null ? 0 : x0 - lastX;
    lastX = x0;
    let best = 0, bestD = Infinity, moving = false;
    hangs.forEach((h, n) => {
      const hr = h.getBoundingClientRect();
      const d = (hr.left + hr.width / 2 - mid) / hr.width, e = Math.min(Math.abs(d), 1);
      // de face au centre, de profil sur les côtés (comme les vêtements suspendus de Molimao)
      $(".mm-turn", h).style.transform = `rotateY(${(-Math.sign(d) * e * 62).toFixed(1)}deg) scale(${(1 - e * 0.3).toFixed(3)})`;
      h.style.zIndex = String(100 - Math.round(Math.abs(d) * 10));
      if (Math.abs(d) < bestD) { bestD = Math.abs(d); best = n; }
      const sp = springs.get(h) || { a: 0, v: 0 };
      sp.v += dx * (0.06 / (1 + Math.abs(d) * 0.6)) - sp.a * (0.09 + (n % 3) * 0.012);
      sp.v *= 0.9; sp.a = shelf() ? 0 : clamp(sp.a + sp.v, -16, 16);
      springs.set(h, sp);
      $(".mm-pivot", h).style.transform = `rotateZ(${sp.a.toFixed(2)}deg)`;
      if (Math.abs(sp.a) > 0.05 || Math.abs(sp.v) > 0.05) moving = true;
    });
    if (best !== current) {
      current = best;
      const it = railItems[best];
      hangs.forEach((h, n) => h.classList.toggle("centre", n === best));
      $("#railName").textContent = it.name;
      $("#railPrice").textContent = Store.price(data, it.price);
      $("#railCount").textContent = `${String(best + 1).padStart(2, "0")} / ${String(railItems.length).padStart(2, "0")}`;
      const info = $("#railInfo"); info.classList.remove("swap"); void info.offsetWidth; info.classList.add("swap");
    }
    if (moving || dx) requestAnimationFrame(updateRail);
  }
  $("#rail").addEventListener("scroll", () => requestAnimationFrame(updateRail), { passive: true });
  const railGo = (k) => { const h = $$("#rail .mm-hang")[clamp(current + k, 0, railItems.length - 1)]; h && h.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" }); };
  $("#railPrev").addEventListener("click", () => railGo(lang === "ar" ? 1 : -1));
  $("#railNext").addEventListener("click", () => railGo(lang === "ar" ? -1 : 1));

  // ---------- 2. la file de looks ----------
  const K = 95, C = 2 * Math.sqrt(K); // ressort à amortissement critique : il rejoint la cible sans la dépasser
  const cz = { list: [], pos: 0, vel: 0, raf: 0, last: 0, front: -1 };
  function renderLine() {
    cz.list = (data.outfits || []).map((o) => ({ o, st: Store.outfitState(data, o) })).filter((x) => x.st.visible);
    $("#sec-looks").hidden = !cz.list.length;
    $("#menuLooks").hidden = !cz.list.length;
    $("#czSub").textContent = T().czSub(cz.list.length);
    $("#czStage").innerHTML = cz.list.map(({ o }, i) => `
      <button class="cz-card ${o.model ? "model" : "photo"}" data-i="${i}" aria-label="${esc(o.title)}">
        <img src="${o.model || o.photo}" alt="" draggable="false"><i class="cz-floor"></i>
      </button>`).join("");
    $$("#czStage .cz-card").forEach((c) => c.addEventListener("click", () => {
      const i = Number(c.dataset.i);
      if (i === cz.front) openLookView(cz.list[i].o.id);
      else scrollLineTo(i);
    }));
    cz.front = -1;
    layoutLine(); kickLine();
  }
  function layoutLine() {
    const n = Math.max(cz.list.length, 1), top = headH();
    $("#czPin").style.top = top + "px";
    $("#czPin").style.height = `calc(100svh - ${top}px)`;
    $("#sec-looks").style.height = `calc(100svh - ${top}px + ${(n - 1) * 55}svh)`;
  }
  function lineSpan() { return $("#sec-looks").offsetHeight - $("#czPin").offsetHeight; }
  function lineProgress() {
    const span = lineSpan();
    return span > 0 ? clamp((headH() - $("#sec-looks").getBoundingClientRect().top) / span, 0, 1) : 0;
  }
  function scrollLineTo(i) {
    const top = $("#sec-looks").getBoundingClientRect().top + scrollY - headH();
    scrollTo({ top: top + (i / Math.max(cz.list.length - 1, 1)) * lineSpan() + 2, behavior: "smooth" });
  }
  function kickLine() { if (!cz.raf) { cz.last = performance.now(); cz.raf = requestAnimationFrame(tickLine); } }
  function tickLine(t) {
    cz.raf = 0;
    const n = cz.list.length;
    if (!n) return;
    const dt = Math.min(0.034, Math.max(0.001, (t - cz.last) / 1000)); cz.last = t;
    const target = lineProgress() * (n - 1);
    for (let k = 0; k < 2; k++) { const acc = K * (target - cz.pos) - C * cz.vel; cz.vel += acc * dt / 2; cz.pos += cz.vel * dt / 2; }
    const st = $("#czStage"), W = st.clientWidth, H = st.clientHeight, rtl = lang === "ar" ? -1 : 1;
    $$(".cz-card", st).forEach((c, i) => {
      const k = i - cz.pos;
      let x, y, s, blur, op;
      if (k >= 0) { // la file recule en diagonale, vers le haut et le côté
        x = k * 0.25 * W; y = -k * 0.07 * H; s = Math.max(0.36, 1 - k * 0.17); blur = Math.min(k * 2.2, 6); op = clamp(1 - Math.max(0, k - 3) * 0.7, 0, 1);
      } else {         // le look passé sort par l'avant
        x = k * 0.8 * W; y = -k * 0.03 * H; s = 1 - k * 0.12; blur = Math.min(-k * 4, 8); op = clamp(1 + k * 1.6, 0, 1);
      }
      c.style.transform = `translate(-50%, 0) translate(${(x * rtl).toFixed(1)}px, ${y.toFixed(1)}px) scale(${s.toFixed(3)})`;
      c.style.filter = blur > 0.15 ? `blur(${blur.toFixed(1)}px)` : "none";
      c.style.opacity = op.toFixed(3);
      c.style.zIndex = String(500 - Math.round(k * 10));
      c.classList.toggle("front", Math.abs(k) < 0.5);
    });
    const f = clamp(Math.round(cz.pos), 0, n - 1);
    if (f !== cz.front) {
      cz.front = f;
      const { o } = cz.list[f];
      $("#czCount").textContent = T().lookOf(String(f + 1).padStart(2, "0"), String(n).padStart(2, "0"));
      $("#czName").textContent = o.title;
      const cap = $(".cz-cap"); cap.classList.remove("swap"); void cap.offsetWidth; cap.classList.add("swap");
    }
    if (Math.abs(target - cz.pos) > 0.0005 || Math.abs(cz.vel) > 0.0005) cz.raf = requestAnimationFrame(tickLine);
  }
  window.addEventListener("scroll", kickLine, { passive: true });
  window.addEventListener("resize", () => { layoutLine(); kickLine(); current = -1; requestAnimationFrame(updateRail); });

  // Le look de devant, ouvert : points numérotés sur la photo, la liste des pièces, le total.
  function openLookView(oid) {
    const o = data.outfits.find((x) => x.id === oid);
    const st = Store.outfitState(data, o);
    const ok = st.pieces.filter(Store.available);
    const pieces = st.pieces.filter((p) => o.pins && o.pins[p.id]).concat(st.pieces.filter((p) => !(o.pins && o.pins[p.id])));
    const box = $("#czOpen");
    box.innerHTML = `
      <button class="cz-close" aria-label="${esc(T().close)}">×</button>
      <div class="cz-open-img"><div class="cz-frame">
        <img src="${o.model || o.photo}" alt="">
        ${pieces.map((p, n) => { const pin = o.pins && o.pins[p.id]; if (!pin) return "";
          const gone = !Store.available(p);
          return `<button class="cz-pin ${gone ? "gone" : ""} ${pin[0] > 0.6 ? "left" : ""}" style="left:${pin[0] * 100}%;top:${pin[1] * 100}%;--d:${0.35 + n * 0.08}s" data-id="${p.id}" ${gone ? "disabled" : ""}>
            <b>${n + 1}</b><span>${esc(p.name)}</span></button>`; }).join("")}
      </div></div>
      <div class="cz-panel">
        <div class="label">${esc(T().inLook)}</div>
        <h3>${esc(o.title)}</h3>
        <ol class="cz-list">${pieces.map((p, n) => { const gone = !Store.available(p);
          return `<li><button data-id="${p.id}" ${gone ? "disabled" : ""} class="${gone ? "gone" : ""}"><b>${n + 1}</b><span class="th">${Store.visual(p)}</span>
            <span class="nm">${esc(p.name)}<small>${gone ? esc(T().soldOut) : Store.price(data, p.price)}</small></span><i>›</i></button></li>`; }).join("")}</ol>
        <div class="row total"><span>${esc(T().completeLook)}</span><b>${Store.price(data, Store.total(ok))}</b></div>
        <button class="btn" id="czAll">${esc(T().takeAll)}</button>
      </div>`;
    box.hidden = false;
    document.body.classList.add("noscroll");
    requestAnimationFrame(() => box.classList.add("open"));
    $$("[data-id]", box).forEach((b) => b.addEventListener("click", () => openItem(b.dataset.id)));
    $(".cz-close", box).addEventListener("click", closeLookView);
    $("#czAll").addEventListener("click", () => openOutfit(oid));
  }
  function closeLookView() {
    const box = $("#czOpen");
    box.classList.remove("open");
    document.body.classList.remove("noscroll");
    setTimeout(() => { box.hidden = true; box.innerHTML = ""; }, 320);
  }
  const openLook = openLookView;

  // ---------- 3. toute la boutique ----------
  function chips(el, cur, onPick) {
    const cats = ["all", ...new Set(sold().map((i) => i.cat))];
    el.innerHTML = cats.map((c) => `<button class="chip ${c === cur ? "on" : ""}" data-c="${c}">${esc(T().cats[c] || c)}</button>`).join("");
    $$(".chip", el).forEach((b) => b.addEventListener("click", () => onPick(b.dataset.c)));
  }
  function renderGrid() {
    chips($("#allCats"), allCat, (c) => { allCat = c; renderGrid(); reveal(); });
    const items = sold().filter((i) => allCat === "all" || i.cat === allCat);
    $("#grid").innerHTML = items.map((it) => `
      <button class="card ${it.cutout ? "cut" : ""}" data-id="${it.id}">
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
            ? `<div class="tilt ${it.cutout ? "cut" : ""} ${it.noHook ? "land" : ""}" id="tilt">${Store.visual(it)}<i class="sheen"></i></div><i class="floor"></i>` // une seule photo : on la fait tourner au doigt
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
      const lim = it.cutout ? 78 : 38; // un détourage peut se mettre de profil, une photo s'incline seulement
      tiltY = Math.max(-lim, Math.min(lim, ry)); tiltX = Math.max(-12, Math.min(12, rx));
      tilt.style.transform = `rotateY(${tiltY}deg) rotateX(${tiltX}deg)`;
      viewer.style.setProperty("--fw", (0.55 + 0.45 * Math.cos(tiltY * Math.PI / 180)).toFixed(3));
      tilt.style.setProperty("--sx", `${50 + tiltY * 1.4}%`);
    };
    if (tilt) {
      viewer.addEventListener("pointerdown", (e) => { tilt.classList.add("held"); startX = e.clientX; startY = e.clientY; viewer.setPointerCapture(e.pointerId); });
      viewer.addEventListener("pointermove", (e) => { if (startX !== null) setTilt((e.clientX - startX) * (it.cutout ? 0.6 : 0.35), -(e.clientY - startY) * 0.12); });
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
      closeSheet(); setTimeout(() => openLookView(b.dataset.o), 280);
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

  // ---------- apparitions ----------
  const io = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { rootMargin: "0px 0px -8% 0px" }) : null;
  function reveal() {
    $$("#grid .card, .sec-title, .shop-block").forEach((el, i) => {
      el.classList.add("rv"); el.style.transitionDelay = `${(i % 2) * 80}ms`;
      io ? io.observe(el) : el.classList.add("in");
    });
  }

  function renderAll() {
    applyLang();
    renderRail(); renderLine(); renderGrid(); reveal();
  }
  // Le gérant modifie la boutique (ici ou dans un autre onglet) : le site suit en direct.
  const refresh = () => { data = Store.load(); renderAll(); };
  window.addEventListener("storage", (e) => { if (e.key === Store.key) refresh(); });
  window.ClientApp = { refresh };
})();
