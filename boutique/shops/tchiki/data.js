// TCHIKI (@tchiki.mode) : démo faite à partir de ses publications Instagram de décembre 2026.
// Ni prix ni tailles dans ses posts : rien n'est inventé, le site affiche « Prix en message »
// et le message WhatsApp demande le prix. Le gérant les remplit dans l'espace gérant.
// Noms d'articles descriptifs (pas de marques). Images : prepare.py → img/.
(function () {
  const item = (id, name, cat, extra = {}) => ({ id, name, cat, type: "tee", price: null, colors: [], sizes: [], photo: `img/${id}.jpg`, ...extra });
  window.BOUTIQUE_DEMO = {
    shop: {
      id: "tchiki",
      mockup: true, // pas encore validé par la boutique : bandeau « maquette » et commandes désactivées
      name: "TCHIKI",
      tagline: { fr: "Nouvelle arrivage · Mrahba bikom", ar: "وصل جديد · مرحبا بيكم", en: "New arrivals · Mrahba bikom" },
      instagram: "tchiki.mode",
      whatsapp: "",
      delivery: true, // « Livraison par tt » dans chaque post
      currency: "DA",
      cover: "img/facade.jpg",
      theme: {
        bg: "#f3f2ef", paper: "#ffffff", ink: "#141414", accent: "#1f3d8f", // le bleu du fauteuil de leurs photos
        font: "'Montserrat', 'Helvetica Neue', Arial, sans-serif",
        fontCss: "https://fonts.googleapis.com/css2?family=Montserrat:wght@600;800&display=swap",
      },
    },
    items: [
      item("pull-gris-grosse-maille", "Pull grosse maille gris", "haut", { isNew: true }),
      item("pull-beige", "Pull maille beige", "haut", { isNew: true }),
      item("pull-marron", "Pull maille marron", "haut", { isNew: true }),
      item("pull-anthracite", "Pull maille anthracite", "haut", { isNew: true }),
      item("pull-raye-marine", "Pull rayé marine", "haut"),
      item("pull-raye-vert", "Pull rayé vert", "haut"),
      item("veste-zippee-grise", "Veste zippée col chemise", "veste", { isNew: true }),
      item("doudoune", "Doudoune courte", "veste"),
      item("ensemble-creme", "Ensemble molleton crème", "ensemble"),
      item("tshirt-imprime", "T-shirt imprimé écru", "haut"),
      item("jogging-gris", "Jogging gris chiné", "bas"),
      item("jean-effiloche", "Jean délavé effiloché", "bas", { photo: "img/jean-effiloche.png", cutout: true, noHook: true }),
      item("jean-noir", "Jean noir délavé", "bas"),
      item("jean-clair", "Jean bleu clair", "bas"),
      item("jean-brut", "Jean brut", "bas"),
      item("baskets-noires", "Baskets noires", "chaussures", { photo: "img/baskets-noires.png", cutout: true, noHook: true }),
      item("baskets-blanches", "Baskets blanches", "chaussures", { photo: "img/baskets-blanches.png", cutout: true, noHook: true }),
      item("baskets-camel", "Baskets blanc & camel", "chaussures", { photo: "img/baskets-camel.png", cutout: true, noHook: true }),
      item("baskets-noir-blanc", "Baskets noir & blanc", "chaussures", { photo: "img/baskets-noir-blanc.png", cutout: true, noHook: true }),
      item("bonnet-marine", "Bonnet bleu marine", "accessoires", { photo: "img/bonnet-marine.png", cutout: true, noHook: true }),
      item("lunettes-miroir", "Lunettes verres miroir", "accessoires", { photo: "img/lunettes-miroir.png", cutout: true, noHook: true }),
      item("lunettes-noires", "Lunettes aviateur noires", "accessoires", { photo: "img/lunettes-noires.png", cutout: true, noHook: true }),
    ],
    // Photos des tenues : leurs flat-lays. pins : position de chaque pièce (0 à 1) sur la photo.
    outfits: [
      { id: "look-gris", title: "Gris & bleu nuit", photo: "img/look-gris.jpg", main: "pull-gris-grosse-maille",
        items: ["pull-gris-grosse-maille", "jean-effiloche", "baskets-noires", "bonnet-marine", "lunettes-miroir"],
        pins: { "pull-gris-grosse-maille": [0.36, 0.42], "jean-effiloche": [0.09, 0.52], "baskets-noires": [0.62, 0.6], "bonnet-marine": [0.77, 0.37], "lunettes-miroir": [0.38, 0.3] } },
      { id: "look-beige", title: "Beige old money", photo: "img/look-beige.jpg", main: "pull-beige",
        items: ["pull-beige", "jean-noir", "baskets-blanches", "lunettes-noires"],
        pins: { "pull-beige": [0.78, 0.55], "jean-noir": [0.13, 0.62], "baskets-blanches": [0.48, 0.67], "lunettes-noires": [0.77, 0.45] } },
      { id: "look-zip", title: "Ensemble zippé gris", photo: "img/look-zip.jpg", main: "veste-zippee-grise",
        items: ["veste-zippee-grise", "tshirt-imprime", "jogging-gris", "baskets-noir-blanc"],
        pins: { "veste-zippee-grise": [0.82, 0.42], "tshirt-imprime": [0.56, 0.4], "jogging-gris": [0.16, 0.64], "baskets-noir-blanc": [0.46, 0.72] } },
      { id: "look-marron", title: "Marron & délavé", photo: "img/look-marron.jpg", main: "pull-marron",
        items: ["pull-marron", "jean-clair", "baskets-camel"],
        pins: { "pull-marron": [0.8, 0.6], "jean-clair": [0.13, 0.54], "baskets-camel": [0.68, 0.74] } },
      { id: "look-anthracite", title: "Anthracite classique", photo: "img/look-anthracite.jpg", main: "pull-anthracite",
        items: ["pull-anthracite", "jean-brut", "baskets-blanches"],
        pins: { "pull-anthracite": [0.86, 0.45], "jean-brut": [0.07, 0.6], "baskets-blanches": [0.5, 0.6] } },
      { id: "look-rayures", title: "Rayures d'hiver", photo: "img/look-rayures.jpg", main: "pull-raye-marine",
        items: ["pull-raye-marine", "pull-raye-vert"],
        pins: { "pull-raye-marine": [0.22, 0.64], "pull-raye-vert": [0.6, 0.42] } },
      { id: "look-boutique", title: "Devant la boutique", photo: "img/look-boutique.jpg", main: "ensemble-creme",
        items: ["ensemble-creme", "doudoune", "veste-zippee-grise", "jogging-gris"],
        pins: { "doudoune": [0.19, 0.44], "ensemble-creme": [0.4, 0.55], "veste-zippee-grise": [0.7, 0.47], "jogging-gris": [0.71, 0.75] } },
    ],
  };
})();
