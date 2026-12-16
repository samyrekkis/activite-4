#!/usr/bin/env node
// Circuit photo d'un article :
//   1. photo brute du gérant → photo studio verticale (Gemini image), vêtement inchangé
//   2. détourage (rembg, local et gratuit) → PNG transparent pour le portant
//   3. option --video : vidéo où le vêtement tourne de face à profil (Veo), puis
//      ré-encodage « toutes images clés » pour que le site puisse la faire défiler au doigt
//   4. planche avant / après, que le gérant valide avant la mise en ligne
//
// Usage :
//   node photo-ia.mjs <photo.jpg> [--dos <photo-dos.jpg>] [--id pull-ecru] [--video] [--sans-ia] [--out dossier]
//                     [--quoi "the brown knit sweater"] [--pose cintre|pince]
//   --quoi : l'article à garder quand la photo en montre plusieurs (tenue posée, main, fauteuil…)
//   --pose : cintre (hauts, vestes, défaut) ou pince (pantalons, suspendus par la taille)
// Clé : GEMINI_API_KEY (variable d'environnement ou fichier .env à la racine du dépôt).
// Modèles : GEMINI_IMAGE_MODEL et GEMINI_VIDEO_MODEL (listes séparées par des virgules, essayées dans l'ordre).

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, extname, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const used = new Set(["--dos", "--id", "--out", "--quoi", "--pose"].flatMap((n) => { const i = args.indexOf(n); return i >= 0 ? [i, i + 1] : []; }));
const input = args.find((a, i) => !a.startsWith("--") && !used.has(i));
if (!input || !existsSync(input)) {
  console.error("Usage : node photo-ia.mjs <photo.jpg> [--dos <photo>] [--id nom] [--video] [--sans-ia] [--out dossier]");
  process.exit(1);
}
const back = opt("--dos");
const id = opt("--id") || basename(input, extname(input)).toLowerCase().replace(/[^a-z0-9]+/g, "-");
const outDir = resolve(opt("--out") || join(here, "..", "out", id));
mkdirSync(outDir, { recursive: true });

// .env de la racine du dépôt (même clé que la critique des Reels)
for (const f of [join(here, "..", "..", ".env"), join(here, ".env")]) {
  if (!existsSync(f)) continue;
  for (const line of readFileSync(f, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

const mime = (f) => ({ ".png": "image/png", ".webp": "image/webp", ".heic": "image/heic" }[extname(f).toLowerCase()] || "image/jpeg");
const b64 = (f) => readFileSync(f).toString("base64");
const run = (cmd, a) => {
  const r = spawnSync(cmd, a, { stdio: ["ignore", "ignore", "pipe"] });
  if (r.status !== 0) throw new Error(`${cmd} a échoué : ${r.stderr?.toString().slice(-400)}`);
};

const quoi = opt("--quoi");
const HANG = {
  cintre: "Show it hanging on a simple light wooden hanger, front view, centred and perfectly straight, the whole garment visible with some margin around it.",
  pince: "Show it hanging full-length from a simple wooden trouser hanger with clips at the waistband, front view, legs straight down, centred, the whole garment visible with some margin around it.",
}[opt("--pose") || "cintre"];
const STUDIO_PROMPT = `Product photo for an online clothing store.
${quoi ? `The photo may show several items, hands or furniture: use ONLY ${quoi}. Ignore everything else. If part of it is hidden or folded, complete it plausibly in the same style, without inventing logos or prints.\n` : ""}Keep EXACTLY the same garment as in the photo: same colour and shade, same fabric and texture, same logos, prints, labels, buttons, zips, pockets, seams and proportions. Do not add, remove or "improve" any detail.
${HANG}
Seamless warm light-grey studio background (#ECE8E1), soft even daylight, a faint natural shadow. Vertical 3:4 framing.
No person, no mannequin, no hands, no text, no watermark.`;

const VIDEO_PROMPT = `The garment hangs still on its hanger in the studio. It slowly and smoothly rotates on the spot, from the front view to a strict side profile, at a constant speed.
The camera does not move. The background, the light and the garment itself stay exactly the same: same colour, same logos, same details. No person, no hands, no text.`;

async function client() {
  if (!process.env.GEMINI_API_KEY) {
    console.error("GEMINI_API_KEY manquante : ajoute-la au .env (https://aistudio.google.com/apikey), ou lance avec --sans-ia pour le détourage seul.");
    process.exit(2);
  }
  const { GoogleGenAI } = await import("@google/genai");
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
}

// Essaie chaque modèle de la liste ; si aucun n'existe, affiche ceux que la clé peut utiliser.
async function tryModels(ai, list, fn, kind) {
  let last;
  for (const model of list) {
    try { return { model, result: await fn(model) }; }
    catch (e) {
      last = e;
      const status = e.status || (String(e.message).match(/"code":\s*(\d+)/) || [])[1];
      console.warn(`  ${model} : ${status || ""} ${String(e.message).slice(0, 160)}`);
      if (![404, 429, 503, "404", "429", "503"].includes(status)) break;
    }
  }
  try {
    const names = [];
    for await (const m of await ai.models.list()) if (kind.test(m.name)) names.push(m.name.replace("models/", ""));
    if (names.length) console.error(`Modèles disponibles avec cette clé : ${names.join(", ")}`);
  } catch { /* pas grave */ }
  throw last;
}

async function studio(ai, file, outFile) {
  const list = (process.env.GEMINI_IMAGE_MODEL || "gemini-3-pro-image-preview,gemini-2.5-flash-image").split(",").map((s) => s.trim());
  const { model, result } = await tryModels(ai, list, (model) => ai.models.generateContent({
    model,
    contents: [{ role: "user", parts: [{ inlineData: { mimeType: mime(file), data: b64(file) } }, { text: STUDIO_PROMPT }] }],
    config: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: "3:4" } },
  }), /image/i);
  const part = result.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
  if (!part) throw new Error(`${model} n'a pas renvoyé d'image (${result.candidates?.[0]?.finishReason || "raison inconnue"}).`);
  writeFileSync(outFile, Buffer.from(part.inlineData.data, "base64"));
  console.log(`  studio : ${outFile} (${model})`);
}

async function video(ai, imageFile, outFile) {
  const list = (process.env.GEMINI_VIDEO_MODEL || "veo-3.1-fast-generate-preview,veo-3.0-fast-generate-001").split(",").map((s) => s.trim());
  const { model, result } = await tryModels(ai, list, (model) => ai.models.generateVideos({
    model,
    prompt: VIDEO_PROMPT,
    image: { imageBytes: b64(imageFile), mimeType: mime(imageFile) },
    config: { numberOfVideos: 1, aspectRatio: "9:16", durationSeconds: Number(process.env.VEO_SECONDS || 4), negativePrompt: "person, hands, text, logo change, colour change, camera movement" },
  }), /veo/i);
  let op = result;
  process.stdout.write(`  vidéo (${model}) : génération`);
  while (!op.done) {
    await new Promise((r) => setTimeout(r, 10000));
    process.stdout.write(".");
    op = await ai.operations.getVideosOperation({ operation: op });
  }
  console.log("");
  if (op.error) throw new Error(`Veo : ${JSON.stringify(op.error)}`);
  const vid = op.response?.generatedVideos?.[0]?.video;
  if (!vid) throw new Error(`Veo n'a pas renvoyé de vidéo (filtrées : ${op.response?.raiMediaFilteredCount ?? "?"}).`);
  const raw = outFile.replace(/\.mp4$/, "-brut.mp4");
  if (vid.videoBytes) writeFileSync(raw, Buffer.from(vid.videoBytes, "base64"));
  else await ai.files.download({ file: vid, downloadPath: raw });
  // Une image clé par image : le site peut sauter à n'importe quel instant sans saccade quand on glisse.
  run("ffmpeg", ["-y", "-v", "error", "-i", raw, "-an", "-vf", "scale=720:-2", "-c:v", "libx264", "-preset", "slow", "-crf", "22", "-g", "1", "-pix_fmt", "yuv420p", "-movflags", "+faststart", outFile]);
  console.log(`  vidéo : ${outFile}`);
}

const finish = (...a) => run("python3", ["-I", join(here, "finish.py"), ...a]);

function cutout(inFile, outFile) {
  run("rembg", ["i", inFile, outFile]);
  finish("frame", outFile);
  console.log(`  détourage : ${outFile}`);
}

// Planche « avant / après » (photo brute | photo studio | détourage sur le fond du site).
function compare(files, outFile) {
  finish("compare", outFile, ...files);
  console.log(`  avant / après : ${outFile}`);
}

const t0 = Date.now();
console.log(`Article « ${id} » → ${outDir}`);
const studioFile = join(outDir, "studio.png");
const studioBack = join(outDir, "studio-dos.png");
const cutFile = join(outDir, "detoure.png");
const videoFile = join(outDir, "tourne.mp4");

let ai = null;
if (!flag("--sans-ia")) {
  ai = await client();
  await studio(ai, input, studioFile);
  if (back) await studio(ai, back, studioBack);
}
const base = flag("--sans-ia") ? input : studioFile;
cutout(base, cutFile);
if (back && !flag("--sans-ia")) cutout(studioBack, join(outDir, "detoure-dos.png"));
compare(flag("--sans-ia") ? [input, cutFile] : [input, studioFile, cutFile], join(outDir, "avant-apres.jpg"));
if (flag("--video")) {
  if (!ai) ai = await client();
  await video(ai, base, videoFile);
}

const fiche = {
  id,
  photo: "detoure.png",
  cutout: true, // photo détourée : le site l'accroche au cintre et peut la faire tourner
  ...(back && !flag("--sans-ia") ? { photoBack: "detoure-dos.png" } : {}),
  ...(flag("--video") ? { video: "tourne.mp4" } : {}),
  aValider: true, // le gérant regarde avant-apres.jpg et confirme : couleur, logo, détails identiques
};
writeFileSync(join(outDir, "article.json"), JSON.stringify(fiche, null, 2));
console.log(`Terminé en ${Math.round((Date.now() - t0) / 1000)} s. À valider : ${join(outDir, "avant-apres.jpg")}`);
