// GUNS : démo faite à partir de photos du magasin (étagères de baskets), décembre 2026.
// Baskets seulement. Les paires sont détourées des photos (pipeline/isoler.py, segments.json) : ce sont les vraies paires du mur.
// Ni prix, ni tailles, ni marques : rien n'est inventé. Le gérant renomme et complète dans l'espace gérant.
// À vérifier avec la boutique avant toute mise en ligne : que chaque modèle présenté est authentique.
(function () {
  const pair = (id, name, cat, extra = {}) => ({ id, name, cat, type: "shoes", price: null, colors: [], sizes: [],
    photo: `img/${id}.png`, cutout: true, noHook: true, ...extra });
  window.BOUTIQUE_DEMO = {
    shop: {
      id: "guns",
      mockup: true, // pas encore validé par la boutique : bandeau « maquette » et commandes désactivées
      name: "GUNS",
      display: "etagere", // baskets posées sur une étagère lumineuse, comme dans le magasin
      tagline: { fr: "", ar: "", en: "" },
      instagram: "",
      whatsapp: "",
      currency: "DA",
      cover: "img/mur.jpg",
      theme: {
        bg: "#f5f4f0", paper: "#ffffff", ink: "#111111", accent: "#111111",
        font: "'Montserrat', 'Helvetica Neue', Arial, sans-serif",
        fontCss: "https://fonts.googleapis.com/css2?family=Montserrat:wght@600;800&display=swap",
      },
    },
    items: [
      pair("superstar-noire", "Basket bout coque noire", "retro", { isNew: true }),
      pair("retro-marine", "Basket rétro daim marine", "retro", { isNew: true }),
      pair("retro-gris-clair", "Basket rétro daim gris clair", "retro"),
      pair("campus-noire", "Basket daim noir & blanc", "retro"),
      pair("suede-rouge", "Basket daim rouge", "daim", { isNew: true }),
      pair("suede-rose", "Basket daim rose poudré", "daim"),
      pair("suede-camel", "Basket daim camel", "daim"),
      pair("suede-lavande", "Basket daim lavande", "daim"),
      pair("suede-marine", "Basket daim bleu nuit", "daim"),
      pair("suede-noire", "Basket daim noire", "daim"),
      pair("trail-blanc-noir", "Basket trail blanc & noir", "trail", { isNew: true }),
      pair("trail-bordeaux", "Basket trail chocolat & blanc", "trail"),
    ],
    outfits: [],
  };
})();
