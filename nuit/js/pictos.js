/*
  Demande « Habillage Grand vert » : les pictos de catégorie, deux tons, et la table « poste → picto ».

  Un picto code une information, jamais un décor (docs/demandes/habillage-grand-vert.md) :
    nourriture (crêpe, frites, sandwich, gâteau), buvette (gobelet), jeux (chamboule-tout, tombola),
    argent et caisse (tirelire), communication et comptes rendus (mégaphone), événement (ballon).
  Un poste qu'aucun mot de la table ne reconnaît n'a pas de picto : l'écran montre son initiale sur un carré vert pâle.

  Les dessins sont repris à la main de la maquette (Design/explorations/05-grand-vert.html, « Illustration/… »), sur une grille
  de 48 × 48. Deux tons seulement : le vert sapin (--fond-action) et la craie (--fond-craie) ; sur l'aplat vert, le vert devient crème.
  Ce fichier est la seule source des dessins : les fichiers de prototype/pictos/ en sont la copie (un fichier par picto, écrits
  par prototype/outils/pictos.js ; « node prototype/outils/pictos.js --verifier » vérifie qu'ils sont identiques).

  Un picto est toujours à côté du nom qu'il accompagne : il est masqué au lecteur d'écran (fond d'un pseudo-élément, sans texte).
  Aucun mot n'est ajouté à mots.js.
*/
(function (racine) {
  "use strict";

  var VERT = "#0E4F43", CRAIE = "#FFD447", CREME = "#F6F3EC";

  // Chaque dessin : une liste de formes. ton 1 = vert sapin (crème sur l'aplat), ton 2 = craie. trait : un trait de 2,8 au lieu d'un aplat.
  var DESSINS = {
    crepe: [
      { ton: 1, d: "M9 39 L9 11 A28 28 0 0 1 37 39 Z" },
      { ton: 1, trait: true, d: "M9 39 L27 21" },
      { ton: 2, d: "M15.2 24 a1.8 1.8 0 1 0 3.6 0 a1.8 1.8 0 1 0 -3.6 0 ZM20.2 31 a1.8 1.8 0 1 0 3.6 0 a1.8 1.8 0 1 0 -3.6 0 ZM13.2 33 a1.8 1.8 0 1 0 3.6 0 a1.8 1.8 0 1 0 -3.6 0 Z" }
    ],
    ballon: [
      { ton: 1, d: "M24 5 C33 5 38 12 38 19 C38 28 30 33 24 33 C18 33 10 28 10 19 C10 12 15 5 24 5 Z" },
      { ton: 2, d: "M21.5 33 L26.5 33 L24 37 Z" },
      { ton: 1, trait: true, d: "M24 37 C20 40 28 42 24 46" }
    ],
    frites: [
      { ton: 2, d: "M16 22 L14.5 7 L18.5 6.5 L20 22 Z" },
      { ton: 2, d: "M21.5 22 L21.5 4 L25.5 4 L25.5 22 Z" },
      { ton: 2, d: "M27 22 L29 8 L33 8.8 L30.5 22 Z" },
      { ton: 1, d: "M12 21 L36 21 L32 43 L16 43 Z" }
    ],
    sandwich: [
      { ton: 1, d: "M5 23 C5 13 43 13 43 23 Z" },
      { ton: 2, d: "M5 23 L43 23 L43 26 L40 29 L37 26 L34 29 L31 26 L28 29 L25 26 L22 29 L19 26 L16 29 L13 26 L10 29 L7 26 L5 26 Z" },
      { ton: 1, d: "M5 29 L43 29 C43 37 5 37 5 29 Z" }
    ],
    gobelet: [
      { ton: 1, trait: true, d: "M28 12 L33 3" },
      { ton: 1, d: "M13 12 L35 12 L31.5 44 L16.5 44 Z" },
      { ton: 2, d: "M14.6 23 L33.4 23 L32.5 32 L15.5 32 Z" }
    ],
    ticket: [
      { ton: 1, d: "M5 13 H43 V20 A4 4 0 0 0 43 28 V35 H5 V28 A4 4 0 0 0 5 20 Z" },
      { ton: 2, d: "M21.5 24 a5.5 5.5 0 1 0 11.0 0 a5.5 5.5 0 1 0 -11.0 0 Z" },
      { ton: 1, trait: true, d: "M15 15 V33" }
    ],
    chamboule: [
      { ton: 1, d: "M8 33 h9 v10 h-9 ZM19.5 33 h9 v10 h-9 ZM31 33 h9 v10 h-9 Z" },
      { ton: 1, d: "M13.75 21 h9 v10 h-9 ZM25.25 21 h9 v10 h-9 Z" },
      { ton: 1, d: "M19.5 9 h9 v10 h-9 Z" },
      { ton: 2, d: "M34.5 9 a4.5 4.5 0 1 0 9.0 0 a4.5 4.5 0 1 0 -9.0 0 Z" }
    ],
    gateau: [
      { ton: 1, d: "M6 30 L41 19 L41 39 L6 39 Z" },
      { ton: 2, d: "M6 24 L41 13 L41 19 L6 30 Z" },
      { ton: 2, d: "M27.8 10.5 a3.2 3.2 0 1 0 6.4 0 a3.2 3.2 0 1 0 -6.4 0 Z" }
    ],
    tirelire: [
      { ton: 1, d: "M14 16 L12.5 8 L20 12.5 Z" },
      { ton: 1, d: "M8 26 C8 17 17 12.5 26 12.5 C35 12.5 41 18 41 26 C41 31 38 35 34 36.5 L34 42 L29 42 L29 38.5 L20 38.5 L20 42 L15 42 L15 36 C11 34 8 30.5 8 26 Z" },
      { ton: 2, d: "M21 15.5 h9 v2.6 h-9 Z" },
      { ton: 2, d: "M14.2 23 a1.8 1.8 0 1 0 3.6 0 a1.8 1.8 0 1 0 -3.6 0 Z" }
    ],
    megaphone: [
      { ton: 1, d: "M7 19 L7 30 L14 30 L33 40 L33 9 L14 19 Z" },
      { ton: 2, d: "M13.5 30 L16 39 L21 39 L19.5 32.5 Z" },
      { ton: 1, trait: true, d: "M37.5 17 L43 13.5" },
      { ton: 1, trait: true, d: "M38.5 24.5 L45 24.5" },
      { ton: 1, trait: true, d: "M37.5 32 L43 35.5" }
    ],
    // Grand vert, 2ᵉ passe : les trois pictos des postes du vide-grenier, dessinés par la direction artistique dans le style de la
    // maquette (Design/explorations/cible-grand-vert.html, « p-table », « p-main », « p-carton »).
    table: [
      { ton: 1, d: "M4 14 H44 V20 H4 Z" },
      { ton: 2, d: "M7 20 H41 V26 H7 Z" },
      { ton: 1, d: "M9 26 H13 V43 H9 Z M35 26 H39 V43 H35 Z" },
      { ton: 1, trait: true, d: "M13 35 H35" }
    ],
    main: [
      { ton: 1, d: "M13.5 26 V15 a2.25 2.25 0 0 1 4.5 0 V26 Z" },
      { ton: 1, d: "M19 25 V10 a2.25 2.25 0 0 1 4.5 0 V25 Z" },
      { ton: 1, d: "M24.5 25 V11 a2.25 2.25 0 0 1 4.5 0 V25 Z" },
      { ton: 1, d: "M30 27 V15.5 a2.25 2.25 0 0 1 4.5 0 V27 Z" },
      { ton: 1, d: "M13.5 24 H34.5 V32 C34.5 38 30 41.5 24 41.5 C18 41.5 13.5 38 13.5 32 Z" },
      { ton: 1, d: "M15 33 L7.5 25.5 A2.4 2.4 0 0 1 10.9 22.1 L16.5 27.5 Z" },
      { ton: 2, d: "M17 40 H31 V46 H17 Z" },
      { ton: 1, trait: true, d: "M38.5 9 Q42.5 12 42.5 17.5" },
      { ton: 1, trait: true, d: "M41.5 3.5 Q46 8.5 46 16" }
    ],
    carton: [
      { ton: 1, d: "M8 20 H40 V43 H8 Z" },
      { ton: 1, d: "M8 20 L3 12 H20 L24 20 Z" },
      { ton: 1, d: "M40 20 L45 12 H28 L24 20 Z" },
      { ton: 2, d: "M17 27 H31 V33 H17 Z" }
    ]
  };

  // La table « poste → picto ». Un mot du nom du poste, sans accent ni majuscule, qui commence par l'un de ces mots (« crêpes »
  // commence par « crepe »), ou qui l'est tout entier quand il est marqué « = » (« bar », pas « barbecue »). Seulement les
  // correspondances évidentes ; tout autre poste a son initiale.
  var TABLE = [
    { picto: "gobelet", mots: ["buvette", "boisson", "=bar", "=cafe"] },
    { picto: "crepe", mots: ["crepe"] },
    { picto: "frites", mots: ["frite"] },
    { picto: "sandwich", mots: ["sandwich"] },
    { picto: "gateau", mots: ["gateau"] },
    { picto: "ticket", mots: ["tombola"] },
    { picto: "chamboule", mots: ["chamboule"] },
    { picto: "tirelire", mots: ["caisse"] },
    { picto: "megaphone", mots: ["communication"] },
    // Grand vert, 2ᵉ passe : les postes du vide-grenier.
    { picto: "table", mots: ["installation"] },
    { picto: "main", mots: ["accueil"] },
    { picto: "carton", mots: ["rangement"] }
  ];

  function sansAccent(s) {
    return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  }
  function motsDe(nom) { return sansAccent(nom).split(/[^a-z0-9]+/).filter(Boolean); }

  // Le picto d'un poste, d'après les mots de son nom ; null si aucun mot de la table ne le reconnaît.
  function pictoDuPoste(nom) {
    var mots = motsDe(nom);
    for (var i = 0; i < TABLE.length; i++) {
      for (var j = 0; j < TABLE[i].mots.length; j++) {
        var cle = TABLE[i].mots[j], exact = cle.charAt(0) === "=", m = exact ? cle.slice(1) : cle;
        if (mots.some(function (x) { return exact ? x === m : x.indexOf(m) === 0; })) { return TABLE[i].picto; }
      }
    }
    return null;
  }

  // L'initiale d'un poste sans picto : la première lettre ou le premier chiffre de son nom, en capitale.
  function initiale(nom) {
    var m = /[0-9A-Za-zÀ-ÖØ-öø-ÿ]/.exec(String(nom || ""));
    return m ? m[0].toUpperCase() : "";
  }

  // Le dessin en SVG. sur : "papier" (vert et craie) ou "vert" (crème et craie, sur l'aplat).
  function svg(nom, sur) {
    var formes = DESSINS[nom];
    if (!formes) { return ""; }
    var un = sur === "vert" ? CREME : VERT;
    return '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48">' + formes.map(function (f) {
      var couleur = f.ton === 1 ? un : CRAIE;
      return f.trait
        ? '<path d="' + f.d + '" fill="none" stroke="' + couleur + '" stroke-width="2.8" stroke-linecap="round"/>'
        : '<path d="' + f.d + '" fill="' + couleur + '"/>';
    }).join("") + "</svg>";
  }

  function enUrl(code) { return 'url("data:image/svg+xml,' + encodeURIComponent(code) + '")'; }

  // Dans la page : chaque dessin devient une variable CSS (--picto-gobelet, et --picto-gobelet-creme pour l'aplat vert). La feuille
  // de style les pose en fond d'un pseudo-élément, selon l'attribut data-picto que js/app.js écrit à côté du nom.
  if (racine.document && racine.document.documentElement) {
    var style = racine.document.documentElement.style;
    Object.keys(DESSINS).forEach(function (nom) {
      style.setProperty("--picto-" + nom, enUrl(svg(nom, "papier")));
      style.setProperty("--picto-" + nom + "-creme", enUrl(svg(nom, "vert")));
    });
  }

  var Pictos = { DESSINS: DESSINS, TABLE: TABLE, NOMS: Object.keys(DESSINS), pictoDuPoste: pictoDuPoste, initiale: initiale, svg: svg };
  if (typeof module !== "undefined" && module.exports) { module.exports = Pictos; }
  racine.Pictos = Pictos;
})(typeof window !== "undefined" ? window : globalThis);
