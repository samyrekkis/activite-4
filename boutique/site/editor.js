// Éditeur du gérant : articles (photo, prix, tailles, couleurs, épuisé), tenues (pièces,
// pièce principale, photo portée et points), réglages de la boutique. Tout s'enregistre tout seul.
(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  let data = Store.load();
  let tab = "items";
  let openId = null;      // article ou tenue déplié
  let pinTarget = null;   // pièce dont on place le point sur la photo de la tenue
  const CATS = { haut: "Haut", bas: "Bas", robe: "Robe", veste: "Veste", chaussures: "Chaussures" };
  const TYPES = { tee: "T-shirt", knit: "Pull / maille", hoodie: "Hoodie", jacket: "Veste", pants: "Pantalon", cargo: "Cargo", dress: "Robe", skirt: "Jupe", shoes: "Chaussures" };

  const b = new URLSearchParams(location.search).get("b");
  if (b) $("#seeSite").href = "index.html?b=" + encodeURIComponent(b);

  let saveTimer;
  function save(now) {
    clearTimeout(saveTimer);
    const run = () => { if (Store.save(data)) { const t = $("#toast"); t.classList.add("on"); setTimeout(() => t.classList.remove("on"), 900); } };
    now ? run() : (saveTimer = setTimeout(run, 450));
  }

  $$(".tabs button").forEach((btn) => btn.addEventListener("click", () => {
    tab = btn.dataset.tab; openId = null; pinTarget = null;
    $$(".tabs button").forEach((x) => x.classList.toggle("on", x === btn));
    render();
  }));

  function render() {
    $("#shopLabel").textContent = data.shop.name;
    if (tab === "items") renderItems();
    else if (tab === "outfits") renderOutfits();
    else renderShop();
  }

  // ================= articles =================
  function toggleHTML(on, label) {
    return `<button class="toggle ${on ? "" : "off"}" data-act="stock"><i></i>${label}</button>`;
  }
  function renderItems() {
    const p = $("#panel");
    p.innerHTML = `<p class="ed-note">Touchez un article pour le modifier. L'interrupteur le passe en <b>épuisé</b> : il disparaît du site et des tenues tout de suite.</p>
      <div class="ed-list">${data.items.map(itemHTML).join("")}</div>`;
    $$(".ed-item", p).forEach(bindItem);
    $("#fab").innerHTML = `<label class="btn fab">+ Nouvel article : prendre une photo<input type="file" accept="image/*" capture="environment" id="newPhoto"></label>`;
    $("#newPhoto").addEventListener("change", async (e) => {
      const f = e.target.files[0]; if (!f) return;
      const photo = await Store.resizePhoto(f);
      const it = { id: Store.newId("nouveau"), name: "", cat: "haut", type: "tee", price: 0, isNew: true, photo,
        colors: [{ name: "", hex: "#cccccc" }], sizes: ["S", "M", "L", "XL"].map((s) => ({ s, ok: true })) };
      data.items.unshift(it); openId = it.id; save(true); render();
      setTimeout(() => { const n = $(`[data-id="${it.id}"] [data-f="name"]`); n && n.focus(); }, 50);
    });
  }

  function itemHTML(it) {
    const on = !it.soldOut;
    const open = openId === it.id;
    const sizesOk = (it.sizes || []).filter((z) => z.ok).map((z) => z.s).join(" ");
    return `<div class="ed-item ${on ? "" : "off"}" data-id="${it.id}">
      <div class="ed-head">
        <div class="thumb">${Store.visual(it)}</div>
        <button class="link-btn" data-act="open" style="text-decoration:none">
          <b>${esc(it.name || "Sans nom")}</b>
          <small>${Store.price(data, it.price)}${sizesOk ? " · " + esc(sizesOk) : ""}${it.isNew ? " · Nouveau" : ""}</small>
        </button>
        ${toggleHTML(on, on ? "En vente" : "Épuisé")}
      </div>
      ${open ? `<div class="ed-body">
        <div class="photos">
          <label class="photo-slot">${it.photo ? `<img src="${it.photo}" alt="">` : "Photo de face<br>(appuyer pour prendre)"}
            <input type="file" accept="image/*" capture="environment" data-photo="photo"><span class="tag">Face</span></label>
          <label class="photo-slot">${it.photoBack ? `<img src="${it.photoBack}" alt="">` : "Photo de dos ou de profil<br>(facultatif)"}
            <input type="file" accept="image/*" capture="environment" data-photo="photoBack"><span class="tag">Dos / profil</span></label>
        </div>
        <div class="ai-box"><b>Retouche IA</b> : photo studio, détourage, vidéo qui tourne.
          Bientôt ici : vous verrez l'avant / après et vous validerez avant la mise en ligne.</div>
        <label class="field"><span>Nom de l'article</span><input data-f="name" value="${esc(it.name)}" placeholder="Ex. Pull côtelé"></label>
        <div class="two">
          <label class="field"><span>Prix (DA)</span><input data-f="price" type="number" inputmode="numeric" min="0" step="100" value="${it.price || ""}"></label>
          <label class="field"><span>Catégorie</span><select data-f="cat">${Object.entries(CATS).map(([k, v]) => `<option value="${k}" ${it.cat === k ? "selected" : ""}>${v}</option>`).join("")}</select></label>
        </div>
        ${it.photo ? "" : `<label class="field"><span>Dessin provisoire (sans photo)</span><select data-f="type">${Object.entries(TYPES).map(([k, v]) => `<option value="${k}" ${it.type === k ? "selected" : ""}>${v}</option>`).join("")}</select></label>`}
        <div class="field"><span>Tailles : touchez une taille pour la passer en rupture</span>
          <div class="ed-sizes">${(it.sizes || []).map((z, n) => `<button class="size ${z.ok ? "" : "out"}" data-size="${n}">${esc(z.s)}</button>`).join("")}
            <input data-act="addSize" placeholder="+ taille" aria-label="Ajouter une taille"></div>
          <button class="link-btn" data-act="clearSizes">Retirer la dernière taille</button>
        </div>
        <div class="field"><span>Couleurs</span>
          <div class="ed-colors">${(it.colors || []).map((c, n) => `<div class="ed-color" data-color="${n}">
            <input type="color" value="${c.hex}" aria-label="Teinte"><input type="text" value="${esc(c.name)}" placeholder="Nom de la couleur">
            <button class="icon-btn" data-act="delColor" aria-label="Retirer">×</button></div>`).join("")}</div>
          <button class="link-btn" data-act="addColor">+ Ajouter une couleur</button>
        </div>
        <button class="toggle ${it.isNew ? "" : "off"}" data-act="isNew"><i></i>Badge « Nouveau »</button>
        <button class="link-btn danger" data-act="delete">Supprimer l'article</button>
      </div>` : ""}
    </div>`;
  }

  function bindItem(el) {
    const it = Store.byId(data, el.dataset.id);
    const rerender = () => { const n = document.createElement("div"); n.innerHTML = itemHTML(it); const fresh = n.firstElementChild; el.replaceWith(fresh); bindItem(fresh); };
    $('[data-act="open"]', el).addEventListener("click", () => { openId = openId === it.id ? null : it.id; renderItems(); });
    $('.ed-head [data-act="stock"]', el).addEventListener("click", () => { it.soldOut = !it.soldOut; save(true); rerender(); });
    if (openId !== it.id) return;
    $$("[data-f]", el).forEach((inp) => inp.addEventListener(inp.tagName === "SELECT" ? "change" : "input", () => {
      const k = inp.dataset.f;
      it[k] = k === "price" ? Number(inp.value || 0) : inp.value;
      save();
      if (inp.tagName === "SELECT") rerender();
      else { $(".ed-head b", el).textContent = it.name || "Sans nom"; }
    }));
    $$("[data-photo]", el).forEach((inp) => inp.addEventListener("change", async () => {
      const f = inp.files[0]; if (!f) return;
      it[inp.dataset.photo] = await Store.resizePhoto(f); save(true); rerender();
    }));
    $$("[data-size]", el).forEach((btn) => btn.addEventListener("click", () => {
      const z = it.sizes[Number(btn.dataset.size)]; z.ok = !z.ok; save(true); rerender();
    }));
    $('[data-act="addSize"]', el).addEventListener("keydown", (e) => {
      if (e.key !== "Enter") return;
      const v = e.target.value.trim(); if (!v) return;
      (it.sizes = it.sizes || []).push({ s: v, ok: true }); save(true); rerender();
      setTimeout(() => { const i = $(`[data-id="${it.id}"] [data-act="addSize"]`); i && i.focus(); }, 0);
    });
    $('[data-act="addSize"]', el).addEventListener("change", (e) => e.target.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" })));
    $('[data-act="clearSizes"]', el).addEventListener("click", () => { (it.sizes || []).pop(); save(true); rerender(); });
    $$("[data-color]", el).forEach((row) => {
      const c = it.colors[Number(row.dataset.color)];
      $("input[type=color]", row).addEventListener("input", (e) => { c.hex = e.target.value; save(); $(".ed-head .thumb", el).innerHTML = Store.visual(it); });
      $("input[type=text]", row).addEventListener("input", (e) => { c.name = e.target.value; save(); });
      $('[data-act="delColor"]', row).addEventListener("click", () => { it.colors.splice(Number(row.dataset.color), 1); save(true); rerender(); });
    });
    $('[data-act="addColor"]', el).addEventListener("click", () => { (it.colors = it.colors || []).push({ name: "", hex: "#888888" }); save(true); rerender(); });
    $('[data-act="isNew"]', el).addEventListener("click", () => { it.isNew = !it.isNew; save(true); rerender(); });
    $('[data-act="delete"]', el).addEventListener("click", () => {
      const used = data.outfits.filter((o) => o.items.includes(it.id));
      if (!confirm(`Supprimer « ${it.name || "cet article"} » ?${used.length ? `\nIl sera aussi retiré de ${used.length} tenue(s).` : ""}\n(Pour une rupture de stock, utilisez plutôt l'interrupteur « Épuisé ».)`)) return;
      data.items = data.items.filter((x) => x !== it);
      data.outfits.forEach((o) => { o.items = o.items.filter((id) => id !== it.id); if (o.main === it.id) o.main = o.items[0]; if (o.pins) delete o.pins[it.id]; });
      data.outfits = data.outfits.filter((o) => o.items.length);
      openId = null; save(true); renderItems();
    });
  }

  // ================= tenues =================
  function renderOutfits() {
    const p = $("#panel");
    p.innerHTML = `<p class="ed-note">Composez des tenues avec vos articles. Si la <b>pièce principale ★</b> est épuisée, la tenue se cache toute seule ;
      si c'est une autre pièce, elle reste affichée en gris et sort de la commande.</p>
      <div class="ed-list">${data.outfits.map(outfitHTML).join("") || '<p class="ed-note">Aucune tenue pour l\'instant.</p>'}</div>`;
    $$(".ed-item", p).forEach(bindOutfit);
    $("#fab").innerHTML = `<button class="btn fab" id="newOutfit">+ Nouvelle tenue</button>`;
    $("#newOutfit").addEventListener("click", () => {
      const o = { id: Store.newId("tenue"), title: "Nouvelle tenue", items: [], main: null };
      data.outfits.unshift(o); openId = o.id; save(true); renderOutfits();
    });
  }

  function outfitHTML(o) {
    const st = Store.outfitState(data, o);
    const open = openId === o.id;
    const pieces = st.pieces;
    return `<div class="ed-item ${st.visible ? "" : "off"}" data-id="${o.id}">
      <div class="ed-head">
        <div class="thumb" style="aspect-ratio:3/4;padding:0">${pieces.length ? Store.lookHTML(o, st, "épuisé") : ""}</div>
        <button class="link-btn" data-act="open" style="text-decoration:none">
          <b>${esc(o.title)}</b>
          <small>${pieces.length} pièce(s)${st.visible ? "" : " · cachée (pièce principale épuisée)"}${st.missing.length && st.visible ? ` · ${st.missing.length} épuisée(s)` : ""}</small>
        </button>
        <span></span>
      </div>
      ${open ? `<div class="ed-body">
        <label class="field"><span>Nom de la tenue</span><input data-f="title" value="${esc(o.title)}"></label>
        <div class="field"><span>Pièces : touchez pour ajouter ou retirer. Touchez encore une pièce choisie pour en faire la pièce principale ★</span>
          <div class="pick-grid">${data.items.map((it) => `<button class="pick ${o.items.includes(it.id) ? "on" : ""} ${o.main === it.id ? "main" : ""}" data-pick="${it.id}" title="${esc(it.name)}${it.soldOut ? " (épuisé)" : ""}">${Store.visual(it)}</button>`).join("")}</div>
        </div>
        <div class="field"><span>Photo de la tenue portée (facultatif) : sinon, le site fait une mise à plat automatique</span>
          <div class="two">
            <label class="btn ghost" style="position:relative;text-align:center">${o.photo ? "Changer la photo" : "Prendre une photo"}<input type="file" accept="image/*" capture="environment" data-act="photo" style="position:absolute;inset:0;opacity:0"></label>
            ${o.photo ? `<button class="btn ghost danger" data-act="noPhoto">Retirer la photo</button>` : ""}
          </div>
        </div>
        ${o.photo && pieces.length ? `<div class="field"><span>Placer les points : choisissez une pièce, puis touchez-la sur la photo</span>
          <div class="pin-pick">${pieces.map((p) => `<button class="chip ${pinTarget === p.id ? "on" : ""}" data-pin="${p.id}">${o.pins && o.pins[p.id] ? "✓ " : ""}${esc(p.name)}</button>`).join("")}</div>
          <div class="pin-editor">${Store.lookHTML(o, st, "épuisé")}</div></div>` : ""}
        <button class="link-btn danger" data-act="delete">Supprimer la tenue</button>
      </div>` : ""}
    </div>`;
  }

  function bindOutfit(el) {
    const o = data.outfits.find((x) => x.id === el.dataset.id);
    const rerender = () => { const n = document.createElement("div"); n.innerHTML = outfitHTML(o); const fresh = n.firstElementChild; el.replaceWith(fresh); bindOutfit(fresh); };
    $('[data-act="open"]', el).addEventListener("click", () => { openId = openId === o.id ? null : o.id; pinTarget = null; renderOutfits(); });
    if (openId !== o.id) return;
    $('[data-f="title"]', el).addEventListener("input", (e) => { o.title = e.target.value; $(".ed-head b", el).textContent = o.title; save(); });
    $$("[data-pick]", el).forEach((btn) => btn.addEventListener("click", () => {
      const id = btn.dataset.pick;
      if (!o.items.includes(id)) { o.items.push(id); if (!o.main) o.main = id; }
      else if (o.main !== id) o.main = id;           // 2e appui : devient la pièce principale
      else { o.items = o.items.filter((x) => x !== id); o.main = o.items[0] || null; if (o.pins) delete o.pins[id]; }
      save(true); rerender();
    }));
    const photoIn = $('[data-act="photo"]', el);
    photoIn && photoIn.addEventListener("change", async () => {
      const f = photoIn.files[0]; if (!f) return;
      o.photo = await Store.resizePhoto(f, 1100); o.pins = {}; pinTarget = o.items[0] || null; save(true); rerender();
    });
    const noPhoto = $('[data-act="noPhoto"]', el);
    noPhoto && noPhoto.addEventListener("click", () => { delete o.photo; delete o.pins; save(true); rerender(); });
    $$("[data-pin]", el).forEach((btn) => btn.addEventListener("click", () => { pinTarget = btn.dataset.pin; rerender(); }));
    const look = $(".pin-editor .look", el);
    look && look.addEventListener("click", (e) => {
      if (!pinTarget) return;
      const r = look.getBoundingClientRect();
      o.pins = o.pins || {};
      o.pins[pinTarget] = [+((e.clientX - r.left) / r.width).toFixed(3), +((e.clientY - r.top) / r.height).toFixed(3)];
      // Passe à la pièce suivante qui n'a pas encore son point.
      pinTarget = o.items.find((id) => !o.pins[id]) || pinTarget;
      save(true); rerender();
    });
    $('[data-act="delete"]', el).addEventListener("click", () => {
      if (!confirm(`Supprimer la tenue « ${o.title} » ? (les articles restent en vente)`)) return;
      data.outfits = data.outfits.filter((x) => x !== o); openId = null; save(true); renderOutfits();
    });
  }

  // ================= boutique =================
  function renderShop() {
    const s = data.shop;
    $("#fab").innerHTML = "";
    $("#panel").innerHTML = `<div class="ed-list"><div class="ed-item"><div class="ed-body" style="border:0;padding-top:16px">
      <label class="field"><span>Nom de la boutique</span><input data-s="name" value="${esc(s.name)}"></label>
      <label class="field"><span>Phrase d'accueil</span><input data-s="tagline" value="${esc((s.tagline && s.tagline.fr) || "")}" placeholder="Ex. Nouvelle collection d'hiver"></label>
      <div class="two">
        <label class="field"><span>Ville</span><input data-s="city" value="${esc(s.city)}"></label>
        <label class="field"><span>Instagram</span><input data-s="instagram" value="${esc(s.instagram)}" placeholder="@maboutique"></label>
      </div>
      <label class="field"><span>Numéro WhatsApp des commandes</span><input data-s="whatsapp" type="tel" inputmode="tel" value="${esc(s.whatsapp)}" placeholder="0555 12 34 56"></label>
      <a class="btn ghost" href="fiche-photo.html" style="text-align:center;text-decoration:none">Comment prendre mes photos</a>
      <button class="btn ghost" data-act="export">Exporter la boutique (fichier)</button>
      <button class="link-btn danger" data-act="reset">Revenir à la boutique d'exemple</button>
    </div></div></div>`;
    $$("[data-s]", $("#panel")).forEach((inp) => inp.addEventListener("input", () => {
      const k = inp.dataset.s;
      if (k === "tagline") s.tagline = { fr: inp.value }; // la traduction viendra du Worker (comme la carte en arabe de Carta 3D)
      else if (k === "whatsapp") s.whatsapp = inp.value.replace(/\D/g, "").replace(/^0/, "213");
      else s[k] = inp.value;
      $("#shopLabel").textContent = s.name; save();
    }));
    $('[data-act="export"]').addEventListener("click", () => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
      a.download = (data.shop.id || "boutique") + ".json"; a.click();
    });
    $('[data-act="reset"]').addEventListener("click", () => {
      if (!confirm("Effacer vos changements et revenir à la boutique d'exemple ?")) return;
      Store.reset(); data = Store.load(); render();
    });
  }

  render();
})();
