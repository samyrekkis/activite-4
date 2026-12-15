# Boutiques de vêtements : prototype (même concept que Carta 3D)

Un site par boutique où les **articles** remplacent les plats de la carte. Le gérant gère tout depuis son téléphone.

## Ce qui est prêt

| Partie | Fichier | État |
|---|---|---|
| Site client : portant animé, tenues, catalogue | `site/index.html`, `site/client.js` | prototype qui marche (articles d'exemple dessinés) |
| Fiche article : rotation au doigt (face/dos ou vidéo IA), couleurs, tailles | `site/client.js` | marche |
| Tenues : un point par pièce → fiche de l'article seul ; « Prendre toute la tenue » | `site/client.js` | marche |
| Commande WhatsApp (article seul ou tenue complète, avec les tailles) | `site/client.js` | marche (numéro à saisir dans l'éditeur) |
| FR / عربي / EN, avec le site en RTL pour l'arabe | `site/i18n.js` | marche |
| Éditeur du gérant : photo, prix, tailles, couleurs, **épuisé** (global ou par taille) | `site/index.html#gerant`, `site/editor.js` | marche (enregistré dans le navigateur) |
| Éditeur de tenues : pièces, pièce principale ★, photo portée + placement des points | `site/editor.js` | marche |
| Fiche photo pour le gérant | onglet Photos de l'éditeur | prête |
| Circuit photo IA : studio (Gemini) → détourage (rembg) → vidéo qui tourne (Veo) | `pipeline/photo-ia.mjs` | détourage testé ; Gemini et Veo **non testés** (pas de clé dans la session cloud) |

## Règles de stock

- Interrupteur **Épuisé** sur un article : il disparaît du portant, du catalogue et des tenues.
- Taille barrée : elle n'est plus proposée. Un article sans aucune taille disponible est traité comme épuisé.
- Tenue : si la **pièce principale ★** est épuisée, la tenue se cache. Une autre pièce épuisée reste visible en gris et sort de « Prendre toute la tenue ».
- Un article supprimé est aussi retiré des tenues (pour une rupture, préférer l'interrupteur).

## Lancer le prototype

```bash
cd boutique/site && python3 -m http.server 8765
# client : http://localhost:8765/   gérant : http://localhost:8765/#gerant
# plusieurs boutiques : ?b=<id> (ex. index.html?b=boutique-kouba)
```

Le site et l'espace gérant sont dans la même page (`#gerant`), et le site suit les changements du gérant en direct, même dans un autre onglet.
Les pages intégrées (claude.ai) refusent `confirm()`, les téléchargements et `window.open` : les suppressions demandent un 2e appui, l'export copie les données, et les boutons WhatsApp sont de vrais liens.

## Circuit photo IA

```bash
cd boutique/pipeline && npm install
pip install "rembg[cpu,cli]"          # détourage local, gratuit (télécharge un modèle de 170 Mo la 1re fois)
node photo-ia.mjs photo.jpg --id pull-ecru                 # studio + détourage + planche avant/après
node photo-ia.mjs photo.jpg --dos dos.jpg --id pull-ecru   # + face arrière
node photo-ia.mjs photo.jpg --id pull-ecru --video         # + vidéo qui tourne (Veo, payant à chaque vidéo)
node photo-ia.mjs photo.jpg --id pull-ecru --sans-ia       # détourage seul, sans clé
```

Sorties dans `boutique/out/<id>/` (hors git) : `studio.png`, `detoure.png`, `tourne.mp4` (une image clé par image, pour pouvoir la faire défiler au doigt), `avant-apres.jpg` et `article.json`.
**Le gérant valide `avant-apres.jpg` avant la mise en ligne** : l'IA peut changer un logo, une couleur ou une poche.

Clé : `GEMINI_API_KEY` dans le `.env` à la racine du dépôt. Les noms de modèles se changent avec `GEMINI_IMAGE_MODEL` et `GEMINI_VIDEO_MODEL` ; si un modèle n'existe pas, le script affiche ceux que la clé peut utiliser.

## Reste à faire

1. Tester Gemini et Veo sur 2 ou 3 vraies photos de vêtements, puis régler les prompts.
2. Brancher sur le Worker Cloudflare de Carta 3D : stockage par boutique, photos envoyées au serveur au lieu du navigateur, traitement IA lancé depuis l'éditeur avec l'écran avant/après, chatbot, suivi des démos.
3. Traduction automatique des noms et de la phrase d'accueil (comme la carte en arabe de Carta 3D).
4. Boutiques pilotes, puis liste de prospection (comme `contacts-trouves.json`).

## Une boutique réelle

```bash
cd boutique
python3 -I shops/<boutique>/prepare.py <captures> shops/<boutique>/img   # photos (hors git : dépôt public)
node build.mjs <boutique>                                                # → dist/<boutique>/
```

`shops/<boutique>/data.js` décrit la boutique : nom, Instagram, bandeau (`cover`), couleurs et police (`theme`), articles et tenues.
Une tenue avec `photo` utilise les `pins` (position 0 à 1 de chaque pièce sur la photo).
Un article sans `price` affiche « Prix en message » : le message WhatsApp demande alors le prix.
Un article sans `cutout: true` est une photo rectangulaire, accrochée au portant par une pince ; une photo détourée par le circuit IA est accrochée au cintre.

Première boutique : **TCHIKI** (`shops/tchiki/`), faite à partir de ses publications Instagram. Ni prix ni tailles dans ses posts, donc aucun n'est inventé.
