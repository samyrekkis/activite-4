<!-- gemini-3.5-flash -->
Voici la décomposition technique complète pour reproduire ce site.

---

### 1. Transcription intégrale

* **[00:00 - 00:02]** *Texte écran : "This looks like a 3D website,"*  
  **Voix :** « This looks like a 3D website, »
* **[00:02 - 00:05]** *Texte écran : "but in reality every shirt short AI video"*  
  **Voix :** « ...but in reality, every shirt is just a short AI video. »
* **[00:05 - 00:06]** *Texte écran : "how it."* (Profil @AmirMushich)  
  **Voix :** « Here's how Amir built it. »
* **[00:06 - 00:11]** *Texte écran : "generated images shirt, front side."*  
  **Voix :** « First, he generated two matching images of a shirt, one from the front and one from the side. »
* **[00:12 - 00:16]** *Texte écran : "video generated between"*  
  **Voix :** « Next, he gave both to an AI video model, and it generated a clean turn between them. »
* **[00:16 - 00:21]** *Texte écran : "video and which when it!"*  
  **Voix :** « Then he split that video into frames, and the code just picks which one to show when you hover it! »
* **[00:21 - 00:23]** *Texte écran : "design breakdown"*  
  **Voix :** « That's it! Follow for more design breakdowns. »

---

### 2. Écrans & UI (Analyse de la version mobile)

#### Layout Général
* **Fond :** Gris clair / Beige très pâle (`#F5F4F0`).
* **Header (haut) :**
  * Menu burger (gauche), Logo `MOLIMAO` (centre, typographie bold avec étoile `✦`), `Shop ↗` (droite).
  * Sous-header : `ON THE RAIL | MOLIMAO / SARAJEVO` (interlettrage large, majuscules).
* **Zone centrale (60% hauteur) :**
  * Barre de penderie métallique fixée horizontalement avec fixations murales visibles.
  * Cintres en bois suspendus supportant les vêtements (détourés, ombre portée douce).
* **Information Produit (bas) :**
  * Titre produit (`Borovi`, `Grapes`, `FORORA — REIGN`) : Serif élégante, centré.
  * Instruction : `Swipe to browse. Tap to explore.` (Sans-serif, gris secondaire `#666666`).
  * Navigation : Flèche gauche `←`, Compteur `06 / 10`, Flèche droite `→`.
  * Bouton CTA : Rectangle arrondi blanc (`#FFFFFF`), bordure fine, texte `Explore Molimao ↗`.
* **Footer sticky :**
  * Bandeau orange vif (`#E05328`), texte blanc : `From Sarajevo, with love. ✦ Designed & produced in BiH.`.

---

### 3. Animations & Interactions

* **Scrubbing de rotation (360° / 180°) :**
  * **Déclencheur :** Glissé horizontal (`touchmove`) ou survol (`mousemove`).
  * **Comportement :** Mappe la position X du pointeur sur l'index de la séquence d'images (ex: 30 frames). Affiche l'image correspondante en instantané (1:1).
* **Déplacement sur le rail (Carrousel) :**
  * **Déclencheur :** Clic sur flèches `←`/`→` ou swipe horizontal fort.
  * **Comportement :** Translation X de l'ensemble des cintres. Le produit actif passe à l'échelle `1.0`, les produits adjacents réduisent à `~0.7` avec une légère opacité.
* **Inertie :** Léger effet de ressort (`cubic-bezier(0.25, 1, 0.5, 1)`) à la fin du mouvement de rotation/glissement.

---

### 4. Fabrication technique (Méthode IA + Front-end)

1. **Génération d'images (IA Image) :** Génération de 2 visuels du produit (Vue face + Vue profil strict) avec un prompt identique pour conserver la cohérence du vêtement.
2. **Interpolation vidéo (IA Vidéo) :** Import des 2 images dans un modèle vidéo IA (ex: Luma / Runway / Kling) pour générer une rotation fluide sur fond vert/neutre.
3. **Extraction de frames :** Découpage de la vidéo en une séquence d'images PNG détourées (Sprite sheet ou dossier de 30 images).
4. **Intégration Front-end :**
   * Chargement de la séquence en mémoire / Canvas HTML5.
   * Calcul : `frameIndex = Math.floor((currentX / totalWidth) * totalFrames)`.
   * Mise à jour du canvas ou du `src` de l'image au mouvement du doigt/curseur.

---

### 5. TOP 10 Détails à reproduire (Finition Haut de Gamme)

1. **Couleur de fond signature :** Teinte off-white/crème (`#F5F4F0`) plutôt qu'un blanc pur.
2. **Barre de penderie photoréaliste :** Texture métallique avec ombres portées sous le rail.
3. **Cintres réalistes :** Modèle de cintre en bois fixe supportant chaque vêtement.
4. **Ombres portées douces :** Ombre portée (`box-shadow` / `filter: drop-shadow`) sous les vêtements pour créer du relief.
5. **Fluidité du scrubbing (30 FPS minimum) :** Préchargement (`preload`) de toutes les frames pour éviter tout délai au glissement.
6. **Typographie contrastée :** Association d'un titre Serif classique et d'une sous-typographie Sans-serif moderne.
7. **Bouton pill-shape :** Bouton blanc aux angles très arrondis avec micro-flèche `↗`.
8. **Compteur de carrousel épuré :** Format `06 / 10` avec zéro initial.
9. **Bandeau de réassurance orange :** Barre fixe en bas d'écran créant un contraste visuel fort.
10. **Effet de profondeur (Scale & Opacity) :** Réduction de taille des articles non sélectionnés situés sur les côtés du rail.