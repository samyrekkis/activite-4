// Données de la boutique et règles de stock, partagées par le site client et l'éditeur.
// Prototype : tout est enregistré dans le navigateur (localStorage). En production, le Worker
// Cloudflare de Carta 3D gardera la même structure (une clé par boutique).
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const KEY = "boutique:" + ((new URLSearchParams(location.search).get("b")) || (window.BOUTIQUE_DEMO && window.BOUTIQUE_DEMO.shop.id) || "demo");

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  const Store = {
    key: KEY,
    load() {
      try {
        const saved = localStorage.getItem(KEY);
        if (saved) return JSON.parse(saved);
      } catch (e) { /* stockage indisponible : on garde la démo */ }
      return clone(window.BOUTIQUE_DEMO);
    },
    save(data) {
      try {
        localStorage.setItem(KEY, JSON.stringify(data));
        return true;
      } catch (e) {
        return false; // mémoire du navigateur pleine : l'éditeur prévient le gérant
      }
    },
    reset() { localStorage.removeItem(KEY); },

    // Un article est en vente s'il n'est pas marqué épuisé et qu'il reste au moins une taille.
    available(item) {
      return !!item && !item.soldOut && (!item.sizes || item.sizes.length === 0 || item.sizes.some((z) => z.ok));
    },
    byId(data, id) { return data.items.find((i) => i.id === id); },

    // Une tenue s'affiche tant que sa pièce principale est en vente ; les autres pièces
    // épuisées restent visibles mais grisées, et sont retirées de « Prendre toute la tenue ».
    outfitState(data, outfit) {
      const pieces = outfit.items.map((id) => Store.byId(data, id)).filter(Boolean);
      const main = Store.byId(data, outfit.main) || pieces[0];
      return {
        visible: Store.available(main) && pieces.some(Store.available),
        pieces,
        missing: pieces.filter((p) => !Store.available(p)),
      };
    },
    outfitsWith(data, itemId) {
      return data.outfits.filter((o) => o.items.includes(itemId) && Store.outfitState(data, o).visible);
    },

    newId(name) {
      const base = (name || "article").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "article";
      return base + "-" + Math.random().toString(36).slice(2, 6);
    },

    // Réduit une photo du téléphone avant de l'enregistrer (portrait, 900 px de haut max).
    async resizePhoto(file, maxSide = 900) {
      const url = URL.createObjectURL(file);
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
      const r = Math.min(1, maxSide / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      return c.toDataURL("image/jpeg", 0.82);
    },

    // Image d'un article : la photo du gérant si elle existe, sinon la silhouette dessinée.
    visual(item, side = "front", colorIdx = 0) {
      const photo = side === "back" ? item.photoBack || item.photo : item.photo;
      // cutout : photo détourée (circuit IA) ; sinon photo rectangulaire telle que prise par le gérant.
      if (photo) return `<img src="${photo}" alt="" draggable="false" class="${item.cutout ? (side === "back" && !item.photoBack ? "mirror" : "") : "rect"}">`;
      const col = (item.colors && item.colors[colorIdx]) || { hex: "#cccccc" };
      return window.garmentSVG(item.type, col.hex, side);
    },

    // Sans photo de la tenue, on compose une mise à plat : haut, bas, veste et chaussures.
    flatLay(pieces) {
      const has = (c) => pieces.some((p) => p.cat === c);
      const slots = {};
      const veste = has("veste");
      pieces.forEach((p) => {
        if (p.cat === "robe") slots[p.id] = veste ? { l: 34, t: 4, w: 60, z: 2 } : { l: 18, t: 3, w: 62, z: 2 };
        else if (p.cat === "veste") slots[p.id] = { l: 1, t: 3, w: has("robe") ? 46 : 52, z: 3 };
        else if (p.cat === "haut") slots[p.id] = veste ? { l: 44, t: 6, w: 50, z: 2 } : { l: 22, t: 3, w: 56, z: 2 };
        else if (p.cat === "bas") slots[p.id] = { l: 26, t: veste ? 42 : 40, w: veste ? 46 : 48, z: 1 };
        else slots[p.id] = { l: 55, t: 62, w: 42, z: 4 };
      });
      return slots;
    },
    pinFor(p, s) {
      const h = s.w * 0.975; // hauteur du dessin en % de la carte (carte 3:4, dessin 200x260)
      const fy = p.cat === "chaussures" ? 0.68 : p.cat === "bas" ? 0.72 : 0.42;
      return { x: s.l + s.w / 2, y: s.t + h * fy };
    },

    lookHTML(o, st, soldOutLabel = "") {
      const missing = new Set(st.missing.map((p) => p.id));
      let layers = "", pins = "";
      if (o.photo) {
        layers = `<img class="look-photo" src="${o.photo}" alt="">`;
        st.pieces.forEach((p) => {
          const pin = o.pins && o.pins[p.id];
          if (pin) pins += Store.pinHTML(p, pin[0] * 100, pin[1] * 100, missing.has(p.id), soldOutLabel);
        });
      } else {
        const slots = Store.flatLay(st.pieces);
        st.pieces.forEach((p) => {
          const s = slots[p.id];
          layers += `<div class="layer ${missing.has(p.id) ? "gone" : ""}" style="left:${s.l}%;top:${s.t}%;width:${s.w}%;z-index:${s.z}">${Store.visual(p)}</div>`;
          const pin = Store.pinFor(p, s);
          pins += Store.pinHTML(p, pin.x, pin.y, missing.has(p.id), soldOutLabel);
        });
      }
      return `<div class="look">${layers}${pins}</div>`;
    },
    pinHTML(p, x, y, gone, soldOutLabel) {
      // left en % : en arabe le site passe en RTL, mais la photo ne se retourne pas, donc on fixe `left`.
      return `<button class="pin ${gone ? "gone" : ""}" style="left:${x}%;top:${y}%" data-id="${p.id}" ${gone ? "disabled" : ""}
        aria-label="${esc(p.name)}"><span class="pin-label">${esc(p.name)}${gone ? " · " + esc(soldOutLabel) : ""}</span></button>`;
    },

    // Prix d'un ensemble d'articles ; null si l'un d'eux n'a pas de prix affiché.
    total(pieces) {
      return pieces.some((p) => p.price == null || p.price === "") ? null : pieces.reduce((s, p) => s + Number(p.price), 0);
    },
    ask: "Prix en message",
    price(data, n) {
      if (n == null || n === "") return Store.ask;
      // \u2066…\u2069 : isole le prix pour qu'il ne se retourne pas dans le texte arabe.
      return "\u2066" + Number(n || 0).toLocaleString("fr-FR").replace(/\u202f|\u00a0/g, " ") + " " + (data.shop.currency || "DA") + "\u2069";
    },
  };

  window.Store = Store;
})();
