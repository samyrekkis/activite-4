#!/usr/bin/env node
// Assemble le site d'une boutique : node build.mjs <boutique>  →  dist/<boutique>/
// Le code vient de site/, les données de shops/<boutique>/data.js (servies comme data/demo.js), les images de shops/<boutique>/img/.
import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const shop = process.argv[2];
const src = join(here, "shops", shop || "");
if (!shop || !existsSync(join(src, "data.js"))) {
  console.error("Usage : node build.mjs <boutique>   (il faut shops/<boutique>/data.js)");
  process.exit(1);
}
const out = join(here, "dist", shop);
rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, "data"), { recursive: true });
for (const f of ["index.html", "app.css", "vitrine.css", "garments.js", "i18n.js", "store.js", "client.js", "editor.js"]) cpSync(join(here, "site", f), join(out, f));
cpSync(join(src, "data.js"), join(out, "data", "demo.js"));
if (existsSync(join(src, "img"))) cpSync(join(src, "img"), join(out, "img"), { recursive: true });
// Détourages (pipeline/isoler.py) : servis à côté des photos, en PNG transparent.
if (existsSync(join(src, "cut"))) cpSync(join(src, "cut"), join(out, "img"), { recursive: true });
console.log(`Site de « ${shop} » prêt : ${out}`);
