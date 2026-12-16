<!-- gemini-3.5-flash -->
Voici l'analyse technique et le breakdown du site "Carusel" présenté dans la vidéo.

---

### 1. Transcription intégrale & Textes

* **00:00 - 00:05** | *Voix & Texte :* "Same page. Same code. Desktop. Phone. No framework."
* **00:06 - 00:11** | *Voix & Texte :* "One page, two layouts."
  * *Code écran :* `mode = 'ring'` (3D ring, facing camera) / `mode = 'scroll'` (pinned section, scroll walks line).
* **00:12 - 00:19** | *Voix & Texte :* "Tap a pin. Six full-length models. Tap the front look, opens with three numbered pins. Tap a pin and you meet the piece."
  * *Code écran :* `"pin": [0.40, 0.33]` -> `"Cropped Zip Hoodie"`.
* **00:20 - 00:28** | *Voix & Texte :* "Plain HTML, CSS, JavaScript on Vite. The carousel is a single custom element with its own spring physics."
  * *Code écran :* `class RunwaySection extends HTMLElement`, `K = 95`, `C = 2 * Math.sqrt(f[0])` (critical damping: no bounce).
* **00:29 - 00:38** | *Voix & Texte :* "Under the surface, every price, line of copy, and pin position lives in one JSON file. A small generator turns that file into the page."
  * *Texte écran :* `content/site.json` -> `scripts/build-site.mjs` -> `index.html` (106 KB). "One file. Zero disagreements."
* **00:39 - 00:48** | *Voix & Texte :* "One paragraph. One paragraph tells the model to copy the camera, scale, and light, but not the person. Makes six separate images look like one photoshoot."
* **00:49 - 00:57** | *Voix & Texte :* "The review sheet. A script draws a review sheet. Black dots are pins, red boxes are thumbnail crops. Change two numbers and export again."
* **00:58 - 01:04** | *Voix & Texte :* "Carusel and my other workflows are in the AI WebForge system. Comment SITE and I'll send you the link."

---

### 2. Analyse UI & Direction Artistique

#### Mise en page
* **Desktop (`mode = 'ring'`) :** Layout carrousel 3D circulaire. Modèle central sélectionné, tiroir latéral droit à 30% de la largeur pour les détails du produit.
* **Mobile (`mode = 'scroll'`) :** Layout horizontal/diagonal avec section épinglée au scroll. Panneau produit rétracté en bas (bottom sheet).

#### Typographie & Couleurs
* **Titres :** Serif élégant (ex: *Playfair Display* / *Editorial New*), grand corps, faible interlettrage.
* **UI / UI Code :** Monospace propre pour les données (`JetBrains Mono` / `Fira Code`) et Sans-serif minimaliste pour la navigation.
* **Palette :**
  * Fond : Crème / Beige clair (`#F7F5F0`)
  * Texte / UI : Anthracite clair (`#1A1A1A`)
  * Accents / Pins : Blanc et noir pur avec ombres douces.

#### Traitement des Images
* Mannequins de plein pied détourés sur fond studio uniforme (gris très clair / beige).
* Ombre portée douce au sol sous les pieds pour l'ancrage 3D.
* Homogénéité stricte de l'éclairage, de l'échelle et de la hauteur de caméra.

---

### 3. Animations & Interactions

* **Déplacement Carrousel (Scroll / Drag) :**
  * **Physique :** Animation basée sur un ressort amorti (*critically damped spring* : `K=95`).
  * **Comportement :** Aucun rebond (*no overshoot*), arrêt progressif et fluide calqué sur l'inertie de l'utilisateur.
* **Bascule Responsive (Desktop vs Mobile) :**
  * Changement de mode (`ring` vs `scroll`) piloté par CSS / Web Component selon la largeur d'écran, sans réinstancier le DOM.
* **Sélection / Pins :**
  * Clic sur un mannequin -> Rotation/Centrage du modèle + apparition des puces numérotées `(1, 2, 3)` aux coordonnées relatives `[x, y]`.
  * Clic sur une puce -> Zoom fluide sur l'article et ouverture du volet détail.

---

### 4. Architecture Technique (Stack & Workflow)

1. **Framework & Runtime :** Vanilla HTML/CSS/JS compilé via **Vite**. Aucun framework lourd (React/Vue).
2. **Web Component :** Composant custom `<runway-section>` héritant de `HTMLElement` gérant le moteur de rendu canvas/CSS 3D et la physique du ressort.
3. **Pipeline de Données (SSG) :**
   * Source unique : `content/site.json` (prix, textes, coordonnées des pins).
   * Script de build Node : `build-site.mjs` génère un fichier HTML statique unique léger (106 KB).
4. **Génération d'Images IA (Gemini) :**
   * Prompt master verrouillant la caméra, l'éclairage studio et l'échelle, tout en variant uniquement la personne et la tenue.
5. **Tooling / Visual QA :**
   * Script générant une "Review Sheet" superposant les points d'ancrage (points noirs) et les zones de crop (cadres rouges) pour corriger les coordonnées `[x, y]` en direct.

---

### 5. Top 10 détails "Haute Gamme" à reproduire

1. **Physique de ressort sur-mesure :** Amortissement critique sans effet "gadget" ou rebond artificiel.
2. **Homogénéité visuelle IA :** Éclairage et cadrage identiques sur les 6 mannequins.
3. **Ombres au sol dynamiques :** Ancrage 3D réaliste sur le fond crème.
4. **Pins relatifs (`[x, y]`) :** Positionnement précis des hotspots en pourcentage de l'image.
5. **Double layout unifié :** Rendu 3D Ring sur desktop et défilement diagonal fluide sur mobile.
6. **Typographie éditoriale :** Contraste fort entre le titre Serif haut de gamme et l'UI ultra-épurée.
7. **Single Source of Truth :** Fichier `site.json` unique pour éviter tout décalage d'information.
8. **Zéro dépendance lourde :** Web Component natif ultra-rapide (bundle minimal).
9. **Micro-crops automatiques :** Génération automatique des vignettes produits selon les coordonnées du pin.
10. **Transitions de volet fluides :** Glissement doux du panneau d'achat sans bloquer le scroll du carrousel.