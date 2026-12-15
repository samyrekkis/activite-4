// Silhouettes de vêtements dessinées en SVG : elles remplacent les photos tant que
// le gérant n'a pas envoyé les siennes. viewBox 200 x 260, le crochet du cintre est en (100, 8).
(function () {
  const SHAPES = {
    tee: {
      body: "M70 20 Q100 36 130 20 L182 46 L166 88 L146 78 L146 246 L54 246 L54 78 L34 88 L18 46 Z",
      extra: (s) => `<path d="M76 22 Q100 40 124 22" fill="none" stroke="${s}" stroke-width="3"/>`,
    },
    knit: {
      body: "M68 20 Q100 36 132 20 L172 42 L192 176 L170 180 L148 84 L148 246 L52 246 L52 84 L30 180 L8 176 L28 42 Z",
      extra: (s) =>
        `<path d="M74 22 Q100 42 126 22" fill="none" stroke="${s}" stroke-width="5"/>` +
        `<path d="M52 232 L148 232 M12 166 L30 168 M188 166 L170 168" stroke="${s}" stroke-width="3"/>` +
        Array.from({ length: 7 }, (_, i) => `<path d="M${64 + i * 12} 60 L${64 + i * 12} 228" stroke="${s}" stroke-width="1" opacity=".45"/>`).join(""),
    },
    hoodie: {
      body: "M66 24 L28 44 L8 178 L30 182 L52 90 L52 246 L148 246 L148 90 L170 182 L192 178 L172 44 L134 24 Q100 -4 66 24 Z",
      extra: (s) =>
        `<path d="M70 26 Q100 58 130 26" fill="none" stroke="${s}" stroke-width="3"/>` +
        `<path d="M92 44 L90 84 M108 44 L110 84" stroke="${s}" stroke-width="2"/>` +
        `<path d="M66 160 L134 160 L144 206 L56 206 Z" fill="none" stroke="${s}" stroke-width="2.5"/>`,
    },
    jacket: {
      body: "M66 18 L28 40 L10 186 L32 190 L52 92 L50 246 L150 246 L148 92 L168 190 L190 186 L172 40 L134 18 L100 40 Z",
      extra: (s) =>
        `<path d="M100 40 L100 246" stroke="${s}" stroke-width="2.5"/>` +
        `<path d="M66 18 L84 70 L100 40 L116 70 L134 18" fill="none" stroke="${s}" stroke-width="2.5"/>` +
        `<path d="M62 150 L86 150 M114 150 L138 150" stroke="${s}" stroke-width="2.5"/>`,
    },
    pants: {
      body: "M56 16 L144 16 L152 248 L110 248 L100 92 L90 248 L48 248 Z",
      extra: (s) =>
        `<path d="M56 30 L144 30" stroke="${s}" stroke-width="2.5"/>` +
        `<path d="M64 30 Q74 60 92 64 M136 30 Q126 60 108 64" fill="none" stroke="${s}" stroke-width="2"/>`,
    },
    cargo: {
      body: "M54 16 L146 16 L156 248 L112 248 L100 94 L88 248 L44 248 Z",
      extra: (s) =>
        `<path d="M54 30 L146 30" stroke="${s}" stroke-width="2.5"/>` +
        `<rect x="54" y="126" width="26" height="36" rx="3" fill="none" stroke="${s}" stroke-width="2.5"/>` +
        `<rect x="120" y="126" width="26" height="36" rx="3" fill="none" stroke="${s}" stroke-width="2.5"/>`,
    },
    dress: {
      body: "M80 16 Q100 30 120 16 L132 70 L122 98 L170 248 L30 248 L78 98 L68 70 Z",
      extra: (s) => `<path d="M78 98 Q100 108 122 98" fill="none" stroke="${s}" stroke-width="2.5"/>`,
    },
    skirt: {
      body: "M66 40 L134 40 L170 236 L30 236 Z",
      extra: (s) => `<path d="M66 54 L134 54" stroke="${s}" stroke-width="2.5"/><path d="M84 54 L70 236 M116 54 L130 236" stroke="${s}" stroke-width="1.5" opacity=".5"/>`,
    },
    shoes: {
      body: "M20 150 L70 150 Q78 170 108 176 L112 196 L20 196 Z M100 150 L150 150 Q158 170 188 176 L192 196 L100 196 Z",
      extra: (s) => `<path d="M20 188 L112 188 M100 188 L192 188" stroke="${s}" stroke-width="3"/>`,
    },
  };

  let uid = 0;
  function shade(hex, amt) {
    const n = parseInt(hex.replace("#", ""), 16);
    const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(v + amt))));
    return "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
  }
  function luminance(hex) {
    const n = parseInt(hex.replace("#", ""), 16);
    return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  }

  // side: "front" ou "back" (le dos n'a pas les détails de devant)
  window.garmentSVG = function (type, hex, side = "front") {
    const shape = SHAPES[type] || SHAPES.tee;
    const id = "g" + ++uid;
    const dark = luminance(hex) < 0.35;
    const seam = dark ? "rgba(255,255,255,.22)" : "rgba(0,0,0,.16)";
    const base = side === "back" ? shade(hex, -14) : hex;
    return (
      `<svg viewBox="0 0 200 260" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">` +
      `<defs><linearGradient id="${id}" x1="0" x2="1" y1="0" y2="0">` +
      `<stop offset="0" stop-color="#000" stop-opacity=".16"/><stop offset=".35" stop-color="#fff" stop-opacity=".10"/>` +
      `<stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></linearGradient></defs>` +
      `<path d="${shape.body}" fill="${base}"/>` +
      (side === "front" ? shape.extra(seam) : "") +
      `<path d="${shape.body}" fill="url(#${id})" stroke="${seam}" stroke-width="1.5"/>` +
      `</svg>`
    );
  };
  window.GARMENT_TYPES = Object.keys(SHAPES);
})();
