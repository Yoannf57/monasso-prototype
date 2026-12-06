/*
  Affichage du prototype. Deux espaces bien séparés :
  - espace du groupe : menu fixe en bas (Accueil · Messages · Événements · Association pour une association,
    Accueil · Messages · Groupe pour un groupe simple), lien « Aide » en haut de chaque écran ;
  - espace parent : arrivée par le lien ou le QR code, aucune navigation.
  Plusieurs groupes (demande 005) : un groupe simple n'a ni événements ni bureau.
  Les mots des nouveaux écrans et ceux qui changent selon la sorte de groupe viennent de mots.js.
  Règle de la charte : chaque écran montre une liste courte ou un résumé,
  le détail s'ouvre au toucher, et il y a au plus un bouton principal par écran
  (seule exception : la paire « Oui » / « Non » d'un message).
  Ce qu'un testeur saisit est gardé dans le navigateur (localStorage).
*/
(function () {
  "use strict";

  var L = window.Logique;
  var Gr = window.Groupes;
  var Ev = window.Evenements;
  var Msg = window.Messages;
  var Re = window.Reunions;
  var Pa = window.Passation;
  var Tx = window.TexteRiche;
  var CLE = "monasso-prototype-groupes"; // les essais des versions précédentes restent à part
  // Demande 010 : ce que le téléphone de l'invité garde, à part de l'état de l'application : pour chaque lien de question ouvert,
  // les jetons des réponses envoyées depuis ce téléphone. Ni prénom, ni initiale, ni réponse.
  var CLE_INVITE = "monasso-prototype-invite";
  var FOND = "#F6F3EC"; // même valeur que --fond-page dans style.css
  var etat = charger();
  // Demande 025 : l'application sait si le navigateur enregistre, pour ne jamais l'écrire à tort.
  var enregistre = true;      // le dernier enregistrement a réussi
  var aEnregistrer = false;   // un compte rendu a changé depuis le dernier enregistrement réussi
  // Demande 021 : ce que l'appareil du parent retient pour la fois suivante (prénom, nom, téléphone, e-mail, liens personnels), à part
  // de l'état de l'application ; jamais montré en clair.
  var CLE_VOLONTAIRE = "monasso-prototype-volontaire";
  // Grand vert, 2ᵉ passe : « ?capture=1 » dans l'adresse masque la barre « Prototype de test », pour les captures de ressemblance.
  // Rien d'autre ne change (la bande --asso de la page ouverte par lien reste).
  if (/[?&]capture=1(&|$)/.test(location.search)) { document.documentElement.classList.add("capture"); }
  var parLien = false;       // l'écran dessiné est le tableau des volontaires ouvert par lien (#volontaires/<id>)
  var noteVolontaire = null;  // le message d'après-inscription, gardé jusqu'au geste suivant : { evenement, sorte, jeton, lien, rappel, nom }
  var annulationFaite = null; // dernière inscription annulée
  var moisAffiche = null;     // mois montré par le calendrier (null : choisi automatiquement)
  var message = null;         // phrase de confirmation montrée une fois sur l'écran suivant
  var reponseAccueil = null;  // dernière réponse donnée depuis l'accueil : { id, reponse }
  var reglageEnregistre = false; // « Réglage enregistré. », montré une fois sur la page du groupe
  var commentaireFait = null; // dernier geste sur un commentaire, dit une fois sous le champ : { id, quoi }
  var anciensDeplies = null;  // message dont les commentaires plus anciens sont dépliés
  var qrLienVisible = false;  // QR code du lien d'une question, déplié (demande 010)
  var retraitFait = null;     // dernier retrait d'une réponse par lien, dit une fois au-dessus des listes : { id, texte }
  var autrePersonne = null;   // code du lien pour lequel on répond « pour une autre personne », sans la mémoire du téléphone
  var vientDeRepondre = null; // jeton de la réponse qui vient d'être envoyée par lien : son écran dit « C'est noté »
  // Demande 016 : l'ordinateur commence à 1024 px (le même seuil que dans style.css).
  var ORDI = window.matchMedia("screen and (min-width: 1024px)");
  var colonnes = null;        // écran à deux colonnes : { sorte, ici } pour la liste seule, { sorte, ouvert } à côté d'un détail ; sinon null
  var aReprendre = null;      // après Échap : l'adresse de l'élément qu'on vient de fermer, pour y reposer la sélection
  // Essai 3 (règle commune du 2026-11-24) : à l'ordinateur, un texte en cours de frappe dans le détail ne se perd pas.
  var adresseAffichee = null; // l'adresse de l'écran dessiné
  var brouillons = {};        // par adresse de détail quitté : les textes commencés, { id du champ : texte } ; oubliés au changement de groupe
  var quitteParEnvoi = false; // l'écran est quitté parce que son formulaire vient d'être enregistré : rien à garder
  // Demande 018 : par action, le texte de son champ de commentaire ouvert (sous sa ligne ou sur sa fiche), tel qu'il est tapé. Un texte
  // commencé survit à tout : il ne part qu'enregistré, ou effacé par la personne. Rien n'est écrit dans le stockage du navigateur.
  var ecrits = {};
  // Demande 024b : par événement, la remarque commencée : { texte, debut, fin } (le texte tapé, et où est le curseur). Comme un commentaire
  // d'action, elle ne part qu'ajoutée, ou effacée par la personne ; elle dure jusqu'à un rechargement de la page.
  var remarquesCommencees = {};
  var noteAction = null;      // « Commentaire enregistré. », jusqu'au geste suivant : { id, texte }

  // ---------- Mémoire du navigateur ----------

  function cloner(o) { return JSON.parse(JSON.stringify(o)); }

  function etatInitial() {
    var e = cloner(DONNEES);
    e.groupeActif = DONNEES.groupeParDefaut;
    e.personneActive = {};
    return Ev.reprendreTout(Gr.rattacherActions(e));
  }

  // Grand vert, 2ᵉ passe, essai 2 : l'APE de l'école des Tilleuls est arrivée dans les données d'essai sans changer leur version. Un
  // téléphone qui avait déjà ouvert la démo la reçoit à l'ouverture, à la suite de ses groupes, sans rien perdre de son essai ; un essai
  // ouvert par « Ouvrir un essai » aussi (essai 3).
  // La liste est dans la fonction : charger() est appelé avant que les lignes « var » d'ici soient lues.
  function ajouterExemples(e) {
    var ajoutes = 0;
    ["tilleuls"].forEach(function (id) {
      var g = DONNEES.groupes.filter(function (x) { return x.id === id; })[0];
      if (g && !e.groupes.some(function (x) { return x.id === id; })) { e.groupes.push(cloner(g)); ajoutes++; }
    });
    return ajoutes > 0;
  }

  function charger() {
    try {
      var texte = window.localStorage.getItem(CLE);
      if (texte) {
        var e = JSON.parse(texte);
        // Reprise d'un état gardé avant la demande 005b : les actions y tenaient au prénom.
        if (e && e.version === DONNEES.version && Array.isArray(e.groupes) && e.groupes.length) {
          // Demande 020 : un état gardé avant la 020 voit ses créneaux repris en postes, et il est gardé aussitôt ainsi.
          var aReprendre = e.groupes.some(function (g) { return (g.evenements || []).some(function (x) { return !Array.isArray(x.postes) || x.creneaux.some(function (c) { return !c.posteId; }); }); });
          var ajoutes = ajouterExemples(e);
          Pa.reprendre(Re.reprendre(Ev.reprendreTout(Gr.rattacherActions(e))));
          if (aReprendre || ajoutes) { window.localStorage.setItem(CLE, JSON.stringify(e)); }
          return e;
        }
      }
    } catch (err) { /* navigation privée : on repart des données d'origine */ }
    return etatInitial();
  }

  // Rend vrai si le navigateur a enregistré. Sinon, la démo marche quand même ; le compte rendu affiché le dit.
  function sauver() {
    try {
      window.localStorage.setItem(CLE, JSON.stringify(etat));
      enregistre = true;
      aEnregistrer = false;
    } catch (err) { enregistre = false; }
    majEnregistrement();
    return enregistre;
  }

  function reinitialiser() {
    try { window.localStorage.removeItem(CLE); } catch (err) { /* rien */ }
    // Demande 010 : les réponses par lien repartent avec les données d'origine ; la mémoire du téléphone est effacée aussi.
    try { window.localStorage.removeItem(CLE_INVITE); } catch (err) { /* rien */ }
    qrLienVisible = false; retraitFait = null; autrePersonne = null; vientDeRepondre = null;
    // Demande 021 : ce que l'appareil a retenu du parent est effacé aussi.
    try { window.localStorage.removeItem(CLE_VOLONTAIRE); } catch (err) { /* rien */ }
    volontaireGarde = null; noteVolontaire = null;
    etat = etatInitial();
    aEnregistrer = false;
    annulationFaite = null;
    moisAffiche = null;
    message = null;
    reponseAccueil = null;
    reglageEnregistre = false;
    commentaireFait = null;
    anciensDeplies = null;
    appliquerCouleur();
  }

  // ---------- Groupe et personne simulés ----------

  function G() { return Gr.groupeActif(etat); }
  function moi() { return Gr.personneActive(etat, G()); }
  function gere() { return Gr.peutGerer(G(), moi()); }
  function estAsso() { return Gr.estAssociation(G()); }
  function hrefGroupe() { return estAsso() ? "#association" : "#groupe"; }

  // Un mot de mots.js, pris dans la liste de la sorte du groupe, sinon dans la liste commune.
  function remplacer(texte, valeurs) {
    return texte.replace(/\{(\w+)\}/g, function (tout, k) { return Object.prototype.hasOwnProperty.call(valeurs, k) ? valeurs[k] : tout; });
  }
  function mot(sorte, cle, valeurs) {
    var liste = MOTS[sorte] || {};
    var v = Object.prototype.hasOwnProperty.call(liste, cle) ? liste[cle] : MOTS.commun[cle];
    if (v === undefined) { throw new Error("Mot manquant dans mots.js : " + cle); }
    return typeof v === "string" && valeurs ? remplacer(v, valeurs) : v;
  }
  // Le tableau ouvert par lien est celui d'une association, quel que soit le groupe ouvert dans la démo.
  function M(cle, valeurs) { return mot(parLien ? "association" : G().sorte, cle, valeurs); }
  // Les mots d'une association, quel que soit le groupe ouvert dans la démo : pour les pages des parents
  // (leur lien marche toujours) et pour ce qui est gardé avec un événement.
  function MA(cle, valeurs) { return mot("association", cle, valeurs); }
  function D(cle) { return MOTS.commun.demo[cle]; }
  // Compte avec accord : Mn("nPersonnes", 3) → « 3 personnes ». D'autres valeurs peuvent suivre ({nom}…).
  function Mn(cle, n, valeurs) {
    var f = M(cle), v = { n: n };
    Object.keys(valeurs || {}).forEach(function (k) { v[k] = valeurs[k]; });
    return remplacer(n > 1 ? f[1] : f[0], v);
  }
  function nomRole(role) { return MOTS.commun.roles[role].nom; }
  function compteRoles(groupe) {
    return Gr.ROLES[groupe.sorte].map(function (r) {
      var n = groupe.personnes.filter(function (p) { return p.role === r; }).length;
      var f = MOTS.commun.roles[r].compte;
      return n ? (n > 1 ? f[1] : f[0]).replace("{n}", n) : "";
    }).filter(Boolean).join(" · ");
  }
  function nomEquipe(e) { return e.bureau ? M("equipeBureau") : e.nom; }

  // Habillage v2 : la couleur de l'association est une signature. L'appli prend la plus proche des dix teintes de la charte et la pose sous
  // un seul nom, --asso, que seules lisent la pastille et le nom du menu, et la bande en tête de la page ouverte par lien. Le corail, couleur de départ, donne coquelicot.
  var TEINTES_ASSO = { "#2563EB": "bleuet", "#16A34A": "pre", "#7C3AED": "lavande", "#FACC15": "moutarde", "#DB2777": "framboise", "#0891B2": "lagon", "#475569": "bleuet" };
  // groupe : celui de la question, sur une page ouverte par lien (demande 010) ; sinon le groupe ouvert.
  function appliquerCouleur(groupe) {
    var p = L.paletteAssociation((groupe || G()).couleur, FOND);
    var s = document.documentElement.style;
    s.setProperty("--asso", "var(--asso-" + (TEINTES_ASSO[p.principale] || "coquelicot") + ")");
    // La couleur exacte ne sert qu'à l'affichette du bilan, document de l'association.
    s.setProperty("--couleur-document", p.principale);
    s.setProperty("--couleur-document-pale", p.principalePale);
    s.setProperty("--principale", p.principale); // aucune règle ne la lit : des contrôles y lisent la couleur choisie
    return p;
  }

  // Le trait de craie sous le nombre de places libres (« 19 places libres », sans « sur 36 ») : une marque posée sur les mots affichés, sans
  // rien changer à la page. Un navigateur qui ne connaît pas ces marques affiche le nombre sans le trait.
  function poserCraie() {
    if (!window.Highlight || !CSS.highlights) { return; }
    var marques = new Highlight();
    document.querySelectorAll("#vue .compteur-volontaires").forEach(function (c) {
      var mots = c.firstChild, n = mots && /^\d.*(?=\s\S+\s\d+$)/.exec(mots.data || "");
      if (!n) { return; }
      var marque = document.createRange();
      marque.setStart(mots, 0);
      marque.setEnd(mots, n[0].length);
      marques.add(marque);
    });
    CSS.highlights.set("craie", marques);
  }

  // ---------- Demande « Habillage Grand vert » : pictos, étiquettes de remplissage, jauge, aplat de l'en-tête ----------

  // Le picto d'un poste (table de js/pictos.js), ou son initiale : des attributs que la feuille de style dessine, sans texte lu.
  function attributsPicto(nom) {
    var picto = window.Pictos ? Pictos.pictoDuPoste(nom) : null;
    if (picto) { return ' data-picto="' + picto + '"'; }
    var i = window.Pictos ? Pictos.initiale(nom) : "";
    return i ? ' data-initiale="' + esc(i) + '"' : "";
  }
  // L'action de l'accueil : mégaphone si elle a été décidée en réunion (compte rendu que la personne peut lire), ballon sinon.
  function pictoAction(a) { return Re.reunionDeLAction(G(), moi(), a.id) ? "megaphone" : "ballon"; }
  // Réponse 2 du 5 déc. : 0 place à prendre, complet ; 1 ou 2, ambre ; 3 et plus, rouge.
  function remplissage(n) { return n <= 0 ? "complet" : n <= 2 ? "manque" : "manque-fort"; }
  // La jauge des places prises : sa part, pour la feuille de style.
  function stylePris(prises, total) {
    return ' style="--pris:' + (total > 0 ? Math.round(1000 * Math.max(0, prises) / total) / 10 : 0) + '%"';
  }

  // L'aplat vert de l'en-tête. Les éléments qu'il couvre, selon l'écran (les mêmes que dans la feuille de style), et la carte récap
  // qui se pose à cheval sur son bas.
  var ZONES_VERT = {
    accueil: { zone: "#vue > .lien-aide, #vue > .entete", carte: "#vue > .entete + :is(#bloc-appel, #bloc-prochain)" },
    // Essai 2 : la barre d'onglets est le haut de la carte récap, à cheval ; elle n'est plus sur le vert.
    // Grand vert, 2ᵉ passe : sur l'onglet Volontaires, la carte récap (le compteur et les chiffres) est à cheval, les onglets dessous.
    fiche: { zone: "#vue > .lien-aide, #vue > .retour, #vue > .entete, #vue > .entete ~ :not(.recap-fiche):has(~ .sous-onglets)", carte: "#vue > .recap-fiche, #vue > .sous-onglets" },
    // Grand vert, 2ᵉ passe, essai 2 : l'aplat s'arrête 16 px sous la date ; le bandeau « sans compte » et le compteur sont sur le papier.
    lien: { zone: "#vue > .affiche > :not(.affiche-texte)", carte: null },
    // Essai 2 : retour, titre et une ligne de détail ; si l'en-tête a d'autres lignes, elles restent sur le papier (un message).
    simple: { zone: "#vue > .lien-aide, #vue > .retour, #vue > .entete:not(:has(> h1 + * + *)), #vue > .entete:has(> h1 + * + *) > :is(h1, h1 + *)", carte: null }
  };
  var SORTES_VERT = ["accueil", "fiche", "lien", "simple"];
  // Le titre d'un poste, au téléphone : le picto n'y reste que s'il ne fait pas passer le nom du poste à la ligne (le nom et ses places
  // libres gardent leur ligne de 44 px). Sinon le poste garde son picto dans sa pastille, au-dessus. Essai 2 (direction artistique,
  // remarque 10) : si un titre perd son picto, tous les titres de poste de l'écran le perdent, pour un seul bord gauche.
  function ajusterPictosPostes() {
    var titres = Array.prototype.filter.call(document.querySelectorAll("#vue .section-poste .section-titre:is([data-picto], [data-initiale])"), function (h) {
      return h.firstElementChild && h.getClientRects().length;
    });
    var retirer = titres.some(function (h) {
      var nom = h.firstElementChild;
      var lignes = function () { var r = document.createRange(); r.selectNodeContents(nom); return Math.round(r.getBoundingClientRect().height); };
      h.setAttribute("data-picto-cache", "");
      var sans = lignes();
      h.removeAttribute("data-picto-cache");
      return lignes() > sans;
    });
    titres.forEach(function (h) { h.toggleAttribute("data-picto-cache", retirer); });
  }
  // Au téléphone, toute la largeur de l'écran, du haut de la page à 16 px sous l'en-tête (ou jusqu'au milieu de la carte récap, 64 px
  // au plus), coins bas arrondis de 28 px. À l'ordinateur, la colonne du contenu seulement, à 24 px autour, coins de 20 px ; l'en-tête
  // simple n'y est pas. Rien ne bouge dans la page : l'aplat est dessiné derrière.
  function poserAplat() {
    var aplat = document.getElementById("aplat"), vue = document.getElementById("vue");
    if (!aplat || !vue) { return; }
    var sorte = SORTES_VERT.filter(function (x) { return document.body.classList.contains("vert-" + x); })[0];
    var ordi = ORDI.matches, vus = function (e) { return e.getClientRects().length > 0; };
    var zone = sorte && !(sorte === "simple" && ordi) ? Array.prototype.filter.call(document.querySelectorAll(ZONES_VERT[sorte].zone), vus) : [];
    if (!zone.length) { aplat.hidden = true; return; }
    var cadres = zone.map(function (e) { return e.getBoundingClientRect(); });
    var haut = Math.min.apply(null, cadres.map(function (r) { return r.top; }));
    var bas = Math.max.apply(null, cadres.map(function (r) { return r.bottom; }));
    var carte = ZONES_VERT[sorte].carte ? document.querySelector(ZONES_VERT[sorte].carte) : null;
    var v = vue.getBoundingClientRect(), s = getComputedStyle(vue), sx = window.scrollX, sy = window.scrollY;
    var marge = ordi ? 24 : 16;
    if (carte && vus(carte)) {
      var c = carte.getBoundingClientRect();
      // Grand vert, 2ᵉ passe (valeurs de la cible) : la carte chevauche l'aplat de 56 px à l'accueil, de 48 px sur la fiche.
      bas = c.top + Math.min(c.height / 2, sorte === "accueil" ? 56 : sorte === "fiche" ? 48 : 64);
    } else {
      // En-tête simple coupé après sa ligne de détail (un message) : 12 px de vert, puis 12 px de papier avant la ligne suivante.
      bas += sorte === "simple" && vue.querySelector(":scope > .entete:has(> h1 + * + *)") ? 12 : marge;
    }
    // Toujours par ses deux bords (left et right), jamais par une largeur : si la fenêtre rétrécit, l'aplat rétrécit avec elle et ne la
    // fait jamais défiler de côté.
    // Essai 3 (direction artistique, remarque 3 de l'essai 2) : à l'ordinateur, l'aplat suit la colonne du contenu des deux côtés,
    // à 24 px, avec ou sans menu ; il ne couvre jamais plus que sa colonne (« Aide » est alors à 24 px de son bord, comme sur la fiche).
    var largeur = document.documentElement.clientWidth;
    var gauche = ordi ? Math.max(0, v.left + parseFloat(s.paddingLeft) - marge + sx) : 0;
    var droite = ordi ? Math.max(0, largeur - (v.right - parseFloat(s.paddingRight) + marge + sx)) : 0;
    var dessus = ordi ? haut - marge : v.top;
    aplat.style.left = gauche + "px";
    aplat.style.right = droite + "px";
    aplat.style.top = (dessus + sy) + "px";
    aplat.style.height = Math.max(0, bas - dessus) + "px";
    aplat.style.borderRadius = ordi ? "var(--rayon-carte)" : "";
    aplat.hidden = false;
    // Essai 2 (direction artistique, remarque 6) : à l'ordinateur, le ballon de la fiche est calé au bord droit de l'aplat, à 24 px.
    var tete = sorte === "fiche" && ordi ? vue.querySelector(":scope > .entete") : null;
    var ballon = tete ? Math.max(0, largeur - droite - marge - tete.getBoundingClientRect().right) : 0;
    document.documentElement.style.setProperty("--ballon-x", ballon + "px");
  }

  // ---------- Outils de texte ----------

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function majuscule(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function minuscule(s) { return s.charAt(0).toLowerCase() + s.slice(1); }

  var fmtLong = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  var fmtLongAnnee = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  var fmtCourt = new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "short" });
  var fmtMois = new Intl.DateTimeFormat("fr-FR", { month: "short" });
  var fmtJour = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric" }); // « samedi 13 »

  function dateLongue(d) { return majuscule(fmtLong.format(d)); }
  function dateCourte(d) { return fmtCourt.format(d).replace(/\.$/, ""); }

  // Demande 018 : « 3 déc. », et « 3 déc. 2026 » ; les mots d'une date ne se séparent pas.
  var fmtJourMoisCourt = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" });
  var fmtJourMoisAnnee = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric" });
  function jourEcrit(le, format) { return format.format(Ev.lireDate(le)).replace(/ /g, "\u00A0"); }

  function quandEvenement(e) {
    var j = L.joursJusqua(L.dateEvenement(e));
    // Demande 020b : le second jour d'un événement de deux jours, c'est encore aujourd'hui ; passé, il s'écrit avec ses deux jours.
    if (e.deuxJours && j === -1) { j = 0; }
    if (j < 0 && e.deuxJours) { return dateEvenementLongue(e) + " " + L.dateEvenement(e).getFullYear(); }
    if (j < 0) { return majuscule(fmtLongAnnee.format(L.dateEvenement(e))); }
    if (j === 0) { return "Aujourd'hui"; }
    if (j === 1) { return "Demain"; }
    if (j < 14) { return "Dans " + j + " jours"; }
    if (j < 60) { return "Dans " + Math.round(j / 7) + " semaines"; }
    return "Dans " + Math.round(j / 30) + " mois";
  }

  // Demande 018 : « Fait le 3 déc. » ; avec le nom de qui a coché, « Fait par Julien P. le 3 déc. » ; « Fait » si le jour n'est pas connu.
  function texteFait(action, avecNom) {
    if (!Ev.lireDate(action.faitLe)) { return M("actionFaite"); }
    var jour = jourEcrit(action.faitLe, fmtJourMoisCourt), nom = avecNom ? Ev.quiAFait(G(), action).replace(/ (\S+)$/, "\u00A0$1") : "";
    return nom ? M("actionFaiteParLe", { nom: nom, jour: jour }) : M("actionFaiteLe", { jour: jour });
  }

  // avecNom : le nom de qui a coché (le bureau, et la fiche). Le retard ne se lit que du bureau et de chaque référent de l'action (journal
  // du 2026-12-03) ; les autres lisent la date limite. Une action « À prendre », ou confiée à « Tout le monde » : le bureau seul.
  function litRetard(action) { return gere() || L.estReferent(action, moi(), G()); }
  function quandAction(action, evenement, avecNom) {
    if (action.statut === "fait") { return texteFait(action, avecNom); }
    if (action.sansDate) { return ""; } // demande 018b : ni date, ni retard
    var j = L.joursJusqua(L.dateLimite(action, evenement));
    if (j < 0 && litRetard(action)) { return j < -1 ? "en retard de " + (-j) + " jours" : "en retard depuis hier"; }
    if (j === 0) { return "pour aujourd'hui"; }
    if (j === 1) { return "pour demain"; }
    return "pour le " + dateCourte(L.dateLimite(action, evenement));
  }

  function pluriel(n, un, plusieurs) { return n + " " + (n > 1 ? plusieurs : un); }

  // « 16 h », « 16 h 30 » ; « 16 h – 18 h » ; début seul : « à partir de 16 h » ; rien sans heure de début.
  function heureLisible(hhmm) {
    var p = String(hhmm).split(":");
    return p[1] === "00" ? MA("heureRonde", { h: Number(p[0]) }) : MA("heureMinutes", { h: Number(p[0]), min: p[1] });
  }
  function horaires(debut, fin) {
    if (!debut) { return ""; }
    return fin ? MA("horaireDeA", { debut: heureLisible(debut), fin: heureLisible(fin) }) : MA("horaireAPartirDe", { debut: heureLisible(debut) });
  }

  // Nom d'une échéance dans la liste des actions. Les actions des données d'exemple gardent leur texte
  // (« 6 semaines avant ») ; celles créées à la main : « Le jour J », « La veille », « N jours avant »,
  // ou la date en toutes lettres pour une échéance à date précise.
  function titreEcheance(a, e) {
    if (a.sansDate) { return MA("groupeSansDate"); }
    if (a.echeance) { return a.echeance; }
    if (a.dateLimite) { return dateLongue(L.dateLimite(a, e)); }
    if (a.joursAvant === 0) { return MA("echeanceJourJ"); }
    if (a.joursAvant === 1) { return MA("echeanceVeille"); }
    return MA("echeanceNJoursAvant", { n: a.joursAvant });
  }
  // Demande 018b : d'abord les actions « À prendre » encore à faire (les plus proches d'abord, les sans date en dernier), puis les
  // échéances, puis les actions sans date limite. sorte : "a-prendre", "echeance" ou "sans-date". Une action n'est que dans un groupe.
  function groupesEcheance(e) {
    var groupe = function (sorte, titre, actions) { return actions.length ? [{ sorte: sorte, echeance: titre, actions: actions }] : []; };
    var prises = [], aPrendre = [], sans = [];
    e.actions.forEach(function (a) { (a.statut !== "fait" && L.estAPrendre(a) ? aPrendre : a.sansDate ? sans : prises).push(a); });
    aPrendre = aPrendre.map(function (a, i) { return { a: a, i: i }; }).sort(function (x, y) {
      return (x.a.sansDate ? 1 : 0) - (y.a.sansDate ? 1 : 0) || y.a.joursAvant - x.a.joursAvant || x.i - y.i;
    }).map(function (x) { return x.a; });
    return groupe("a-prendre", M("actionAPrendre"), aPrendre)
      .concat(L.grouperParEcheance({ actions: prises }, function (a) { return titreEcheance(a, e); }).map(function (g) { g.sorte = "echeance"; return g; }))
      .concat(groupe("sans-date", M("groupeSansDate"), sans));
  }
  // L'événement tel que la personne le lit : une action réservée au bureau n'existe pas pour les autres, dans aucun compte (demande 018b).
  function evenementLu(e) {
    var lu = {};
    Object.keys(e).forEach(function (k) { lu[k] = e[k]; });
    lu.actions = e.actions.filter(function (a) { return L.voitAction(moi(), a); });
    return lu;
  }
  function peutModifier(e) { return gere() && !L.estPasse(e); }

  // Étiquette du code couleur : toujours un mot avec la couleur.
  function etiquettePreparation(e) {
    var p = L.etatPreparation(evenementLu(e));
    return '<span class="etiquette etiquette--' + p + '">' + esc(L.LIBELLES_PREPARATION[p]) + "</span>";
  }

  function pastilleDate(d) {
    return '<span class="pastille" aria-hidden="true"><span class="pastille-jour">' + d.getDate() +
      '</span><span class="pastille-mois">' + esc(fmtMois.format(d).replace(".", "")) + "</span></span>";
  }

  function lienParent(evenementId) { return location.href.split("#")[0] + "#volontaires/" + evenementId; }
  function lienPersonnel(jeton) { return location.href.split("#")[0] + "#annuler/" + jeton; }

  // surtitreHtml : un surtitre déjà écrit, texte échappé compris (la fiche d'un événement, dont l'horaire ne se coupe pas).
  function entete(surtitre, titre, sousTitre, surtitreHtml) {
    return '<header class="entete">' + (surtitreHtml ? '<p class="surtitre">' + surtitreHtml + "</p>" : surtitre ? '<p class="surtitre">' + esc(surtitre) + "</p>" : "") +
      '<h1 tabindex="-1">' + esc(titre) + "</h1>" +
      (sousTitre ? '<p class="sous-titre">' + sousTitre + "</p>" : "") + "</header>";
  }

  function retour(href, libelle) { return '<a class="retour" href="' + href + '">' + esc(libelle) + "</a>"; }

  // Illustrations légères des écrans vides (dessinées avec les couleurs de la charte).
  function illustration(nom) {
    var dessins = {
      calme: '<circle cx="60" cy="52" r="34" fill="var(--fond-creux)"/>' +
        '<circle cx="60" cy="52" r="16" fill="var(--trait-contour)"/>' +
        '<path d="M60 10v8M60 86v8M18 52h8M94 52h8M30 22l6 6M84 76l6 6M30 82l6-6M84 28l6-6" stroke="var(--trait-contour)" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M22 100h76" stroke="var(--trait-filet)" stroke-width="4" stroke-linecap="round"/>',
      panneau: '<rect x="20" y="18" width="80" height="62" rx="10" fill="var(--fond-creux)"/>' +
        '<rect x="32" y="32" width="38" height="8" rx="4" fill="var(--trait-contour)"/>' +
        '<rect x="32" y="48" width="56" height="6" rx="3" fill="var(--trait-filet)"/><rect x="32" y="60" width="44" height="6" rx="3" fill="var(--trait-filet)"/>' +
        '<circle cx="60" cy="18" r="6" fill="var(--trait-contour)"/><path d="M44 80l-8 22M76 80l8 22" stroke="var(--texte-secondaire)" stroke-width="4" stroke-linecap="round"/>',
      chemin: '<path d="M60 104V30" stroke="var(--texte-secondaire)" stroke-width="5" stroke-linecap="round"/>' +
        '<path d="M60 26h34l10 10-10 10H60z" fill="var(--trait-contour)"/><path d="M60 54H28l-10 10 10 10h32z" fill="var(--fond-creux)"/>' +
        '<path d="M30 104h60" stroke="var(--trait-filet)" stroke-width="4" stroke-linecap="round"/>'
    };
    return '<svg class="illustration" viewBox="0 0 120 110" aria-hidden="true" focusable="false">' + dessins[nom] + "</svg>";
  }

  function etatVide(nom, titre, texte, suite) {
    return '<div class="vide">' + illustration(nom) + "<p><strong>" + esc(titre) + "</strong></p>" +
      (texte ? '<p class="discret">' + texte + "</p>" : "") + (suite || "") + "</div>";
  }

  // ---------- Ligne d'action (Mes actions et fiche événement) ----------

  // Demande 018. De gauche à droite : le libellé et sa ligne grise, puis la case (N26) pour qui peut cocher, l'étiquette pour les autres ;
  // dessous, sur toute la largeur, le commentaire proposé. x : ce qui est montré, déjà écrit ; la page Charte en donne des exemples inertes.
  // Demande 018b, x.rang : « Je m'en occupe », ou la phrase qui le suit, au second rang. Une ligne grise qui porte plusieurs noms, « À prendre »,
  // « Tout le monde », un nom libre ou « Réservée au bureau » (x.suivie) se coupe entre deux mentions, sans point médian en bout ni en début de ligne.
  function htmlLigneAction(x) {
    var meta = !x.suivie ? x.meta.join(" · ") : metaSuivie(x.meta);
    var texte = '<p class="action-libelle">' + (x.href ? libelleAvecChevron(x.libelle) : esc(x.libelle)) + "</p>" + (x.meta.length ? '<p class="action-meta">' + meta + "</p>" : "");
    return '<li class="' + classesAction(x.fait, x.retard) + '"' + (x.attributs || "") + ">" +
      (x.href ? '<a class="action-texte action-texte--lien" href="' + x.href + '"' + (x.ici ? ' aria-current="true"' : "") + ">" + texte + "</a>" : '<div class="action-texte">' + texte + "</div>") +
      x.etat + (x.rang || "") + (x.suite || "") + "</li>";
  }
  // meta : des mentions déjà écrites (texte échappé).
  function metaSuivie(meta) {
    return '<span class="suite">' + meta.map(function (m, i) {
      return '<span class="suite-part">' + (i ? '<span class="suite-point"> · </span>' : "") + m + "</span>";
    }).join("") + "</span>";
  }
  function classesAction(fait, retard) { return "action action--ligne action--" + (fait ? "fait" : "a-faire") + (retard ? " action--retard" : ""); }
  function hrefAction(a, e) { return "#evenement/" + esc(e.id) + "/action/" + esc(a.id); }
  function etiquette(texte) { return '<span class="etiquette">' + esc(texte) + "</span>"; }
  function quandEcrit(texte) { return '<span class="action-quand">' + esc(texte) + "</span>"; }

  // N26, la case d'une action : une vraie case à cocher, sans mot collé à elle. Son nom lu est « Fait : » et le libellé.
  function caseAction(a, e) {
    return '<input type="checkbox" class="case-action" data-action="' + esc(a.id) + '" data-evenement="' + esc(e.id) + '"' + (a.statut === "fait" ? " checked" : "") +
      ' aria-label="' + esc(M("actionCaseLu", { libelle: a.libelle })) + '">';
  }
  // Le même dessin, inerte, pour la page Charte.
  function caseExemple(cochee) { return '<span class="case-action' + (cochee ? " case-action--cochee" : "") + '" aria-hidden="true"></span>'; }

  // La case, la fiche et le commentaire vont à ceux qui peuvent changer l'état : le référent de l'action et le bureau.
  function ligneAction(a, e, contexte, ici) {
    var tient = peutChangerEtat(a), fait = a.statut === "fait", meta = [], aPrendre = !fait && L.estAPrendre(a);
    if (contexte === "mes-actions" || contexte === "toutes") { meta.push(esc(e.titre)); }
    if (contexte !== "mes-actions" && nomsReferents(a).length) { meta.push(nomsEcrits(a, 3)); }
    else if (contexte !== "mes-actions" && aPrendre) { meta.push(aPrendreEcrit()); }
    // Pour qui lit seulement, « Fait » ne s'écrit qu'une fois : dans l'étiquette.
    var quand = tient || !fait ? quandAction(a, e, gere()) : "";
    if (quand) { meta.push(quandEcrit(quand)); }
    if (a.reservee) { meta.push(reserveeEcrite()); }
    return htmlLigneAction({
      libelle: a.libelle, meta: meta, suivie: a.reservee || aPrendre || a.toutLeMonde || !!a.exterieur || nomsReferents(a).length > 1, fait: fait, retard: litRetard(a) && L.estEnRetard(a, e),
      href: tient ? hrefAction(a, e) : "", ici: ici, rang: ficheOuverte() === a.id ? boutonPrendre(a, e) : gestePrendre(a, e),
      attributs: ' id="action-' + esc(a.id) + '" data-contexte="' + esc(contexte) + '"',
      etat: tient ? caseAction(a, e) : etiquette(fait ? texteFait(a, false) : L.LIBELLES_STATUT["a-faire"]),
      suite: tient ? suiteAction(a, e) : ""
    });
  }

  // ---------- Demande 018 : le commentaire d'une action ----------

  // L'action dont la fiche est ouverte, s'il y en a une : son commentaire s'écrit là, jamais aussi sous sa ligne.
  function ficheOuverte() {
    var m = /^evenement\/[^/]+\/action\/([^/]+)$/.exec(adresseActuelle());
    return m ? decodeURIComponent(m[1]) : "";
  }
  function aUnEcrit(a) { return Object.prototype.hasOwnProperty.call(ecrits, a.id); }

  // Sous une ligne : le champ proposé, la phrase qui suit un enregistrement, ou rien.
  function suiteAction(a, e) {
    if (aUnEcrit(a) && ficheOuverte() !== a.id) {
      return '<form class="form-commentaire-action suite-action" data-evenement="' + esc(e.id) + '" data-action="' + esc(a.id) + '" novalidate>' + champCommentaireAction(a.id, ecrits[a.id]) +
        '<button type="submit" class="bouton bouton--secondaire bouton--petit">' + esc(M("enregistrerLeCommentaire")) + "</button></form>";
    }
    return ficheOuverte() === a.id || (noteAction && noteAction.prise) ? "" : phraseAction(a, "suite-action");
  }
  function phraseAction(a, classe) {
    return noteAction && noteAction.id === a.id ? '<p class="message-ok ' + classe + '" id="note-action" role="status" tabindex="-1">' + esc(noteAction.texte) + "</p>" : "";
  }

  // N7 et son aide d'une ligne. titre : l'identifiant du titre qui nomme le champ (la fiche) ; sinon, le champ porte son nom.
  // id vide : l'exemple inerte de la page Charte.
  function champCommentaireAction(id, valeur, titre) {
    var cle = "commentaire-" + esc(id || "exemple");
    return '<div class="champ">' + (titre ? "" : '<label for="champ-' + cle + '">' + esc(M("actionCommentaire")) + "</label>") +
      '<p class="champ-aide" id="aide-' + cle + '">' + esc(M("actionCommentaireAide")) + "</p>" +
      '<textarea id="champ-' + cle + '" rows="3" autocapitalize="sentences" maxlength="' + Ev.LIMITE_COMMENTAIRE + '"' +
      (id ? ' name="' + cle + '" data-commentaire-action="' + esc(id) + '"' : " readonly") + (titre ? ' aria-labelledby="' + titre + '"' : "") +
      ' aria-describedby="aide-' + cle + " compte-" + cle + " erreur-" + cle + '">' + esc(valeur) + "</textarea>" +
      '<p class="discret compte-commentaire" id="compte-' + cle + '">' + esc(M("msgCompteCaracteres300", { n: valeur.length })) + "</p>" +
      '<p class="champ-erreur" id="erreur-' + cle + '"></p></div>';
  }

  // À chaque frappe : le texte est retenu, le compteur suit.
  function suivreCommentaireAction(zone) {
    ecrits[zone.getAttribute("data-commentaire-action")] = zone.value;
    document.getElementById("compte-" + zone.name).textContent = M("msgCompteCaracteres300", { n: zone.value.length });
  }

  // Un champ où rien n'a été tapé se referme : quand on coche une autre action, quand on décoche la sienne, quand on quitte l'écran.
  // Un texte commencé reste.
  function fermerChampsIntacts(ids) {
    ids.forEach(function (id) {
      var a = null;
      (G().evenements || []).forEach(function (e) { a = a || Ev.trouverAction(e, id); });
      if (!a || ecrits[id] === undefined || ecrits[id].trim() === (a.commentaire || "")) { delete ecrits[id]; }
    });
  }

  function annoncer(texte) {
    var z = document.getElementById("annonce");
    z.textContent = "";
    if (texte) { setTimeout(function () { z.textContent = texte; }, 60); }
  }

  // Cocher, décocher : la ligne reste à sa place jusqu'au prochain écran ; le curseur reste sur la case, et la case sous le doigt.
  // La règle refuse le geste de qui n'est ni le référent de l'action ni du bureau : une case fabriquée à la main ne change rien.
  function cocherAction(c) {
    var id = c.getAttribute("data-action");
    var r = Ev.changerEtatAction(G(), moi(), c.getAttribute("data-evenement"), id, c.checked);
    if (!r.ok) { c.checked = !c.checked; return; }
    sauver();
    var a = r.action, haut = c.getBoundingClientRect().top, propose = false;
    oublierNoteAction();
    fermerChampsIntacts(c.checked ? Object.keys(ecrits).filter(function (x) { return x !== id; }) : [id]);
    if (c.checked && ficheOuverte() !== id) {
      if (!aUnEcrit(a)) { ecrits[id] = a.commentaire || ""; }
      propose = true;
    }
    annoncer(propose ? M("actionCocheeLu") : "");
    majActions(r.evenement, a);
    if (c.checked) { c.classList.add("anime"); }
    var ecart = c.getBoundingClientRect().top - haut;
    if (ecart) { (c.closest("#liste") || window).scrollBy(0, ecart); }
  }

  // L'action d'une ligne à l'écran, et son événement ; rien si elle n'existe plus.
  function actionDeLaLigne(li) { return actionPartout(li.id.replace(/^action-/, "")); }
  function actionPartout(id) {
    var trouve = null;
    (G().evenements || []).forEach(function (e) {
      var a = trouve ? null : Ev.trouverAction(e, id);
      if (a) { trouve = { action: a, evenement: e }; }
    });
    return trouve;
  }

  // Après une coche ou un enregistrement : ce qui est à l'écran suit les données, sans redessiner l'écran. Une case qui a le curseur et un
  // champ où l'on écrit ne sont pas remplacés.
  function majActions(e, a) {
    Array.prototype.forEach.call(document.querySelectorAll("li.action--ligne[data-contexte]"), function (li) {
      var x = actionDeLaLigne(li);
      if (!x) { return; }
      var action = x.action;
      var neuve = document.createElement("ul"), lien = li.querySelector(".action-texte--lien");
      neuve.innerHTML = ligneAction(action, x.evenement, li.getAttribute("data-contexte"), !!lien && lien.getAttribute("aria-current") === "true");
      neuve = neuve.firstChild;
      if (action === a) {
        // Demande 018b : l'étiquette devient une case quand on prend l'action ; une case qui reste une case n'est pas remplacée.
        var etat = li.children[1], etatNeuf = neuve.children[1];
        li.className = neuve.className;
        li.replaceChild(neuve.querySelector(".action-texte"), li.querySelector(".action-texte"));
        if (etat.tagName === "INPUT" && etatNeuf.tagName === "INPUT") { etat.checked = a.statut === "fait"; } else { li.replaceChild(etatNeuf, etat); }
        var rang = li.querySelector(".prendre-action"), rangNeuf = neuve.querySelector(".prendre-action");
        if (rang) { rang.remove(); }
        if (rangNeuf) { li.insertBefore(rangNeuf, li.children[2] || null); if (rangNeuf.tagName === "P") { rangNeuf.classList.add("anime"); } }
      }
      var avant = li.querySelector(".suite-action"), apres = neuve.querySelector(".suite-action");
      if (avant && apres && avant.tagName === "FORM" && apres.tagName === "FORM") { return; }
      if (avant) { avant.remove(); }
      if (apres) { li.appendChild(apres); apres.classList.add("anime"); }
    });
    var fiche = document.getElementById("fiche-action");
    if (fiche && fiche.getAttribute("data-action") === a.id) {
      fiche.querySelector(".case-action").checked = a.statut === "fait";
      fiche.querySelector(".sous-titre").outerHTML = sousTitreFiche(a, e);
      document.getElementById("fiche-referents").outerHTML = ligneReferentsFiche(a, e);
    }
    var av = document.getElementById("avancement");
    if (av) {
      var lu = evenementLu(e);
      av.innerHTML = texteAvancement(lu);
      document.getElementById("barre").style.width = pourcentage(lu) + "%";
      // Les lignes restent dans leur groupe jusqu'au prochain écran : son compte se fait sur ce qu'il montre.
      Array.prototype.forEach.call(document.querySelectorAll("details[data-groupe]"), function (d) {
        var actions = Array.prototype.map.call(d.querySelectorAll("li.action--ligne[data-contexte]"), function (li) { return (actionDeLaLigne(li) || {}).action; }).filter(Boolean);
        if (actions.indexOf(a) >= 0) { d.querySelector(".repli-meta").innerHTML = metaGroupe({ sorte: d.getAttribute("data-groupe"), actions: actions }, e); }
      });
    }
    // À l'ordinateur, la carte de l'événement, dans la colonne de gauche, compte aussi les actions faites.
    if (ORDI.matches && colonnes && !colonnes.ici && colonnes.sorte === "evenements") { remplirListe(colonnes); }
  }

  // « Enregistrer le commentaire », sous une ligne ou sur la fiche. Le droit et la longueur sont contrôlés par la règle.
  function enregistrerCommentaireAction(form) {
    var id = form.getAttribute("data-action"), zone = form.querySelector("textarea"), surFiche = !form.classList.contains("suite-action");
    var r = Ev.commenterAction(G(), moi(), form.getAttribute("data-evenement"), id, zone ? zone.value : "");
    if (r.raison === "saisie") {
      document.getElementById("erreur-" + zone.name).textContent = M("msgComErreurLong");
      zone.setAttribute("aria-invalid", "true");
      zone.focus();
      return;
    }
    if (!r.ok) { return; }
    delete ecrits[id];
    sauver();
    noteAction = r.quoi ? { id: id, texte: M(r.quoi === "efface" ? "actionCommentaireEfface" : "actionCommentaireEnregistre") } : null;
    if (surFiche) { rendre({ garderDefilement: true, garderReplis: true, neuf: true }); }
    else { majActions(r.evenement, r.action); }
    var note = document.getElementById("note-action") || (surFiche ? document.querySelector("#vue .form-commentaire-action textarea") : document.querySelector("#action-" + id + " .case-action"));
    if (note) { note.focus({ preventScroll: true }); }
    if (noteAction) { amenerALEcran(note); }
  }

  // « Modifier le commentaire », sur la fiche : le champ s'ouvre, rempli.
  function modifierCommentaireAction(bouton) {
    var e = L.trouverEvenement(G(), bouton.getAttribute("data-evenement"));
    var a = e && Ev.trouverAction(e, bouton.getAttribute("data-modifier-commentaire"));
    if (!a || !peutChangerEtat(a)) { return; }
    ecrits[a.id] = a.commentaire || "";
    rendre({ garderDefilement: true, garderReplis: true });
    var zone = document.querySelector("#vue .form-commentaire-action textarea");
    if (zone) { zone.focus(); zone.setSelectionRange(zone.value.length, zone.value.length); }
  }

  // Un commentaire est en cours de frappe : ni enregistré, ni effacé (des espaces seuls ne sont pas un commentaire).
  function ecritCommence(a) {
    var texte = aUnEcrit(a) ? ecrits[a.id].trim() : "";
    return !!texte && texte !== (a.commentaire || "");
  }

  // Essai 2 (critère 8) : supprimer une action est refusé, avant la fenêtre, tant que son commentaire est en cours de frappe.
  // À l'ordinateur, la phrase est sous le champ, dans la colonne de gauche, et le curseur y va. Au téléphone, le champ est sur la fiche,
  // derrière le lien retour : la phrase est dans le formulaire.
  function commentaireActionEnCours(a, form) {
    if (!ecritCommence(a)) { return false; }
    var zone = document.getElementById("champ-commentaire-" + a.id), phrase = M("actionCommentaireDAbord");
    if (!zone) {
      erreurGenerale(form, phrase);
      amenerALEcran(form.querySelector(".erreur-generale"));
      return true;
    }
    for (var d = zone.closest("details"); d; d = d.parentElement.closest("details")) { d.open = true; }
    document.getElementById("erreur-" + zone.name).textContent = phrase;
    zone.setAttribute("aria-invalid", "true");
    zone.focus({ preventScroll: true });
    if (!zone.selectionEnd) { zone.setSelectionRange(zone.value.length, zone.value.length); } // champ jamais touché à cette place : à la fin du texte
    zone.scrollIntoView({ block: "center" });
    return true;
  }

  // Essai 3 (critère 8) : le même refus pour un geste qui ferait disparaître le champ depuis un autre écran (supprimer l'événement, quitter
  // soi-même le bureau ou l'association). perdue(a, e) : ce geste ferait-il disparaître le champ de cette action ? La phrase nomme la première
  // action concernée, et un lien mène à sa fiche, où son texte attend. Elle s'écrit au-dessus du bouton du bloc : un formulaire,
  // ou l'écran de suppression, qui n'a de place pour elle qu'après un refus.
  function refuserPourCommentaire(bloc, perdue) {
    var trouve = null;
    (G().evenements || []).forEach(function (e) {
      e.actions.forEach(function (a) { if (!trouve && ecritCommence(a) && perdue(a, e)) { trouve = { a: a, e: e }; } });
    });
    if (!trouve) { return false; }
    direRefus(bloc, M("actionCommentaireDAbordDe", { libelle: trouve.a.libelle }), hrefAction(trouve.a, trouve.e), M("modifierLeCommentaire"));
    return true;
  }
  // La phrase d'un refus, et le lien qui mène au texte commencé, au-dessus du bouton du bloc.
  function direRefus(bloc, phrase, href, lien) {
    if (!bloc.querySelector(".erreur-generale")) { bloc.querySelector(".bouton").insertAdjacentHTML("beforebegin", '<p class="erreur-generale" role="alert"></p>'); }
    var zone = bloc.querySelector(".erreur-generale");
    zone.innerHTML = esc(phrase) + '<br><a class="lien-suite" href="' + href + '">' + esc(lien) + "</a>";
    habillerLiens();
    amenerALEcran(zone);
  }

  // La phrase d'après un enregistrement ne reste que jusqu'au geste suivant.
  function oublierNoteAction() {
    var p = document.getElementById("note-action");
    noteAction = null;
    if (p) { p.remove(); }
  }

  // Demande 017, essai 2 (direction artistique, B2) : le chevron d'un libellé qui s'ouvre suit son dernier mot, à 8 px, et ne passe
  // jamais seul à la ligne (le dernier mot et le chevron ne se séparent pas). Le texte saisi passe par esc().
  function libelleAvecChevron(libelle) {
    var t = String(libelle), i = t.replace(/\s+$/, "").search(/\S+$/);
    if (i < 0) { return esc(t); }
    return esc(t.slice(0, i)) + '<span class="fin-libelle">' + esc(t.slice(i)) + "</span>";
  }

  // Le prénom affiché sur une action : celui de sa personne aujourd'hui (elle a pu être renommée) ;
  // si elle n'est plus dans le groupe, le prénom noté sur l'action.
  // Une action confiée à une équipe porte le nom de l'équipe à la place du prénom.
  function nomReferent(r) {
    if (r.equipeId) {
      var equipe = Gr.trouverEquipe(G(), r.equipeId);
      return equipe ? nomEquipe(equipe) : (r.referent || "");
    }
    var p = Gr.referentAction(G(), r);
    return p ? p.prenom : (r.referent || "");
  }

  // ---------- Demande 018b : les référents, « À prendre », « Je m'en occupe », « Réservée au bureau » ----------

  // Les noms à écrire, dans l'ordre : les personnes, les équipes, le nom libre ; ou « Tout le monde ». Vide : l'action n'a pas de référent.
  function nomsReferents(a) {
    if (a.toutLeMonde) { return [M("referentToutLeMonde")]; }
    return L.referentsDe(a).map(nomReferent).filter(Boolean).concat(a.exterieur ? [a.exterieur] : []);
  }
  // « Malik, Nadia et Buvette » : chaque nom, sa virgule et son « et » tiennent d'un seul morceau, sauf un nom plus long que la ligne.
  // max : au-delà de ce nombre de noms, « Malik, Nadia et 2 autres » ; 0 : tous les noms.
  function nomsEcrits(a, max) {
    var noms = nomsReferents(a), reste = max && noms.length > max ? noms.length - (max - 1) : 0;
    if (reste) { noms = noms.slice(0, max - 1).concat([Mn("referentsEtAutres", reste, { noms: "" }).trim()]); }
    return noms.map(function (nom, i) {
      var dernier = i === noms.length - 1 && noms.length > 1;
      var texte = dernier && !reste ? M("listeEt", { debut: "", dernier: nom }).trim().replace(" ", "\u00A0") : nom;
      // Le nom libre passe à la ligne à ses espaces.
      return "<span" + (a.exterieur && !reste && i === noms.length - 1 ? "" : ' class="nom-referent"') + ">" + esc(texte + (i < noms.length - 2 ? M("listeVirgule").trim() : "")) + "</span>";
    }).join(" ");
  }
  function aPrendreEcrit() { return '<strong class="a-prendre">' + esc(M("actionAPrendre")) + "</strong>"; }
  // N27 : le cadenas, un trait seul, toujours fermé, jamais sans ses mots. Il se lit, il ne se touche pas.
  function reserveeEcrite() {
    return '<span class="insecable reservee"><svg class="cadenas" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><rect x="3" y="7" width="10" height="7" rx="2"/>' +
      '<path d="M5 7V4.5a3 3 0 0 1 6 0V7"/></svg>' + esc(M("actionReserveeBureau")) + "</span>";
  }

  // « Je m'en occupe », pour le bureau et les membres, sur une action « À prendre » à faire ; après le toucher, sa phrase à la même place.
  function boutonPrendre(a, e) {
    return !Ev.peutPrendre(G(), moi(), a) ? "" : '<button type="button" class="bouton bouton--secondaire bouton--petit prendre-action" data-evenement="' + esc(e.id) +
      '" data-prendre="' + esc(a.id) + '" aria-label="' + esc(M("jeMenOccupeLu", { libelle: a.libelle })) + '">' + esc(M("jeMenOccupe")) + "</button>";
  }
  function gestePrendre(a, e) { return boutonPrendre(a, e) || (noteAction && noteAction.prise ? phraseAction(a, "prendre-action") : ""); }

  // La ligne reste à sa place jusqu'au prochain écran ; rien n'est redessiné, aucun texte en cours de frappe ne bouge. Action prise
  // entre-temps : la ligne est mise à jour, sans phrase.
  function prendreAction(bouton) {
    var id = bouton.getAttribute("data-prendre"), aLeCurseur = bouton === document.activeElement;
    var r = Ev.prendreAction(G(), moi(), bouton.getAttribute("data-evenement"), id), x = actionPartout(id);
    if (!x) { rendre({ garderDefilement: true, garderReplis: true }); return; }
    if (r.ok) {
      sauver();
      noteAction = { id: id, texte: M("actionPrise"), prise: true };
      // À l'ordinateur, le formulaire de cette action peut être ouvert à droite : il suit, pour ne pas la rendre en s'enregistrant.
      var moiMeme = document.querySelector('#vue .form-action[data-action="' + id + '"] input[name="referent"][value="p:' + moi().id + '"]');
      if (moiMeme) { moiMeme.checked = true; suivreChoixPlusieurs(moiMeme.closest(".choix--plusieurs")); }
    }
    majActions(x.evenement, x.action);
    var note = document.getElementById("note-action");
    if (!note) { return; }
    if (aLeCurseur) { note.focus({ preventScroll: true }); }
    if (!note.closest("#liste")) { amenerALEcran(note); }
  }

  // « Je ne peux plus m'en occuper », sur la fiche. Refusé tant que la personne a commencé un commentaire dont elle perdrait le champ
  // (situation 018, critère 8). Qui garde la case (le bureau, une personne de l'équipe référente) reste sur la fiche.
  function seDesister(bouton) {
    var x = actionPartout(bouton.getAttribute("data-desister"));
    if (!x) { rendre({ focus: true }); return; }
    var garde = Ev.gardeLaCase(G(), moi(), x.action);
    if (!garde && commentaireActionEnCours(x.action)) { return; }
    var r = Ev.seDesister(G(), moi(), x.evenement.id, x.action.id, nomsReferents);
    if (!r.ok) { majActions(x.evenement, x.action); return; }
    sauver();
    var phrase = M(r.aPrendre ? "actionRendue" : "actionQuittee");
    if (!garde) { message = phrase; aller("#evenement/" + x.evenement.id + "/actions"); return; }
    majActions(r.evenement, r.action);
    noteAction = { id: r.action.id, texte: phrase };
    document.getElementById("fiche-action").insertAdjacentHTML("afterend", phraseAction(r.action, "anime"));
    var note = document.getElementById("note-action");
    note.focus({ preventScroll: true });
    amenerALEcran(note);
  }

  function peutChangerEtat(a) { return Ev.peutChangerEtat(G(), moi(), a); }

  // ---------- Accueil : trois blocs au plus, chacun ouvre son détail ----------

  function ecranAccueil() {
    if (!estAsso()) { return ecranAccueilGroupe(); }
    var p = moi();
    var prochain = L.evenementsAVenir(G())[0];
    // Demande 021b : l'appel à volontaires vient en tête. Quand il porte sur le prochain événement, il en tient lieu :
    // le bloc « Prochain événement » n'est pas affiché, et le nom de l'événement s'écrit une fois.
    var appels = L.appelsAVolontaires(G());
    var fusion = !!appels.length && appels[0] === prochain;
    var html = entete(G().nom, M("bonjour", { prenom: p.prenom }), esc(dateLongue(L.aujourdhui()))) + bandeauMessage() +
      (appels.length ? blocAppel(appels, fusion) : "");

    if (prochain && !fusion) {
      var retards = actionsEnRetard(prochain);
      // « Prochain événement » ne dit plus rien des volontaires (journal du 2026-11-30 : une seule place pour les places à prendre).
      html += '<a class="carte" id="bloc-prochain" href="#evenement/' + esc(prochain.id) + '">' +
        '<span class="carte-etiquette">' + esc(M("accueilProchainEvenement")) + " " + etiquettePreparation(prochain) + "</span>" +
        '<span class="carte-ligne">' + pastilleDate(L.dateEvenement(prochain)) +
        '<span><span class="carte-titre">' + esc(prochain.titre) + "</span>" +
        '<span class="carte-quand">' + esc(quandLieu(prochain)) + "</span></span></span>" +
        (retards ? '<span class="carte-infos">' + retards + "</span>" : "") + "</a>";
    }

    // Grand vert, 2ᵉ passe (retouche 1 de Yoann, 6 déc.) : « À faire » vient juste sous la carte récap, « À répondre » dessous.
    // À l'ordinateur, la grille de la feuille de style garde leur place d'avant.
    html += blocAFaire(p) + blocARepondre();
    // Demande 024b : pour le bureau, un lien vers les retours du dernier événement passé, tant qu'il n'a aucune remarque.
    var dernier = gere() ? L.evenementsPasses(G())[0] : null;
    if (dernier && !Ev.remarques(G(), p, dernier).length) {
      html += '<p id="accueil-retours"><a class="lien-suite" id="noter-retours" href="' + hrefEvenement(dernier, "retours") + '">' + esc(M("noterLesRetoursDe", { nom: dernier.titre })) + "</a></p>";
    }

    return { titre: M("ongletAccueil"), onglet: "accueil", html: html, accueil: true, vert: "accueil" };
  }

  // Grand vert, 2ᵉ passe (décision 3 du 2026-12-05, arbitrage de la session) : la liste des actions de l'accueil, au format des lignes
  // de postes (ListeAFaire). Pour qui a des actions : le titre et leur nombre, la phrase des retards, les trois premières actions de
  // « Mes actions », dans son ordre (une ligne ouvre la fiche de l'action), pour le bureau la ligne des créneaux en manque, puis le
  // lien vers « Mes actions ». Une personne du bureau sans action, quand des créneaux sont en manque : cette seule ligne, sous le
  // même titre, sans nombre. Sinon, pas de bloc (demande 008).
  var A_FAIRE_MAX = 3;
  // Le libellé d'une ligne qui s'ouvre : son dernier mot porte le chevron, qui ne passe jamais seul à la ligne.
  function libelleFin(texte) {
    var t = String(texte).replace(/[ \t\n]+$/, ""), i = t.search(/[^ \t\n]+$/); // l'espace insécable ne coupe pas
    return i > 0 ? esc(t.slice(0, i)) + '<span class="ligne-fin">' + esc(t.slice(i)) + "</span>" : '<span class="ligne-fin">' + esc(t) + "</span>";
  }
  function ligneAFaire(x) {
    var a = x.action, e = x.evenement, retard = L.estEnRetard(a, e) && litRetard(a), quand = quandAction(a, e, false);
    return '<li><a class="ligne ligne-a-faire" href="' + hrefAction(a, e) + '">' +
      '<span class="ligne-picto" data-picto="' + pictoAction(a) + '" aria-hidden="true"></span>' +
      '<span class="ligne-texte"><span class="ligne-libelle">' + libelleFin(a.libelle) + "</span>" +
      '<span class="ligne-detail">' + esc([e.titre, quand].filter(Boolean).join(" · ")) + "</span></span>" +
      '<span class="ligne-valeur"><span class="etiquette etiquette-etat etiquette-etat--' + (retard ? "retard" : "a-faire") + '">' +
      esc(retard ? M("actionEnRetard") : L.LIBELLES_STATUT["a-faire"]) + "</span></span></a></li>";
  }
  function ligneRappels(n) {
    return '<li><a class="ligne ligne-a-faire" id="ligne-rappels" href="#creneaux-manquants">' +
      '<span class="ligne-picto" data-picto="ballon" aria-hidden="true"></span>' +
      '<span class="ligne-texte"><span class="ligne-libelle">' + libelleFin(Mn("accueilRappelsCreneaux", n)) + "</span></span></a></li>";
  }
  function blocAFaire(p) {
    var manque = rappels().length;
    if (L.aDesActions(G(), p)) {
      var m = L.actionsAFaire(G(), p);
      var liste = m.enRetard.concat(m.cetteSemaine, m.plusTard).slice(0, A_FAIRE_MAX);
      return '<section class="bloc-reponse bloc-a-faire" id="bloc-actions" aria-labelledby="titre-a-faire">' +
        '<h2 class="carte-etiquette" id="titre-a-faire">' + esc(M("accueilAFaire")) + ' <span class="compte grand-nombre">' + m.total + "</span></h2>" +
        // Demande 017 : la phrase des retards vient de mots.js ; arbitrage 4 de la session : elle reste.
        (m.total ? '<p class="a-faire-retard">' + (m.enRetard.length ? '<span class="texte-alerte">' + esc(M("accueilDontEnRetard", { n: m.enRetard.length })) + "</span>" : esc(M("accueilRienEnRetard"))) + "</p>" : "") +
        (liste.length || manque ? '<ul class="lignes">' + liste.map(ligneAFaire).join("") + (manque ? ligneRappels(manque) : "") + "</ul>" : "") +
        (m.total ? "" : '<p class="calme">' + esc(M("accueilAFaireVide")) + "</p>") +
        '<a class="lien-suite" id="voir-mes-actions" href="#mes-actions">' + esc(M("accueilVoirMesActions")) + "</a></section>";
    }
    if (!manque) { return ""; }
    return '<section class="bloc-reponse bloc-a-faire" id="bloc-a-faire" aria-labelledby="titre-a-faire">' +
      '<h2 class="carte-etiquette" id="titre-a-faire">' + esc(M("accueilAFaire")) + "</h2>" +
      '<ul class="lignes">' + ligneRappels(manque) + "</ul></section>";
  }

  function quandLieu(e) { return [quandEvenement(e), e.lieu].filter(Boolean).join(" · "); }

  // La ligne « N actions en retard » d'un événement, déjà écrite ; elle n'est montrée qu'au bureau (demande 008). Vide sinon.
  function actionsEnRetard(e) {
    var n = gere() ? e.actions.filter(function (a) { return L.estEnRetard(a, e); }).length : 0;
    return n ? '<span class="texte-alerte">' + esc(Mn("accueilActionsEnRetard", n)) + "</span>" : "";
  }

  // Demande 021b, N19 : le bloc « Appel à volontaires », pour les trois accès. De haut en bas : le titre ; l'événement (toute la ligne
  // ouvre sa fiche) ; pour le bureau, dans le bloc fusionné, les actions en retard ; les places libres, la phrase même de l'onglet ;
  // « Je m'inscris », qui ouvre le tableau ; pour le bureau, la ligne des créneaux en manque ; les autres appels.
  // x : ce qui est montré. La page Charte donne un exemple inerte (x.exemple) ; l'accueil, l'événement lui-même.
  function htmlBlocAppel(x) {
    var lien = function (id, href, texte) {
      return '<a class="lien-suite"' + (x.exemple ? "" : ' id="' + id + '"') + ' href="' + href + '">' + esc(texte) + "</a>";
    };
    return '<section class="bloc-reponse bloc-appel"' + (x.exemple ? "" : ' id="bloc-appel" aria-labelledby="titre-appel"') + ">" +
      '<h2 class="carte-etiquette"' + (x.exemple ? "" : ' id="titre-appel"') + ">" + esc(M("appelTitre")) + "</h2>" +
      '<a class="carte-ligne"' + (x.exemple ? "" : ' id="appel-evenement"') + ' href="' + x.fiche + '">' + pastilleDate(x.date) +
      '<span><span class="carte-titre">' + esc(x.titre) + "</span>" +
      '<span class="carte-quand">' + esc(x.quand) + "</span></span></a>" +
      (x.retards ? '<p class="carte-infos">' + x.retards + "</p>" : "") +
      '<p class="compteur-volontaires"' + (x.exemple ? "" : ' id="appel-places"') + stylePris(x.places - x.libres, x.places) + ">" + esc(Mn("compteurPlacesLibres", x.libres, { total: x.places })) + "</p>" +
      '<a class="bouton bouton--' + (x.secondaire ? "secondaire" : "principal") + '"' + (x.exemple ? " data-exemple" : ' id="appel-inscrire"') +
      ' href="' + x.tableau + '" aria-label="' + esc(M("appelJeMInscrisLu", { evenement: x.titre })) + '">' + esc(M("jeMInscris")) + "</a>" +
      (x.manque ? lien("ligne-rappels", x.exemple ? "#charte" : "#creneaux-manquants", Mn("accueilRappelsCreneaux", x.manque)) : "") +
      (x.autres ? lien("autres-appels", x.exemple ? "#charte" : "#appels", Mn("appelAutres", x.autres)) : "") + "</section>";
  }

  function blocAppel(appels, fusion) {
    var e = appels[0];
    // Grand vert, 2ᵉ passe (décision 3 du 2026-12-05) : « Je m'inscris » est toujours plein, seul bouton plein de l'accueil : « Oui »,
    // « Non » et « Vu » y sont des choix compacts. La ligne des créneaux en manque quitte la carte : elle est dans la liste des actions.
    return htmlBlocAppel({
      titre: e.titre, date: L.dateEvenement(e), quand: quandLieu(e), fiche: "#evenement/" + esc(e.id), tableau: "#evenement/" + esc(e.id) + "/volontaires",
      retards: fusion ? actionsEnRetard(e) : "", libres: L.compterPlacesLibres(e), places: L.compterPlaces(e),
      secondaire: false, manque: 0, autres: appels.length - 1
    });
  }

  // Demande 021b, écran « Appels à volontaires » (ouvert par « + 1 autre appel ») : une ligne par événement à venir qui a des places
  // libres, le plus proche d'abord, le premier compris. Un toucher ouvre le tableau de l'événement. Aucun bouton.
  function ecranAppels() {
    var appels = L.appelsAVolontaires(G());
    var html = retour("#accueil", M("ongletAccueil")) + entete(null, M("appelsTitre"));
    if (appels.length) {
      html += '<div id="appels">' + appels.map(function (e) {
        return '<a class="carte" href="#evenement/' + esc(e.id) + '/volontaires">' +
          '<span class="carte-ligne">' + pastilleDate(L.dateEvenement(e)) +
          '<span><span class="carte-titre">' + esc(e.titre) + "</span>" +
          '<span class="carte-quand">' + esc(quandEvenement(e)) + "</span>" +
          '<span class="carte-infos">' + esc(Mn("compteurPlacesLibres", L.compterPlacesLibres(e), { total: L.compterPlaces(e) })) + "</span>" +
          "</span></span></a>";
      }).join("") + "</div>";
    } else {
      html += etatVide("calme", M("appelsVide"), "", '<a class="lien-suite" href="#accueil">' + esc(M("revenirAccueil")) + "</a>");
    }
    return { titre: M("appelsTitre"), onglet: "accueil", html: html };
  }

  // Accueil d'un groupe simple (demande 008, décision du 2026-11-19) : deux blocs, « À répondre » et « Prochains rendez-vous ».
  // « Personnes » et « Mes équipes » sont dans l'onglet « Groupe ».
  function ecranAccueilGroupe() {
    var g = G(), p = moi();
    var html = entete(g.nom, M("bonjour", { prenom: p.prenom }), esc(dateLongue(L.aujourdhui()))) + bandeauMessage() + blocARepondre() + blocRendezVous();
    return { titre: M("ongletAccueil"), onglet: "accueil", html: html, accueil: true, vert: "accueil" };
  }

  // N10 : une ligne de rendez-vous dans un bloc. La ligne entière ouvre le message.
  function ligneRendezVous(href, quand, question, compteur) {
    return '<li><a class="personne personne--lien" href="' + href + '">' +
      '<span class="personne-detail">' + esc(quand) + "</span>" +
      '<span class="personne-nom">' + esc(question) + "</span>" +
      '<span class="personne-detail">' + esc(compteur) + "</span></a></li>";
  }

  // « Prochains rendez-vous » : les trois prochains au plus, le plus proche d'abord ; « Voir le calendrier » en dernière ligne, toujours.
  function blocRendezVous() {
    var g = G();
    var liste = Msg.prochainsRendezVous(g, moi()).slice(0, 3);
    return '<section class="bloc-reponse" id="bloc-rendez-vous" aria-labelledby="titre-rendez-vous">' +
      '<h2 class="carte-etiquette" id="titre-rendez-vous">' + esc(M("msgAccueilRendezVous")) + "</h2>" +
      (liste.length
        ? '<ul class="lignes-bloc">' + liste.map(function (x) {
          return ligneRendezVous("#message/" + esc(x.message.id), quandRendezVous(x.message), x.message.texte, texteCompteur(Msg.decompte(g, x.message)));
        }).join("") + "</ul>"
        : '<p class="calme">' + esc(M("msgAucunRendezVous")) + '</p><p class="calme">' + esc(M("msgAucunRendezVousAide")) + "</p>") +
      '<a class="lien-suite" id="voir-calendrier" href="#calendrier">' + esc(M("msgVoirCalendrier")) + "</a></section>";
  }

  // ---------- Détail : mes actions (ou toutes) ----------

  function ecranMesActions(toutes) {
    var p = moi();
    var r = L.actionsAFaire(G(), toutes ? null : p);
    var contexte = toutes ? "toutes" : "mes-actions";
    var html = retour("#accueil", "Accueil") +
      entete(null, toutes ? "Toutes les actions" : "Mes actions", toutes ? "Celles du bureau, pour les 7 jours à venir" : esc(p.prenom) + ", " + esc(minuscule(p.fonction || nomRole(p.role)))) +
      '<div class="bascule" role="group" aria-label="Quelles actions afficher">' +
      '<a href="#mes-actions"' + (toutes ? "" : ' aria-current="true"') + ">Mes actions</a>" +
      '<a href="#mes-actions/toutes"' + (toutes ? ' aria-current="true"' : "") + ">Toutes</a></div>";

    function section(titre, liste, alerte) {
      return '<section class="section"><h2 class="section-titre"><span' + (alerte ? ' class="texte-alerte"' : "") + ">" + titre +
        '</span><span class="compte">' + liste.length + "</span></h2>" +
        '<ul class="actions">' + liste.map(function (x) { return ligneAction(x.action, x.evenement, contexte); }).join("") + "</ul></section>";
    }
    // Sections, dans cet ordre : « En retard », « Cette semaine », « Plus tard ». Plus aucun créneau ici (décision du 2026-11-19, soir) :
    // la section « Rappels » faisait doublon avec l'écran des créneaux en manque.
    // Demande 018 : les retards des autres ne sont listés que pour le bureau ; un référent trouve les siens.
    // Demande 018b : une action réservée au bureau n'est dans aucune liste des autres.
    var retards = r.enRetard.filter(function (x) { return litRetard(x.action); });
    var groupes = [["En retard", retards, true], ["Cette semaine", r.cetteSemaine.filter(function (x) { return L.voitAction(p, x.action); }), false]];
    if (!toutes) { groupes.push(["Plus tard", r.plusTard, false]); }
    groupes = groupes.filter(function (g) { return g[1].length; });
    if (!groupes.length) {
      html += '<div class="section">' + etatVide("calme", toutes ? "Rien en retard ni cette semaine." : "Tout est fait.", "Les nouvelles actions apparaîtront ici.") + "</div>";
    } else {
      groupes.forEach(function (g) { html += section(g[0], g[1], g[2]); });
    }
    if (toutes) { html += '<p class="discret note-bas">Les autres actions sont dans chaque événement.</p>'; }
    return { titre: toutes ? "Toutes les actions" : "Mes actions", onglet: "accueil", html: html };
  }

  // ---------- Créneaux en manque, pour le bureau seul ----------

  // Les créneaux remplis à moins de la moitié. Personne d'autre que le bureau ne les reçoit.
  function rappels() { return estAsso() && gere() ? L.creneauxEnManque(G()) : []; }

  // ---------- Créneaux en manque : la liste entière, sur un écran à part, pour le bureau seul (demande 007c) ----------

  // Une ligne : le créneau, « événement · horaire », puis combien il manque. Un toucher ouvre les coups de main de l'événement.
  function carteCreneauManquant(m) {
    return '<a class="carte" href="#evenement/' + esc(m.evenement.id) + '/volontaires">' +
      '<span class="carte-titre"' + attributsPicto(nomDuPoste(m.evenement, m.creneau)) + ">" + esc(m.creneau.titre) + "</span>" +
      // Le point médian tient à l'horaire : si l'horaire passe à la ligne, le point est masqué (jamais seul en bout de ligne).
      '<span class="carte-quand suite"><span class="suite-part">' + esc(m.evenement.titre) + "</span>" +
      (m.creneau.horaire ? '<span class="suite-part insecable"><span class="suite-point"> · </span>' + esc(m.creneau.horaire) + "</span>" : "") + "</span>" +
      '<span class="carte-infos"><span class="etiquette etiquette--alerte" data-remplissage="' + remplissage(m.manque) + '">' + esc(Mn("creneauManque", m.manque)) + "</span></span></a>";
  }

  // Rien entre le titre et le premier créneau, sauf la ligne d'aide : le premier créneau se voit sans défiler.
  function ecranCreneauxManquants() {
    var manque = rappels();
    var html = retour("#accueil", M("ongletAccueil"));
    if (manque.length) {
      html += entete(null, M("creneauxManqueTitre"), esc(M("accueilRappelsAide"))) +
        '<div id="creneaux-manquants">' + manque.map(carteCreneauManquant).join("") + "</div>";
    } else {
      html += entete(null, M("creneauxManqueTitre")) +
        etatVide("calme", M("creneauxManqueVide"), "", '<a class="lien-suite" href="#accueil">' + esc(M("revenirAccueil")) + "</a>");
    }
    return { titre: M("creneauxManqueTitre"), onglet: "accueil", html: html };
  }

  // ---------- Événements : liste courte, un toucher ouvre l'événement ----------

  function carteEvenement(e) {
    var passe = L.estPasse(e);
    var infos = [];
    if (!passe) {
      var retards = compterRetards(e, e.actions), lu = evenementLu(e);
      infos.push(L.compterFaites(lu) + " sur " + pluriel(lu.actions.length, "action faite", "actions faites"));
      if (retards) { infos.push('<span class="texte-alerte">' + retards + " en retard</span>"); }
    } else if (e.bilan) {
      infos.push(esc(e.bilan.benevoles) + " parents ont aidé");
    }
    return '<a class="carte' + (passe ? " carte--passee" : "") + '" id="carte-' + esc(e.id) + '" href="#evenement/' + esc(e.id) + '">' +
      '<span class="carte-ligne">' + pastilleDate(L.dateEvenement(e)) +
      '<span><span class="carte-titre">' + esc(e.titre) + "</span>" +
      '<span class="carte-quand">' + esc(quandEvenement(e)) + "</span>" +
      '<span class="carte-statut">' + etiquettePreparation(e) + "</span>" +
      (infos.length ? '<span class="carte-quand">' + infos.join(" · ") + "</span>" : "") +
      "</span></span></a>";
  }

  function ecranEvenements() {
    var avenir = L.evenementsAVenir(G());
    var passes = L.evenementsPasses(G());
    var html = entete(G().nom, "Événements", avenir.length + " à venir · " + pluriel(passes.length, "passé", "passés")) + bandeauMessage();
    // Le bureau seul crée un événement : aucun bouton pour les autres.
    if (gere()) { html += '<a class="bouton bouton--principal" id="creer-evenement" href="#evenement/nouveau">' + esc(M("creerUnEvenement")) + "</a>"; }
    html += calendrier() + sectionRendezVous(false);
    html += avenir.length
      ? '<section id="evenements-a-venir"><h2 class="section-titre">À venir</h2>' + avenir.map(carteEvenement).join("") + "</section>"
      : etatVide("panneau", M("aucunEvenementAVenir"), gere() ? esc(M("aucunEvenementAide")) : "");
    if (passes.length) {
      html += '<section class="section" id="evenements-passes"><h2 class="section-titre">Passés</h2>' + passes.map(carteEvenement).join("") + "</section>";
    }
    return { titre: "Événements", onglet: "evenements", html: html, liste: { sorte: "evenements", ici: true } };
  }

  // ---------- Calendrier du mois, avec le code couleur ----------

  var fmtMoisAnnee = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric" });
  var fmtMoisSeul = new Intl.DateTimeFormat("fr-FR", { month: "long" });
  var fmtJourLong = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" });

  // Par défaut : le mois en cours s'il a un événement à venir, sinon le mois du prochain événement.
  function moisParDefaut(avenir) {
    var auj = L.aujourdhui();
    var debut = new Date(auj.getFullYear(), auj.getMonth(), 1);
    var ceMois = avenir.some(function (e) { var d = L.dateEvenement(e); return d.getFullYear() === auj.getFullYear() && d.getMonth() === auj.getMonth(); });
    if (ceMois || !avenir.length) { return debut; }
    var d = L.dateEvenement(avenir[0]);
    return new Date(d.getFullYear(), d.getMonth(), 1);
  }

  // Le mois montré à l'ouverture. Association : comme avant, d'après les événements.
  // Groupe simple (pas d'événement) : le mois en cours, sauf si le prochain rendez-vous tombe un autre mois.
  function moisDeDepart() {
    if (estAsso()) { return moisParDefaut(L.evenementsAVenir(G())); }
    var auj = L.aujourdhui();
    var rdv = Msg.rendezVous(G(), moi());
    var ceMois = rdv.some(function (x) { return x.date.getFullYear() === auj.getFullYear() && x.date.getMonth() === auj.getMonth(); });
    var d = ceMois || !rdv.length ? auj : rdv[0].date;
    return new Date(d.getFullYear(), d.getMonth(), 1);
  }

  // Les rendez-vous à venir du mois affiché : questions datées que je vois, sauf celles où j'ai dit Non.
  function rendezVousDuMois() {
    var m = moisAffiche || moisDeDepart();
    return Msg.rendezVous(G(), moi()).filter(function (x) { return x.date.getFullYear() === m.getFullYear() && x.date.getMonth() === m.getMonth(); });
  }

  // Sous le calendrier : les rendez-vous du mois (question, jour, heure). Un toucher ouvre le message.
  function sectionRendezVous(avecVide) {
    var liste = rendezVousDuMois();
    if (!liste.length) {
      return avecVide ? etatVide("calme", M("msgAucunRendezVous"), esc(M("msgAucunRendezVousAide"))) : "";
    }
    return '<section class="rendez-vous" id="rendez-vous"><h2 class="section-titre">' + esc(M("msgRendezVousTitre")) + "</h2>" +
      liste.map(function (x) {
        return '<a class="carte" id="rdv-' + esc(x.message.id) + '" href="#message/' + esc(x.message.id) + '">' +
          '<span class="carte-ligne">' + pastilleDate(x.date) +
          '<span><span class="carte-titre">' + esc(x.message.texte) + "</span>" +
          '<span class="carte-quand">' + esc(quandRendezVous(x.message)) + "</span></span></span></a>";
      }).join("") + "</section>";
  }

  // Calendrier du groupe simple : il s'ouvre depuis l'accueil, sans onglet de plus (demande 007).
  function ecranCalendrier() {
    var html = retour("#accueil", M("ongletAccueil")) + entete(G().nom, M("msgCalendrierTitre")) + calendrier() + sectionRendezVous(true);
    return { titre: M("msgCalendrierTitre"), onglet: "accueil", html: html };
  }

  function calendrier() {
    var asso = estAsso();
    var m = moisAffiche || moisDeDepart();
    var annee = m.getFullYear(), mois = m.getMonth();
    var auj = L.aujourdhui();
    var duMois = asso ? L.evenementsDuMois(G(), annee, mois) : [];
    var rdv = rendezVousDuMois();
    var avant = new Date(annee, mois - 1, 1), apres = new Date(annee, mois + 1, 1);
    var html = '<section class="calendrier" aria-labelledby="titre-calendrier">' +
      '<h2 class="calendrier-titre" id="titre-calendrier">' + esc(majuscule(fmtMoisAnnee.format(m))) + "</h2>" +
      '<table class="calendrier-grille"><thead><tr>' +
      ["lun", "mar", "mer", "jeu", "ven", "sam", "dim"].map(function (j) { return '<th scope="col">' + j + "</th>"; }).join("") +
      "</tr></thead><tbody>";
    L.grilleMois(annee, mois).forEach(function (semaine) {
      html += "<tr>" + semaine.map(function (d) {
        if (!d) { return "<td></td>"; }
        var e = duMois.filter(function (x) { return L.memeJour(L.dateEvenement(x), d); })[0];
        var classe = "jour" + (L.memeJour(d, auj) ? " jour--aujourdhui" : "");
        // Un jour qui porte un événement ouvre toujours l'événement ; sinon, le premier rendez-vous du jour.
        var rv = e ? null : rdv.filter(function (x) { return L.memeJour(x.date, d); })[0];
        if (rv) {
          return '<td><a class="' + classe + ' jour--rendez-vous" href="#message/' + esc(rv.message.id) + '" id="jour-rdv-' + esc(rv.message.id) + '"' +
            ' aria-label="' + esc(fmtJourLong.format(d) + " : " + minuscule(M("msgRendezVousTitre")) + ", " + rv.message.texte) + '">' + d.getDate() + "</a></td>";
        }
        if (!e) {
          return '<td><span class="' + classe + '"' + (L.memeJour(d, auj) ? ' aria-label="Aujourd\'hui, ' + esc(fmtJourLong.format(d)) + '"' : "") + ">" + d.getDate() + "</span></td>";
        }
        var p = L.etatPreparation(evenementLu(e));
        return '<td><a class="' + classe + " jour--" + p + '" href="#evenement/' + esc(e.id) + '" id="jour-' + esc(e.id) + '"' +
          ' aria-label="' + esc(fmtJourLong.format(d) + " : " + e.titre + ", " + minuscule(L.LIBELLES_PREPARATION[p])) + '">' + d.getDate() + "</a></td>";
      }).join("") + "</tr>";
    });
    html += "</tbody></table>" +
      '<div class="boutons-ligne calendrier-mois">' +
      '<button type="button" class="bouton bouton--secondaire bouton--petit" data-mois="-1">Voir ' + esc(fmtMoisSeul.format(avant)) + "</button>" +
      '<button type="button" class="bouton bouton--secondaire bouton--petit" data-mois="1">Voir ' + esc(fmtMoisSeul.format(apres)) + "</button></div>" +
      '<ul class="legende">' +
      (asso
        ? '<li><span class="jour jour--a-jour" aria-hidden="true"></span><span><strong>À jour</strong> : rien en retard ni d\'urgent</span></li>' +
          '<li><span class="jour jour--en-cours" aria-hidden="true"></span><span><strong>En cours</strong> : des actions à faire cette semaine</span></li>' +
          '<li><span class="jour jour--retard" aria-hidden="true"></span><span><strong>En retard</strong> : au moins une action a dépassé sa date</span></li>'
        : "") +
      legendeRendezVous() +
      "</ul>" +
      (!asso || duMois.length ? "" : '<p class="discret">Pas d\'événement ce mois-ci.</p>') +
      "</section>";
    return html;
  }

  function legendeRendezVous() {
    return '<li><span class="jour jour--rendez-vous" aria-hidden="true"></span><span><strong>' + esc(M("msgRendezVousTitre")) + "</strong> : " +
      esc(M("msgLegendeRendezVous")) + "</span></li>";
  }

  function changerMois(delta) {
    var m = moisAffiche || moisDeDepart();
    moisAffiche = new Date(m.getFullYear(), m.getMonth() + delta, 1);
    // Essai 3 : à côté d'un détail ouvert, seule la colonne de gauche est redessinée ; l'écran de droite n'est pas touché.
    if (ORDI.matches && colonnes && !colonnes.ici) {
      var auClavier = document.getElementById("liste").contains(document.activeElement);
      remplirListe(colonnes);
      var bouton = auClavier ? document.querySelector('#liste [data-mois="' + delta + '"]') : null;
      if (bouton) { bouton.focus({ preventScroll: true }); }
      return;
    }
    rendre({ garderDefilement: true });
  }

  // ---------- Un événement (3 onglets) ----------

  function ecranEvenement(id, onglet, sous, reste) {
    // Créer un événement : le bureau seul ; les autres retrouvent la liste, sans message.
    if (id === "nouveau" && !onglet) { return gere() ? ecranCreerEvenement() : ecranEvenements(); }
    // Demande 009, écran 9 : le même écran, prérempli avec le titre d'une idée retenue ; même règle pour qui n'est pas du bureau.
    if (id === "nouveau" && onglet === "idee" && sous) { return gere() ? ecranCreerEvenement(sous) : ecranEvenements(); }
    var e = L.trouverEvenement(G(), id);
    if (!e) { return introuvable(); }
    // Modifier, supprimer et refaire l'événement (demande 006b) : le bureau seul, événement à venir ou passé ;
    // les autres retrouvent l'événement, sans message.
    if (["modifier", "supprimer", "refaire"].indexOf(onglet) >= 0) {
      if (gere()) { return onglet === "modifier" ? ecranModifierEvenement(e) : onglet === "supprimer" ? ecranSupprimerEvenement(e) : ecranRefaireEvenement(e); }
      onglet = "actions";
    }
    var passe = L.estPasse(e);
    // Grand vert, 2ᵉ passe (décision 1) : au téléphone, toucher la ligne d'un poste ouvre ses créneaux, de haut en bas, avec un retour
    // vers la liste (#evenement/<id>/volontaires/<poste>), pour les trois accès. Poste inconnu : l'onglet Volontaires.
    if (onglet === "volontaires" && sous) {
      var lePoste = Ev.trouverPoste(e, sous);
      if (lePoste && !reste && e.creneaux.length) { return ecranVuePoste(e, lePoste); }
      sous = null;
    }
    // Demande 024b : les retours, pour le bureau seul ; les autres retrouvent l'événement, sans phrase.
    if (onglet === "retours" && !sous && gere()) { return ecranRetours(e); }
    // Ajouter ou modifier une action : le bureau seul, événement à venir. Sa fiche (demande 018) : le bureau et ses référents, événement
    // à venir ou passé. Les autres retrouvent l'événement, sans phrase.
    if (onglet === "action") {
      var action = sous && sous !== "nouvelle" ? Ev.trouverAction(e, sous) : null;
      if (sous === "nouvelle" && !reste && peutModifier(e)) { return ecranAction(e); }
      if (sous && sous !== "nouvelle" && !action && gere()) { return nExistePlus(e, "actionIntrouvable", "actions"); }
      if (action && reste && peutModifier(e)) { return ecranAction(e, action); }
      if (action && !reste && peutChangerEtat(action)) { return ecranFicheAction(e, action); }
      onglet = "actions";
    }
    // Demande 020 : les créneaux ne se saisissent plus un par un (l'écran de la 006 est retiré jusqu'à la 020b) ; on crée un poste.
    if (onglet === "creneau") { onglet = "volontaires"; }
    if (onglet === "poste") {
      if (sous === "nouveau" && peutModifier(e)) { return ecranCreerPoste(e); }
      // Demande 020c : l'écran du poste, pour le bureau seul, événement à venir ; poste inconnu ou déjà supprimé, autre accès,
      // événement passé : l'onglet Volontaires, sans formulaire ni phrase.
      var poste = sous && sous !== "nouveau" ? Ev.trouverPoste(e, sous) : null;
      if (poste && peutModifier(e)) { return ecranPoste(e, poste); }
      onglet = "volontaires";
    }
    // Partager le tableau : les trois accès, pour un événement à venir qui a au moins un poste ; sinon, l'onglet Volontaires.
    if (onglet === "partager") {
      if (!sous && !passe && postesDe(e).length && e.creneaux.length) { return ecranPartager(e); }
      onglet = "volontaires";
    }
    // Demande 020 (réponse du 30 nov.) : un événement passé qui a un bilan s'ouvre sur Bilan ; tous les autres sur Volontaires.
    if (["actions", "volontaires", "bilan"].indexOf(onglet) < 0) {
      onglet = passe && e.bilan ? "bilan" : "volontaires";
    }
    var date = L.dateEvenement(e);
    // Demande 020b : tant que le tableau est affiché (onglet Volontaires, au moins un poste), la fiche prend toute la largeur à
    // côté du menu : la liste des événements n'est pas à l'écran, le lien « Événements » la rouvre.
    var tableau = onglet === "volontaires" && postesDe(e).length > 0 && e.creneaux.length > 0;
    // Demande 009 : l'idée d'où vient l'événement, pour qui a le droit de la voir ; les autres ne voient rien à cette place.
    var idee = Msg.ideeDeLEvenement(G(), moi(), e);
    var html = retour("#evenements", "Événements") +
      // Essai 2 de la 020b (direction artistique, C2) : dans le surtitre, l'horaire (« 14 h – 12 h ») tient d'un seul morceau ;
      // la ligne se coupe au point médian. Chaque morceau est échappé ; seul le span est écrit ici.
      // Grand vert, 2ᵉ passe (retouche 4 de Yoann, 6 déc.) : « À jour » quitte l'en-tête ; « En cours », « En retard » et « Passé » restent.
      entete("", e.titre, L.etatPreparation(evenementLu(e)) === "a-jour" ? "" : etiquettePreparation(e), [esc(dateEvenementLongue(e) + (passe ? " " + date.getFullYear() : "")),
        horaires(e.debut, e.fin) ? '<span class="insecable">' + esc(horaires(e.debut, e.fin)) + "</span>" : "", esc(e.lieu || "")].filter(Boolean).join(" · ")) +
      (idee ? '<p><a class="lien-suite" id="vient-idee" href="#message/' + esc(idee.id) + '">' + esc(M("msgEvenementVientIdee", { titre: idee.texte })) + "</a></p>" : "") +
      lienRetours(e) +
      bandeauMessage() +
      // Rubrique Actions, bureau seulement : « Modifier l'événement », entre l'en-tête et les rubriques.
      (onglet === "actions" && gere() ? '<p><a class="lien-suite" id="modifier-evenement" href="' + hrefEvenement(e, "modifier") + '">' + esc(M("modifierLEvenement")) + "</a></p>" : "") +
      // Grand vert, 2ᵉ passe : la carte récap à cheval sur l'aplat (onglet Volontaires d'un événement à venir qui a des postes).
      (tableau && !passe ? recapFiche(e) : "") +
      '<nav class="sous-onglets" aria-label="Rubriques de l\'événement">' +
      sousOnglet(e, "volontaires", M("ongletVolontaires"), onglet) +
      sousOnglet(e, "actions", "Actions", onglet) +
      sousOnglet(e, "bilan", "Bilan", onglet) +
      "</nav>";
    var r;
    if (onglet === "volontaires") { r = ongletVolontaires(e); }
    else if (onglet === "bilan") { r = ongletBilan(e); }
    else { r = ongletActions(e); }
    var noms = { actions: "Actions", "volontaires": M("ongletVolontaires"), bilan: "Bilan" };
    if (tableau) { return { titre: noms[onglet] + " — " + e.titre, onglet: "evenements", html: html + r, large: true, feuille: e.id, vert: "fiche" }; }
    return { titre: noms[onglet] + " — " + e.titre, onglet: "evenements", html: html + r, liste: { sorte: "evenements", ouvert: "#evenement/" + e.id }, vert: "fiche" };
  }

  function sousOnglet(e, cle, libelle, actif) {
    return '<a href="#evenement/' + esc(e.id) + "/" + esc(cle) + '"' + (cle === actif ? ' aria-current="page"' : "") + ">" + esc(libelle) + "</a>";
  }

  // « N en retard » se lit du bureau seul (journal du 2026-12-03) : pour les autres, rien à écrire.
  function compterRetards(e, actions) { return gere() ? actions.filter(function (a) { return L.estEnRetard(a, e); }).length : 0; }

  function texteAvancement(e) {
    var nbRetard = compterRetards(e, e.actions);
    var t = "<strong>" + L.compterFaites(e) + " sur " + e.actions.length + "</strong> actions faites";
    if (nbRetard) { t += ' · <span class="texte-alerte">' + nbRetard + " en retard</span>"; }
    return t;
  }

  function pourcentage(e) { return Math.round(100 * L.compterFaites(e) / Math.max(1, e.actions.length)); }

  // Demande 018b : le groupe « À prendre » dit combien d'actions restent à prendre ; « Sans date limite » n'a pas de date.
  function metaGroupe(g, e) {
    if (g.sorte === "a-prendre") { return esc(Mn("nActions", g.actions.filter(function (a) { return a.statut !== "fait" && L.estAPrendre(a); }).length)); }
    var faites = g.actions.filter(function (a) { return a.statut === "fait"; }).length;
    var retards = compterRetards(e, g.actions), joursAvant = Math.max.apply(null, g.actions.map(function (a) { return a.joursAvant; }));
    return (g.sorte === "sans-date" ? "" : esc(dateCourte(L.ajouterJours(L.dateEvenement(e), -joursAvant))) + " · ") + faites + " sur " + g.actions.length +
      (retards ? ' · <span class="texte-alerte">' + retards + " en retard</span>" : "");
  }

  // Les échéances sont repliées ; on ouvre d'office celles qui ont du retard,
  // ou la première qui n'est pas terminée. Demande 018b : « À prendre », en premier, est ouvert jusqu'à cinq actions et replié au-delà.
  // Un groupe où un commentaire est en cours de frappe est ouvert : l'action a pu changer de groupe.
  var A_PRENDRE_OUVERTES = 5;
  function ongletActions(evenement) {
    var e = evenementLu(evenement);
    var modifiable = peutModifier(e);
    var ajout = modifiable
      ? '<a class="bouton bouton--principal" id="ajouter-action" href="#evenement/' + esc(e.id) + '/action/nouvelle">' + esc(M("ajouterUneAction")) + "</a>"
      : "";
    // Bureau seulement, événement à venir ou passé : « Refaire cet événement », tout en bas.
    var refaire = gere() ? '<p><a class="lien-suite" id="refaire-evenement" href="' + hrefEvenement(e, "refaire") + '">' + esc(M("refaireCetEvenement")) + "</a></p>" : "";
    if (!e.actions.length) { return ajout + etatVide("panneau", M("aucuneAction"), modifiable ? esc(M("aucuneActionAide")) : "") + refaire; }
    var groupes = groupesEcheance(e);
    var echeances = groupes.filter(function (g) { return g.sorte === "echeance"; });
    var aOuvrir = echeances.filter(function (g) { return g.actions.some(function (a) { return L.estEnRetard(a, e); }); });
    if (!aOuvrir.length) {
      aOuvrir = echeances.filter(function (g) { return g.actions.some(function (a) { return a.statut !== "fait"; }); }).slice(0, 1);
    }
    aOuvrir = aOuvrir.concat(groupes.filter(function (g) { return (g.sorte === "a-prendre" && g.actions.length <= A_PRENDRE_OUVERTES) || g.actions.some(ecritCommence); }));
    var html = ajout + '<p class="avancement" id="avancement">' + texteAvancement(e) + "</p>" +
      '<div class="barre" aria-hidden="true"><span id="barre" style="width:' + pourcentage(e) + '%"></span></div>';
    groupes.forEach(function (g) {
      var i = g.sorte === "echeance" ? echeances.indexOf(g) : g.sorte;
      html += '<details class="repli" id="groupe-' + i + '" data-groupe="' + g.sorte + '"' + (aOuvrir.indexOf(g) >= 0 ? " open" : "") + ">" +
        '<summary><span class="repli-titres"><span class="repli-titre">' + esc(g.echeance) + "</span>" +
        '<span class="repli-meta" id="groupe-meta-' + i + '">' + metaGroupe(g, e) + "</span></span></summary>" +
        '<div class="repli-corps"><ul class="actions">' + g.actions.map(function (a) { return ligneAction(a, e, "evenement"); }).join("") + "</ul></div></details>";
    });
    html += '<p class="discret note-bas">' + esc(M("noteActionsLecture")) + "</p>";
    return html + refaire;
  }

  // ---------- Demandes 020 et 020b : l'onglet Volontaires, le tableau des postes et de leurs créneaux ----------
  // Une case par place : « Libre », ou le prénom et l'initiale de l'inscrit. Un créneau à 0 place est fermé : « Fermé », sans case.
  // Au téléphone (moins de 1024 px) : des pastilles pour choisir un poste, puis ses créneaux de haut en bas.
  // À l'ordinateur (demande 020b, N22, journal du 2026-12-02) : une ligne par poste, les heures de gauche à droite, sur toute la largeur ;
  // les jours l'un sous l'autre, chacun avec sa ligne des heures. Un créneau est un bloc aussi large que sa durée ; l'horaire se lit sur
  // la ligne des heures. Les deux vues sont dans la page ; la feuille de style montre l'une ou l'autre selon la largeur. Le tableau de
  // l'ordinateur est dessiné après l'affichage (ajusterTableau), parce que son échelle dépend de la largeur.
  var DUREE_MIN_TABLEAU = 24;  // au téléphone : un créneau plus court va dans « Autres créneaux » (demande 020, inchangé)
  var LARGE = 1440;            // à partir de cette largeur, le tableau ne défile jamais de côté (réponse 1 du 2 déc.)
  var BLOC_MIN = 100;          // la place d'une case : 2 + 4 + 88 + 4 + 2 px (N22)
  var CASE_MIN = 88, ECART_CASES = 4, MARGE_BLOC = 12;
  var HEURE_MAX = 200;         // plafond : 1 h mesure 200 px au plus
  var RANGEES_MAX = 6;         // au-delà de 6 rangées de cases : le résumé large
  var CASE_ETROITE = 44;       // à 1440 px et plus, une case ne rétrécit pas sous 44 px : le créneau passe au résumé étroit
  var BLOC_ETIQUETTE = 82;     // un créneau fermé d'au moins 82 px porte « Fermé » dans son étiquette

  // « 30 min », « 1 h », « 1 h 30 ».
  function texteDuree(min) {
    if (min < 60) { return M("dureeMinutes", { min: min }); }
    var h = Math.floor(min / 60), m = min % 60;
    return m ? M("heureMinutes", { h: h, min: (m < 10 ? "0" : "") + m }) : M("heureRonde", { h: h });
  }
  function enHHMM(minutes) { return ("0" + Math.floor(minutes / 60)).slice(-2) + ":" + ("0" + (minutes % 60)).slice(-2); }

  // L'horaire écrit d'un créneau créé par « Créer un poste » : « 9 h 30 – 10 h 30 », ou « La veille, 18 h – 20 h ».
  function horairePoste(debut, fin, jour) {
    var h = horaires(debut, fin);
    return jour === -1 ? MA("horaireVeille", { horaire: h }) : h;
  }

  // Au téléphone, un créneau prend place sous son poste s'il a lieu un jour de l'événement, si son horaire écrit est « début – fin »
  // et s'il dure assez. Les autres (la veille, « Le matin, avant 9 h ») restent dans « Autres créneaux » (choix 27 du parcours 020b).
  function dansLaListe(e, c) {
    var jour = c.jour || 0;
    return (jour === 0 || (jour === 1 && !!e.deuxJours)) && c.horaire === horaires(c.debut, c.fin) && Ev.dureeCreneau(c) >= DUREE_MIN_TABLEAU;
  }
  // À l'ordinateur et sur le papier : dans la grille de son jour, la veille comprise, dès qu'il a ses heures (30 min au moins).
  function dansLaGrille(e, c) { return Ev.dansLaGrille(e, c, horairePoste); }
  function postesDe(e) { return e.postes || []; }
  function nomDuPoste(e, c) { var p = Ev.trouverPoste(e, c.posteId); return p ? p.nom : c.titre; }
  // Demande 020b : pour un événement de deux jours, l'horaire d'un créneau se lit avec son jour (« Dimanche 14 juin · 10 h – 11 h »).
  function horaireLu(e, c) {
    return e.deuxJours && dansLaListe(e, c) ? MA("creneauJourHoraire", { jour: dateLongue(L.jourCreneau(e, c)), horaire: c.horaire }) : c.horaire;
  }

  // Les cases d'un créneau : les places prises d'abord, puis les libres. actif : événement à venir ; sinon rien ne réagit, et
  // l'étiquette lue n'invite pas à toucher. Demande 021 : « Libre » ouvre la fenêtre d'inscription ; sa propre case (N20) ouvre la
  // fenêtre de retrait ; pour le bureau, la case d'un autre ouvre sa fiche, événement passé compris. Pour un membre, un visiteur ou
  // par lien, la case d'un autre ne réagit pas. Toujours le prénom et l'initiale, jamais le nom complet.
  function sansPointFinal(nom) { return String(nom).replace(/\.$/, ""); }
  function casesCreneau(e, c, actif) {
    var poste = nomDuPoste(e, c), html = "", ctx = contexteVolontaires(e), horaire = horaireLu(e, c);
    var ou = ' data-evenement="' + esc(e.id) + '"';
    c.inscrits.forEach(function (v) {
      var nom = L.nomPublic(v, ctx.groupe), mots = { poste: poste, horaire: horaire, nom: nom };
      // Dans les phrases lues qui continuent après le nom (« … : vous, Karim B. Toucher… »), le point de l'initiale sert de point final.
      var suite = { poste: poste, horaire: horaire, nom: sansPointFinal(nom) };
      if (estAMoi(v, ctx)) {
        html += actif
          ? '<button type="button" class="case case--prise case--moi" data-ma-case="' + esc(v.jeton) + '"' + ou + ' aria-label="' + esc(M("caseAMoiLue", suite)) + '">' + esc(nom) + "</button>"
          : '<span class="case case--prise case--moi" role="img" aria-label="' + esc(M("caseAMoiLuePassee", mots)) + '">' + esc(nom) + "</span>";
      } else if (ctx.bureau) {
        html += '<button type="button" class="case case--prise" data-inscrit="' + esc(v.jeton) + '"' + ou + ' aria-label="' + esc(M("casePriseLueBureau", suite)) + '">' + esc(nom) + "</button>";
      } else {
        html += '<span class="case case--prise" role="img" aria-label="' + esc(M("casePriseLue", mots)) + '">' + esc(nom) + "</span>";
      }
    });
    var lu = esc(M(actif ? "caseLibreLue" : "caseLibreLuePassee", { poste: poste, horaire: horaire }));
    for (var i = 0; i < L.placesRestantes(c); i++) {
      html += actif
        ? '<button type="button" class="case case--libre" data-inscrire="' + esc(c.id) + '"' + ou + ' aria-label="' + lu + '">' + esc(M("caseLibre")) + "</button>"
        : '<span class="case case--libre" role="img" aria-label="' + lu + '">' + esc(M("caseLibre")) + "</span>";
    }
    return '<div class="cases">' + html + "</div>";
  }
  function etiquetteFerme(e, c) {
    return '<span class="etiquette" role="img" aria-label="' + esc(M("creneauFermeLu", { poste: nomDuPoste(e, c), horaire: horaireLu(e, c) })) + '">' + esc(M("creneauFerme")) + "</span>";
  }
  // Une ligne de créneau, au téléphone et dans « Autres créneaux » : l'horaire (et le poste dans « Autres créneaux »), puis les cases.
  // Demande 020b : pour un événement de deux jours, le jour est écrit devant l'horaire ; si la ligne se coupe, c'est entre les deux.
  function ligneCreneau(e, c, actif, avecPoste) {
    var ferme = c.places === 0;
    var titre = e.deuxJours && dansLaListe(e, c)
      ? '<p class="creneau-titre suite"><span class="suite-part">' + esc(dateLongue(L.jourCreneau(e, c))) + '</span><span class="suite-part insecable"><span class="suite-point"> · </span>' + esc(c.horaire) + "</span></p>"
      : '<p class="creneau-titre">' + esc(c.horaire) + "</p>";
    return '<li class="creneau' + (ferme ? " creneau--ferme" : "") + '" data-creneau="' + esc(c.id) + '">' +
      (avecPoste
        ? '<p class="creneau-titre"' + attributsPicto(nomDuPoste(e, c)) + ">" + (Ev.trouverPoste(e, c.posteId) ? nomPosteTableau(e, Ev.trouverPoste(e, c.posteId)) : esc(c.titre)) + '</p><p class="creneau-horaire">' + esc(c.horaire) + "</p>"
        : titre) +
      (ferme ? etiquetteFerme(e, c) : casesCreneau(e, c, actif)) + "</li>";
  }

  function ongletVolontaires(e) {
    var passe = L.estPasse(e);
    var postes = postesDe(e);
    if (!postes.length || !e.creneaux.length) {
      if (passe) { return etatVide("panneau", M("aucunPoste"), ""); }
      return peutModifier(e)
        ? etatVide("panneau", M("aucunPoste"), esc(M("aucunPosteAide")),
          '<a class="bouton bouton--principal" id="creer-poste" href="' + hrefEvenement(e, "poste/nouveau") + '">' + esc(M("creerUnPoste")) + "</a>")
        : etatVide("panneau", M("aucunPoste"), esc(M("aucunPosteAideMembre")));
    }
    var html = "";
    if (!passe) {
      // Grand vert, 2ᵉ passe : le compteur est dans la carte récap, au-dessus des onglets (recapFiche).
      var partager = '<a class="bouton bouton--principal" id="partager-tableau" href="' + hrefEvenement(e, "partager") + '">' + esc(M("partagerLeTableau")) + "</a>";
      // « Créer un poste » n'est proposé qu'à l'ordinateur : le bureau prépare la grille sur un grand écran (réponse du 30 nov.).
      // Grand vert, 2ᵉ passe (marque Fiche 5) : au téléphone, la barre du bas, fixe au-dessus du menu : pour le bureau le bouton
      // pour modifier en contour, puis le partage, plein. À l'ordinateur, rien ne change.
      html += peutModifier(e)
        ? '<div class="boutons-ligne boutons-volontaires bande-fiche">' +
          '<a class="bouton bouton--secondaire seulement-tel" id="modifier-evenement-bas" href="' + hrefEvenement(e, "modifier") + '">' + esc(M("modifierLEvenement")) + "</a>" + partager +
          '<a class="bouton bouton--secondaire seulement-ordi" id="creer-poste" href="' + hrefEvenement(e, "poste/nouveau") + '">' + esc(M("creerUnPoste")) + "</a></div>"
        : '<div class="boutons-volontaires bande-fiche bande-fiche--seul">' + partager + "</div>";
    }
    return html + outilsVolontaires(e) + tableauVolontaires(e);
  }

  // Demande 020b, les outils du bureau, à l'ordinateur seulement : deux liens gris côte à côte, jamais un bouton principal.
  // « Imprimer le tableau » reste pour un événement passé ; « Exporter les inscrits » ne vaut que pour un événement à venir.
  // Un membre, un visiteur ou la page ouverte par lien n'ont ni l'un ni l'autre ; l'export est contrôlé une seconde fois par sa règle.
  function outilsVolontaires(e) {
    if (parLien || !gere()) { return ""; }
    return '<p class="outils-volontaires seulement-ordi" id="outils-volontaires">' +
      '<button type="button" class="lien-bouton lien-bouton--ligne" id="imprimer-tableau" data-imprimer-tableau>' + esc(M("imprimerLeTableau")) + "</button>" +
      (L.estPasse(e) ? "" : '<button type="button" class="lien-bouton lien-bouton--ligne" id="exporter-inscrits" data-exporter="' + esc(e.id) + '">' + esc(M("exporterLesInscrits")) + "</button>") +
      "</p>";
  }

  // Le compteur et le tableau, les mêmes dans l'appli et sur le tableau ouvert par lien (demande 021).
  function compteurVolontaires(e) {
    var libres = L.compterPlacesLibres(e);
    // Habillage Grand vert : la jauge des places prises, dessinée sous le compteur (feuille de style, --pris).
    return '<h2 class="compteur-volontaires" id="compteur-volontaires"' + stylePris(L.compterPlaces(e) - libres, L.compterPlaces(e)) + ">" +
      esc(libres ? Mn("compteurPlacesLibres", libres, { total: L.compterPlaces(e) }) : M("compteurComplet")) + "</h2>";
  }
  function tableauVolontaires(e) {
    var passe = L.estPasse(e);
    // À l'ordinateur : le tableau, dessiné par ajusterTableau à la largeur de la page.
    var html = '<div class="grille-volontaires" data-evenement="' + esc(e.id) + '"></div>' + listeVolontaires(e, !passe);
    // À l'ordinateur, « Autres créneaux » ne garde que les créneaux sans heure lisible (ou de moins de 30 min) : un créneau de la
    // veille qui a ses heures est dans le tableau, sous le titre de son jour (journal du 2026-12-02).
    var autres = e.creneaux.filter(function (c) { return !dansLaGrille(e, c); });
    if (autres.length) {
      html += '<section class="section autres-creneaux seulement-ordi" aria-labelledby="titre-autres-ordi"><h2 class="section-titre" id="titre-autres-ordi">' + esc(M("autresCreneaux")) + "</h2>" +
        '<ul class="creneaux">' + autres.map(function (c) { return ligneCreneau(e, c, !passe, true); }).join("") + "</ul></section>";
    }
    return html + bandeMessage(e);
  }

  // Au téléphone. Grand vert, 2ᵉ passe (décision 1 du 2026-12-05, arbitrage de la session) : les pastilles sont retirées. Sur la fiche,
  // la liste des postes (LignePoste) vient en haut ; dessous, les créneaux de tous les postes, comme avant. Toucher une ligne ouvre la
  // vue d'un poste (ecranVuePoste) : « Places libres », puis les créneaux de ce seul poste. La page ouverte par lien garde la structure
  // de la 021 : les créneaux de tous les postes, sans liste ni pastilles.
  // Le choix « Places libres » est gardé pendant la visite (retour de la fenêtre d'inscription compris), pour cet événement.
  var filtreVolontaires = { evenement: null, poste: "tous", libres: false };
  function filtreDe(e, poste) {
    if (filtreVolontaires.evenement !== e.id) { filtreVolontaires = { evenement: e.id, poste: "tous", libres: false }; }
    filtreVolontaires.poste = poste || "tous";
    return filtreVolontaires;
  }

  // LignePoste : le picto, le nom, le nombre de volontaires dessous ; à droite les recettes prévues (bureau seul, s'il y en a) et
  // l'étiquette de remplissage. Toute la ligne ouvre la vue du poste. Le nom porte data-pastille : c'est lui qui choisit le poste,
  // comme la pastille d'avant (le retour de la vue du poste porte data-pastille="tous").
  function recettePoste(e, p) {
    var r = gere() && e.recettesPrevues && Object.prototype.hasOwnProperty.call(e.recettesPrevues, p.nom) ? e.recettesPrevues[p.nom] : undefined;
    return typeof r === "number" ? r : null;
  }
  function lignePoste(e, p) {
    var creneaux = Ev.creneauxDuPoste(e, p);
    var places = creneaux.reduce(function (n, c) { return n + c.places; }, 0);
    var inscrits = creneaux.reduce(function (n, c) { return n + c.inscrits.length; }, 0);
    var libres = creneaux.reduce(function (n, c) { return n + L.placesRestantes(c); }, 0);
    var recette = recettePoste(e, p);
    return '<li><a class="ligne ligne-du-poste" href="' + hrefEvenement(e, "volontaires/" + esc(p.id)) + '">' +
      '<span class="ligne-picto"' + attributsPicto(p.nom) + ' aria-hidden="true"></span>' +
      '<span class="ligne-texte"><span class="ligne-libelle" data-pastille="' + esc(p.id) + '">' + libelleFin(p.nom) + "</span>" +
      '<span class="ligne-detail">' + esc(Mn("posteVolontairesSur", inscrits, { total: places })) + "</span></span>" +
      '<span class="ligne-valeur">' + (recette === null ? "" : '<span class="ligne-montant" aria-label="' + esc(M("posteRecettesLu", { montant: L.formaterEuros(recette) })) + '">' + esc(L.formaterEuros(recette)) + "</span>") +
      '<span class="etiquette etiquette-etat" data-remplissage="' + remplissage(libres) + '">' + esc(libres ? Mn("creneauManque", libres) : M("msgComplet")) + "</span></span></a></li>";
  }
  function listePostes(e) {
    return '<h2 class="section-titre titre-postes" id="titre-postes">' + esc(M("postesTitre")) + "</h2>" +
      '<ul class="lignes liste-postes" aria-label="' + esc(M("pastillesTitre")) + '">' + postesDe(e).map(function (p) { return lignePoste(e, p); }).join("") + "</ul>";
  }

  // La carte récap de la fiche (marque Fiche 2) : le compteur des places et sa jauge ; puis les recettes prévues (bureau seul, s'il y
  // en a) et le nombre de postes, en chiffres.
  function recapFiche(e) {
    var total = postesDe(e).reduce(function (n, p) { var r = recettePoste(e, p); return r === null ? n : (n || 0) + r; }, null);
    var chiffre = function (valeur, legende) {
      return '<span class="recap-chiffre"><span class="recap-valeur">' + esc(valeur) + '</span> <span class="recap-legende">' + esc(legende) + "</span></span>";
    };
    return '<section class="recap-fiche" id="recap-fiche">' + compteurVolontaires(e) +
      '<p class="recap-chiffres">' + (total === null ? "" : chiffre(L.formaterEuros(total), M("recapRecettesPrevues"))) +
      chiffre(String(postesDe(e).length), Mn("recapPostes", postesDe(e).length)) + "</p></section>";
  }

  // La vue d'un poste, au téléphone : le retour vers la liste (le nom de l'événement), le nom du poste et ses places libres, puis
  // la vue de la 020 pour ce seul poste. À l'ordinateur, la même vue (le tableau en lignes montre déjà chaque poste sur sa ligne).
  function ecranVuePoste(e, p) {
    var passe = L.estPasse(e);
    var libres = Ev.creneauxDuPoste(e, p).reduce(function (n, c) { return n + L.placesRestantes(c); }, 0);
    var html = '<a class="retour" href="' + hrefEvenement(e, "volontaires") + '" data-pastille="tous">' + esc(e.titre) + "</a>" +
      '<header class="entete"><h1 tabindex="-1"' + attributsPicto(p.nom) + ">" + esc(p.nom) + "</h1>" +
      '<p class="sous-titre">' + esc(Mn("posteNPlacesLibres", libres)) + "</p></header>" +
      bandeauMessage() + listeVolontaires(e, !passe, p.id) + bandeMessage(e);
    return { titre: p.nom + " — " + e.titre, onglet: "evenements", html: html, vuePoste: true };
  }

  function listeVolontaires(e, actif, poste) {
    var f = filtreDe(e, poste);
    var garder = function (c) { return !f.libres || L.placesRestantes(c) > 0; };
    var dansListe = function (c) { return dansLaListe(e, c); };
    // Grand vert, 2ᵉ passe, essai 2 : « Places libres » est aussi sur la fiche, sous la liste des postes, au-dessus des créneaux de tous
    // les postes (son état est celui de la vue d'un poste : un seul choix par événement).
    var interrupteur = '<button type="button" class="interrupteur" data-places-libres aria-pressed="' + f.libres + '">' + esc(M("pastillePlacesLibres")) + "</button>";
    var html = '<div class="liste-volontaires' + (poste ? " liste-un-poste" : "") + '">' +
      (poste ? interrupteur : !parLien ? listePostes(e) + interrupteur : "");
    var vus = 0;
    postesDe(e).forEach(function (p) {
      if (f.poste !== "tous" && f.poste !== p.id) { return; }
      var liste = Ev.creneauxDuPoste(e, p).filter(dansListe);
      // Demande 020b : sur deux jours, les créneaux d'un poste viennent par jour, puis par heure.
      if (e.deuxJours) {
        liste = liste.map(function (c, i) { return { c: c, i: i }; })
          .sort(function (a, b) { return (a.c.jour || 0) - (b.c.jour || 0) || Ev.enMinutes(a.c.debut) - Ev.enMinutes(b.c.debut) || a.i - b.i; })
          .map(function (x) { return x.c; });
      }
      var montres = liste.filter(garder);
      if (!montres.length) { return; }
      vus += montres.length;
      var libres = liste.reduce(function (n, c) { return n + L.placesRestantes(c); }, 0);
      // Demande 020c (N24) : pour le bureau, événement à venir, le nom du poste ouvre l'écran du poste.
      var ouvre = actif && !parLien && peutModifier(e);
      html += '<section class="section section-poste"><h2 class="section-titre' + (ouvre ? " section-titre--ouvre" : "") + '"' + attributsPicto(p.nom) + ">" + (ouvre ? nomPosteQuiSOuvre(e, p) : "<span>" + esc(p.nom) + "</span>") +
        '<span class="discret etiquette-etat" data-remplissage="' + remplissage(libres) + '">' + esc(Mn("posteNPlacesLibres", libres)) + "</span></h2>" +
        '<ul class="creneaux">' + montres.map(function (c) { return ligneCreneau(e, c, actif, false); }).join("") + "</ul></section>";
    });
    var autres = e.creneaux.filter(function (c) { return !dansListe(c) && garder(c) && (f.poste === "tous" || c.posteId === f.poste); });
    if (autres.length) {
      vus += autres.length;
      html += '<section class="section autres-creneaux" aria-labelledby="titre-autres"><h2 class="section-titre" id="titre-autres">' + esc(M("autresCreneaux")) + "</h2>" +
        '<ul class="creneaux">' + autres.map(function (c) { return ligneCreneau(e, c, actif, true); }).join("") + "</ul></section>";
    }
    if (!vus) { html += '<p class="calme vide-places">' + esc(M(f.poste === "tous" ? "compteurComplet" : "placesLibresVidePoste")) + "</p>"; }
    return html + "</div>";
  }
  // « Places libres », dans la vue d'un poste et sur la fiche.
  function choisirPastille(bouton) {
    filtreVolontaires.libres = !filtreVolontaires.libres;
    rendre({ garderDefilement: true });
    var b = document.querySelector("#vue [data-places-libres]");
    if (b) { b.focus({ preventScroll: true }); }
  }

  // ---------- N22 · Le tableau en lignes (à partir de 1024 px) ----------

  // La largeur d'un mot en 16 px, pour savoir s'il tient (« libres » dans un résumé étroit, « Fermé », une heure sur la ligne des heures).
  // Mesurée avec la police de l'appli ; les mesures sont refaites quand elle est chargée (voir plus bas).
  var toile = null, largeursTexte = {};
  function largeurTexte(texte, graisse) {
    var cle = graisse + "|" + texte;
    if (largeursTexte[cle] === undefined) {
      toile = toile || document.createElement("canvas").getContext("2d");
      toile.font = graisse + ' 16px "Figtree", "Trebuchet MS", system-ui, sans-serif';
      largeursTexte[cle] = toile.measureText(texte).width;
    }
    return largeursTexte[cle];
  }

  // Les heures écrites sur la ligne des heures d'un jour (choix 21) : le premier début, rond ou non ; chaque heure ronde ; la dernière fin.
  // Le premier début et la dernière fin priment : une heure ronde dont l'étiquette serait à moins de « ecart » de l'une des deux (ou de
  // l'heure ronde d'avant) garde son trait et perd son étiquette. x(minutes) rend la place du trait ; largeur(texte), celle du mot ;
  // marge : l'écart entre un trait et son étiquette. Rend [{ minutes, texte, fin (vrai pour la dernière fin), ecrite }].
  function heuresDuJour(j, x, largeur, marge, ecart) {
    var texte = function (m) { return heureLisible(enHHMM(m)); };
    var premier = { minutes: j.debut, texte: texte(j.debut), ecrite: true };
    var dernier = { minutes: j.fin, texte: texte(j.fin), fin: true, ecrite: true };
    var droite = x(j.debut) + marge + largeur(premier.texte);
    var limite = x(j.fin) - marge - largeur(dernier.texte);
    var liste = [premier];
    for (var m = Math.floor(j.debut / 60) * 60 + 60; m < j.fin; m += 60) {
      var h = { minutes: m, texte: texte(m), ecrite: false };
      var gauche = x(m) + marge;
      if (gauche >= droite + ecart && gauche + largeur(h.texte) + ecart <= limite) { h.ecrite = true; droite = gauche + largeur(h.texte); }
      liste.push(h);
    }
    liste.push(dernier);
    return liste;
  }

  // Les bornes d'un jour, en minutes : son début, sa fin, chaque heure ronde, le début et la fin de chaque créneau.
  function bornesDuJour(j) {
    var vues = {}, bornes = [];
    var ajouter = function (m) { if (!vues[m]) { vues[m] = true; bornes.push(m); } };
    ajouter(j.debut); ajouter(j.fin);
    for (var m = Math.floor(j.debut / 60) * 60 + 60; m < j.fin; m += 60) { ajouter(m); }
    j.lignes.forEach(function (l) { l.creneaux.forEach(function (c) { ajouter(Ev.enMinutes(c.debut)); ajouter(Ev.enMinutes(c.fin)); }); });
    return bornes.sort(function (a, b) { return a - b; });
  }

  // Le résumé étroit (réponse 1 du 2 déc.) : le nombre, puis « libres » ou « libre » ; sans mot si le mot ne tient pas dans le bloc.
  // La phrase entière reste lue, et se lit aussi au survol (title).
  function htmlResume(e, p, c, large, largeurBloc, exemple) {
    var libres = L.placesRestantes(c), horaire = horaireLu(e, c);
    var lu = libres
      ? Mn("creneauResumeLu", libres, { poste: p.nom, horaire: horaire, total: c.places })
      : M("creneauResumeCompletLu", { poste: p.nom, horaire: horaire });
    var mot = M("creneauResumeMot")[libres >= 2 ? 1 : 0];
    var tient = large || largeurTexte(mot, libres ? 600 : 400) <= largeurBloc - MARGE_BLOC;
    return '<button type="button" class="resume-creneau' + (large ? "" : " resume-creneau--etroit") + (libres ? "" : " resume-creneau--complet") +
      (tient ? "" : " resume-creneau--chiffre") + '"' + (exemple ? " data-exemple" : ' data-resume="' + esc(c.id) + '"') +
      ' aria-label="' + esc(lu) + '" title="' + esc(lu) + '">' +
      (large
        ? '<span class="resume-texte">' + esc(libres ? Mn("creneauResumeLibres", libres, { total: c.places }) : M("msgComplet")) + "</span>"
        : '<span class="resume-nombre">' + libres + "</span>" + (tient ? '<span class="resume-mot">' + esc(mot) + "</span>" : "")) +
      "</button>";
  }

  // Un bloc de créneau, aussi large que sa durée (colonnes de la grille : de la borne « de » à la borne « a »).
  // Cases ou résumé, la règle : un créneau d'1 h ou plus montre toujours ses cases, tant qu'elles tiennent en 6 rangées (à 1440 px et
  // plus, la case rétrécit avec le bloc, jusqu'à 44 px) ; un créneau de moins d'1 h montre ses cases si son bloc en loge une (100 px),
  // sinon le résumé étroit ; au-delà de 6 rangées, le résumé large. Un créneau fermé : son étiquette, le mot seul, ou les rayures seules.
  function blocCreneau(e, p, c, de, a, largeurBloc, actif) {
    var place = ' style="grid-column:' + de + " / " + a + '"';
    if (c.places === 0) {
      var lu = M("creneauFermeLu", { poste: p.nom, horaire: horaireLu(e, c) });
      var contenu = largeurBloc >= BLOC_ETIQUETTE ? etiquetteFerme(e, c)
        : largeurTexte(M("creneauFerme"), 600) <= largeurBloc - MARGE_BLOC
          ? '<span class="ferme-mot" role="img" aria-label="' + esc(lu) + '">' + esc(M("creneauFerme")) + "</span>"
          : '<span class="visuellement-cache">' + esc(lu) + "</span>";
      return '<div class="bloc-creneau bloc-creneau--ferme"' + place + ' data-creneau="' + esc(c.id) + '" title="' + esc(lu) + '">' + contenu + "</div>";
    }
    var interieur = largeurBloc - MARGE_BLOC;
    var parRangee = Math.max(1, Math.floor((interieur + ECART_CASES) / (CASE_MIN + ECART_CASES)));
    var rangees = Math.ceil(c.places / parRangee);
    var mode = Ev.dureeCreneau(c) >= 60
      ? (interieur < CASE_ETROITE ? "etroit" : rangees > RANGEES_MAX ? "large" : "cases")
      : (largeurBloc < BLOC_MIN ? "etroit" : rangees > RANGEES_MAX ? "large" : "cases");
    if (mode === "cases") { return '<div class="bloc-creneau"' + place + ' data-creneau="' + esc(c.id) + '">' + casesCreneau(e, c, actif) + "</div>"; }
    return '<div class="bloc-creneau bloc-creneau--resume' + (mode === "etroit" ? " bloc-creneau--etroit" : "") + '"' + place + ' data-creneau="' + esc(c.id) + '">' +
      htmlResume(e, p, c, mode === "large", largeurBloc) + "</div>";
  }

  // Un jour du tableau : son titre (s'il y en a un), sa ligne des heures, puis une ligne par poste.
  // o : { col (largeur de la colonne des noms), place (largeur offerte aux heures), plancher (sous 1440 px), titre, actif }.
  // L'échelle, dans cet ordre : le jour remplit la largeur ; 1 h mesure 200 px au plus ; sous 1440 px, le plus court des créneaux
  // d'1 h ou plus garde 100 px, et le tableau défile de côté dans son cadre. Chaque borne tombe sur un pixel entier.
  function htmlJour(e, j, o) {
    var echelle = Math.min(o.place / (j.fin - j.debut), HEURE_MAX / 60);
    if (o.plancher) {
      var longs = [];
      j.lignes.forEach(function (l) { l.creneaux.forEach(function (c) { if (Ev.dureeCreneau(c) >= 60) { longs.push(Ev.dureeCreneau(c)); } }); });
      if (longs.length) { echelle = Math.max(echelle, BLOC_MIN / Math.min.apply(null, longs)); }
    }
    var x = function (m) { return Math.round((m - j.debut) * echelle); };
    var largeur = x(j.fin);
    var bornes = bornesDuJour(j);
    var rang = {};
    bornes.forEach(function (b, i) { rang[b] = i + 2; }); // la colonne 1 est celle des noms
    var colonnes = [o.col + "px"];
    for (var i = 0; i < bornes.length - 1; i++) { colonnes.push((x(bornes[i + 1]) - x(bornes[i])) + "px"); }
    var heures = heuresDuJour(j, x, function (t) { return largeurTexte(t, 400); }, 4, 8);
    // Un trait à chaque heure ronde et à la dernière fin (le premier début est le bord de la colonne des noms), sans coupure
    // d'une ligne à l'autre : il est dessiné dans le fond de chaque ligne, les blocs passent dessus.
    // Demande 020c, essai 2 (direction artistique, C1) : dans la ligne des heures, seules les heures écrites ont leur trait ; une heure
    // qui a perdu son étiquette garde son trait dans les lignes des postes, sous la ligne des heures. Aucun trait ne passe sur un mot.
    var place = function (h) { return Math.min(x(h.minutes), largeur - 1); };
    var traits = heures.slice(1).map(place);
    var traitsEcrits = heures.slice(1).filter(function (h) { return h.ecrite; }).map(place);
    var fond = function (liste, decalage) {
      return liste.map(function (t) { return "linear-gradient(var(--trait), var(--trait)) " + (t + decalage) + "px 0 / 1px 100% no-repeat"; }).join(", ") || "none";
    };
    var html = '<section class="section jour-tableau" data-jour="' + j.jour + '">' +
      (o.titre ? '<h2 class="section-titre">' + esc(dateLongue(L.ajouterJours(L.dateEvenement(e), j.jour))) + "</h2>" : "") +
      '<div class="tableau-jour" style="width:' + (o.col + largeur) + "px; --colonnes:" + colonnes.join(" ") + "; --traits:" + fond(traits, o.col) + "; --traits-heures:" + fond(traitsEcrits, 0) + '">' +
      '<div class="ligne-heures" aria-hidden="true"><div class="coin-heures" style="width:' + o.col + 'px"></div>' +
      '<div class="piste-heures" style="width:' + largeur + 'px">' +
      heures.filter(function (h) { return h.ecrite; }).map(function (h) {
        return '<span class="heure discret' + (h.fin ? " heure--fin" : "") + '" style="' + (h.fin ? "right:" + (largeur - x(h.minutes) + 4) : "left:" + (x(h.minutes) + 4)) + 'px">' + esc(h.texte) + "</span>";
      }).join("") + "</div></div>" +
      '<div class="cadre-tableau"><div class="lignes-postes" style="width:' + (o.col + largeur) + 'px">';
    j.lignes.forEach(function (l) {
      // Demande 020c (N24) : o.ouvre(poste) dit si le nom du poste s'ouvre (un lien, ou « exemple » sur la page Charte).
      var ouvre = o.ouvre ? o.ouvre(l.poste) : false;
      html += '<div class="ligne-poste"><h3 class="tete-poste' + (ouvre ? " tete-poste--ouvre" : "") + '">' + (ouvre ? nomPosteQuiSOuvre(e, l.poste, ouvre === "exemple") : esc(l.poste.nom)) + "</h3>" +
        l.creneaux.map(function (c) {
          var d = Ev.enMinutes(c.debut), f = Ev.enMinutes(c.fin);
          return blocCreneau(e, l.poste, c, rang[d], rang[f], x(f) - x(d), o.actif);
        }).join("") + "</div>";
    });
    return html + "</div></div></div></section>";
  }

  // Le tableau de l'événement, à la largeur donnée. Un jour a son titre dès que ce n'est pas le seul jour d'un événement d'un seul jour.
  function htmlGrille(e, largeur) {
    var jours = Ev.joursDeLaGrille(e, horairePoste);
    if (!jours.length) { return ""; }
    var col = Math.round(Math.min(152, Math.max(128, window.innerWidth * 0.11)));
    var titre = !!e.deuxJours || jours.length > 1 || jours[0].jour !== 0;
    var actif = !L.estPasse(e);
    return jours.map(function (j) {
      return htmlJour(e, j, { col: col, place: Math.max(0, largeur - col), plancher: window.innerWidth < LARGE, titre: titre, actif: actif,
        ouvre: function () { return !parLien && peutModifier(e); } });
    }).join("");
  }

  // Après chaque affichage et quand la largeur change : le tableau est redessiné à la largeur de la page.
  function ajusterTableau() {
    var grille = document.querySelector("#vue .grille-volontaires");
    if (!grille) { return; }
    var largeur = Math.floor(grille.clientWidth);
    if (!largeur) { return; } // au téléphone, le tableau est caché
    var cle = largeur + "/" + window.innerWidth;
    if (grille.getAttribute("data-largeur") === cle) { return; }
    var e = evenementAffiche(grille.getAttribute("data-evenement"));
    if (!e) { return; }
    grille.innerHTML = htmlGrille(e, largeur);
    grille.setAttribute("data-largeur", cle);
  }
  // Sous 1440 px, le tableau d'un jour peut défiler de côté dans son cadre : sa ligne des heures, restée en haut de l'écran, le suit.
  function suivreTableau(cadre) {
    var piste = cadre.parentNode.querySelector(".piste-heures");
    if (piste) { piste.style.transform = "translateX(" + (-cadre.scrollLeft) + "px)"; }
  }
  document.addEventListener("scroll", function (ev) {
    var cadre = ev.target;
    if (cadre && cadre.classList && cadre.classList.contains("cadre-tableau")) { suivreTableau(cadre); }
  }, true);
  // La police chargée, les mots sont mesurés de nouveau : le tableau et la feuille sont redessinés une fois.
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      largeursTexte = {};
      var grille = document.querySelector("#vue .grille-volontaires");
      if (grille) { grille.removeAttribute("data-largeur"); ajusterTableau(); }
      var feuille = document.getElementById("feuille");
      if (feuille && feuille.getAttribute("data-evenement")) { remplirFeuille(feuille.getAttribute("data-evenement")); }
    });
  }

  // La fenêtre des cases (ordinateur) : le titre, toutes les cases du créneau, « Fermer ». Comme la fenêtre de la 017 : le fond ne
  // réagit pas, Échap ferme, le curseur reste dedans et revient sur le résumé à la fermeture ; un changement d'adresse la ferme.
  var retourCases = null;
  function ouvrirCases(bouton) {
    var f = document.getElementById("fenetre-cases");
    var e = evenementAffiche((bouton.closest(".grille-volontaires") || bouton).getAttribute("data-evenement"));
    var c = e && L.trouverCreneau(e, bouton.getAttribute("data-resume"));
    if (!f || !c || f.open) { return; }
    // Demande 020b (choix 20) : le titre nomme le jour quand le tableau en montre plusieurs ; ses heures ne se coupent pas.
    var titre = document.getElementById("fenetre-cases-titre");
    if (Ev.joursDeLaGrille(e, horairePoste).length > 1 || e.deuxJours) {
      var q = quoiCreneau(e, c);
      titre.innerHTML = horaireInsecable(M("fenetreCasesTitreJour", reperHoraire(q)), q.horaire);
    } else { titre.textContent = M("fenetreCasesTitre", { poste: nomDuPoste(e, c), horaire: c.horaire }); }
    document.getElementById("fenetre-cases-liste").innerHTML = casesCreneau(e, c, !L.estPasse(e));
    document.getElementById("fenetre-cases-fermer").textContent = M("fenetreFermer");
    retourCases = bouton;
    f.showModal();
    // Journal du 2026-12-01 : le curseur va sur la première case « Libre » ; sur « Fermer » si le créneau est complet.
    var premier = f.querySelector("button.case--libre") || document.getElementById("fenetre-cases-fermer");
    premier.focus();
  }
  function fermerCases(rendreCurseur) {
    var f = document.getElementById("fenetre-cases");
    if (!f || !f.open) { return; }
    f.close();
    var r = retourCases;
    retourCases = null;
    if (rendreCurseur && r && document.body.contains(r)) { r.focus({ preventScroll: true }); }
  }
  (function () {
    var f = document.getElementById("fenetre-cases");
    if (!f) { return; }
    f.addEventListener("click", function (ev) {
      if (ev.target.closest && ev.target.closest("#fenetre-cases-fermer")) { fermerCases(true); }
    });
    f.addEventListener("cancel", function (ev) { ev.preventDefault(); fermerCases(true); });
    f.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); fermerCases(true); return; }
      if (ev.key !== "Tab") { return; }
      var tous = Array.prototype.slice.call(f.querySelectorAll("a[href], button"));
      var i = tous.indexOf(document.activeElement);
      ev.preventDefault();
      tous[(i + (ev.shiftKey ? tous.length - 1 : 1)) % tous.length].focus();
    });
  })();

  // ---------- N23 · La feuille imprimée (demande 020b) : A4 paysage, 12 points, sans la couleur ----------
  // La feuille est écrite dans #feuille (index.html) chaque fois que le tableau est affiché ; l'écran ne la montre jamais, et sur le
  // papier elle remplace tout le reste (feuille de style). « Imprimer le tableau » et le menu du navigateur donnent donc la même
  // feuille, fenêtre ouverte ou non. Elle ne porte que le prénom et l'initiale : ni nom complet, ni contact, ni bouton, ni adresse.
  // Mesures en millimètres (essai 2, prescription de la direction artistique du 3 déc.) : 277 mm utiles, 25 mm pour les noms des
  // postes, 252 mm pour les heures (52 mm par heure au plus). Dans un bloc : 1 point de marge et un demi-trait de chaque côté
  // (0,9 mm en tout) ; une case demande 23 mm, deux cases côte à côte sont séparées de 4 points (1,4 mm).
  var FEUILLE = { noms: 25, heures: 252, heureMax: 52, etroit: 24, caseMin: 23, margeBloc: 0.9, ecart: 1.41, cadreLibre: 1.41, pxEnMm: 25.4 / 96 };
  function mm(n) { return (Math.round(n * 100) / 100) + "mm"; }
  function largeurMm(texte, graisse) { return largeurTexte(texte, graisse) * FEUILLE.pxEnMm; }

  // Les cases d'un créneau sur le papier : le prénom et l'initiale sans cadre, « Libre » dans un cadre, « Fermé » en toutes lettres.
  // Aucune case n'est marquée comme celle de la personne qui imprime (réponse 8 du 2 déc.).
  function casesFeuille(c, groupe) {
    if (c.places === 0) { return '<span class="f-case f-case--ferme">' + esc(MA("creneauFerme")) + "</span>"; }
    var html = c.inscrits.map(function (v) { return '<span class="f-case f-case--prise">' + esc(L.nomPublic(v, groupe)) + "</span>"; }).join("");
    for (var i = 0; i < L.placesRestantes(c); i++) { html += '<span class="f-case f-case--libre">' + esc(MA("caseLibre")) + "</span>"; }
    return html;
  }

  // Un créneau reste-t-il dans la grille du papier ? Trop étroit pour un prénom (moins de 24 mm) : il part dans la liste « Créneaux
  // courts » dès qu'il a un inscrit ou qu'il est fermé ; sans inscrit, il reste dans la grille tant que « Libre » y tient.
  // Plus large : il y reste. Un nom plus large que sa case passe à la ligne entre le prénom et l'initiale, ou au trait d'union ; il
  // ne part dans la liste que si un morceau du prénom, seul, est plus large que la case (choix d'apparence 6 de la direction artistique).
  function dansLaGrilleFeuille(c, largeurBloc, groupe) {
    var utile = largeurBloc - FEUILLE.margeBloc;
    if (largeurBloc < FEUILLE.etroit) {
      return c.places > 0 && !c.inscrits.length && largeurMm(MA("caseLibre"), 600) + FEUILLE.cadreLibre <= utile;
    }
    if (c.places === 0) { return true; }
    var parRangee = Math.max(1, Math.floor((utile + FEUILLE.ecart) / (FEUILLE.caseMin + FEUILLE.ecart)));
    var caseUtile = (utile - (parRangee - 1) * FEUILLE.ecart) / parRangee;
    return c.inscrits.every(function (v) {
      return L.prenomDe(v, groupe).split(/\s+|(?<=-)/).every(function (morceau) { return largeurMm(morceau, 400) <= caseUtile; });
    });
  }

  function enTeteFeuille(e, jour) { return MA("feuilleEnTete", { evenement: e.titre, jour: jour }); }

  // Une liste de la feuille (« Créneaux courts » sous son jour, « Autres créneaux » à la fin) : une ligne par créneau, son nom à gauche,
  // ses cases à droite. Son en-tête (l'événement et le jour, puis le titre de la liste) se répète si la liste change de page.
  function listeFeuille(e, jour, titre, creneaux, groupe, nom) {
    return '<table class="f-liste"><colgroup><col class="f-col-nom"><col></colgroup><thead><tr><th colspan="2"><span class="f-rappel">' + esc(enTeteFeuille(e, jour)) + '</span><span class="f-sous-titre">' + esc(titre) + "</span></th></tr></thead><tbody>" +
      creneaux.map(function (c) { return '<tr><th scope="row">' + nom(c) + '</th><td><div class="f-cases f-cases--ligne">' + casesFeuille(c, groupe) + "</div></td></tr>"; }).join("") +
      "</tbody></table>";
  }

  // La grille d'un jour : un tableau dont l'en-tête (l'événement et le jour, puis la ligne des heures) se répète sur chaque page ;
  // une ligne par poste, jamais coupée entre deux pages. Les colonnes sont les bornes du jour, à l'échelle du papier.
  // Correction du 2026-12-03 (verdict de Yoann) : chaque créneau parti dans « Créneaux courts » laisse dans la grille un renvoi numéroté,
  // repris devant sa ligne dans la liste. renvois : { n } : le dernier numéro donné ; la numérotation court sur toute la feuille, d'un
  // jour à l'autre, pour qu'un numéro ne désigne jamais deux créneaux.
  function jourFeuille(e, j, groupe, renvois) {
    var echelle = Math.min(FEUILLE.heures / (j.fin - j.debut), FEUILLE.heureMax / 60);
    var x = function (m) { return (m - j.debut) * echelle; };
    var bornes = bornesDuJour(j);
    var rang = {};
    bornes.forEach(function (b, i) { rang[b] = i; });
    var jour = fmtLong.format(L.ajouterJours(L.dateEvenement(e), j.jour));
    // 2 points entre un trait et son heure, 4 points entre deux heures (N23) : 0,7 mm et 1,4 mm.
    var heures = heuresDuJour(j, x, function (t) { return largeurMm(t, 400); }, 0.7, 1.4);
    var estTrait = {};
    heures.forEach(function (h) { estTrait[h.minutes] = true; });
    var html = '<table class="f-grille" style="width:' + mm(FEUILLE.noms + x(j.fin)) + '"><colgroup><col style="width:' + mm(FEUILLE.noms) + '">';
    for (var i = 0; i < bornes.length - 1; i++) { html += '<col style="width:' + mm(x(bornes[i + 1]) - x(bornes[i])) + '">'; }
    html += '</colgroup><thead><tr><th class="f-titre" colspan="' + bornes.length + '">' + esc(enTeteFeuille(e, jour)) + '</th></tr><tr class="f-heures"><th></th>';
    // La ligne des heures : une cellule d'un trait au suivant ; la dernière porte aussi la dernière fin, à droite.
    for (var k = 0; k < heures.length - 1; k++) {
      var h = heures[k], suivante = heures[k + 1];
      html += '<th colspan="' + (rang[suivante.minutes] - rang[h.minutes]) + '">' + (h.ecrite ? '<span class="f-heure">' + esc(h.texte) + "</span>" : "") +
        (suivante.fin ? '<span class="f-heure f-heure--fin">' + esc(suivante.texte) + "</span>" : "") + "</th>";
    }
    html += "</tr></thead><tbody>";
    var courts = [], numeros = {};
    j.lignes.forEach(function (l) {
      // Deux créneaux d'un même poste qui se chevauchent (saisis à la main avant la 020) : une ligne de plus pour ce poste.
      var rangs = [];
      l.creneaux.forEach(function (c) {
        var libre = rangs.filter(function (r) { return Ev.enMinutes(r[r.length - 1].fin) <= Ev.enMinutes(c.debut); })[0];
        if (libre) { libre.push(c); } else { rangs.push([c]); }
      });
      rangs.forEach(function (creneaux, n) {
        html += "<tr>" + (n === 0 ? '<th class="f-poste" scope="row"' + (rangs.length > 1 ? ' rowspan="' + rangs.length + '"' : "") + ">" + esc(l.poste.nom) + "</th>" : "");
        var i = 0;
        creneaux.forEach(function (c) {
          var d = rang[Ev.enMinutes(c.debut)], f = rang[Ev.enMinutes(c.fin)];
          for (; i < d; i++) { html += '<td class="f-vide' + (estTrait[bornes[i]] ? " f-trait" : "") + '"></td>'; }
          var largeurBloc = x(Ev.enMinutes(c.fin)) - x(Ev.enMinutes(c.debut));
          var garde = dansLaGrilleFeuille(c, largeurBloc, groupe);
          if (!garde) { courts.push(c); numeros[c.id] = ++renvois.n; }
          html += '<td class="f-bloc' + (garde ? (c.places === 0 ? " f-bloc--ferme" : "") : " f-bloc--parti") + '" colspan="' + (f - d) + '">' +
            (garde ? '<div class="f-cases">' + casesFeuille(c, groupe) + "</div>" : '<span class="f-renvoi">' + numeros[c.id] + "</span>") + "</td>";
          i = f;
        });
        for (; i < bornes.length - 1; i++) { html += '<td class="f-vide' + (estTrait[bornes[i]] ? " f-trait" : "") + '"></td>'; }
        html += "</tr>";
      });
    });
    html += "</tbody></table>";
    if (courts.length) {
      html += listeFeuille(e, jour, MA("feuilleCreneauxCourts"), courts, groupe, function (c) {
        var horaire = horaires(c.debut, c.fin);
        return '<span class="f-renvoi">' + numeros[c.id] + "</span> " + horaireInsecable(MA("feuilleCreneauCourt", reperHoraire({ poste: nomDuPoste(e, c), horaire: horaire })), horaire);
      });
    }
    return '<section class="f-jour">' + html + "</section>";
  }

  function htmlFeuille(e, groupe) {
    var jours = Ev.joursDeLaGrille(e, horairePoste);
    var renvois = { n: 0 };
    var html = jours.map(function (j) { return jourFeuille(e, j, groupe, renvois); }).join("");
    var autres = e.creneaux.filter(function (c) { return !dansLaGrille(e, c); });
    if (autres.length) {
      html += '<section class="f-jour">' + listeFeuille(e, minuscule(dateEvenementLongue(e)), MA("autresCreneaux"), autres, groupe, function (c) {
        return esc(nomDuPoste(e, c)) + '<span class="f-horaire">' + esc(c.horaire) + "</span>";
      }) + "</section>";
    }
    return html;
  }

  // Écrit la feuille de l'événement affiché, ou la vide. Le format de la page (A4 paysage, marges de 10 mm) ne vaut que pour elle :
  // il est posé avec la feuille et retiré avec elle, les autres écrans imprimés gardent leur sens.
  function remplirFeuille(evenementId) {
    var feuille = document.getElementById("feuille");
    if (!feuille) { return; }
    var e = evenementId ? evenementAffiche(evenementId) : null;
    if (!e) { poserFeuille("", "", ""); return; }
    poserFeuille(htmlFeuille(e, contexteVolontaires(e).groupe), "", "@page { size: A4 landscape; margin: 10mm; }");
    feuille.setAttribute("data-evenement", e.id);
  }
  // Demande 025 : la même feuille sert au brouillon d'un compte rendu. html vide : pas de feuille, l'écran s'imprime.
  function poserFeuille(html, classe, format) {
    var feuille = document.getElementById("feuille");
    feuille.innerHTML = html;
    feuille.className = "feuille" + (classe ? " " + classe : "");
    feuille.removeAttribute("data-evenement");
    document.body.classList.toggle("avec-feuille", !!html);
    poserFormat(html ? format : "");
  }
  // Le format du papier, pour l'écran affiché seulement ; vide : celui du navigateur.
  function poserFormat(format) {
    var page = document.getElementById("page-feuille");
    if (!format) { if (page) { page.remove(); } return; }
    if (!page) {
      page = document.createElement("style");
      page.id = "page-feuille";
      document.head.appendChild(page);
    }
    page.textContent = format;
  }

  // ---------- Demande 020b : exporter les inscrits ----------
  // Le bureau seul, pour un événement à venir : la règle (js/evenements.js) refuse tous les autres, un geste fabriqué ne donne aucun
  // fichier. Une fenêtre dit d'abord ce que le fichier contient ; aucun inscrit : elle le dit, avec « Fermer » seul.
  function exportDesInscrits(evenementId) {
    if (parLien || !estAsso()) { return { ok: false, raison: "droits" }; }
    return Ev.exporterInscrits(G(), moi(), evenementId, {
      colonnes: M("exportColonnes"), jour: function (d) { return fmtLongAnnee.format(d); }, heure: heureLisible, horaire: horairePoste
    });
  }
  function demanderExport(bouton) {
    var id = bouton.getAttribute("data-exporter");
    var r = exportDesInscrits(id);
    if (!r.ok) { return; }
    if (!r.n) { informer(M("exportVide")); return; }
    confirmer(Mn("exportQuestion", r.n), M("telechargerLeFichier"), function () { telechargerExport(id); }, true);
  }
  function telechargerExport(evenementId) {
    var r = exportDesInscrits(evenementId);
    if (!r.ok || !r.n) { return; }
    var nom = M("exportFichier", { id: evenementId });
    var url = URL.createObjectURL(new Blob([r.csv], { type: "text/csv;charset=utf-8" }));
    telecharger(nom, url);
    setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
    // Le message existant, sous les outils ; le curseur revient sur « Exporter les inscrits ».
    var outils = document.getElementById("outils-volontaires"), ancien = document.getElementById("export-fait");
    if (ancien) { ancien.remove(); }
    if (outils) {
      var p = document.createElement("p");
      p.className = "message-ok";
      p.id = "export-fait";
      p.setAttribute("role", "status");
      p.textContent = M("essaiEnregistre", { nom: nom });
      outils.parentNode.insertBefore(p, outils.nextSibling);
    }
    var bouton = document.getElementById("exporter-inscrits");
    if (bouton) { bouton.focus({ preventScroll: true }); }
  }

  // ---------- Demande 020 : créer un poste ----------
  // Le bureau seul, événement à venir. Après « Créer le poste », le formulaire reste ouvert avec la même période, la même durée
  // et les mêmes places : seul le nom est vidé, pour enchaîner les postes.
  var posteGarde = null; // { evenement, valeurs } : ce qui reste après une création, jusqu'à ce qu'on quitte l'écran

  function valeursPoste(e) {
    if (posteGarde && posteGarde.evenement === e.id) { return posteGarde.valeurs; }
    var v = { jour: "0", debut: "", fin: "", duree: "60", dureeAutre: "", places: "2" };
    // Sinon, les heures du poste précédent.
    var precedent = postesDe(e)[postesDe(e).length - 1];
    var siens = precedent ? Ev.creneauxDuPoste(e, precedent).filter(function (c) { return dansLaListe(e, c); }) : [];
    if (siens.length) {
      v.debut = siens.map(function (c) { return c.debut; }).sort()[0];
      v.fin = siens.map(function (c) { return c.fin; }).sort().pop();
    }
    if (e.debut) { v.debut = e.debut; }
    if (e.fin) { v.fin = e.fin; }
    return v;
  }

  // Correction du 2026-12-03 (verdict de Yoann) : le choix « Jour » a la forme des cases à toucher (N13), comme la durée : son nom
  // au-dessus, puis une case par jour, sans rond ; le bouton radio reste dans la page pour le clavier et les lecteurs d'écran.
  // options : [{ valeur, titre }] ; choisi : la valeur choisie d'avance.
  function choixJour(nom, options, choisi) {
    return '<fieldset class="choix quand jour-poste"><legend>' + esc(M("champJourPoste")) + "</legend>" +
      choixCases(nom, M("champJourPoste"), options, choisi, "choix--cases choix--jour") + "</fieldset>";
  }

  function ecranCreerPoste(e) {
    var v = valeursPoste(e);
    var valeur = function (x) { return x ? ' value="' + esc(x) + '"' : ""; };
    var durees = Ev.DUREES.map(function (d) { return { valeur: String(d), titre: texteDuree(d) }; }).concat([{ valeur: "autre", titre: M("dureeAutre") }]);
    // Demande 020b (réponse 2 du 2 déc.) : le choix « Jour », toujours affiché, entre le nom et les heures : « La veille », puis le ou
    // les jours de l'événement ; celui de l'événement (le premier, s'il en a deux) est choisi d'avance.
    var jours = Ev.joursPoste(e).map(function (j) {
      var d = L.ajouterJours(L.dateEvenement(e), j);
      return { valeur: String(j), titre: j === -1 ? M("jourPosteVeille", { jour: fmtLong.format(d) }) : dateLongue(d) };
    });
    var jourChoisi = jours.some(function (j) { return j.valeur === String(v.jour); }) ? String(v.jour) : "0";
    var html = retour(hrefEvenement(e, "volontaires"), e.titre) + entete(G().nom, M("creerUnPoste")) + bandeauMessage() +
      '<form class="form-poste" data-evenement="' + esc(e.id) + '" novalidate>' +
      champ("nom-poste", M("champNomPoste"), 'autocomplete="off" autocapitalize="sentences" maxlength="' + Ev.LIMITES_POSTE.nom + '"', M("champNomPosteAide")) +
      choixJour("jour-poste", jours, jourChoisi) +
      '<div class="champs-ligne">' +
      champ("debut-poste", M("champDebutCreneau"), valeur(v.debut), "", "time") +
      champ("fin-poste", M("champFinCreneau"), valeur(v.fin), "", "time") + "</div>" +
      '<fieldset class="choix quand duree-poste"><legend>' + esc(M("champDureeCreneaux")) + "</legend>" +
      choixCases("duree", M("champDureeCreneaux"), durees, v.duree, "choix--cases choix--duree") +
      '<div id="zone-duree-autre"' + (v.duree === "autre" ? "" : " hidden") + ">" +
      champ("duree-autre", M("champDureeAutre"), 'inputmode="numeric" autocomplete="off" maxlength="3" class="champ-court"' + valeur(v.dureeAutre), M("champDureeAutreAide")) + "</div>" +
      "</fieldset>" +
      champ("places-poste", M("champPlacesPoste"), 'inputmode="numeric" autocomplete="off" maxlength="2" class="champ-court"' + valeur(v.places), "") +
      '<p class="confirmation-quoi" id="apercu-poste" aria-live="polite" hidden></p>' +
      '<p class="erreur-generale" id="erreur-generale" role="alert"></p>' +
      '<button type="submit" class="bouton bouton--principal">' + esc(M("creerLePoste")) + "</button>" +
      '<a class="lien-suite" href="' + hrefEvenement(e, "volontaires") + '">' + esc(M("revenirALEvenement")) + "</a>" +
      "</form>";
    return { titre: M("creerUnPoste") + " — " + e.titre, onglet: "evenements", html: html, champ: "nom-poste", liste: { sorte: "evenements", ouvert: "#evenement/" + e.id } };
  }

  function saisiePoste(form) {
    var el = form.elements;
    return {
      nom: el["nom-poste"].value, jour: valeurRadio(form, "jour-poste"), debut: el["debut-poste"].value, fin: el["fin-poste"].value,
      duree: valeurRadio(form, "duree"), dureeAutre: el["duree-autre"].value, places: el["places-poste"].value
    };
  }

  // L'aperçu, juste au-dessus du bouton : ce qui sera créé, dès que tous les champs sont bons ; le dernier créneau plus court est annoncé.
  function apercuPoste(form) {
    var z = form.querySelector("#apercu-poste");
    var e = L.trouverEvenement(G(), form.getAttribute("data-evenement"));
    form.querySelector("#zone-duree-autre").hidden = valeurRadio(form, "duree") !== "autre";
    var v = e ? Ev.validerPoste(e, saisiePoste(form)) : { ok: false };
    if (!v.ok) { z.hidden = true; z.textContent = ""; return; }
    var n = v.creneaux.length, dernier = v.creneaux[n - 1];
    var court = Ev.enMinutes(dernier.fin) - Ev.enMinutes(dernier.debut);
    // Demande 020b : l'aperçu nomme le jour dès que ce n'est pas le seul jour de l'événement.
    var mots = { duree: texteDuree(v.valeurs.duree), debut: heureLisible(v.valeurs.debut), fin: heureLisible(v.valeurs.fin) };
    var t;
    if (v.valeurs.jour !== 0 || e.deuxJours) {
      mots.jour = fmtLong.format(L.ajouterJours(L.dateEvenement(e), v.valeurs.jour));
      t = Mn("apercuCreneauxJour", n, mots);
    } else { t = Mn("apercuCreneaux", n, mots); }
    if (court < v.valeurs.duree) { t += " " + M("apercuDernierPlusCourt", { horaire: horaires(dernier.debut, dernier.fin), duree: texteDuree(court) }); }
    z.textContent = t;
    z.hidden = false;
  }

  function envoyerPoste(form) {
    var eid = form.getAttribute("data-evenement");
    var saisie = saisiePoste(form);
    var r = Ev.creerPoste(G(), moi(), eid, saisie, horairePoste);
    if (!r.ok && r.raison !== "saisie") { aller("#evenement/" + eid + "/volontaires"); return; }
    var x = r.erreurs || {};
    erreurGenerale(form, x.periode ? M(x.periode === "trop" ? "erreurTropDeCreneaux" : "erreurDureeTropLongue") : "");
    if (montrerErreurs(form, ["nom-poste", "debut-poste", "fin-poste", "duree", "duree-autre", "places-poste"],
      { "nom-poste": x.nom, "debut-poste": x.debut, "fin-poste": x.fin, "duree": x.duree, "duree-autre": x.dureeAutre, "places-poste": x.places }, {
        "nom-poste:vide": M("erreurNomPosteVide"), "nom-poste:long": M("erreurTropLong"), "nom-poste:double": M("erreurNomPosteDouble"),
        "nom-poste:double-jour": M("erreurNomPosteDoubleJour"),
        "debut-poste": M("erreurDebutVide"), "fin-poste:vide": M("erreurFinVide"), "fin-poste:avant": M("erreurFinAvantDebut"),
        "duree": M("erreurDureeAutre"), "duree-autre": M("erreurDureeAutre"), "places-poste": M("erreurPlacesPoste")
      })) { return; }
    if (!r.ok) { form.querySelector('input[name="duree"]:checked, input[name="duree"]').focus(); return; }
    sauver();
    // Demande 020b (choix 26) : d'un poste au suivant, le jour choisi reste, sauf « La veille », qui revient au jour de l'événement.
    posteGarde = { evenement: eid, valeurs: { jour: r.jour === -1 ? "0" : String(r.jour), debut: saisie.debut, fin: saisie.fin, duree: saisie.duree, dureeAutre: saisie.dureeAutre, places: saisie.places } };
    // Même nom sur un autre jour : les créneaux rejoignent le poste, et le message le dit.
    message = r.complete
      ? Mn("posteComplete", r.creneaux.length, { nom: r.poste.nom, jour: fmtLong.format(L.ajouterJours(L.dateEvenement(r.evenement), r.jour)) })
      : Mn("posteCree", r.creneaux.length, { nom: r.poste.nom });
    aller(location.hash);
  }

  // ---------- Demande 020c : l'écran du poste (#evenement/<id>/poste/<poste>) ----------
  // Le bureau seul, événement à venir (voir ecranEvenement) ; chaque geste est contrôlé une seconde fois par les règles (js/evenements.js).
  // À l'ordinateur (à partir de 1024 px) : un formulaire, le nom du poste et une ligne par créneau (N25) ; « Enregistrer le poste » est
  // dans la bande du bouton. Au téléphone : la liste des créneaux, chacun avec son bouton pour fermer ou rouvrir, et rien de plus
  // (réponse 5 du 2 déc.). Les gestes immédiats (fermer, rouvrir, supprimer) agissent tout de suite, sans redessiner la page : ce qui
  // est tapé ailleurs dans le formulaire reste en place, et le message du geste est écrit près de la ligne touchée, un seul à la fois.
  // Tout ce qui est saisi (nom du poste, de l'événement, prénoms) passe par esc() ou textContent : jamais lu comme du HTML.
  var posteOuvert = null; // { evenement, poste, ajouts: [{ cle, jour, debut, fin, places }], n, tape } : les lignes ajoutées, pas encore enregistrées

  function hrefPoste(e, p) { return hrefEvenement(e, "poste/" + esc(p.id)); }

  // N24 · Le nom d'un poste qui s'ouvre (bureau, événement à venir) : le nom garde ses mots, un chevron le suit et ne se sépare pas de
  // ses trois dernières lettres. Son nom lu : « Modifier le poste Buvette ». exemple : sur la page Charte, rien ne s'ouvre.
  function nomPosteQuiSOuvre(e, p, exemple) {
    var nom = String(p.nom), coupe = Math.max(0, nom.length - 3);
    var texte = '<span class="nom-poste-texte">' + esc(nom.slice(0, coupe)) + '<span class="fin-libelle">' + esc(nom.slice(coupe)) + "</span></span>";
    return exemple ? '<span class="nom-poste">' + texte + "</span>"
      : '<a class="nom-poste" href="' + hrefPoste(e, p) + '" aria-label="' + esc(MA("modifierLePosteLu", { nom: nom })) + '">' + texte + "</a>";
  }
  // Le nom d'un poste dans l'onglet Volontaires : un lien pour le bureau, événement à venir ; un texte pour tous les autres.
  function nomPosteTableau(e, p) {
    return p && !parLien && peutModifier(e) ? nomPosteQuiSOuvre(e, p) : esc(p ? p.nom : "");
  }

  // « Yasmine K., Hugo P. et Camille D. » : des virgules, et « et » avant le dernier.
  function nomsEnPhrase(noms) {
    if (noms.length < 2) { return noms.join(""); }
    return MA("listeEt", { debut: noms.slice(0, -1).join(MA("listeVirgule")), dernier: noms[noms.length - 1] });
  }
  // Un créneau nommé dans une phrase : « Buvette, 9 h – 12 h » ; avec son jour quand l'événement en a deux.
  function nomCreneau(e, c) {
    return e.deuxJours ? MA("fenetreCasesTitreJour", quoiCreneau(e, c)) : MA("fenetreCasesTitre", { poste: nomDuPoste(e, c), horaire: c.horaire });
  }

  // « 1 personne inscrite », « Fermé », ou rien : l'état d'une ligne de créneau, à l'ordinateur.
  function etatLigne(c) {
    if (c.places === 0) { return '<span class="etiquette">' + esc(M("creneauFerme")) + "</span>"; }
    return c.inscrits.length ? '<span class="discret">' + esc(Mn("nInscrits", c.inscrits.length)) + "</span>" : "";
  }
  // « 2 places », « 2 places · 1 personne inscrite », ou « Fermé » : l'état d'un créneau, au téléphone. Si la ligne se coupe, c'est au point.
  function etatCarte(c) {
    if (c.places === 0) { return '<span class="etiquette">' + esc(M("creneauFerme")) + "</span>"; }
    var places = Mn("nPlaces", c.places);
    if (!c.inscrits.length) { return esc(places); }
    var modele = M("creneauPlacesInscrits").split("{places}").join("").split("{inscrits}");
    return '<span class="suite"><span class="suite-part">' + esc(places) + '</span><span class="suite-part insecable"><span class="suite-point">' + esc(modele[0]) + "</span>" +
      esc(Mn("nInscrits", c.inscrits.length)) + esc(modele[1] || "") + "</span></span>";
  }
  // « Fermer ce créneau » ou « Rouvrir ce créneau » : le même bouton, qui change de mots.
  function attributsFermer(c) {
    var ferme = c.places === 0, lu = horaires(c.debut, c.fin);
    return { attribut: ferme ? "data-rouvrir-creneau" : "data-fermer-creneau", texte: M(ferme ? "rouvrirCeCreneau" : "fermerCeCreneau"), lu: M(ferme ? "rouvrirCeCreneauLu" : "fermerCeCreneauLu", { horaire: lu }) };
  }
  function boutonFermer(c, classes, exemple) {
    var a = attributsFermer(c);
    return '<button type="button" class="' + classes + '"' + (exemple ? " data-exemple" : " " + a.attribut + '="' + esc(c.id) + '"') + ' aria-label="' + esc(a.lu) + '">' + esc(a.texte) + "</button>";
  }
  // Un champ d'une ligne : son nom complet est lu (« Heure de fin, créneau 18 h 30 – 19 h »), il n'est écrit qu'en tête des lignes.
  function champLigne(sorte, cle, type, valeur, lu, plus) {
    var nom = sorte + "-" + cle;
    return '<div class="champ"><input id="champ-' + esc(nom) + '" name="' + esc(nom) + '" type="' + type + '" value="' + esc(valeur) + '" aria-label="' + esc(lu) + '" aria-describedby="erreur-' + esc(nom) + '"' + (plus || "") + "></div>";
  }
  // exemple : sur la page Charte, les champs sont inertes ; exemple.fin : une phrase d'erreur sous l'heure de fin.
  function champsLigne(cle, valeurs, lu, etat, exemple) {
    var inerte = exemple ? " disabled" : "";
    var faux = exemple && exemple.fin ? ' aria-invalid="true"' : "";
    return '<div class="ligne-champs">' +
      champLigne("debut", cle, "time", valeurs.debut, lu(M("champDebutCreneau")), inerte) +
      champLigne("fin", cle, "time", valeurs.fin, lu(M("champFinCreneau")), inerte + faux) +
      champLigne("places", cle, "text", valeurs.places, lu(M("champPlaces")), ' inputmode="numeric" autocomplete="off" maxlength="2" class="champ-court"' + inerte) +
      '<span class="ligne-etat">' + etat + "</span></div>" +
      ["debut", "fin", "places"].map(function (s) { return '<p class="champ-erreur" id="erreur-' + s + "-" + esc(cle) + '">' + (exemple && exemple[s] ? esc(exemple[s]) : "") + "</p>"; }).join("");
  }
  // Une ligne de créneau enregistré : ses trois champs, son état, puis ses deux gestes. seul : le seul créneau du poste ne se supprime pas.
  // exemple : la ligne inerte de la page Charte (rien ne s'y touche), avec ses heures telles qu'elles seraient tapées.
  function ligneCreneauPoste(c, seul, exemple) {
    var horaire = horaires(c.debut, c.fin);
    var valeurs = { debut: c.debut, fin: exemple && exemple.finTapee ? exemple.finTapee : c.fin, places: String(c.places) };
    return '<div class="ligne-creneau"' + (exemple ? "" : ' data-creneau="' + esc(c.id) + '"') + ">" +
      champsLigne(c.id, valeurs, function (champ) { return M("champCreneauLu", { champ: champ, horaire: horaire }); }, etatLigne(c), exemple) +
      '<div class="ligne-gestes">' + boutonFermer(c, "bouton bouton--secondaire bouton--petit", exemple) +
      (seul ? "" : '<button type="button" class="lien-bouton lien-bouton--ligne"' + (exemple ? " data-exemple" : ' data-supprimer-creneau="' + esc(c.id) + '"') + ' aria-label="' + esc(M("supprimerCeCreneauLu", { horaire: horaire })) + '">' + esc(M("supprimerCeCreneau")) + "</button>") +
      '</div><div class="ligne-message"></div></div>';
  }
  // Les jours où le poste peut avoir un créneau : « La veille, vendredi 12 juin », puis le ou les jours de l'événement.
  function joursDuPoste(e) {
    return Ev.joursPoste(e).map(function (j) {
      var d = L.ajouterJours(L.dateEvenement(e), j);
      return { valeur: String(j), titre: j === -1 ? M("jourPosteVeille", { jour: fmtLong.format(d) }) : dateLongue(d) };
    });
  }
  // Une ligne ajoutée, pas encore enregistrée : le choix « Jour » (N13), ses trois champs déjà remplis, « Pas encore enregistré », et un
  // seul geste, qui retire la ligne sans fenêtre.
  function ligneAjoutPoste(e, a) {
    // Correction du 2026-12-03 (verdict de Yoann) : le même choix « Jour » que dans « Créer un poste » (choixJour), mot pour mot.
    return '<div class="ligne-creneau ligne-creneau--ajout" data-ajout="' + esc(a.cle) + '">' +
      choixJour("jour-" + a.cle, joursDuPoste(e), String(a.jour)) +
      champsLigne(a.cle, a, function (champ) { return M("champNouveauCreneauLu", { champ: champ }); }, '<span class="etiquette">' + esc(M("creneauPasEnregistre")) + "</span>") +
      '<div class="ligne-gestes"><button type="button" class="lien-bouton lien-bouton--ligne" data-retirer-ajout="' + esc(a.cle) + '">' + esc(M("supprimerCeCreneau")) + "</button></div></div>";
  }
  // Les noms des trois champs, écrits une fois en tête des lignes de chaque jour ; l'aide « 0 ferme le créneau. », une seule fois.
  function nomsDesChamps(avecAide) {
    return '<div class="lignes-noms" aria-hidden="true"><span>' + esc(M("champDebutCreneau")) + "</span><span>" + esc(M("champFinCreneau")) + "</span><span>" + esc(M("champPlaces")) + "</span></div>" +
      (avecAide ? '<p class="champ-aide lignes-aide">' + esc(M("champPlacesAide")) + "</p>" : "");
  }

  function ecranPoste(e, p) {
    if (!posteOuvert || posteOuvert.evenement !== e.id || posteOuvert.poste !== p.id) { posteOuvert = { evenement: e.id, poste: p.id, ajouts: [], n: 0 }; }
    return ORDI.matches ? ecranPosteOrdi(e, p) : ecranPosteTelephone(e, p);
  }

  // Écran 2 : le poste, à l'ordinateur. Le curseur arrive sur le titre, jamais dans un champ.
  function ecranPosteOrdi(e, p) {
    var siens = Ev.creneauxTries(e, p);
    var jours = [];
    siens.forEach(function (c) { if (jours.indexOf(c.jour || 0) < 0) { jours.push(c.jour || 0); } });
    // Un jour a son titre dès que le poste a des créneaux sur plusieurs jours, ou que son jour n'est pas le seul jour de l'événement.
    var titres = !!e.deuxJours || jours.length > 1 || (jours.length === 1 && jours[0] !== 0);
    var html = retour(hrefEvenement(e, "volontaires"), e.titre) + entete(G().nom, p.nom) +
      '<form class="form-le-poste" data-ecran-poste data-evenement="' + esc(e.id) + '" data-poste="' + esc(p.id) + '" novalidate>' +
      champ("nom-poste", M("champNomPoste"), 'autocomplete="off" autocapitalize="sentences" maxlength="' + Ev.LIMITES_POSTE.nom + '" value="' + esc(p.nom) + '"', "") +
      '<section class="section" aria-labelledby="titre-creneaux"><h2 class="section-titre" id="titre-creneaux">' + esc(M("posteCreneauxTitre")) + "</h2>";
    jours.forEach(function (j, i) {
      html += '<div class="jour-poste" data-jour="' + j + '">' +
        (titres ? '<h3 class="jour-poste-titre">' + esc(dateLongue(L.ajouterJours(L.dateEvenement(e), j))) + "</h3>" : "") + nomsDesChamps(i === 0) +
        '<div class="lignes-creneaux">' + siens.filter(function (c) { return (c.jour || 0) === j; }).map(function (c) { return ligneCreneauPoste(c, siens.length === 1); }).join("") + "</div></div>";
    });
    html += '<div class="lignes-creneaux lignes-ajouts" id="lignes-ajouts">' + posteOuvert.ajouts.map(function (a) { return ligneAjoutPoste(e, a); }).join("") + "</div>" +
      '<button type="button" class="bouton bouton--secondaire bouton--petit" id="ajouter-creneau" data-ajouter-creneau' + (siens.length + posteOuvert.ajouts.length >= Ev.LIMITES_POSTE.creneauxMax ? " hidden" : "") + ">" + esc(M("ajouterUnCreneau")) + "</button>" +
      "</section>" +
      '<button type="button" class="lien-bouton lien-bouton--alerte lien-bouton--ligne" id="supprimer-poste" data-supprimer-poste>' + esc(M("supprimerCePoste")) + "</button>" +
      bandeAction('<button type="submit" class="bouton bouton--principal">' + esc(M("enregistrerLePoste")) + "</button>") +
      "</form>";
    return { titre: p.nom + " — " + e.titre, onglet: "evenements", html: html, bande: true };
  }

  // Écran 3 : le poste, au téléphone. Aucun champ, aucun bouton principal : un bouton secondaire par créneau.
  function cartePoste(e, c, exemple) {
    var titre = e.deuxJours && dansLaListe(e, c)
      ? '<p class="creneau-titre suite"><span class="suite-part">' + esc(dateLongue(L.jourCreneau(e, c))) + '</span><span class="suite-part insecable"><span class="suite-point"> · </span>' + esc(c.horaire) + "</span></p>"
      : '<p class="creneau-titre">' + esc(c.horaire) + "</p>";
    return '<li class="creneau creneau-poste' + (c.places === 0 ? " creneau--ferme" : "") + '"' + (exemple ? "" : ' data-creneau="' + esc(c.id) + '"') + ">" + titre +
      '<p class="creneau-places creneau-etat">' + etatCarte(c) + "</p>" +
      boutonFermer(c, "bouton bouton--secondaire", exemple) + '<div class="ligne-message"></div></li>';
  }
  function ecranPosteTelephone(e, p) {
    var html = retour(hrefEvenement(e, "volontaires"), e.titre) + entete(G().nom, p.nom) +
      '<div class="poste-telephone" data-ecran-poste data-evenement="' + esc(e.id) + '" data-poste="' + esc(p.id) + '">' +
      '<ul class="creneaux">' + Ev.creneauxTries(e, p).map(function (c) { return cartePoste(e, c); }).join("") + "</ul>" +
      '<p class="discret poste-a-l-ordinateur">' + esc(M("posteATelephone")) + "</p></div>";
    return { titre: p.nom + " — " + e.titre, onglet: "evenements", html: html };
  }

  // L'écran du poste affiché, son événement et son poste ; null si l'un des trois manque, ou si la personne n'a plus le droit.
  function posteAffiche() {
    var racine = document.querySelector("#vue [data-ecran-poste]");
    if (!racine || parLien || !estAsso()) { return null; }
    var e = L.trouverEvenement(G(), racine.getAttribute("data-evenement"));
    var p = e ? Ev.trouverPoste(e, racine.getAttribute("data-poste")) : null;
    return e && p && peutModifier(e) ? { racine: racine, evenement: e, poste: p } : null;
  }
  function ligneDuCreneau(racine, id) {
    return Array.prototype.filter.call(racine.querySelectorAll("[data-creneau]"), function (l) { return l.getAttribute("data-creneau") === id; })[0] || null;
  }
  // Un seul message à la fois sur l'écran : celui du geste d'avant disparaît, et la place d'une ligne supprimée avec lui.
  function effacerMessagesPoste(racine) {
    Array.prototype.forEach.call(racine.querySelectorAll(".ligne-creneau--message"), function (l) {
      var jour = l.closest(".jour-poste");
      l.remove();
      if (jour && !jour.querySelector(".ligne-creneau")) { jour.remove(); }
    });
    Array.prototype.forEach.call(racine.querySelectorAll(".ligne-message"), function (z) { z.textContent = ""; });
    // L'aide « 0 ferme le créneau. » reste écrite une fois, sous les premiers noms de champs.
    var noms = racine.querySelector(".lignes-noms");
    if (noms && !racine.querySelector(".lignes-aide")) { noms.insertAdjacentHTML("afterend", '<p class="champ-aide lignes-aide">' + esc(M("champPlacesAide")) + "</p>"); }
  }
  function messagePoste(zone, texte) {
    var p = document.createElement("p");
    p.className = "message-ok";
    p.setAttribute("role", "status");
    p.textContent = texte;
    zone.appendChild(p);
    return p;
  }
  // Après « Fermer ce créneau » ou « Rouvrir ce créneau » : la ligne (ou la carte) du créneau suit, sans que rien d'autre soit redessiné.
  // Le bouton change de mots et garde le curseur ; le message s'écrit sous la ligne (sous le bouton, au téléphone).
  function majLignePoste(racine, c, texte) {
    effacerMessagesPoste(racine);
    var ligne = ligneDuCreneau(racine, c.id);
    if (!ligne) { return; }
    var places = ligne.querySelector('input[name="places-' + c.id + '"]');
    if (places) {
      places.value = String(c.places);
      places.setAttribute("value", String(c.places));
      effacerErreur(places);
      ligne.querySelector(".ligne-etat").innerHTML = etatLigne(c);
    } else {
      ligne.classList.toggle("creneau--ferme", c.places === 0);
      ligne.querySelector(".creneau-etat").innerHTML = etatCarte(c);
    }
    var bouton = ligne.querySelector("[data-fermer-creneau], [data-rouvrir-creneau]"), a = attributsFermer(c);
    bouton.removeAttribute("data-fermer-creneau");
    bouton.removeAttribute("data-rouvrir-creneau");
    bouton.setAttribute(a.attribut, c.id);
    bouton.setAttribute("aria-label", a.lu);
    bouton.textContent = a.texte;
    messagePoste(ligne.querySelector(".ligne-message"), texte);
  }

  // La fenêtre qui nomme (fenêtre 4) : la question, puis les personnes qui perdent leur place. modele : la phrase de mots.js, avec
  // {nom} (le créneau ou le poste), {noms}, {n} et {creneaux}. La question s'arrête à son point d'interrogation ; la suite vient dessous.
  // À partir de deux personnes : « 3 personnes perdent leur place : », les noms à la ligne (ils défilent seuls au-delà de huit lignes),
  // puis « Elles seront prévenues. » sur sa propre ligne. Chaque nom en gras, posé comme du texte, le prénom et l'initiale insécables.
  // Toujours rouge : le geste efface. Le curseur va sur « Annuler ».
  var REPERE_NOM = "\u0003", REPERE_NOMS = "\u0002", REPERE_RANG = "\u0004";
  function sansReperes(t) { return String(t == null ? "" : t).split(REPERE_NOM).join("").split(REPERE_NOMS).join("").split(REPERE_RANG).join(""); }
  // Une phrase où chaque repère de rang (REPERE_RANG k REPERE_RANG) devient le k-ième nom, en gras, posé comme du texte.
  function nomsEnGras(texte, noms) {
    return texte.split(REPERE_RANG).map(function (morceau, k) {
      return k % 2 ? "<strong>" + esc(sansReperes(noms[Number(morceau)]).replace(/ (\S+)$/, "\u00A0$1")) + "</strong>" : esc(morceau);
    }).join("");
  }
  function rangsEnPhrase(noms) { return nomsEnPhrase(noms.map(function (x, k) { return REPERE_RANG + k + REPERE_RANG; })); }
  // Rend { question, suite } : la question en texte, la suite en HTML (chaque morceau saisi est échappé ; seuls les éléments sont écrits ici).
  // valeurs.sans : les noms des personnes sans contact ; valeurs.avec : les noms de celles qui en ont laissé un.
  function partiesPertes(modele, valeurs, noms) {
    var sans = valeurs.sans || [], avec = valeurs.avec || [];
    // Retouche du 2026-12-03 : plusieurs personnes, dont certaines sans contact. Deux phrases nomment tout le monde, chacun une fois,
    // à la place de la liste : « Yasmine K. et Hugo P. seront prévenus. Camille D. n'a pas laissé de contact. »
    var mele = sans.length > 0 && avec.length > 0;
    var brut = remplacer(modele, { nom: REPERE_NOM, noms: REPERE_NOMS, n: valeurs.n === undefined ? noms.length : valeurs.n, creneaux: valeurs.creneaux,
      suite: mele ? "" : sansReperes(suitePrevenir(valeurs.prevenues === undefined ? noms.length - sans.length : valeurs.prevenues, sans)) });
    var coupe = brut.indexOf("?") + 1 || brut.length;
    var nom = sansReperes(valeurs.nom);
    var suite = brut.slice(coupe).trim().split(REPERE_NOM).join(nom);
    var i = suite.indexOf(REPERE_NOMS), html;
    if (i < 0) { html = esc(suite); }
    else {
      var avant = suite.slice(0, i).trim(), apres = suite.slice(i + 1);
      // La phrase des noms est d'abord écrite avec un repère par nom, puis chaque repère devient un nom, dans son élément.
      var liste = nomsEnGras(rangsEnPhrase(noms), noms);
      if (mele && avant) {
        html = '<span class="fenetre-intro">' + esc(avant) + '</span> <span class="fenetre-noms">' +
          nomsEnGras(remplacer(formeSelon("prevenirNommes", avec.length), { noms: rangsEnPhrase(avec) }), avec) + " " +
          nomsEnGras(remplacer(formeSelon("sansContact", sans.length), { noms: rangsEnPhrase(sans) }), sans) + "</span>";
      } else if (avant) {
        // Le point qui suit les noms reste avec eux ; le point de la dernière initiale (« Camille D. ») en tient lieu.
        var suivi = apres.charAt(0) === ".", initiale = /\.$/.test(String(noms[noms.length - 1] || ""));
        html = '<span class="fenetre-intro">' + esc(avant) + '</span> <span class="fenetre-noms">' + liste + (suivi && !initiale ? "." : "") + '</span> <span class="fenetre-fin">' + esc(apres.slice(suivi ? 1 : 0).trim()) + "</span>";
      } else { html = liste + esc(apres); }
    }
    return { question: brut.slice(0, coupe).split(REPERE_NOM).join(nom), suite: html };
  }
  function confirmerPertes(modele, valeurs, noms, bouton, oui) {
    var f = document.getElementById("fenetre");
    if (!f || fenetreEnCours) { return; }
    var parties = partiesPertes(modele, valeurs, noms), zDetail = document.getElementById("fenetre-detail");
    document.getElementById("fenetre-nom").textContent = parties.question;
    zDetail.innerHTML = parties.suite;
    if (zDetail.textContent) { f.setAttribute("aria-describedby", "fenetre-detail"); } else { f.removeAttribute("aria-describedby"); }
    f.classList.add("fenetre--parties");
    ouvrirFenetre(f, bouton, oui, false);
    // Beaucoup de noms : la zone des noms défile seule, bordée d'un trait, et se parcourt au clavier.
    var zone = zDetail.querySelector(".fenetre-noms");
    if (zone && zone.scrollHeight > zone.clientHeight + 1) { zone.classList.add("fenetre-noms--defile"); zone.tabIndex = 0; }
  }
  function formeSelon(cle, n) { var f = MA(cle); return typeof f === "string" ? f : f[n > 1 ? 1 : 0]; }
  // Correction du 2026-12-03 (verdict de Yoann) : « sera prévenue » ne s'écrit que pour une personne qui a laissé un contact ; pour les
  // autres, « Karim B. n'a pas laissé de contact. ». avec : le nombre de places dont la personne a laissé un contact ; sans : les noms
  // (prénom et initiale) de celles qui n'en ont laissé aucun. Tout le monde en a laissé un : « Cette personne sera prévenue. » ou « Elles
  // seront prévenues. » ; sinon, « 2 personnes seront prévenues. » (s'il y en a), puis « Paul T. n'a pas laissé de contact. ».
  function sansContactEnPhrase(sans) { return remplacer(formeSelon("sansContact", sans.length), { noms: nomsEnPhrase(sans) }); }
  function suitePrevenir(avec, sans) {
    if (!sans.length) { return formeSelon("prevenirTous", avec); }
    return (avec > 0 ? remplacer(formeSelon("prevenirCertaines", avec), { n: avec }) + " " : "") + sansContactEnPhrase(sans);
  }

  // « Fermer ce créneau » : sans inscrit, un toucher, effet immédiat ; avec des inscrits, la fenêtre les nomme d'abord.
  function fermerCreneauPoste(cible) {
    var x = posteAffiche();
    var c = x ? L.trouverCreneau(x.evenement, cible.getAttribute("data-fermer-creneau")) : null;
    // Le créneau a été supprimé entre-temps, ou le droit est perdu : pas de phrase, l'écran est à jour.
    if (!c || c.posteId !== x.poste.id) { rendre({ garderDefilement: true }); return; }
    var texte = M("creneauFermeMessage", { horaire: horaires(c.debut, c.fin) });
    var faire = function () {
      var r = posteAffiche() ? Ev.fermerCreneau(G(), moi(), x.evenement.id, c.id) : { ok: false };
      if (!r.ok) { rendre({ garderDefilement: true }); return; }
      sauver();
      majLignePoste(document.querySelector("#vue [data-ecran-poste]"), r.creneau, texte);
    };
    var noms = Ev.nomsInscrits(G(), c);
    if (!noms.length) { faire(); return; }
    confirmerPertes(formeSelon("confirmerFermetureCreneau", noms.length), { nom: nomCreneau(x.evenement, c), sans: Ev.nomsSansContact(G(), c), avec: Ev.nomsAvecContact(G(), [c]) }, noms, M("fenetreFermerCreneau"), faire);
  }
  // « Rouvrir ce créneau » : un toucher, sans fenêtre ; le créneau retrouve ses places d'avant, et le message dit combien.
  function rouvrirCreneauPoste(cible) {
    var x = posteAffiche();
    var r = x ? Ev.rouvrirCreneau(G(), moi(), x.evenement.id, cible.getAttribute("data-rouvrir-creneau")) : { ok: false };
    if (!r.ok || r.creneau.posteId !== x.poste.id) { rendre({ garderDefilement: true }); return; }
    sauver();
    majLignePoste(x.racine, r.creneau, Mn("creneauRouvert", r.creneau.places, { horaire: horaires(r.creneau.debut, r.creneau.fin) }));
  }
  // « Supprimer ce créneau » : toujours par la fenêtre. Après : on reste sur l'écran, le message s'écrit à la place de la ligne disparue.
  function supprimerCreneauPoste(cible) {
    var x = posteAffiche();
    var c = x ? L.trouverCreneau(x.evenement, cible.getAttribute("data-supprimer-creneau")) : null;
    if (!c || c.posteId !== x.poste.id) { rendre({ garderDefilement: true }); return; }
    var nom = nomCreneau(x.evenement, c), noms = Ev.nomsInscrits(G(), c);
    confirmerPertes(noms.length ? formeSelon("confirmerSuppressionCreneauInscrits", noms.length) : M("confirmerSuppressionCreneau"), { nom: nom, sans: Ev.nomsSansContact(G(), c), avec: Ev.nomsAvecContact(G(), [c]) }, noms, M("fenetreSupprimerCreneau"), function () {
      var r = posteAffiche() ? Ev.retirerCreneau(G(), moi(), x.evenement.id, c.id) : { ok: false };
      if (!r.ok) { rendre({ garderDefilement: true }); return; }
      sauver();
      var racine = document.querySelector("#vue [data-ecran-poste]"), ligne = ligneDuCreneau(racine, c.id);
      effacerMessagesPoste(racine);
      if (!ligne) { return; }
      var place = document.createElement("div");
      place.className = "ligne-creneau ligne-creneau--message";
      var p = messagePoste(place, M("creneauSupprime", { nom: nom }));
      ligne.parentNode.replaceChild(place, ligne);
      // Le seul créneau qui reste ne se supprime pas seul : son geste disparaît.
      var restants = racine.querySelectorAll("[data-supprimer-creneau]");
      if (restants.length === 1) { restants[0].remove(); }
      var ajouter = document.getElementById("ajouter-creneau");
      if (ajouter) { ajouter.hidden = false; }
      p.tabIndex = -1;
      p.focus({ preventScroll: true });
    });
  }
  // « Supprimer ce poste » : la fenêtre, puis retour à l'onglet Volontaires.
  function supprimerLePoste() {
    var x = posteAffiche();
    if (!x) { rendre({ garderDefilement: true }); return; }
    var pertes = Ev.pertesPoste(G(), x.evenement, x.poste), nom = x.poste.nom;
    var modele = pertes.noms.length ? formeSelon("confirmerSuppressionPosteInscrits", pertes.noms.length) : formeSelon("confirmerSuppressionPoste", pertes.creneaux);
    confirmerPertes(modele, { nom: nom, n: pertes.noms.length || pertes.creneaux, sans: pertes.sansContact, prevenues: pertes.prevenues, avec: pertes.avecContact }, pertes.noms, M("fenetreSupprimerPoste"), function () {
      var r = posteAffiche() ? Ev.supprimerPoste(G(), moi(), x.evenement.id, x.poste.id) : { ok: false };
      if (r.ok) { sauver(); message = M("posteSupprime", { nom: nom }); }
      posteOuvert = null;
      quitteParEnvoi = true;
      aller("#evenement/" + x.evenement.id + "/volontaires");
    });
  }

  // « Ajouter un créneau » : une ligne de plus, à la fin. Elle commence à la fin du dernier créneau du poste le jour de l'événement
  // (ou de la dernière ligne ajoutée), dure autant que lui, avec les mêmes places ; sans créneau ce jour-là, les heures et les places
  // du premier créneau du poste. Elle n'existe qu'après « Enregistrer le poste ».
  function ajouterLigneCreneau() {
    var x = posteAffiche();
    if (!x || !posteOuvert || !ORDI.matches) { return; }
    var e = x.evenement, siens = Ev.creneauxTries(e, x.poste), form = x.racine;
    if (siens.length + posteOuvert.ajouts.length >= Ev.LIMITES_POSTE.creneauxMax) { return; }
    var HEURE = /^([01]\d|2[0-3]):[0-5]\d$/;
    var jour0 = 0; // le jour de l'événement (le premier, s'il en a deux) est choisi d'avance
    var duJour = siens.filter(function (c) { return (c.jour || 0) === jour0; });
    var premier = siens[0], dernier = duJour[duJour.length - 1] || null;
    var base = dernier ? { debut: dernier.debut, fin: dernier.fin, places: dernier.places || dernier.placesAvant || Ev.PLACES_AJUSTEES.defaut } : null;
    // Une ligne déjà ajoutée : la suivante la suit, d'après ce qui est écrit dans ses champs.
    var precedente = posteOuvert.ajouts[posteOuvert.ajouts.length - 1];
    if (precedente) {
      var lu = { debut: form.elements["debut-" + precedente.cle].value, fin: form.elements["fin-" + precedente.cle].value, places: Number(form.elements["places-" + precedente.cle].value) };
      if (HEURE.test(lu.debut) && HEURE.test(lu.fin) && lu.fin > lu.debut) { base = { debut: lu.debut, fin: lu.fin, places: lu.places >= 1 && lu.places <= 30 ? lu.places : Ev.PLACES_AJUSTEES.defaut }; }
    }
    var a = { cle: "nouveau-" + (++posteOuvert.n), jour: jour0 };
    var debut = base ? Ev.enMinutes(base.fin) : -1, duree = base ? Ev.enMinutes(base.fin) - Ev.enMinutes(base.debut) : 0;
    if (base && debut < 24 * 60 - 1) {
      a.debut = base.fin; a.fin = enHHMM(Math.min(debut + duree, 24 * 60 - 1)); a.places = String(base.places);
    } else {
      a.debut = premier.debut; a.fin = premier.fin; a.places = String(premier.places || premier.placesAvant || Ev.PLACES_AJUSTEES.defaut);
    }
    posteOuvert.ajouts.push(a);
    effacerMessagesPoste(form);
    document.getElementById("lignes-ajouts").insertAdjacentHTML("beforeend", ligneAjoutPoste(e, a));
    document.getElementById("ajouter-creneau").hidden = siens.length + posteOuvert.ajouts.length >= Ev.LIMITES_POSTE.creneauxMax;
    var champDebut = form.elements["debut-" + a.cle];
    champDebut.focus();
  }
  function retirerLigneAjoutee(cible) {
    var cle = cible.getAttribute("data-retirer-ajout"), form = cible.closest("form");
    if (!posteOuvert || !form) { return; }
    posteOuvert.ajouts = posteOuvert.ajouts.filter(function (a) { return a.cle !== cle; });
    effacerMessagesPoste(form);
    var ligne = cible.closest(".ligne-creneau");
    if (ligne) { ligne.remove(); }
    var ajouter = document.getElementById("ajouter-creneau");
    ajouter.hidden = false;
    ajouter.focus({ preventScroll: true });
  }

  // « Enregistrer le poste » : tout est contrôlé d'un coup ; à la moindre erreur, rien n'est enregistré, et chaque phrase s'écrit sous
  // son champ, dans sa ligne. Si un créneau qui a des inscrits passe à 0 place, la fenêtre s'ouvre d'abord (une seule, même pour
  // plusieurs créneaux) ; « Annuler » n'enregistre rien et laisse le formulaire tel quel.
  function envoyerLePoste(form, confirme) {
    var x = posteAffiche();
    if (!x || !posteOuvert) { aller("#evenement/" + form.getAttribute("data-evenement") + "/volontaires"); return; }
    var e = x.evenement, p = x.poste, el = form.elements;
    var lire = function (cle) { return { debut: el["debut-" + cle].value, fin: el["fin-" + cle].value, places: el["places-" + cle].value }; };
    var saisie = { nom: el["nom-poste"].value, creneaux: {}, ajouts: [] };
    var cles = [];
    Array.prototype.forEach.call(form.querySelectorAll(".ligne-creneau[data-creneau]"), function (l) {
      var id = l.getAttribute("data-creneau");
      saisie.creneaux[id] = lire(id);
      cles.push(id);
    });
    posteOuvert.ajouts.forEach(function (a) {
      var s = lire(a.cle);
      s.jour = valeurRadio(form, "jour-" + a.cle);
      saisie.ajouts.push(s);
    });
    effacerMessagesPoste(form);
    var r = Ev.enregistrerPoste(G(), moi(), e.id, p.id, saisie, horairePoste, { fermer: confirme === true });
    if (!r.ok && r.raison === "saisie") {
      var champs = ["nom-poste"], erreurs = { "nom-poste": r.erreurs.nom };
      var textes = { "nom-poste:vide": M("erreurNomPosteVide"), "nom-poste:long": M("erreurTropLong"), "nom-poste:double": M("erreurNomPosteDouble") };
      var noter = function (cle, x, inscrits) {
        ["debut", "fin", "places"].forEach(function (s) { champs.push(s + "-" + cle); erreurs[s + "-" + cle] = x ? x[s] : undefined; });
        textes["debut-" + cle] = M("erreurDebutVide");
        textes["fin-" + cle + ":vide"] = M("erreurFinVide");
        textes["fin-" + cle + ":avant"] = M("erreurFinAvantDebut");
        textes["fin-" + cle + ":chevauche"] = x && x.chevauche ? M("erreurCreneauChevauche", { horaire: horaires(x.chevauche.debut, x.chevauche.fin) }) : "";
        textes["places-" + cle + ":invalide"] = M("erreurPlacesCreneau");
        textes["places-" + cle + ":inscrits"] = Mn("erreurPlacesInscrits", inscrits);
      };
      cles.forEach(function (id) { var c = L.trouverCreneau(e, id); noter(id, r.erreurs.creneaux[id], c ? c.inscrits.length : 0); });
      posteOuvert.ajouts.forEach(function (a, i) { noter(a.cle, r.erreurs.ajouts[i], 0); });
      montrerErreurs(form, champs, erreurs, textes);
      return;
    }
    if (!r.ok && r.raison === "confirmer") {
      var plusieurs = r.creneaux.length > 1;
      confirmerPertes(formeSelon(plusieurs ? "confirmerFermetureCreneaux" : "confirmerFermetureCreneau", r.noms.length),
        { nom: plusieurs ? p.nom : nomCreneau(e, r.creneaux[0]), creneaux: r.creneaux.length, sans: r.sansContact, prevenues: r.prevenues, avec: r.avecContact }, r.noms,
        M(plusieurs ? "fenetreFermerCreneaux" : "fenetreFermerCreneau"), function () { envoyerLePoste(form, true); });
      return;
    }
    if (r.ok) {
      sauver();
      // Correction du 2026-12-03 : après un changement d'heure, le message nomme aussi les inscrits qui n'ont laissé aucun contact.
      message = M("posteEnregistre", { nom: r.poste.nom }) + (r.prevenus ? " " + Mn("posteHeureChangeeInscrits", r.prevenus) : "") +
        (r.sansContact.length ? " " + sansContactEnPhrase(r.sansContact) : "");
    }
    posteOuvert = null;
    quitteParEnvoi = true;
    aller("#evenement/" + e.id + "/volontaires");
  }
  // Le jour choisi pour une ligne ajoutée est gardé avec elle (l'écran peut être redessiné quand la fenêtre change de largeur).
  function majJourAjout(radio) {
    if (!posteOuvert) { return; }
    posteOuvert.ajouts.forEach(function (a) { if (radio.name === "jour-" + a.cle) { a.jour = Number(radio.value); } });
  }

  // ---------- Demande 020 : partager le tableau ----------
  // Copier le lien, l'envoyer sur WhatsApp, le QR code affiché d'emblée ; l'adresse n'est jamais écrite à l'écran.
  function ecranPartager(e) {
    var texteWhatsapp = M("messageCoupsDeMain", { nom: e.titre, date: minuscule(dateEvenementLongue(e)), lien: lienParent(e.id) });
    var html = retour(hrefEvenement(e, "volontaires"), M("ongletVolontaires")) + entete(e.titre, M("partageTitre")) +
      '<p class="discret">' + esc(M("partageTexte")) + "</p>" +
      '<button type="button" class="bouton bouton--principal" id="copier-tableau" data-copier-tableau="' + esc(e.id) + '">' + esc(M("msgLienCopier")) + "</button>" +
      '<p class="copie-ok" id="copie-tableau" role="status"></p>' +
      '<a class="bouton bouton--secondaire" id="whatsapp-tableau" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(texteWhatsapp) + '">' + esc(M("envoyerSurWhatsapp")) + "</a>" +
      '<div class="qr qr--grand" id="qr-tableau"><div class="qr-image" aria-hidden="true"></div>' +
      "<p>" + esc(M("partageQrTexte")) + '</p><p class="discret">' + esc(M("msgLienQrPrototype")) + "</p></div>" +
      '<a class="lien-suite" href="#volontaires/' + esc(e.id) + '">' + esc(M("voirCeQueVoientParents")) + "</a>";
    return { titre: M("partageTitre") + " — " + e.titre, onglet: "evenements", html: html, liste: { sorte: "evenements", ouvert: "#evenement/" + e.id } };
  }
  function copierTableau(bouton) {
    var texte = lienParent(bouton.getAttribute("data-copier-tableau"));
    var zone = document.getElementById("copie-tableau");
    function dire(reussi) { zone.textContent = M(reussi ? "msgLienCopie" : "partageCopieImpossible"); }
    function repli() {
      var copie = document.createElement("textarea");
      copie.value = texte; copie.setAttribute("readonly", "");
      copie.style.position = "fixed"; copie.style.opacity = "0";
      document.body.appendChild(copie); copie.select();
      var reussi = false;
      try { reussi = document.execCommand("copy"); } catch (err) { reussi = false; }
      copie.remove();
      bouton.focus({ preventScroll: true });
      dire(reussi);
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(texte).then(function () { dire(true); }, repli);
    } else { repli(); }
  }

  function ongletBilan(e) {
    if (!e.bilan) {
      var exemple = G().evenements.filter(function (x) { return x.bilan; })[0];
      return etatVide("panneau", "Le bilan se remplit le soir de l'événement.",
        "Quelques chiffres (parents venus, heures données, recette de la buvette, exposants) deviennent une image de remerciement à partager.",
        exemple ? '<a class="lien-suite" href="#evenement/' + esc(exemple.id) + '/bilan">Voir le bilan de la ' + esc(minuscule(exemple.titre)) + "</a>" : "");
    }
    var b = e.bilan;
    var texte = L.texteBilan(G(), e);
    return '<figure class="affichette" aria-label="Image de remerciement à partager">' +
      '<p class="affichette-asso">' + esc(G().nom) + "</p>" +
      '<p class="affichette-merci">Merci à vous.</p>' +
      '<p class="chiffre-vedette"><span class="nombre">' + esc(b.benevoles) + '</span> ' + esc(M("bilanParentsVolontaires")) + '</p>' +
      '<ul class="chiffres">' +
      '<li><span class="nombre">' + esc(b.heures) + "</span> heures données</li>" +
      '<li><span class="nombre">' + esc(L.formaterEuros(b.recetteBuvette)) + "</span> à la buvette</li>" +
      '<li><span class="nombre">' + esc(b.exposants) + "</span> " + esc(b.exposantsLibelle) + "</li>" +
      "</ul>" +
      '<p class="affichette-pied">' + esc(b.ceQueCaFinance) + "</p>" +
      "</figure>" +
      '<a class="bouton bouton--principal" id="whatsapp" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(texte) + '">Partager sur WhatsApp</a>' +
      '<button type="button" class="bouton bouton--secondaire" data-image="' + esc(e.id) + '">Enregistrer l\'image</button>' +
      '<p class="discret note-bas">WhatsApp reçoit le message en texte. Pour envoyer l\'affichette, enregistrez l\'image puis joignez-la.</p>';
  }

  // Dessine l'affichette dans une image PNG (1080 × 1350), aux couleurs de l'association.
  function enregistrerImage(id) {
    var e = L.trouverEvenement(G(), id);
    if (!e || !e.bilan) { return; }
    var b = e.bilan;
    var p = L.paletteAssociation(G().couleur, FOND);
    var pret = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    pret.then(function () {
      var W = 1080, H = 1350, M = 96;
      var c = document.createElement("canvas");
      c.width = W; c.height = H;
      var g = c.getContext("2d");
      var texte = "#14171A", doux = "#5E636B";
      g.fillStyle = FOND; g.fillRect(0, 0, W, H);
      g.fillStyle = p.principale; g.fillRect(0, 0, W, 32);

      g.fillStyle = doux; g.font = "600 36px Figtree"; // demande 017 : les graisses de l'affichette (400, 600, 700 pour le titre)
      g.fillText(G().nom, M, 160);
      g.fillStyle = texte; g.font = "700 120px 'Bricolage Grotesque'";
      g.fillText("Merci à vous.", M, 300);
      g.fillStyle = doux; g.font = "400 40px Figtree";
      g.fillText(e.titre + " · " + fmtLongAnnee.format(L.dateEvenement(e)).replace(/^\S+ /, ""), M, 370);

      g.font = "600 200px 'Bricolage Grotesque'";
      var lv = g.measureText(String(b.benevoles)).width;
      g.fillStyle = p.principalePale; g.beginPath();
      if (g.roundRect) { g.roundRect(M - 20, 430, lv + 40, 200, 28); } else { g.rect(M - 20, 430, lv + 40, 200); }
      g.fill();
      g.fillStyle = texte;
      g.fillText(String(b.benevoles), M, 600);
      g.font = "600 46px Figtree";
      var lignes = MA("bilanImageLignes");
      g.fillText(lignes[0], M + lv + 48, 515);
      g.fillText(lignes[1], M + lv + 48, 575);

      var y = 780;
      [[String(b.heures), "heures données"], [L.formaterEuros(b.recetteBuvette), "à la buvette"], [String(b.exposants), b.exposantsLibelle]]
        .forEach(function (l) {
          g.strokeStyle = "#E3DDD1"; g.lineWidth = 3;
          g.beginPath(); g.moveTo(M, y - 84); g.lineTo(W - M, y - 84); g.stroke();
          g.fillStyle = texte; g.font = "600 88px 'Bricolage Grotesque'";
          g.fillText(l[0], M, y + 10);
          var largeur = g.measureText(l[0]).width;
          g.fillStyle = texte; g.font = "400 42px Figtree";
          g.fillText(l[1], M + largeur + 28, y);
          y += 140;
        });

      g.fillStyle = texte; g.font = "400 40px Figtree";
      ecrireLignes(g, b.ceQueCaFinance, M, 1200, W - 2 * M, 56);
      telecharger("merci-" + esc(e.id) + ".png", c.toDataURL("image/png"));
    });
  }

  function ecrireLignes(g, texte, x, y, largeurMax, interligne) {
    var ligne = "";
    texte.split(" ").forEach(function (m) {
      var essai = ligne ? ligne + " " + m : m;
      if (g.measureText(essai).width > largeurMax && ligne) { g.fillText(ligne, x, y); y += interligne; ligne = m; }
      else { ligne = essai; }
    });
    if (ligne) { g.fillText(ligne, x, y); }
  }

  function telecharger(nom, href) {
    var a = document.createElement("a");
    a.download = nom;
    a.href = href;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  // ---------- Petits morceaux communs aux nouveaux écrans ----------

  // Phrase de confirmation (« … est dans la liste »), montrée une seule fois.
  function bandeauMessage() {
    if (!message) { return ""; }
    var m = message;
    message = null;
    return '<p class="message-ok" role="status">' + esc(m) + "</p>";
  }

  function avertissement() { return '<p class="avertissement">' + esc(M("avertissementPrototype")) + "</p>"; }

  // Liste de choix (boutons radio ou cases à cocher), chaque choix est une grande zone à toucher.
  function choix(nom, legende, options, choisis, type, classe) {
    var t = type || "radio";
    return '<fieldset class="choix' + (classe ? " " + classe : "") + '" id="champ-' + nom + '" aria-describedby="erreur-' + nom + '">' +
      "<legend>" + esc(legende) + "</legend>" +
      options.map(function (o) { return optionChoix(nom, t, o, choisis.indexOf(o.valeur) >= 0); }).join("") +
      '<p class="champ-erreur" id="erreur-' + nom + '"></p></fieldset>';
  }

  function optionChoix(nom, type, o, coche) {
    return '<label class="choix-option"><input type="' + type + '" name="' + nom + '" value="' + esc(o.valeur) + '"' + (o.nom ? ' data-nom="' + esc(o.nom) + '"' : "") + (coche ? " checked" : "") + ">" +
      '<span class="choix-texte"><span class="choix-titre">' +
      (o.pastille ? '<span class="pastille-couleur" style="background:' + esc(o.pastille) + '" aria-hidden="true"></span>' : "") +
      esc(o.titre) + "</span>" + (o.detail ? '<span class="choix-detail">' + esc(o.detail) + "</span>" : "") + "</span></label>";
  }

  // Choix unique dans une longue liste : replié, il montre le choix en cours ; on l'ouvre pour en changer.
  // sections : [{ titre (facultatif), options }]. Choisir referme la liste (voir les gestes, plus bas).
  function choixReplie(nom, legende, sections, choisi) {
    var enCours = "";
    var corps = sections.map(function (s) {
      return (s.titre ? '<p class="surtitre">' + esc(s.titre) + "</p>" : "") + s.options.map(function (o) {
        if (o.valeur === choisi) { enCours = o.titre; }
        return optionChoix(nom, "radio", o, o.valeur === choisi);
      }).join("");
    }).join("");
    return '<fieldset class="choix choix--liste choix--replie" id="champ-' + nom + '" aria-describedby="erreur-' + nom + '">' +
      "<legend>" + esc(legende) + "</legend>" +
      '<details class="repli"><summary><span class="repli-titres"><span class="repli-titre">' + esc(enCours) + "</span></span></summary>" +
      '<div class="repli-corps">' + corps + "</div></details>" +
      '<p class="champ-erreur" id="erreur-' + nom + '"></p></fieldset>';
  }

  function valeurRadio(form, nom) {
    var coche = form.querySelector('input[name="' + nom + '"]:checked');
    return coche ? coche.value : "";
  }

  // Affiche les erreurs d'un formulaire (codes des règles → phrases de mots.js) ; rend vrai s'il y en a.
  function montrerErreurs(form, champs, erreurs, textes) {
    var premier = null, phrase = null;
    champs.forEach(function (n) {
      var code = erreurs && erreurs[n];
      var texte = code ? textes[n + ":" + code] || textes[n] : "";
      var zone = form.querySelector("#erreur-" + n);
      if (zone) {
        zone.textContent = texte;
        // Le code sert à savoir si la phrase porte sur deux champs (voir effacerErreur).
        if (texte) { zone.setAttribute("data-code", code); } else { zone.removeAttribute("data-code"); }
      }
      var el = form.querySelector("#champ-" + n);
      // Une zone de saisie sur plusieurs lignes est un champ comme un autre (demande 009).
      var saisie = !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA");
      if (saisie) {
        el.setAttribute("aria-invalid", texte ? "true" : "false");
        // Le contenu refusé est retenu (hors du HTML) : voir contenuRefuse.
        el.contenuRefuse = texte ? el.value : undefined;
      }
      if (texte && !premier) { premier = saisie ? el : form.querySelector("#champ-" + n + " input"); phrase = zone; }
    });
    // Le navigateur place le curseur sans tenir compte du bandeau du testeur ni du menu. Une fenêtre passe au-dessus d'eux : rien à y ajuster.
    if (premier) { premier.focus(); if (!form.closest("dialog")) { amenerErreurALEcran(form, phrase); } }
    return !!premier;
  }

  // Une phrase d'erreur disparaît dès que le champ est corrigé (demande 006b), sur tous les formulaires du prototype,
  // « Ajouter une personne » compris (décision du 2026-11-19, soir) : dès que le contenu du champ change, sa phrase
  // et sa bordure d'erreur s'effacent, sans attendre l'enregistrement, qui refait le contrôle complet.
  // Les phrases des autres champs restent.
  // La phrase sous l'heure de fin porte aussi sur l'heure de début quand elle les compare : elle s'efface si l'une des deux change.
  var ERREURS_A_DEUX = { "debut-evenement": "fin-evenement", "debut-creneau": "fin-creneau", "debut-poste": "fin-poste", referent: "reservee", "referent-exterieur": "reservee" };
  // Demande 018b : la phrase sous « Réservée au bureau » porte aussi sur « Qui s'en occupe ? » : elle s'efface si l'un des deux change.
  var CODES_A_DEUX = ["sans-debut", "avant", "hors-bureau"];

  // Correction du 2026-12-01 (demande 021) : une phrase ne disparaît que quand son propre champ est corrigé. Quand le curseur
  // quitte un champ dont le contenu vient d'être refusé (montrerErreurs le déplace vers le premier champ faux), le champ émet
  // « change » sans avoir changé depuis le refus : sa phrase reste. La frappe (« input ») l'efface toujours, comme avant.
  function contenuRefuse(c) {
    return c.contenuRefuse !== undefined && c.value === c.contenuRefuse;
  }

  function effacerErreur(c) {
    var form = c.form;
    if (!form || !c.name) { return; }
    function effacer(nom, codes) {
      var zone = form.querySelector("#erreur-" + nom);
      if (!zone || !zone.textContent || (codes && codes.indexOf(zone.getAttribute("data-code")) < 0)) { return; }
      zone.textContent = "";
      zone.removeAttribute("data-code");
      var el = form.querySelector("#champ-" + nom);
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA")) { el.setAttribute("aria-invalid", "false"); }
    }
    effacer(c.name);
    if (ERREURS_A_DEUX[c.name]) { effacer(ERREURS_A_DEUX[c.name], CODES_A_DEUX); }
    // Demande 020c : sur l'écran du poste, la phrase sous l'heure de fin d'une ligne porte sur ses deux heures quand elle les compare
    // (fin avant le début, chevauchement) : elle s'efface si l'une des deux est retouchée.
    var ligne = form.classList.contains("form-le-poste") ? /^debut-(.+)$/.exec(c.name) : null;
    if (ligne) { effacer("fin-" + ligne[1], ["avant", "chevauche"]); }
  }

  function erreurGenerale(form, texte) {
    var z = form.querySelector(".erreur-generale");
    z.textContent = texte;
  }

  // Va à l'adresse ; si on y est déjà, redessine quand même l'écran.
  function aller(adresse) {
    // Essai 4 : redessiner la même adresse par ici, c'est demander un écran neuf (formulaire enregistré, démo réinitialisée…).
    if (location.hash === adresse) { rendre({ focus: true, neuf: true }); } else { location.hash = adresse; }
  }

  // ---------- Demande 006 : créer un événement ; ajouter, modifier, supprimer une action ou un créneau ----------
  // Association seulement, bureau seulement : les écrans ne sont rendus que pour le bureau (voir ecranEvenement)
  // et chaque geste est contrôlé une seconde fois par les règles (js/evenements.js).

  function hrefEvenement(e, rubrique) { return "#evenement/" + esc(e.id) + "/" + rubrique; }

  // Écran « n'existe plus » d'une action ou d'un créneau supprimé entre-temps.
  function nExistePlus(e, cle, rubrique) {
    return {
      titre: M(cle), onglet: "evenements",
      html: retour(hrefEvenement(e, rubrique), e.titre) +
        '<section class="confirmation"><h1 tabindex="-1">' + esc(M(cle)) + "</h1>" +
        '<a class="lien-suite" href="' + hrefEvenement(e, rubrique) + '">' + esc(M("revenirALEvenement")) + "</a></section>"
    };
  }

  // Écran 2 : créer un événement. Seuls le nom et la date sont obligatoires.
  // Demande 009, écran 9 (ideeId) : le nom est rempli avec le titre d'une idée retenue, coupé à 60 caractères ; le curseur est
  // dans la date ; le retour mène à l'idée. Rien d'autre ne change.
  function ecranCreerEvenement(ideeId) {
    var idee = null, propose = null;
    if (ideeId) {
      idee = Msg.trouverVisible(G(), moi(), ideeId);
      if (!idee || Msg.sorte(idee) !== "idee") { return messageIntrouvable(); }
      // Idée qui n'est pas retenue, ou déjà devenue un événement : l'idée elle-même.
      if (!Msg.peutEnFaireUnEvenement(G(), moi(), idee)) { return ecranMessage(ideeId); }
      propose = Msg.nomEvenementPropose(idee);
    }
    var html = (idee ? retour("#message/" + esc(idee.id), idee.texte) : retour("#evenements", M("ongletEvenements"))) + entete(G().nom, M("creerUnEvenement")) +
      '<form class="form-evenement"' + (idee ? ' data-idee="' + esc(idee.id) + '"' : "") + " novalidate>" +
      champ("nom-evenement", M("champNomEvenement"), 'autocomplete="off" autocapitalize="sentences" maxlength="60"' + (idee ? ' value="' + esc(propose.nom) + '"' : ""),
        M("champNomEvenementAide"), "", "", propose && propose.raccourci ? M("msgIdeeNomRaccourci") : "") +
      champ("date-evenement", M("champDateEvenement"), 'min="' + esc(Ev.ecrireDate(L.aujourdhui())) + '"', "", "date") +
      caseDeuxJours(false) +
      champ("debut-evenement", M("champDebutEvenement"), "", "", "time") +
      champ("fin-evenement", M("champFinEvenement"), "", "", "time") +
      champ("lieu-evenement", M("champLieuEvenement"), 'autocomplete="off" autocapitalize="sentences" maxlength="60"', "") +
      '<p class="erreur-generale" role="alert"></p>' +
      '<button type="submit" class="bouton bouton--principal">' + esc(M("creerLEvenement")) + "</button>" +
      "</form>";
    return { titre: M("creerUnEvenement"), onglet: "evenements", html: html, champ: idee ? "date-evenement" : "nom-evenement" };
  }

  // Demande 020b : sous la date, la case « Sur deux jours ». Cochée, et la date remplie, une ligne dit la fin : « Jusqu'au dimanche
  // 14 juin. » La date de fin est le lendemain ; elle ne se tape pas.
  function caseDeuxJours(cochee) {
    return '<div class="champ-deux-jours" id="champ-deux-jours"><label class="choix-option">' +
      '<input type="checkbox" name="deux-jours"' + (cochee ? " checked" : "") + ' aria-describedby="erreur-deux-jours">' +
      '<span class="choix-texte"><span class="choix-titre">' + esc(M("champDeuxJours")) + '</span><span class="choix-detail" id="detail-deux-jours" aria-live="polite" hidden></span></span></label>' +
      '<p class="champ-erreur" id="erreur-deux-jours"></p></div>';
  }
  function majDeuxJours(form) {
    var detail = form.querySelector("#detail-deux-jours");
    if (!detail) { return; }
    var date = Ev.lireDate(form.elements["date-evenement"].value);
    var montre = form.elements["deux-jours"].checked && !!date;
    detail.hidden = !montre;
    detail.textContent = montre ? M("champDeuxJoursDetail", { jour: fmtLong.format(L.ajouterJours(date, 1)) }) : "";
  }

  // La date d'un événement en mots : « Samedi 13 juin » ; sur deux jours, « Samedi 13 et dimanche 14 juin » (choix 13).
  function dateEvenementLongue(e) {
    var d = L.dateEvenement(e);
    if (!e.deuxJours) { return dateLongue(d); }
    var f = L.ajouterJours(d, 1);
    return majuscule(MA("evenementDeuxJours", { premier: (d.getMonth() === f.getMonth() ? fmtJour : fmtLong).format(d), second: fmtLong.format(f) }));
  }

  // Les erreurs du formulaire d'événement (création et modification) ; rend vrai s'il y en a.
  function erreursEvenement(form, r) {
    var e = r.erreurs || {};
    var evenement = form.hasAttribute("data-evenement") ? L.trouverEvenement(G(), form.getAttribute("data-evenement")) : null;
    var second = evenement ? fmtLong.format(L.ajouterJours(L.dateEvenement(evenement), 1)) : "";
    return montrerErreurs(form, ["nom-evenement", "date-evenement", "deux-jours", "fin-evenement", "lieu-evenement"],
      { "nom-evenement": e.titre, "date-evenement": e.date, "deux-jours": e.deuxJours, "fin-evenement": e.fin, "lieu-evenement": e.lieu }, {
        "deux-jours:creneaux": M("erreurDeuxJoursCreneaux", { jour: second }),
        "nom-evenement:vide": M("erreurNomEvenementVide"), "nom-evenement:long": M("erreurNomGroupeLong"),
        "date-evenement:vide": M("erreurDateVide"), "date-evenement:passee": M("erreurDatePassee"),
        "fin-evenement:sans-debut": M("erreurFinSansDebut"), "fin-evenement:avant": M("erreurFinAvantDebut"),
        "lieu-evenement:long": M("erreurNomGroupeLong")
      });
  }

  function saisieEvenement(form) {
    var el = form.elements;
    return {
      titre: el["nom-evenement"].value, date: el["date-evenement"].value, deuxJours: !!el["deux-jours"] && el["deux-jours"].checked,
      debut: el["debut-evenement"].value, fin: el["fin-evenement"].value, lieu: el["lieu-evenement"].value
    };
  }

  // Le calendrier s'ouvrira sur le mois de cet événement.
  function montrerMoisDe(e) {
    var d = L.dateEvenement(e);
    moisAffiche = new Date(d.getFullYear(), d.getMonth(), 1);
  }

  function envoyerEvenement(form) {
    if (!estAsso()) { return; }
    // Le même formulaire sert à modifier l'événement (écran 9) ; celui de la copie n'a qu'une date (écran 11).
    if (form.hasAttribute("data-refaire")) { envoyerCopie(form); return; }
    if (form.hasAttribute("data-evenement")) { envoyerModification(form); return; }
    // Demande 009 : né d'une idée retenue, l'événement et l'idée gardent le lien l'un vers l'autre.
    var ideeId = form.getAttribute("data-idee");
    var r = ideeId ? Msg.creerEvenementDepuisIdee(G(), moi(), ideeId, saisieEvenement(form)) : Ev.creerEvenement(G(), moi(), saisieEvenement(form));
    if (erreursEvenement(form, r)) { return; }
    if (!r.ok) { aller(ideeId ? "#message/" + ideeId : "#evenements"); return; }
    sauver();
    montrerMoisDe(r.evenement);
    message = M("evenementCree", { nom: r.evenement.titre });
    aller("#evenement/" + r.evenement.id + "/actions");
  }

  // ---------- Demande 006b : modifier, supprimer et refaire l'événement ----------
  // Le bureau seul, pour un événement à venir comme pour un événement passé (voir ecranEvenement) ;
  // chaque geste est contrôlé une seconde fois par les règles (js/evenements.js).

  // La date d'un événement dans une phrase : « vendredi 27 novembre », avec l'année s'il est passé.
  function dateEnPhrase(e) {
    if (e.deuxJours) { return minuscule(dateEvenementLongue(e)) + (L.estPasse(e) ? " " + L.dateEvenement(e).getFullYear() : ""); }
    return (L.estPasse(e) ? fmtLongAnnee : fmtLong).format(L.dateEvenement(e));
  }

  // « 3 actions, 2 créneaux et 4 personnes inscrites » : on ne cite que ce qui existe.
  function listeDeComptes(comptes) {
    var parts = comptes.filter(function (x) { return x[1] > 0; }).map(function (x) { return Mn(x[0], x[1]); });
    if (parts.length < 2) { return parts.join(""); }
    return M("listeEt", { debut: parts.slice(0, -1).join(M("listeVirgule")), dernier: parts[parts.length - 1] });
  }

  // Écran 9 : le formulaire de la création, rempli. « Supprimer cet événement » est sous le bouton.
  function ecranModifierEvenement(e) {
    var valeur = function (v) { return v ? ' value="' + esc(v) + '"' : ""; };
    // Événement à venir : le téléphone ne propose pas de jour passé. Événement passé : sa date reste permise.
    var min = L.estPasse(e) ? "" : 'min="' + esc(Ev.ecrireDate(L.aujourdhui())) + '"';
    var html = retour(hrefEvenement(e, "actions"), e.titre) + entete(G().nom, M("modifierLEvenement")) +
      '<form class="form-evenement" data-evenement="' + esc(e.id) + '" novalidate>' +
      champ("nom-evenement", M("champNomEvenement"), 'autocomplete="off" autocapitalize="sentences" maxlength="60"' + valeur(e.titre), M("champNomEvenementAide")) +
      champ("date-evenement", M("champDateEvenement"), min + valeur(Ev.ecrireDate(L.dateEvenement(e))), "", "date") +
      caseDeuxJours(!!e.deuxJours) +
      champ("debut-evenement", M("champDebutEvenement"), valeur(e.debut), "", "time") +
      champ("fin-evenement", M("champFinEvenement"), valeur(e.fin), "", "time") +
      champ("lieu-evenement", M("champLieuEvenement"), 'autocomplete="off" autocapitalize="sentences" maxlength="60"' + valeur(e.lieu), "") +
      '<p class="erreur-generale" role="alert"></p>' +
      '<button type="submit" class="bouton bouton--principal">' + esc(M("enregistrerLEvenement")) + "</button>" +
      '<a class="lien-bouton lien-bouton--alerte" id="supprimer-evenement" href="' + hrefEvenement(e, "supprimer") + '">' + esc(M("supprimerCetEvenement")) + "</a>" +
      "</form>";
    return { titre: M("modifierLEvenement"), onglet: "evenements", html: html };
  }

  function envoyerModification(form) {
    var eid = form.getAttribute("data-evenement");
    var r = Ev.modifierEvenement(G(), moi(), eid, saisieEvenement(form));
    if (erreursEvenement(form, r)) { return; }
    // Événement disparu entre-temps, ou droits perdus : l'écran se redessine et le dit.
    if (!r.ok) { rendre({ focus: true }); return; }
    sauver();
    if (r.dateChangee) { montrerMoisDe(r.evenement); }
    message = M("evenementModifie", { nom: r.evenement.titre });
    aller("#evenement/" + eid + "/actions");
  }

  // Écran 10 : un écran entier, écrit en toutes lettres, sans rien à taper. Le bouton rouge est le seul bouton.
  function ecranSupprimerEvenement(e) {
    var p = Ev.compterPertes(e);
    var liste = listeDeComptes([["nActions", p.actions], ["nCreneaux", p.creneaux], ["nInscrits", p.inscrits], ["nRemarques", Ev.remarques(G(), moi(), e).length]]);
    var sans = Ev.inscritsSansContact(G(), e);
    var html = '<section class="confirmation">' +
      '<h1 tabindex="-1">' + esc(M("supprimerEvenementTitre")) + "</h1>" +
      '<p class="confirmation-quoi">' + esc(M("supprimerEvenementQuoi", { nom: e.titre, date: dateEnPhrase(e) })) + "</p>" +
      (liste ? "<p>" + esc(M("supprimerEvenementPerte", { liste: liste })) + "</p>" : "") +
      // Correction du 2026-12-03 : « seront prévenues » seulement pour les personnes qui ont laissé un contact ; les autres sont nommées.
      (p.inscrits ? '<p id="supprimer-prevenir">' + esc(sans.noms.length ? suitePrevenir(p.inscrits - sans.places, sans.noms) : M("supprimerEvenementInscrits")) + "</p>" : "") +
      (Ev.notesLuesAilleurs(G(), e) ? "<p>" + esc(M("supprimerEvenementNotes")) + "</p>" : "") +
      '<p class="texte-alerte">' + esc(M("supprimerEvenementDefinitif")) + "</p>" +
      '<button type="button" class="bouton bouton--alerte" data-supprimer-evenement="' + esc(e.id) + '">' + esc(M("supprimerLEvenement")) + "</button>" +
      '<a class="lien-suite" href="' + hrefEvenement(e, "modifier") + '">' + esc(M("garderLEvenement")) + "</a>" +
      "</section>";
    return { titre: M("supprimerEvenementTitre"), onglet: "evenements", html: html };
  }

  // Après la suppression, rien n'est gardé des inscrits, sauf leurs jetons (voir js/evenements.js).
  function supprimerEvenement(bouton) {
    if (!estAsso()) { return; }
    var eid = bouton.getAttribute("data-supprimer-evenement");
    // Demande 018, essai 3 : refusé tant qu'un commentaire est en cours de frappe sur l'une de ses actions.
    if (gere() && refuserPourCommentaire(bouton.parentNode, function (a, e) { return e.id === eid; })) { return; }
    if (gere() && refuserPourRemarque(bouton.parentNode, eid)) { return; }
    var r = Ev.supprimerEvenement(G(), moi(), eid);
    if (!r.ok) { rendre({ focus: true }); return; }
    sauver();
    message = M("evenementSupprime", { nom: r.titre });
    aller("#evenements");
  }

  // Écran 11 : une seule chose à donner, la nouvelle date.
  function ecranRefaireEvenement(e) {
    var liste = listeDeComptes([["nActions", e.actions.length], ["nCreneaux", e.creneaux.length]]);
    var html = retour(hrefEvenement(e, "actions"), e.titre) + entete(G().nom, M("refaireCetEvenement")) +
      "<p>" + esc(liste ? M("refaireTexte", { liste: liste, nom: e.titre }) : M("refaireTexteVide", { nom: e.titre })) + "</p>" +
      '<form class="form-evenement" data-refaire="' + esc(e.id) + '" novalidate>' +
      champ("nouvelle-date", M("champNouvelleDate"), 'min="' + esc(Ev.ecrireDate(L.aujourdhui())) + '"', "", "date") +
      '<p class="erreur-generale" role="alert"></p>' +
      '<button type="submit" class="bouton bouton--principal">' + esc(M("creerLaCopie")) + "</button>" +
      "</form>";
    return { titre: M("refaireCetEvenement"), onglet: "evenements", html: html, champ: "nouvelle-date" };
  }

  function envoyerCopie(form) {
    var r = Ev.refaireEvenement(G(), moi(), form.getAttribute("data-refaire"), { date: form.elements["nouvelle-date"].value });
    if (montrerErreurs(form, ["nouvelle-date"], { "nouvelle-date": (r.erreurs || {}).date }, {
      "nouvelle-date:vide": M("erreurDateVide"), "nouvelle-date:passee": M("erreurDatePassee")
    })) { return; }
    if (!r.ok) { rendre({ focus: true }); return; }
    sauver();
    montrerMoisDe(r.evenement);
    message = M("evenementRefait", { nom: r.evenement.titre, date: dateEnPhrase(r.evenement) });
    // Demande 024b : les remarques de la dernière fois s'affichent juste après la copie, cette fois-là seulement.
    aller("#evenement/" + r.evenement.id + (Ev.remarques(G(), moi(), r.original).length ? "/retours" : "/actions"));
  }

  // ---------- Demande 024b : les retours d'un événement (#evenement/<id>/retours) ----------
  // Association seulement, bureau seul : ni lien, ni écran pour les autres ; chaque geste est contrôlé une seconde fois par les règles.

  function remarqueCommencee(id) { return !!remarquesCommencees[id] && !!remarquesCommencees[id].texte.trim(); }

  // Les remarques à lire dans « La dernière fois » : celles de l'événement dont celui-ci est la copie.
  function remarquesOrigine(e) { return Ev.remarques(G(), moi(), Ev.origine(G(), e)); }

  // Sous le titre de l'événement : dès son jour, ou avant s'il y a une remarque à lire ou une remarque commencée.
  function lienRetours(e) {
    if (!gere()) { return ""; }
    var aLire = Ev.remarques(G(), moi(), e).length + remarquesOrigine(e).length;
    if (!aLire && !remarqueCommencee(e.id) && L.joursJusqua(L.dateEvenement(e)) > 0) { return ""; }
    return '<p><a class="lien-suite" id="retours-evenement" href="' + hrefEvenement(e, "retours") + '">' + esc(M(aLire ? "lireLesRetours" : "noterLesRetours")) + "</a></p>";
  }

  function ligneRemarque(x, supprimable) {
    return '<li class="personne commentaire"><p class="commentaire-texte" id="remarque-' + esc(x.id) + '">' + esc(x.texte) + "</p>" +
      (supprimable ? '<button type="button" class="lien-bouton lien-bouton--ligne" data-supprimer-remarque="' + esc(x.id) + '" aria-describedby="remarque-' + esc(x.id) + '">' +
        esc(M("supprimerCetteRemarque")) + "</button>" : "") + "</li>";
  }
  function listeRemarques(e) { return Ev.remarques(G(), moi(), e).map(function (x) { return ligneRemarque(x, true); }).join(""); }

  // Événement à venir : « La dernière fois » d'abord, à lire sans défiler ; événement passé : « Cette fois » d'abord.
  function ecranRetours(e) {
    var origine = Ev.origine(G(), e), anciennes = remarquesOrigine(e), passe = L.estPasse(e), commencee = remarqueCommencee(e.id);
    var cetteFois = '<section class="section" id="retours-cette-fois"><h2 class="section-titre">' + esc(M("retoursCetteFois")) + "</h2>" +
      '<form class="form-remarque" data-evenement="' + esc(e.id) + '" novalidate>' +
      champ("remarque", M("champRemarque"), 'autocomplete="off" autocapitalize="sentences"', M("champRemarqueAide")) +
      '<button type="submit" class="bouton bouton--principal">' + esc(M("ajouterLaRemarque")) + "</button>" +
      '<p class="message-ok" id="statut-remarque" tabindex="-1" hidden></p></form>' +
      '<ul class="personnes" id="remarques">' + listeRemarques(e) + "</ul></section>";
    var derniereFois = !anciennes.length ? "" : '<section class="section" id="retours-derniere-fois"><h2 class="section-titre">' + esc(M("retoursDerniereFois")) + "</h2>" +
      '<p class="discret">' + esc(M("retoursOrigine", { nom: origine.titre, date: dateEnPhrase(origine) })) + "</p>" +
      '<ul class="personnes">' + anciennes.map(function (x) { return ligneRemarque(x); }).join("") + "</ul></section>";
    var html = retour("#evenement/" + esc(e.id), e.titre) + entete(G().nom, M("retoursTitre")) + bandeauMessage() +
      (passe ? cetteFois + derniereFois : derniereFois + cetteFois) +
      '<p><a class="lien-suite" href="#evenement/' + esc(e.id) + '">' + esc(M("revenirALEvenement")) + "</a></p>";
    return {
      titre: M("retoursTitre") + " — " + e.titre, onglet: "evenements", html: html, liste: { sorte: "evenements", ouvert: "#evenement/" + e.id },
      // Le curseur va dans le champ quand on vient noter, ou reprendre une remarque commencée ; pas quand on vient lire.
      champ: commencee || (!Ev.remarques(G(), moi(), e).length && (passe || !anciennes.length)) ? "remarque" : null,
      apres: function () {
        var c = document.getElementById("champ-remarque"), x = remarquesCommencees[e.id];
        if (!commencee) { return; }
        c.value = x.texte;
        c.setSelectionRange(x.debut, x.fin);
        amenerALEcran(c.form);
      }
    };
  }

  // Avant de dessiner un écran : la remarque commencée sur celui qu'on quitte est retenue, avec la place du curseur.
  function retenirRemarque() {
    var c = document.getElementById("champ-remarque");
    if (!c || adresseAffichee === null) { return; }
    remarquesCommencees[c.form.getAttribute("data-evenement")] = { texte: c.value, debut: c.selectionStart, fin: c.selectionEnd };
  }

  // « Ajoutez ou effacez d'abord votre remarque… » et le lien pour la reprendre. id : cet événement seulement (le supprimer) ; sans lui, tous
  // ceux du groupe (quitter soi-même le bureau ou l'association).
  function refuserPourRemarque(bloc, id) {
    var e = (G().evenements || []).filter(function (x) { return (!id || x.id === id) && remarqueCommencee(x.id); })[0];
    if (!e) { return false; }
    direRefus(bloc, M("remarqueDAbord", { nom: e.titre }), hrefEvenement(e, "retours"), M("reprendreLaRemarque"));
    return true;
  }

  // Après un ajout ou une suppression : la liste et la phrase changent, le champ et son curseur ne sont pas touchés.
  function majRemarques(e, phrase) {
    var statut = document.getElementById("statut-remarque");
    document.getElementById("remarques").innerHTML = listeRemarques(e);
    statut.textContent = phrase;
    statut.hidden = !phrase;
  }
  var remarqueAjouteeA = 0; // deux touchers de suite sur « Ajouter la remarque » : le second ne dit pas « Écrivez votre remarque. »
  function ajouterRemarque(form) {
    var c = form.elements.remarque;
    if (!c.value && Date.now() - remarqueAjouteeA < 600) { return; }
    var r = Ev.ajouterRemarque(G(), moi(), form.getAttribute("data-evenement"), c.value);
    if (r.raison === "saisie") {
      document.getElementById("statut-remarque").hidden = true;
      montrerErreurs(form, ["remarque"], { remarque: r.erreur }, { "remarque:vide": M("erreurRemarqueVide"), "remarque:long": M("erreurRemarqueLongue") });
      return;
    }
    // Événement supprimé entre-temps, ou droits perdus : l'écran se redessine et le dit.
    if (!r.ok) { rendre({ focus: true }); return; }
    sauver();
    remarqueAjouteeA = Date.now();
    c.value = "";
    c.focus({ preventScroll: true });
    majRemarques(r.evenement, M("remarqueAjoutee"));
    annoncer(M("remarqueAjoutee"));
    amenerALEcran(form);
  }
  function supprimerRemarque(bouton) {
    var form = document.querySelector("#vue .form-remarque"), id = bouton.getAttribute("data-supprimer-remarque");
    if (!form || !gere()) { return; }
    confirmer(M("confirmerSuppressionRemarque"), M("fenetreSupprimerRemarque"), function () {
      var r = Ev.supprimerRemarque(G(), moi(), form.getAttribute("data-evenement"), id), e = L.trouverEvenement(G(), form.getAttribute("data-evenement"));
      if (!e) { rendre({ focus: true }); return; }
      if (r.ok) { sauver(); }
      majRemarques(e, M("remarqueSupprimee"));
      // Le curseur reste dans le champ où l'on écrivait ; sinon, il va sur la phrase.
      if (champDeTexteActif()) { annoncer(M("remarqueSupprimee")); } else { document.getElementById("statut-remarque").focus({ preventScroll: true }); }
      amenerALEcran(form);
    });
  }

  // Écrans 4 et 5 : ajouter ou modifier une action.
  // Demande 018b : « Qui s'en occupe ? » accepte zéro, un ou plusieurs choix ; à la création, rien n'est coché. nom : ce que le résumé écrit.
  function sectionsReferent(a) {
    var p = moi();
    var possibles = Ev.referentsPossibles(G());
    var vous = M("referentVous", { prenom: p.prenom }), tous = M("referentToutLeMonde");
    var sections = [
      { options: [{ valeur: "p:" + p.id, titre: vous, nom: vous }, { valeur: "tous", titre: tous, nom: tous }] },
      { titre: M("equipes"), options: possibles.equipes.map(function (x) { return { valeur: "e:" + x.id, titre: nomEquipe(x), nom: nomEquipe(x) }; }) },
      { titre: M("personnes"), options: possibles.personnes.filter(function (x) { return x.id !== p.id; }).map(function (x) { return { valeur: "p:" + x.id, titre: Gr.nomComplet(x), nom: x.prenom }; }) }
    ].filter(function (s) { return s.options.length; });
    var coches = a && a.toutLeMonde ? ["tous"] : [];
    (a ? L.referentsDe(a) : []).forEach(function (r, i) {
      var valeur = r.equipeId ? "e:" + r.equipeId : "p:" + r.referentId;
      var propose = sections.some(function (s) { return s.options.some(function (o) { return o.valeur === valeur; }); });
      // La personne notée sur l'action n'est plus proposée (retirée du groupe, ou visiteur) : on peut la garder.
      if (!propose) { valeur = "garder:" + i; sections[0].options.push({ valeur: valeur, titre: nomReferent(r), nom: nomReferent(r) }); }
      coches.push(valeur);
    });
    return { sections: sections, coches: coches };
  }

  // Demande 018b : un choix replié à plusieurs cases. Il reste ouvert tant qu'on coche ; replié ou non, son titre nomme ce qui est coché.
  // plus : ce qui suit les cases, dans le repli (le champ « Quelqu'un d'extérieur »).
  function choixPlusieurs(nom, legende, aide, sections, coches, ouvert, plus) {
    var choisis = [];
    var corps = sections.map(function (s) {
      return (s.titre ? '<p class="surtitre">' + esc(s.titre) + "</p>" : "") + s.options.map(function (o) {
        var coche = coches.indexOf(o.valeur) >= 0;
        if (coche) { choisis.push(o); }
        return optionChoix(nom, "checkbox", o, coche);
      }).join("");
    }).join("");
    return '<fieldset class="choix choix--liste choix--replie choix--plusieurs" id="champ-' + nom + '" aria-describedby="' + (aide ? "aide-" + nom + " " : "") + "erreur-" + nom + '">' +
      "<legend>" + esc(legende) + "</legend>" + (aide ? '<p class="champ-aide" id="aide-' + nom + '">' + esc(aide) + "</p>" : "") +
      '<details class="repli"' + (ouvert ? " open" : "") + '><summary><span class="repli-titres"><span class="repli-titre">' + esc(resumeChoix(choisis, plus ? plus.texte : "")) + "</span></span></summary>" +
      '<div class="repli-corps">' + corps + (plus ? plus.html : "") + "</div></details>" +
      '<p class="champ-erreur" id="erreur-' + nom + '"></p></fieldset>';
  }
  // « Personne pour l'instant », « Vous (Sophie) », « Malik et Nadia », « Buvette et la mairie » : les personnes, les équipes, le nom libre.
  function resumeChoix(choisis, texte) {
    var equipe = function (o) { return o.valeur.indexOf("e:") === 0; };
    var noms = choisis.filter(function (o) { return !equipe(o); }).concat(choisis.filter(equipe)).map(function (o) { return o.nom; });
    texte = String(texte || "").replace(/\s+/g, " ").trim();
    return nomsEnPhrase(noms.concat(texte ? [texte] : [])) || M("referentAucun");
  }
  // « Tout le monde » reste seul : le cocher décoche les autres et retire le champ « Quelqu'un d'extérieur » de l'écran, avec son texte ; cocher
  // quelqu'un d'autre le décoche, et le champ revient tel qu'il était. coche : la case qui vient de changer, s'il y en a une.
  function suivreChoixPlusieurs(zone, coche) {
    var cases = Array.prototype.slice.call(zone.querySelectorAll('input[type="checkbox"]'));
    if (coche && coche.checked) { cases.forEach(function (c) { if (c !== coche && (c.value === "tous" || coche.value === "tous")) { c.checked = false; } }); }
    var tous = cases.some(function (c) { return c.value === "tous" && c.checked; });
    var champ = zone.querySelector("#zone-exterieur");
    if (champ) { champ.hidden = tous; }
    zone.querySelector(".repli-titre").textContent = resumeChoix(cases.filter(function (c) { return c.checked; }).map(function (c) {
      return { valeur: c.value, nom: c.getAttribute("data-nom") };
    }), champ && !tous ? champ.querySelector("input").value : "");
  }

  // « Réservée au bureau » : une case, avec l'aspect de « Sur deux jours ».
  function caseReservee(cochee) {
    return '<div class="choix champ-deux-jours" id="champ-reservee"><label class="choix-option">' +
      '<input type="checkbox" name="reservee"' + (cochee ? " checked" : "") + ' aria-describedby="erreur-reservee">' +
      '<span class="choix-texte"><span class="choix-titre">' + reserveeEcrite() + '</span><span class="choix-detail">' + esc(M("champReserveeBureauAide")) + "</span></span></label>" +
      '<p class="champ-erreur" id="erreur-reservee"></p></div>';
  }

  // a : l'action à modifier ; sans elle, une nouvelle action. Demande 018 : le retour d'une action à modifier mène à sa fiche.
  function ecranAction(e, a) {
    var nouvelle = !a;
    var sorte = a ? Ev.sorteEcheance(a) : "veille";
    var ref = sectionsReferent(a);
    var titre = M(nouvelle ? "ajouterUneAction" : "modifierLAction");
    var html = (nouvelle ? retour(hrefEvenement(e, "actions"), e.titre) : retour(hrefAction(a, e), a.libelle)) + entete(G().nom, titre) + (nouvelle ? bandeauMessage() : "") +
      '<form class="form-action" data-evenement="' + esc(e.id) + '" data-action="' + (a ? esc(a.id) : "") + '" novalidate>' +
      champ("libelle-action", M("champLibelleAction"), 'autocomplete="off" autocapitalize="sentences" maxlength="80"' + (a ? ' value="' + esc(a.libelle) + '"' : ""), M("champLibelleActionAide")) +
      choixPlusieurs("referent", M("champReferent"), M("champReferentAide"), ref.sections, ref.coches, false, {
        texte: a ? a.exterieur : "",
        html: '<div class="zone-exterieur" id="zone-exterieur"' + (a && a.toutLeMonde ? " hidden" : "") + ">" + champ("referent-exterieur", M("champReferentExterieur"),
          'autocomplete="off" autocapitalize="none" maxlength="' + Ev.LIMITE_EXTERIEUR + '"' + (a && a.exterieur ? ' value="' + esc(a.exterieur) + '"' : ""), M("champReferentExterieurAide")) + "</div>"
      }) +
      choix("echeance", M("champEcheance"), [
        { valeur: "jour-j", titre: M("echeanceJourJ") }, { valeur: "veille", titre: M("echeanceVeille") },
        { valeur: "jours", titre: M("echeancePlusieursJours") }, { valeur: "date", titre: M("echeanceDatePrecise") },
        { valeur: "sans", titre: M("echeanceSansDate") }
      ], [sorte]) +
      '<div id="zone-jours"' + (sorte === "jours" ? "" : " hidden") + ">" +
      champ("jours-avant", M("champJoursAvant"), 'inputmode="numeric" autocomplete="off" maxlength="3" class="champ-court"' + (a && sorte === "jours" ? ' value="' + esc(a.joursAvant) + '"' : ""), "") + "</div>" +
      '<div id="zone-date"' + (sorte === "date" ? "" : " hidden") + ">" +
      champ("date-echeance", M("champDateEcheance"), 'max="' + esc(Ev.ecrireDate(L.dateEvenement(e))) + '"' + (a && sorte === "date" ? ' value="' + esc(Ev.ecrireDate(L.dateLimite(a, e))) + '"' : ""), "", "date") + "</div>" +
      caseReservee(!!a && a.reservee === true) +
      '<p class="erreur-generale" role="alert"></p>' +
      '<button type="submit" class="bouton bouton--principal">' + esc(M(nouvelle ? "ajouterLAction" : "enregistrerLAction")) + "</button>" +
      (nouvelle
        ? '<a class="lien-suite" href="' + hrefEvenement(e, "actions") + '">' + esc(M("revenirALEvenement")) + "</a>"
        : '<button type="button" class="lien-bouton lien-bouton--alerte" data-supprimer-action="' + esc(a.id) + '">' + esc(M("supprimerCetteAction")) + "</button>") +
      "</form>";
    // Demande 016, à l'ordinateur : les actions de l'événement restent à gauche, l'action ouverte est à droite.
    return { titre: titre, onglet: "evenements", html: html, champ: nouvelle ? "libelle-action" : null,
      liste: { sorte: "actions", evenement: e.id, ouvert: nouvelle ? "" : hrefAction(a, e) } };
  }

  // ---------- Demande 018 : la fiche d'une action, pour le bureau et ses référents ----------

  function sousTitreFiche(a, e) {
    var quand = quandAction(a, e, true);
    return '<p class="sous-titre' + (L.estEnRetard(a, e) && litRetard(a) ? " action--retard" : "") + '"' + (quand ? "" : " hidden") + ">" + quandEcrit(quand) + "</p>";
  }

  // Demande 018b : « Qui s'en occupe ? » nomme tous les référents. « À prendre », et « Je m'en occupe » ; pour qui est référent à son nom, tant que
  // l'action est à faire, « Je ne peux plus m'en occuper ». Une action faite sans référent n'a pas cette ligne.
  function ligneReferentsFiche(a, e) {
    var aPrendre = a.statut !== "fait" && L.estAPrendre(a), noms = nomsEcrits(a, 0);
    var geste = gestePrendre(a, e) + (Ev.peutSeDesister(G(), moi(), a)
      ? '<button type="button" class="lien-bouton lien-bouton--ligne" data-desister="' + esc(a.id) + '">' + esc(M("jeNePeuxPlus")) + "</button>" : "");
    return '<li id="fiche-referents"' + (noms || aPrendre ? "" : " hidden") + '><span class="fiche-cle">' + esc(M("champReferent")) + "</span><span>" + (aPrendre ? aPrendreEcrit() : noms) + "</span>" +
      (geste ? '<div class="fiche-geste">' + geste + "</div>" : "") + "</li>";
  }

  // Demande 025 : pour le bureau seul, la réunion où l'action a été décidée.
  function lienReunion(a) {
    var r = Re.reunionDeLAction(G(), moi(), a.id);
    return r ? '<p><a class="lien-suite" id="voir-reunion" href="' + hrefReunion(r) + '">' + esc(M("voirLaReunion", { date: jourEcrit(r.date, fmtJourMoisLong) })) + "</a></p>" : "";
  }

  function ecranFicheAction(e, a) {
    var limite = L.dateLimite(a, e);
    // Une échéance à date précise a la date pour nom : elle ne s'écrit qu'une fois.
    var pourQuand = a.sansDate ? M("echeanceSansDate") : a.dateLimite ? dateLongue(limite) : titreEcheance(a, e) + " · " + fmtLong.format(limite);
    var ligne = function (cle, valeur) { return valeur ? '<li><span class="fiche-cle">' + esc(M(cle)) + "</span><span>" + esc(valeur) + "</span></li>" : ""; };
    var champ = !a.commentaire || aUnEcrit(a);
    var note = Ev.noteDerniereFois(G(), moi(), e, a); // demande 024b
    var html = retour(hrefEvenement(e, "actions"), e.titre) +
      '<header class="entete" id="fiche-action" data-action="' + esc(a.id) + '"><div class="titre-action"><h1 tabindex="-1">' + esc(a.libelle) + "</h1>" + caseAction(a, e) + "</div>" +
      sousTitreFiche(a, e) + (a.reservee ? '<p class="sous-titre">' + reserveeEcrite() + "</p>" : "") + "</header>" +
      '<ul class="fiche">' + ligne("actionFicheEvenement", e.titre) + ligneReferentsFiche(a, e) + ligne("champEcheance", pourQuand) + "</ul>" +
      (note ? '<section class="section" id="note-derniere-fois"><h2 class="section-titre">' + esc(M("noteDerniereFois")) + '</h2><p class="message-texte">' + esc(note) + "</p></section>" : "") +
      '<section class="section" id="commentaire-action"><h2 class="section-titre" id="titre-commentaire-action">' + esc(M("actionCommentaire")) + "</h2>" + phraseAction(a, "note-fiche") +
      (champ
        ? '<form class="form-commentaire-action" data-evenement="' + esc(e.id) + '" data-action="' + esc(a.id) + '" novalidate>' +
          champCommentaireAction(a.id, aUnEcrit(a) ? ecrits[a.id] : "", "titre-commentaire-action") +
          '<button type="submit" class="bouton bouton--principal">' + esc(M("enregistrerLeCommentaire")) + "</button></form>"
        : '<p class="message-texte">' + esc(a.commentaire) + "</p>" +
          (Ev.lireDate(a.commentaireLe) ? '<p class="discret">' + esc(M("actionCommentaireJour", { jour: jourEcrit(a.commentaireLe, fmtJourMoisCourt) })) + "</p>" : "") +
          '<button type="button" class="lien-bouton lien-bouton--ligne" data-evenement="' + esc(e.id) + '" data-modifier-commentaire="' + esc(a.id) + '">' + esc(M("modifierLeCommentaire")) + "</button>") +
      "</section>" +
      (Ev.lireDate(a.creeeLe) ? '<p class="discret creee-le">' + esc(M("actionCreeeLe", { jour: jourEcrit(a.creeeLe, fmtJourMoisAnnee) })) + "</p>" : "") +
      lienReunion(a) +
      (peutModifier(e) ? '<p><a class="lien-suite" id="modifier-action" href="' + hrefAction(a, e) + '/modifier">' + esc(M("modifierLAction")) + "</a></p>" : "");
    return { titre: a.libelle, onglet: "evenements", html: html, liste: { sorte: "actions", evenement: e.id, ouvert: hrefAction(a, e) } };
  }

  // « Plusieurs jours avant » montre le nombre de jours ; « À une date précise » montre la date limite.
  function montrerChampsEcheance(form) {
    var sorte = valeurRadio(form, "echeance");
    form.querySelector("#zone-jours").hidden = sorte !== "jours";
    form.querySelector("#zone-date").hidden = sorte !== "date";
  }

  function envoyerAction(form) {
    if (!estAsso()) { return; }
    var g = G(), el = form.elements;
    var eid = form.getAttribute("data-evenement"), aid = form.getAttribute("data-action");
    var referents = Array.prototype.map.call(form.querySelectorAll('input[name="referent"]:checked'), function (c) { return c.value; });
    // Un formulaire sans l'un des deux champs de la 018b ne change pas ce qu'il dirait (la règle garde la valeur de l'action).
    var exterieur = el["referent-exterieur"], reservee = el.reservee;
    var saisie = {
      libelle: el["libelle-action"].value, referents: referents, exterieur: referents.indexOf("tous") >= 0 ? "" : exterieur ? exterieur.value : undefined,
      reservee: reservee ? reservee.checked : undefined, echeance: valeurRadio(form, "echeance"),
      jours: el["jours-avant"].value, date: el["date-echeance"].value
    };
    var r = aid ? Ev.modifierAction(g, moi(), eid, aid, saisie) : Ev.ajouterAction(g, moi(), eid, saisie);
    var e = r.erreurs || {};
    // Une phrase sous un champ rangé dans le repli se lit : le repli s'ouvre.
    if (e.exterieur) { form.querySelector("#champ-referent details").open = true; }
    if (montrerErreurs(form, ["libelle-action", "referent-exterieur", "referent", "echeance", "jours-avant", "date-echeance", "reservee"],
      { "libelle-action": e.libelle, "referent-exterieur": e.exterieur, referent: e.referent, echeance: e.echeance, "jours-avant": e.jours, "date-echeance": e.date, reservee: e.reservee }, {
        "referent-exterieur": M("erreurTropLong"), reservee: M("erreurReserveeHorsBureau"),
        "libelle-action:vide": M("erreurLibelleVide"), "libelle-action:long": M("erreurLibelleLong"),
        referent: M("champReferent"), echeance: M("champEcheance"), "jours-avant": M("erreurJoursAvant"),
        "date-echeance:vide": M("erreurDateEcheanceVide"), "date-echeance:apres": M("erreurDateEcheanceApres")
      })) { return; }
    // Action ou événement disparu entre-temps, ou droits perdus : l'écran se redessine et le dit.
    if (!r.ok) { rendre({ focus: true }); return; }
    sauver();
    if (aid) {
      message = M("actionModifiee", { libelle: r.action.libelle });
      aller("#evenement/" + eid + "/actions");
    } else {
      // On reste sur le formulaire, vidé, pour enchaîner l'action suivante.
      message = M("actionAjoutee", { libelle: r.action.libelle });
      aller("#evenement/" + eid + "/action/nouvelle");
    }
  }

  function supprimerAction(bouton) {
    var form = bouton.closest("form");
    if (!form || !estAsso()) { return; }
    var eid = form.getAttribute("data-evenement");
    var e = L.trouverEvenement(G(), eid);
    var a = e && Ev.trouverAction(e, bouton.getAttribute("data-supprimer-action"));
    if (!a || !peutModifier(e)) { rendre({ focus: true }); return; }
    if (commentaireActionEnCours(a, form)) { return; }
    confirmer(M("confirmerSuppressionAction", { libelle: a.libelle }), M("fenetreSupprimerAction"), function () {
      if (!Ev.supprimerAction(G(), moi(), eid, a.id).ok) { rendre({ focus: true }); return; }
      sauver();
      message = M("actionSupprimee", { libelle: a.libelle });
      aller("#evenement/" + eid + "/actions");
    });
  }

  // Écrans 7 et 8 : ajouter ou modifier un créneau. Il a lieu le jour de l'événement.


  // ---------- Demande 007 : demander qui est partant ----------
  // La question « Qui est partant ? » seulement. Chaque geste est contrôlé une seconde fois par les règles
  // (js/messages.js) : qui écrit à qui, qui voit quoi, qui répond, qui relance et qui clôt.
  // La question est le seul texte libre : elle passe partout par esc(), jamais écrite comme du HTML.

  var fmtJourMois = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long" });
  var fmtJourNomme = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric" });

  // « jeudi 26 » (demande 007b) : le nom du jour en toutes lettres et son numéro, tels que le téléphone les écrit.
  function jourNomme(d) {
    var morceaux = {};
    fmtJourNomme.formatToParts(d).forEach(function (m) { morceaux[m.type] = m.value; });
    return M("msgJourNomme", { jour: morceaux.weekday, numero: morceaux.day });
  }
  // Demande 007d : sept jours en tout, d'aujourd'hui au sixième jour après aujourd'hui. Le même jour de la semaine
  // suivante n'en fait plus partie : il passe par « Autre date ».
  function joursProposes(aujourdhui) {
    var jours = [];
    for (var i = 0; i < 7; i++) { jours.push(L.ajouterJours(aujourdhui, i)); }
    return jours;
  }
  // « Aujourd'hui », « Demain », puis le jour nommé (« jeudi 19 »).
  function titreJour(d, rang) { return rang === 0 ? M("msgJourAujourdhui") : rang === 1 ? M("msgJourDemain") : jourNomme(d); }

  // N13 (demande 007d) : des cases à toucher sans rond, un seul choix possible. Le bouton radio reste dans la page pour le
  // clavier et les lecteurs d'écran, caché ; la case entière est son étiquette. La légende nomme le groupe sans être affichée.
  // inerte : exemple de la page Charte (rien ne se touche, aucun nom de champ).
  function choixCases(nom, legende, options, choisi, classe, inerte) {
    return '<fieldset class="choix ' + classe + '"' + (inerte ? "" : ' id="champ-' + nom + '" aria-describedby="erreur-' + nom + '"') + ">" +
      '<legend class="visuellement-cache">' + esc(legende) + "</legend>" +
      options.map(function (o) {
        return '<label class="choix-option"><input class="visuellement-cache" type="radio" name="' + nom + '" value="' + esc(o.valeur) + '"' +
          (o.valeur === choisi ? " checked" : "") + (inerte ? " disabled" : "") + '><span class="choix-titre">' + esc(o.titre) + "</span></label>";
      }).join("") +
      (inerte ? "" : '<p class="champ-erreur" id="erreur-' + nom + '"></p>') + "</fieldset>";
  }
  // Les quatre heures courantes puis « Autre heure ».
  function heuresProposees() {
    var heures = M("msgHeuresCourantes").map(function (h) { return { valeur: h, titre: heureLisible(h) }; });
    heures.push({ valeur: "autre", titre: M("msgHeureAutre") });
    return heures;
  }
  // N14 (demande 007d) : la bande fixe au-dessus du menu, qui ne porte qu'un bouton.
  function bandeAction(bouton) { return '<div class="bande-action" id="bande-action">' + bouton + "</div>"; }

  function motReponse(r) { return M(r === "oui" ? "msgOui" : "msgNon"); }

  // « jeudi 19 novembre à 20 h », « jeudi 19 novembre » sans heure, rien sans jour.
  // Grand vert, 2ᵉ passe (retouche 2) : à l'accueil, la date du rendez-vous en abrégé (« mer. 25 nov. »), l'heure gardée.
  function quandRendezVousCourt(m) {
    var d = Msg.dateRendezVous(m);
    if (!d) { return ""; }
    return m.heure ? M("msgDateHeure", { date: fmtCourt.format(d), heure: heureLisible(m.heure) }) : fmtCourt.format(d);
  }
  function quandRendezVous(m) {
    var d = Msg.dateRendezVous(m);
    if (!d) { return ""; }
    return m.heure ? M("msgDateHeure", { date: fmtLong.format(d), heure: heureLisible(m.heure) }) : fmtLong.format(d);
  }

  // L'auteur tel qu'il s'appelle aujourd'hui ; s'il n'est plus dans le groupe, le nom noté sur la question.
  function prenomAuteur(m) { var p = Msg.auteur(G(), m); return p ? p.prenom : (m.auteur || ""); }
  function nomAuteur(m) { var p = Msg.auteur(G(), m); return p ? Gr.nomComplet(p) : (m.auteur || ""); }
  function deQui(m) { return Msg.estAuteur(G(), moi(), m) ? M("msgDeVous") : M("msgDe", { prenom: prenomAuteur(m) }); }

  // « Tout le groupe · 30 personnes »
  function aQui(m) {
    var a = m.a || {};
    var equipe = a.sorte === "equipe" ? Gr.trouverEquipe(G(), a.equipeId) : null;
    var nom = a.sorte === "tous" ? M("msgAToutLeGroupe") : a.sorte === "gestion" ? M("msgAGestion") :
      a.sorte === "equipe" && (equipe || a.nom) ? (equipe ? nomEquipe(equipe) : a.nom) : M("msgAPersonnes");
    // Demande 009 : une idée est toujours adressée aussi au bureau (ou aux organisateurs) ; le choix fait le dit, sauf s'il les nomme déjà.
    if (Msg.gestionAjoutee(m)) { nom = M("msgAEtGestion", { destinataires: nom }); }
    return M("msgAvecCompte", { nom: nom, compte: Mn("nPersonnes", Msg.destinataires(G(), m).length) });
  }

  // ----- Demande 009 : ce que les trois sortes de messages ont en commun à l'écran -----
  // Le titre de l'idée, son explication et le texte de l'info sont des textes libres : ils passent partout par esc().

  // Le mot de sorte : « Question », « Idée » ou « Info ». Toujours écrit, jamais une couleur seule.
  function motSorte(m) { var s = Msg.sorte(m); return M(s === "idee" ? "msgSorteIdee" : s === "info" ? "msgSorteInfo" : "msgSorteQuestion"); }

  // Le début d'un texte sur une seule ligne : 80 caractères au plus, puis « … » (ligne de liste, accueil, titre de l'onglet).
  function debutTexte(t) {
    var s = String(t || "").replace(/\s+/g, " ").trim();
    return s.length > 80 ? s.slice(0, 80) + "…" : s;
  }
  // Ce qui nomme le message sur une ligne : la question, le titre de l'idée, le début de l'info.
  function titreMessage(m) { return Msg.sorte(m) === "info" ? debutTexte(m.texte) : m.texte; }

  // « 12 sur 30 ont vu », « Personne n'a encore vu, sur 30. », « Tout le monde a vu. »
  function texteCompteurInfo(d) {
    var total = d.destinataires.length, n = d.vu.length;
    return !d.pasVu.length ? M("msgInfoToutVu") : !n ? M("msgInfoCompteurZero", { total: total }) : Mn("msgInfoCompteur", n, { total: total });
  }

  // N1, le bouton de réponse seul : « Bonne idée » ou « Vu ». Il est l'unique bouton principal de son écran.
  // choisi : vrai ou faux pour « Bonne idée » (le bouton reste, plein et coché) ; null pour « Vu », qui ne se retire pas.
  // exemple : bouton inerte de la page Charte.
  function boutonReponse(cle, attribut, id, choisi, exemple) {
    return '<button type="button" class="bouton bouton--principal reponse-seule' + (choisi ? " bouton--choisi" : "") + '"' +
      (exemple ? " data-exemple" : " " + attribut + '="' + esc(id) + '"') +
      (choisi === null ? "" : ' aria-pressed="' + !!choisi + '"') + ">" + esc(M(cle)) + "</button>";
  }

  // Le haut de l'écran d'un message : le mot de sorte et son état, le titre, « De… » et « À :… ».
  // etat : la pastille d'état, déjà écrite ; classeTitre : pour l'info, dont le texte est le titre ; sousTitre : l'explication d'une idée.
  function enteteMessage(m, etat, classeTitre, sousTitre) {
    var creation = Msg.dateCreation(m);
    return '<header class="entete entete--message">' +
      '<p class="surtitre"><span class="sorte-message">' + esc(motSorte(m)) + "</span>" + (etat || "") + "</p>" +
      '<h1 tabindex="-1"' + (classeTitre ? ' class="' + classeTitre + '"' : "") + ">" + esc(m.texte) + "</h1>" + (sousTitre || "") +
      '<p class="sous-titre">' + esc(M("msgDeLe", { nom: nomAuteur(m), date: creation ? fmtJourMois.format(creation) : "" })) + "</p>" +
      '<p class="sous-titre">' + esc(M("msgA", { destinataires: aQui(m) })) + "</p>";
  }

  // « 8 Oui sur 10 attendus », ou « 8 Oui » sans nombre attendu.
  function texteCompteur(c) {
    return c.attendus ? Mn("msgCompteurAttendus", c.attendus, { oui: c.nbOui }) : M("msgCompteur", { oui: c.nbOui });
  }
  // La barre n'est qu'un complément du compteur écrit ; elle n'existe que si un nombre de Oui est attendu.
  function barreCompteur(c) {
    return c.attendus ? '<div class="barre" aria-hidden="true"><span style="width:' + Math.min(100, Math.round(100 * c.nbOui / c.attendus)) + '%"></span></div>' : "";
  }

  function etiquetteComplet() { return '<span class="etiquette etiquette--ok">' + esc(M("msgComplet")) + "</span>"; }

  // La paire « Oui » / « Non » : seule exception à « un seul bouton principal par écran ».
  // Avant la réponse, deux boutons pleins de même taille ; après, le bouton choisi reste plein, avec une coche,
  // et l'autre passe en contour. exemple : boutons inertes de la page Charte.
  // attributs (demande 010) : sur la page du lien personnel, ce que porte chaque bouton à la place de l'identifiant du message.
  // Grand vert, 2ᵉ passe (décision 3) : ChoixOuiNon, à l'accueil seulement. « Oui » et « Non » (ou « Vu ») deviennent deux choix compacts
  // de 44 px, côte à côte, à la forme d'un choix de formulaire : ce ne sont plus des boutons pleins, et « Je m'inscris » reste le seul
  // bouton plein de l'écran. Mêmes attributs, même geste ; l'écran du message garde la paire pleine.
  function choixCompact(html) {
    return html.replace(/ bouton--principal| bouton--secondaire/g, "").replace(/class="(boutons-ligne paire-reponse|bouton)/, function (x, c) { return 'class="' + c + " choix-oui-non"; });
  }

  function paireReponse(id, choisie, exemple, attributs) {
    function bouton(valeur) {
      var choisi = choisie === valeur;
      return '<button type="button" class="bouton ' + (!choisie || choisi ? "bouton--principal" : "bouton--secondaire") + (choisi ? " bouton--choisi" : "") + '"' +
        (exemple ? " data-exemple" : attributs ? attributs(valeur) : ' data-reponse="' + valeur + '" data-message="' + esc(id) + '"') +
        ' aria-pressed="' + choisi + '">' + esc(motReponse(valeur)) + "</button>";
    }
    return '<div class="boutons-ligne paire-reponse">' + bouton("oui") + bouton("non") + "</div>";
  }

  // ----- Écran 1 : Messages, en trois listes -----

  // Demande 009 : chaque ligne porte son mot de sorte, en tête. passee : la ligne est dans « Terminés ».
  function carteMessage(m, passee) {
    var g = G(), p = moi(), sorte = Msg.sorte(m);
    var close = Msg.estClose(m), nouveaux = Msg.nouveauxCommentaires(g, p, m);
    var etiquette = function (cle, ok) { return ' <span class="etiquette' + (ok ? " etiquette--ok" : "") + '">' + esc(M(cle)) + "</span>"; };
    var infos;
    if (sorte === "idee") {
      // « 3 Bonne idée » (rien à zéro), puis « Retenue » ou « Classée ».
      var n = Msg.decompteIdee(g, m).bonneIdee.length;
      infos = (n ? esc(M("msgIdeeCompteur", { n: n })) : "") + (m.etat === "retenue" ? etiquette("msgIdeeRetenue", true) : m.etat === "classee" ? etiquette("msgIdeeClassee") : "");
    } else if (sorte === "info") {
      // « 12 sur 30 ont vu » pour l'auteur seulement ; dans « Terminés », « Close » ou « Vu ».
      infos = (Msg.peutLireQuiAVu(g, p, m) ? esc(texteCompteurInfo(Msg.decompteInfo(g, m))) : "") +
        (close ? etiquette("msgClose") : Msg.aVu(m, p) ? etiquette("msgVu") : "");
    } else {
      var c = Msg.decompte(g, m);
      infos = esc(texteCompteur(c)) + (c.complet ? " " + etiquetteComplet() : "") + (close ? etiquette("msgClose") : "");
    }
    // Demande 017 (ergonomie, « Carte d'un message ») : la sorte et l'auteur sur la première ligne (« Question · De Thomas »), puis le titre,
    // puis la date du rendez-vous seule (pas de ligne sans rendez-vous), puis le compteur. Aucun mot ne change.
    var quand = quandRendezVous(m);
    return '<a class="carte carte--message' + (passee ? " carte--passee" : "") + '" id="message-' + esc(m.id) + '" data-sorte="' + esc(sorte) + '" href="#message/' + esc(m.id) + '">' +
      ligneSorteAuteur(motSorte(m), deQui(m)) +
      '<span class="carte-titre">' + esc(titreMessage(m)) + "</span>" +
      (quand ? '<span class="carte-quand">' + esc(quand) + "</span>" : "") +
      (infos ? '<span class="carte-infos">' + infos + "</span>" : "") +
      // Demande 008 : les commentaires des autres publiés depuis ma dernière ouverture du message, en toutes lettres.
      (nouveaux ? '<span class="carte-statut nouveaux-commentaires"><span class="etiquette etiquette--ok">' + esc(Mn("msgComNouveaux", nouveaux)) + "</span></span>" : "") +
      "</a>";
  }

  // La première ligne d'une carte de message : le mot de sorte (couleur du groupe, demi-gras), puis l'auteur (gris, normal),
  // séparés par le point médian. Aussi pour les exemples de la page Charte.
  function ligneSorteAuteur(sorte, auteur) {
    return '<span class="carte-etiquette"><span class="sorte-message">' + esc(sorte) + '</span><span class="carte-auteur"> · ' + esc(auteur) + "</span></span>";
  }

  // Trois messages au plus, puis « Voir les N autres messages » qui déplie le reste sur place.
  function sectionMessages(id, titre, liste, vide) {
    var html = '<section class="section section--messages" id="liste-' + id + '"><h2 class="section-titre"><span>' + esc(titre) +
      '</span><span class="compte">' + liste.length + "</span></h2>";
    if (!liste.length) { return html + '<p class="calme">' + esc(vide) + "</p></section>"; }
    var carte = function (m) { return carteMessage(m, id === "termines"); };
    html += liste.slice(0, 3).map(carte).join("");
    if (liste.length > 3) {
      html += '<div class="suite-liste" hidden>' + liste.slice(3).map(carte).join("") + "</div>" +
        '<button type="button" class="lien-bouton" data-voir-suite>' + esc(Mn("msgVoirAutres", liste.length - 3)) + "</button>";
    }
    return html + "</section>";
  }

  function deplierSuite(bouton) {
    var suite = bouton.previousElementSibling;
    suite.hidden = false;
    bouton.remove();
    return suite;
  }

  function voirSuite(bouton) {
    var suite = deplierSuite(bouton);
    suite.classList.add("anime"); // demande 017 : un mouvement court, seulement quand la personne déplie
    var premier = champDeTexteActif() ? null : suite.querySelector("a");
    if (premier) { premier.focus({ preventScroll: true }); }
  }

  function ecranMessages() {
    var g = G(), p = moi();
    var l = Msg.listes(g, p);
    var lance = Msg.peutLancer(g, p); // un visiteur répond, il ne lance rien : pas de bouton
    var html = entete(g.nom, M("msgTitre")) + bandeauMessage() +
      // Demande 009 : le bouton principal ouvre le choix entre les trois sortes de messages.
      (lance ? '<a class="bouton bouton--principal" id="ecrire" href="#messages/nouveau">' + esc(M("msgEcrire")) + "</a>" : "");
    if (!(l.aRepondre.length + l.enCours.length + l.termines.length)) {
      html += '<div class="section">' + etatVide("panneau", M("msgVide"), esc(M(lance ? "msgVideAide" : "msgVideAideVisiteur"))) + "</div>";
    } else {
      html += sectionMessages("a-repondre", M("msgListeARepondre"), l.aRepondre, M("msgRienARepondre")) +
        sectionMessages("en-cours", M("msgListeEnCours"), l.enCours, M("msgRienEnCours")) +
        sectionMessages("termines", M("msgListeTermines"), l.termines, M("msgRienTermine"));
    }
    return { titre: M("msgTitre"), onglet: "messages", html: html, liste: { sorte: "messages", ici: true } };
  }

  // Message inexistant, ou personne ni auteur ni destinataire : la même phrase, pour ne rien laisser deviner.
  function messageIntrouvable() {
    return {
      titre: M("msgTitre"), onglet: "messages",
      html: retour("#messages", M("msgRetourMessages")) + entete(G().nom, M("msgTitre")) +
        '<p class="calme" id="message-introuvable">' + esc(M("msgIntrouvable")) + "</p>" +
        '<a class="lien-suite" href="#accueil">' + esc(M("revenirAccueil")) + "</a>"
    };
  }

  // ----- Écrans 2 et 6 : nouvelle question, refaire -----

  function comptePersonnes(n, sansLimite) { return sansLimite ? Mn("nPersonnes", n) : M("msgPersonnesCompte", { n: n }); }

  // Les lignes de « À qui ? » pour cette personne, chacune avec son nombre de personnes : les mêmes pour les trois sortes de messages.
  function optionsAQui(g, p) {
    return Msg.destinatairesPossibles(g, p).map(function (l) {
      var nom = l.sorte === "tous" ? M("msgAToutLeGroupe") : l.sorte === "gestion" ? M("msgAGestion") : l.sorte === "equipe" ? nomEquipe(l.equipe) : M("msgAPersonnes");
      return { valeur: l.valeur, titre: l.sorte === "personnes" ? nom : M("msgAvecCompte", { nom: nom, compte: Mn("nPersonnes", l.personnes.length) }) };
    });
  }
  // La liste des personnes à cocher, cachée tant que « Des personnes choisies » n'est pas choisi.
  function zonePersonnes(g, p, sansLimite) {
    return '<div id="zone-personnes" hidden><fieldset class="choix choix--liste" id="champ-personnes" aria-describedby="erreur-personnes"' +
      ' data-limite="' + (sansLimite ? "" : Msg.LIMITES.personnesMembre) + '">' +
      "<legend>" + esc(M("msgAPersonnes")) + ' <span class="compte" id="compte-personnes">' + esc(comptePersonnes(0, sansLimite)) + "</span></legend>" +
      '<p class="champ-erreur limite-personnes" id="erreur-personnes" role="status"></p>' +
      Msg.personnesProposees(g, p).map(function (x) { return optionChoix("personnes", "checkbox", { valeur: x.id, titre: Gr.nomComplet(x) }, false); }).join("") +
      "</fieldset></div>";
  }

  function ecranNouvelleQuestion(refaireId) {
    var g = G(), p = moi();
    if (!Msg.peutLancer(g, p)) {
      return {
        titre: M("msgDemander"), onglet: "messages",
        html: retour("#messages", M("msgRetourMessages")) + entete(g.nom, M("msgDemander")) +
          '<p class="calme" id="question-refusee">' + esc(M("msgErreurVisiteur")) + "</p>" +
          '<a class="lien-suite" href="#accueil">' + esc(M("revenirAccueil")) + "</a>"
      };
    }
    var origine = null;
    if (refaireId) {
      origine = Msg.trouverVisible(g, p, refaireId);
      if (!origine) { return messageIntrouvable(); }
      // Refaire : l'auteur, plus le bureau ou les organisateurs destinataires ; les autres retrouvent le message.
      // Seule une question se refait (demande 009) : une idée ou une info s'affiche telle quelle.
      if (Msg.sorte(origine) !== "question" || !Msg.peutGerer(g, p, origine)) { return ecranMessage(refaireId); }
    }
    var sansLimite = Gr.peutGerer(g, p); // dix personnes au plus pour un membre seulement
    var o = origine || {};
    var valeur = function (v) { return v || v === 0 ? ' value="' + esc(v) + '"' : ""; };
    var aujourdhui = L.aujourdhui();
    var min = 'min="' + esc(Ev.ecrireDate(aujourdhui)) + '"';

    // À qui ? Un seul choix, chacun avec son nombre de personnes. Rien n'est coché d'avance (sauf « Les mêmes personnes »).
    var options = optionsAQui(g, p);
    if (origine) {
      options.unshift({ valeur: "memes", titre: M("msgAvecCompte", { nom: M("msgAMemesPersonnes"), compte: Mn("nPersonnes", Msg.destinataires(g, origine).length) }) });
    }

    // Demande 007d : « Aujourd'hui », « Demain », cinq jours nommés (« jeudi 19 »), puis « Autre date » ; un toucher chacun.
    var jours = joursProposes(aujourdhui).map(function (d, i) { return { valeur: Ev.ecrireDate(d), titre: titreJour(d, i) }; });
    jours.push({ valeur: "autre", titre: M("msgJourAutre") });
    // Les heures courantes en un toucher, puis « Autre heure ».
    var courantes = M("msgHeuresCourantes");
    var heures = heuresProposees();

    // Refaire : le même jour la semaine suivante, déjà choisi ; s'il est déjà passé (question ancienne), le prochain même jour
    // de la semaine, à partir de demain. Hors de la grille : « Autre date », avec la date dans le champ. Question sans date :
    // aucun jour choisi.
    var jourChoisi = "", autreDate = "";
    var rdvOrigine = origine ? Msg.dateRendezVous(origine) : null;
    if (rdvOrigine) {
      var suivant = L.ajouterJours(rdvOrigine, 7);
      if (L.joursJusqua(suivant) < 0) {
        for (var i = 1; i <= 7; i++) {
          suivant = L.ajouterJours(aujourdhui, i);
          if (suivant.getDay() === rdvOrigine.getDay()) { break; }
        }
      }
      var ecrit = Ev.ecrireDate(suivant);
      if (jours.some(function (j) { return j.valeur === ecrit; })) { jourChoisi = ecrit; } else { jourChoisi = "autre"; autreDate = ecrit; }
    }
    // L'heure d'origine est gardée : l'une des quatre, ou telle quelle dans « Autre heure ».
    var heureChoisie = !o.heure ? "" : courantes.indexOf(o.heure) >= 0 ? o.heure : "autre";
    var autreHeure = heureChoisie === "autre" ? o.heure : "";

    var evenements = estAsso() ? L.evenementsAVenir(g) : [];
    var evenementChoisi = evenements.some(function (e) { return e.id === o.evenementId; }) ? o.evenementId : "";
    var titre = M(origine ? "msgRefaire" : "msgDemander");
    // Demande 009 : une nouvelle question vient du choix « Écrire un message » ; « Refaire » n'y passe pas.
    var html = (origine ? retour("#messages", M("msgRetourMessages")) : retour("#messages/nouveau", M("msgChoixTitre"))) + entete(g.nom, titre) +
      '<form class="form-question" data-refaire="' + (origine ? esc(origine.id) : "") + '"' +
      ' data-choisi-jour="' + esc(jourChoisi) + '" data-choisi-heure="' + esc(heureChoisie) + '" novalidate>' +
      // La question : une ligne, 80 caractères au plus ; le champ n'accepte pas le 81e, un compteur le dit.
      '<div class="champ"><label for="champ-question">' + esc(M("msgChampQuestion")) + "</label>" +
      '<p class="champ-aide" id="aide-question">' + esc(M("msgChampQuestionAide")) + "</p>" +
      '<input id="champ-question" name="question" type="text" autocomplete="off" autocapitalize="sentences" maxlength="' + Msg.LIMITES.texte + '"' +
      valeur(o.texte) + ' aria-describedby="aide-question compte-question erreur-question">' +
      '<p class="discret compte-question" id="compte-question">' + esc(M("msgCompteCaracteres", { n: (o.texte || "").length })) + "</p>" +
      '<p class="champ-erreur" id="erreur-question"></p></div>' +
      choix("a-qui", M("msgChampAQui"), options, origine ? ["memes"] : [], "radio", "choix--liste") +
      // « Des personnes choisies » déplie la liste des personnes, à cocher, avec son compteur.
      zonePersonnes(g, p, sansLimite) +
      // Demande 007d : « Quand ? » est affiché d'emblée, sans repli. La grille des jours, puis la ligne des heures ;
      // « Autre date » et « Autre heure » montrent leur champ, vide, sous la grille et sous la ligne.
      '<fieldset class="choix quand" id="quand"><legend>' + esc(M("msgQuand")) + "</legend>" +
      choixCases("jour", M("msgChampJour"), jours, jourChoisi, "choix--cases") +
      '<div id="zone-autre-date"' + (jourChoisi === "autre" ? "" : " hidden") + ">" +
      champ("autre-date", M("msgJourAutre"), min + valeur(autreDate), "", "date") + "</div>" +
      choixCases("heure", M("msgChampHeure"), heures, heureChoisie, "choix--ligne") +
      '<div id="zone-autre-heure"' + (heureChoisie === "autre" ? "" : " hidden") + ">" +
      champ("autre-heure", M("msgHeureAutre"), valeur(autreHeure), "", "time") + "</div>" +
      "</fieldset>" +
      // Les autres options, repliées (dépliées quand on refait une question, pour que le nombre de Oui repris se voie).
      '<details class="repli" id="options-question"' + (origine ? " open" : "") + '><summary><span class="repli-titres"><span class="repli-titre">' +
      esc(M("msgOptions")) + '</span></span></summary><div class="repli-corps repli-corps--formulaire">' +
      champ("attendus", M("msgChampAttendus"), 'inputmode="numeric" autocomplete="off" maxlength="4" class="champ-court"' + valeur(o.attendus), "") +
      champ("avant-le", M("msgChampAvantLe"), min, "", "date") +
      (estAsso()
        ? choix("evenement", M("msgChampEvenement"), [{ valeur: "", titre: M("msgAucunEvenement") }].concat(evenements.map(function (e) { return { valeur: e.id, titre: e.titre }; })),
          [evenementChoisi], "radio", "choix--liste")
        : "") +
      "</div></details>" +
      '<p class="erreur-generale" role="alert"></p>' +
      // « Envoyer la question » reste en bas de l'écran, seul dans la bande fixe au-dessus du menu.
      bandeAction('<button type="submit" class="bouton bouton--principal">' + esc(M("msgEnvoyer")) + "</button>") +
      "</form>";
    return { titre: titre, onglet: "messages", html: html, champ: origine ? null : "question", bande: true };
  }

  // Le compteur « 24 sur 80 » ; à 80, la phrase qui dit que la question ne peut pas être plus longue.
  function compterCaracteres(champQuestion) {
    var n = champQuestion.value.length, max = Msg.LIMITES.texte;
    document.getElementById("compte-question").textContent = M("msgCompteCaracteres", { n: n });
    var zone = document.getElementById("erreur-question");
    if (n >= max) { zone.textContent = M("msgErreurQuestionLongue"); }
    else if (zone.textContent === M("msgErreurQuestionLongue")) { zone.textContent = ""; }
  }

  // « Des personnes choisies » montre la liste des personnes ; « Autre date » le champ de date ; « Autre heure » le champ d'heure.
  function montrerZonesQuestion(form) {
    form.querySelector("#zone-personnes").hidden = valeurRadio(form, "a-qui") !== "personnes";
    form.querySelector("#zone-autre-date").hidden = valeurRadio(form, "jour") !== "autre";
    form.querySelector("#zone-autre-heure").hidden = valeurRadio(form, "heure") !== "autre";
  }

  // Le jour et l'heure, même règle : toucher un autre choix remplace le premier ; toucher le choix déjà fait l'enlève
  // (le rendez-vous est une option). « Autre date » et « Autre heure » arrivent vides (demande 007d) ;
  // quitter l'un ou l'autre cache le champ, et ce qu'il contenait ne compte plus.
  function choisirJourOuHeure(radio) {
    var form = radio.form, nom = radio.name, cle = "data-choisi-" + nom;
    if (form.getAttribute(cle) === radio.value) { radio.checked = false; }
    var choisi = valeurRadio(form, nom);
    if (choisi !== form.getAttribute(cle)) {
      form.elements[nom === "jour" ? "autre-date" : "autre-heure"].value = "";
    }
    form.setAttribute(cle, choisi);
    montrerZonesQuestion(form);
    effacerErreursRendezVous(form, nom);
  }

  // Une phrase d'erreur disparaît dès que le choix ou le champ est corrigé (comme depuis la demande 006b). Changer le jour
  // efface aussi « Indiquez aussi le jour du rendez-vous. », écrite sous l'heure : elle porte sur les deux.
  function effacerErreursRendezVous(form, nom) {
    var jour = nom === "jour" || nom === "autre-date";
    (jour ? ["jour", "autre-date", "heure"] : ["heure"]).forEach(function (n) {
      var zone = form.querySelector("#erreur-" + n);
      if (zone) { zone.textContent = ""; zone.removeAttribute("data-code"); }
      var el = form.querySelector("#champ-" + n);
      if (el && el.tagName === "INPUT") { el.setAttribute("aria-invalid", "false"); }
    });
  }

  // Compteur des personnes cochées. Membre : « 3 sur 10 » ; à dix, les autres cases ne se cochent plus
  // et la phrase de la limite s'affiche. Bureau, organisateurs : « 3 personnes », aucune case bloquée.
  function compterPersonnes(form) {
    var zone = form.querySelector("#champ-personnes");
    var limite = Number(zone.getAttribute("data-limite")) || 0;
    var cases = zone.querySelectorAll('input[name="personnes"]');
    var n = zone.querySelectorAll('input[name="personnes"]:checked').length;
    form.querySelector("#compte-personnes").textContent = comptePersonnes(n, !limite);
    var plein = limite > 0 && n >= limite;
    Array.prototype.forEach.call(cases, function (x) {
      var bloquee = plein && !x.checked;
      x.disabled = bloquee;
      x.closest(".choix-option").classList.toggle("choix-option--bloquee", bloquee);
    });
    form.querySelector("#erreur-personnes").textContent = plein ? M("msgErreurDixPersonnes") : "";
  }

  function envoyerQuestion(form) {
    var g = G(), el = form.elements;
    var jour = valeurRadio(form, "jour");
    var autre = jour === "autre";
    var heure = valeurRadio(form, "heure");
    if (heure === "autre") { heure = el["autre-heure"] ? el["autre-heure"].value : ""; }
    var saisie = {
      texte: el.question.value, a: valeurRadio(form, "a-qui"), memesDe: form.getAttribute("data-refaire"),
      personnes: Array.prototype.map.call(form.querySelectorAll('input[name="personnes"]:checked'), function (x) { return x.value; }),
      jour: autre ? el["autre-date"].value : jour, heure: heure, attendus: el.attendus.value, avantLe: el["avant-le"].value,
      evenementId: estAsso() ? valeurRadio(form, "evenement") : ""
    };
    var r = Msg.poserQuestion(g, moi(), saisie);
    // Visiteur, ou personne retirée entre-temps : l'écran se redessine et le dit.
    if (r.raison === "droits" || r.raison === "introuvable") { rendre({ focus: true }); return; }
    var e = r.erreurs || {};
    // Une erreur dans le repli ouvre le repli (le jour et l'heure n'y sont plus, demande 007d) ; une erreur sur les personnes montre la liste.
    if (e.attendus || e.avantLe) { form.querySelector("#options-question").open = true; }
    var erreurs = { question: e.texte, "a-qui": e.a, personnes: e.personnes, heure: e.heure, attendus: e.attendus, "avant-le": e.avantLe };
    erreurs[autre ? "autre-date" : "jour"] = e.jour;
    var fautes = montrerErreurs(form, ["question", "a-qui", "personnes", "jour", "autre-date", "heure", "attendus", "avant-le"], erreurs, {
      "question:vide": M("msgErreurQuestionVide"), "question:long": M("msgErreurQuestionLongue"),
      "a-qui": M("msgErreurAQui"), "personnes:aucune": M("msgErreurPersonneAucune"), "personnes:trop": M("msgErreurDixPersonnes"),
      jour: M("msgErreurDatePassee"), "autre-date": M("msgErreurDatePassee"), heure: M("msgErreurHeureSansJour"),
      "attendus:invalide": M("msgErreurAttendus"), "attendus:trop": M("msgErreurAttendusTrop", { n: r.nbDestinataires || 0 }),
      "avant-le:passee": M("msgErreurDatePassee"), "avant-le:apres": M("msgErreurAvantLe")
    });
    if (fautes) {
      // Les phrases qui ne sont pas des erreurs d'envoi (limite atteinte, 80 caractères) restent affichées.
      if (!e.personnes) { compterPersonnes(form); }
      if (!e.texte) { compterCaracteres(el.question); }
      // Demande 007d : le bouton ne bouge plus ; le premier choix ou champ en erreur est amené à l'écran, avec sa phrase.
      amenerErreurALEcran(form);
      return;
    }
    if (!r.ok) { rendre({ focus: true }); return; }
    sauver();
    // Le calendrier s'ouvrira sur le mois du rendez-vous.
    var rdv = Msg.dateRendezVous(r.message);
    if (rdv) { moisAffiche = new Date(rdv.getFullYear(), rdv.getMonth(), 1); }
    // Rien n'est envoyé : l'écran suivant montre le message qui partirait.
    aller("#message/" + r.message.id + "/envoi");
  }

  // Envoi refusé (demande 007d) : le premier choix ou champ en erreur se place entre le bandeau du testeur et la bande
  // du bouton, avec sa phrase. Plus haut que la place libre (longue liste) : son début, ou sa phrase si elle est plus bas.
  // laquelle : la phrase du champ où est le curseur ; sans elle, la première du formulaire.
  function amenerErreurALEcran(form, laquelle) {
    var phrase = laquelle || Array.prototype.filter.call(form.querySelectorAll(".champ-erreur"), function (z) { return z.textContent && z.getClientRects().length; })[0];
    if (!phrase) { return; }
    var place = placeLibre(), haut = place.haut, bas = place.bas;
    var bloc = (phrase.closest(".champ, .choix, .champ-deux-jours, .ligne-creneau") || phrase).getBoundingClientRect(), p = phrase.getBoundingClientRect();
    var de = bloc.top, a = bloc.bottom;
    if (a - de > bas - haut) { if (p.bottom - de <= bas - haut) { a = de + (bas - haut); } else { de = p.top; a = p.bottom; } }
    if (de < haut) { window.scrollBy(0, de - haut); }
    else if (a > bas) { window.scrollBy(0, a - bas); }
  }

  // ----- Écrans 3 et 5 : ce qui serait envoyé, ce qui serait relancé -----

  // Le texte d'une notification, ligne par ligne : la première en gras, puis une ligne par phrase.
  // sorte : "question", "relance" ou "commentaire" ; prenom : qui envoie ; commentaire : le texte cité.
  // Demande 009 : "idee", "info", "idee-retenue" et "idee-classee" s'y ajoutent ; la relance d'une info a sa propre fin.
  function lignesNotification(m, sorte, prenom, commentaire) {
    var g = G();
    var entetes = {
      relance: "msgNotifRelanceEntete", commentaire: "msgNotifComEntete", idee: "msgNotifIdeeEntete", info: "msgNotifInfoEntete",
      "idee-retenue": "msgNotifIdeeRetenueEntete", "idee-classee": "msgNotifIdeeClasseeEntete"
    };
    var premiere = M(entetes[sorte] || "msgNotifEntete", { groupe: g.nom, prenom: prenom });
    var lignes = [m.texte];
    if (sorte === "commentaire") {
      lignes.push(M("msgNotifComCitation", { commentaire: commentaire }), M("msgNotifComFin"));
      return { premiere: premiere, lignes: lignes };
    }
    // L'explication n'apparaît que si elle a été saisie.
    if (sorte === "idee") { return { premiere: premiere, lignes: lignes.concat(m.explication ? [m.explication] : [], [M("msgNotifIdeeFin")]) }; }
    if (sorte === "info") { return { premiere: premiere, lignes: lignes.concat([M("msgNotifInfoFin")]) }; }
    if (sorte === "idee-retenue" || sorte === "idee-classee") { return { premiere: premiere, lignes: lignes.concat([M("msgNotifIdeeDecisionFin")]) }; }
    if (sorte === "relance" && Msg.sorte(m) === "info") { return { premiere: premiere, lignes: lignes.concat([M("msgNotifInfoRelanceFin")]) }; }
    var quand = quandRendezVous(m), avant = Msg.dateAvantLe(m);
    if (quand) { lignes.push(M("msgRendezVous", { quand: quand })); }
    if (sorte !== "relance" && avant) { lignes.push(M("msgNotifAvantLe", { date: fmtLong.format(avant) })); }
    lignes.push(M(sorte === "relance" ? "msgNotifRelanceFin" : "msgNotifFin"));
    return { premiere: premiere, lignes: lignes };
  }
  function blocNotification(n, id) {
    return '<p class="confirmation-quoi"' + (id ? ' id="' + id + '"' : "") + "><strong>" + esc(n.premiere) + "</strong>" +
      n.lignes.map(function (l) { return "<br>" + esc(l); }).join("") + "</p>";
  }

  // « Voir la question », « Voir l'idée », « Voir l'info ».
  function cleVoirMessage(m) { var s = Msg.sorte(m); return s === "idee" ? "msgVoirLIdee" : s === "info" ? "msgVoirLInfo" : "msgVoirLaQuestion"; }

  function ecranEnvoi(m, relance) {
    var g = G(), p = moi(), sorte = Msg.sorte(m);
    // La relance ne vise que ceux qui n'ont pas encore répondu (pour une info : ceux qui n'ont pas vu) ; elle porte le prénom
    // de la personne qui relance.
    var n = !relance ? Msg.destinataires(g, m).length : sorte === "info" ? Msg.decompteInfo(g, m).pasVu.length : Msg.decompte(g, m).sans.length;
    var titre = M(relance ? "msgRelanceTitre" : "msgEnvoiTitre");
    var html = retour("#messages", M("msgRetourMessages")) + entete(g.nom, titre) +
      '<p class="astuce" id="envoi-combien">' + esc(Mn(!relance ? "msgEnvoiTexte" : sorte === "info" ? "msgInfoRelanceTexte" : "msgRelanceTexte", n)) + "</p>" +
      blocNotification(lignesNotification(m, relance ? "relance" : sorte, relance ? p.prenom : prenomAuteur(m)), "message-qui-partirait") +
      '<a class="bouton bouton--principal" href="#message/' + esc(m.id) + '">' + esc(M(cleVoirMessage(m))) + "</a>";
    return { titre: titre, onglet: "messages", html: html };
  }

  // ----- Écran 4 : le message -----

  // lien (demande 010, listes « Oui » et « Non » d'une question) : { m, gerable, libres }. libres : les réponses par lien qui ne sont
  // rattachées à personne ; elles suivent les personnes du groupe. Ceux qui gèrent la question lisent « Karim M. · par lien » et
  // peuvent retirer la réponse ; les autres destinataires lisent leur nombre seul, en dernière ligne.
  // Une réponse rattachée est à la place de la personne, avec son nom du groupe : elle est lue de tous ceux qui voient le message.
  function listeNoms(id, titre, personnes, vide, lien) {
    var p = moi();
    var libres = lien ? lien.libres : [];
    var mention = function () { return '<span class="personne-vous">' + esc(M("msgLienParLien").split("{nom}")[1]) + "</span>"; };
    var retirer = function (r) {
      return lien.gerable ? '<button type="button" class="lien-bouton lien-bouton--alerte" data-retirer-lien="' + esc(r.jeton) + '" data-question="' + esc(lien.m.id) + '">' +
        esc(M("msgLienRetirer")) + "</button>" : "";
    };
    var lignes = personnes.map(function (x) {
      var r = lien ? Msg.reponseLienDe(lien.m, x.id) : null;
      return '<li><span class="personne-nom">' + esc(Gr.nomComplet(x)) +
        (x.id === p.id ? ' <span class="personne-vous">' + esc(M("vous")) + "</span>" : "") + (r ? mention() : "") + "</span>" + (r ? retirer(r) : "") + "</li>";
    });
    if (libres.length && lien.gerable) {
      lignes = lignes.concat(libres.map(function (r) {
        return '<li><span class="personne-nom">' + esc(Msg.nomPublicLien(r)) + mention() + "</span>" + retirer(r) + "</li>";
      }));
    } else if (libres.length) {
      lignes.push('<li><span class="personne-detail" data-nombre-par-lien>' + esc(Mn("msgLienNombreParLien", libres.length)) + "</span></li>");
    }
    return '<details class="repli" id="liste-' + id + '"><summary><span class="repli-titres"><span class="repli-titre">' + esc(titre) +
      '</span></span><span class="compte">' + (personnes.length + libres.length) + "</span></summary>" +
      '<div class="repli-corps">' +
      (lignes.length ? '<ul class="noms">' + lignes.join("") + "</ul>" : '<p class="calme">' + esc(vide) + "</p>") +
      "</div></details>";
  }

  function ecranMessage(id, sous) {
    var g = G(), p = moi();
    // Ni auteur ni destinataire : le message n'existe pas pour cette personne, adresse directe comprise.
    var m = Msg.trouverVisible(g, p, id);
    if (!m) { return messageIntrouvable(); }
    var sorte = Msg.sorte(m);
    if (sous === "envoi") { return ecranEnvoi(m, false); }
    // Une idée ne se relance pas : son adresse de relance affiche l'idée.
    if (sous === "relance" && sorte !== "idee") {
      var rel = Msg.relance(g, p, id);
      if (rel.ok) { return ecranEnvoi(m, true); }
      // Info que tout le monde a vue, ou close : son auteur le lit, avec le lien vers l'info.
      if (sorte === "info" && Msg.estAuteur(g, p, m) && (rel.raison === "tout-vu" || rel.raison === "close")) {
        return {
          titre: M("msgRelanceTitre"), onglet: "messages",
          html: retour("#messages", M("msgRetourMessages")) + entete(g.nom, M("msgRelanceTitre")) +
            '<p class="calme" id="relance-inutile">' +
            esc(rel.raison === "close" ? M("msgInfoCloseLe", { date: fmtJourMois.format(Msg.dateCloture(m)) }) : M("msgInfoToutVu")) + "</p>" +
            '<a class="lien-suite" href="#message/' + esc(m.id) + '">' + esc(M("msgVoirLInfo")) + "</a>"
        };
      }
      if (rel.raison === "tout-repondu") {
        return {
          titre: M("msgRelanceTitre"), onglet: "messages",
          html: retour("#messages", M("msgRetourMessages")) + entete(g.nom, M("msgRelanceTitre")) +
            '<p class="calme" id="relance-inutile">' + esc(M("msgListePasReponduVide")) + "</p>" +
            '<a class="bouton bouton--principal" href="#message/' + esc(m.id) + '">' + esc(M("msgVoirLaQuestion")) + "</a>"
        };
      }
      // Personne qui ne peut pas relancer, ou question close : le message, sans relance.
    } else if (sous && sous !== "relance") { return introuvable(); }
    if (sorte === "idee") { return ecranIdee(m); }
    if (sorte === "info") { return ecranInfo(m); }

    var c = Msg.decompte(g, m);
    var close = Msg.estClose(m), destinataire = Msg.estDestinataire(g, p, m), gerable = Msg.peutGerer(g, p, m), maReponse = Msg.reponse(m, p);
    var creation = Msg.dateCreation(m), avant = Msg.dateAvantLe(m), quand = quandRendezVous(m), rdv = Msg.dateRendezVous(m);
    var evenement = estAsso() && m.evenementId ? L.trouverEvenement(g, m.evenementId) : null;
    var pour = evenement ? M("msgPourEvenement").split("{titre}") : null;
    var ligne = function (texte) { return '<p class="sous-titre">' + texte + "</p>"; };
    var html = retour("#messages", M("msgRetourMessages")) +
      '<header class="entete entete--message">' +
      // Demande 009 : le mot de sorte, au-dessus du titre. Question close : la pastille « Close » à sa suite.
      '<p class="surtitre"><span class="sorte-message">' + esc(motSorte(m)) + "</span>" + (close ? ' <span class="etiquette">' + esc(M("msgClose")) + "</span>" : "") + "</p>" +
      '<h1 tabindex="-1">' + esc(m.texte) + "</h1>" +
      ligne(esc(M("msgDeLe", { nom: nomAuteur(m), date: creation ? fmtJourMois.format(creation) : "" }))) +
      ligne(esc(M("msgA", { destinataires: aQui(m) }))) +
      (quand ? ligne(esc(M("msgRendezVous", { quand: quand }))) : "") +
      (avant ? ligne(esc(M("msgAvantLe", { date: fmtLong.format(avant) }))) : "") +
      (pour ? ligne(esc(pour[0]) + '<a href="#evenement/' + esc(evenement.id) + '">' + esc(evenement.titre) + "</a>" + esc(pour[1] || "")) : "") +
      "</header>" + bandeauMessage();

    if (close) {
      // Close : plus de boutons « Oui » / « Non », plus de relance ; les listes restent lisibles.
      html += '<p class="astuce" id="question-close">' + esc(M("msgCloseLe", { date: fmtJourMois.format(Msg.dateCloture(m)) })) +
        (destinataire ? " " + esc(maReponse ? M("msgVotreReponse", { reponse: motReponse(maReponse) }) : M("msgSansReponse")) : "") + "</p>";
    } else if (destinataire) {
      html += '<section class="ma-reponse" id="ma-reponse">' + paireReponse(m.id, maReponse) +
        (maReponse ? '<p class="message-ok" role="status">' + esc(M("msgVotreReponse", { reponse: motReponse(maReponse) }) + " " + M("msgChangerAide")) + "</p>" : "") +
        "</section>";
    }

    // Le compteur en toutes lettres, « Complet » (un mot et une forme) ; la barre n'est qu'un complément.
    html += '<section class="section" id="compteur"><h2 class="section-titre"><span id="compteur-texte">' + esc(texteCompteur(c)) + "</span>" +
      (c.complet ? etiquetteComplet() : "") + "</h2>" +
      barreCompteur(c) + phraseRetrait(m) +
      // Demande 010 : les réponses par lien s'ajoutent aux listes « Oui » et « Non » ; celui qui gère une question ouverte peut en retirer une.
      listeNoms("oui", M("msgOui"), c.oui, M("msgListeOuiVide"), { m: m, gerable: gerable && !close, libres: c.lienOui }) +
      listeNoms("non", M("msgNon"), c.non, M("msgListeNonVide"), { m: m, gerable: gerable && !close, libres: c.lienNon }) +
      listeNoms("sans", M("msgListePasRepondu"), c.sans, M("msgListePasReponduVide")) + "</section>";

    // Un seul bouton principal, selon le cas : la paire « Oui » / « Non » si je peux répondre ; sinon « Relancer »
    // (question ouverte, auteur non destinataire) ; « Refaire » (question close que je peux gérer) ; sinon aucun.
    var principal = close ? "refaire" : destinataire ? "" : "relancer";
    var classe = function (nom) { return "bouton " + (principal === nom ? "bouton--principal" : "bouton--secondaire"); };
    var boutons = "";
    if (rdv && maReponse === "oui" && L.joursJusqua(rdv) >= 0) {
      boutons += '<button type="button" class="bouton bouton--secondaire" data-agenda-question="' + esc(m.id) + '">' + esc(M("msgAjouterAgenda")) + "</button>";
    }
    // Relancer, clore, refaire : l'auteur, plus le bureau ou les organisateurs destinataires.
    if (gerable) {
      if (!close && c.sans.length) { boutons += '<a class="' + classe("relancer") + '" id="relancer" data-relancer="' + esc(m.id) + '" href="#message/' + esc(m.id) + '/relance">' + esc(M("msgRelancer")) + "</a>"; }
      if (!close) { boutons += '<button type="button" class="bouton bouton--secondaire" data-clore="' + esc(m.id) + '">' + esc(M("msgClore")) + "</button>"; }
    }
    if (boutons) { html += '<div class="section" id="gestion-question">' + boutons + "</div>"; }
    // Demande 007d : « Refaire cette question » quitte le bas de la page pour la bande fixe au-dessus du menu, visible sans
    // défiler. Même poids qu'avant : secondaire tant que la question est ouverte, principal une fois close.
    if (gerable) {
      html += bandeAction('<a class="' + classe("refaire") + '" id="refaire" href="#messages/nouveau/question/' + esc(m.id) + '">' + esc(M("msgRefaire")) + "</a>");
    }
    // Demande 010 : « Faire répondre par lien », sous les boutons de gestion, pour ceux qui gèrent une question ouverte.
    // Les commentaires (demande 008) sont le dernier élément de la page.
    if (Msg.peutPartager(g, p, m)) { html += sectionPartageLien(m); }
    // Ouvrir le message, c'est avoir lu ses commentaires : la mention « N nouveaux commentaires » disparaît de la liste.
    if (Msg.marquerVus(g, p, m)) { sauver(); }
    html += sectionCommentaires(m, close);
    return { titre: m.texte, onglet: "messages", html: html, bande: gerable, liste: { sorte: "messages", ouvert: "#message/" + m.id } };
  }

  // ----- Demande 009, écran 2 : « Écrire un message », le choix entre les trois sortes -----

  // Un visiteur répond, il n'écrit rien : par l'adresse directe des écrans 2, 3 et 4, la même phrase.
  function refusEcrire(titre) {
    return {
      titre: titre, onglet: "messages",
      html: retour("#messages", M("msgRetourMessages")) + entete(G().nom, titre) +
        '<p class="calme" id="ecrire-refuse">' + esc(M("msgErreurVisiteurEcrire")) + "</p>" +
        '<a class="lien-suite" href="#accueil">' + esc(M("revenirAccueil")) + "</a>"
    };
  }

  // Trois lignes de même poids, dans cet ordre ; rien n'est choisi d'avance, aucun bouton.
  function ecranChoixMessage() {
    var g = G();
    if (!Msg.peutLancer(g, moi())) { return refusEcrire(M("msgChoixTitre")); }
    var lignes = [
      ["question", "msgDemander", "msgChoixQuestionAide"],
      ["idee", "msgLancerIdee", "msgChoixIdeeAide"],
      ["info", "msgDonnerInfo", "msgChoixInfoAide"]
    ];
    var html = retour("#messages", M("msgRetourMessages")) + entete(g.nom, M("msgChoixTitre")) +
      '<div class="section" id="choix-message">' + lignes.map(function (l) {
        return '<a class="carte" id="choix-' + l[0] + '" href="#messages/nouveau/' + l[0] + '">' +
          '<span class="carte-titre">' + esc(M(l[1])) + "</span>" +
          '<span class="carte-quand">' + esc(M(l[2])) + "</span></a>";
      }).join("") + "</div>";
    return { titre: M("msgChoixTitre"), onglet: "messages", html: html };
  }

  // ----- Demande 009, écrans 3 et 4 : « Nouvelle idée », « Nouvelle info » -----

  // N7 : une zone de saisie sur plusieurs lignes, 300 caractères au plus, avec son compteur dessous.
  function champLignes(nom, libelle, aide, lignes) {
    return '<div class="champ"><label for="champ-' + nom + '">' + esc(libelle) + "</label>" +
      (aide ? '<p class="champ-aide" id="aide-' + nom + '">' + esc(aide) + "</p>" : "") +
      '<textarea id="champ-' + nom + '" name="' + nom + '" rows="' + lignes + '" maxlength="' + Msg.LIMITES.info + '" autocapitalize="sentences"' +
      ' aria-describedby="' + (aide ? "aide-" + nom + " " : "") + "compte-" + nom + " erreur-" + nom + '"></textarea>' +
      '<p class="discret compte-champ" id="compte-' + nom + '">' + esc(M("msgCompteCaracteres300", { n: 0 })) + "</p>" +
      '<p class="champ-erreur" id="erreur-' + nom + '"></p></div>';
  }

  // sorte : "idee" ou "info". Même « À qui ? » que la question, rien de coché d'avance. Le bouton est dans la page.
  function ecranEcrire(sorte) {
    var g = G(), p = moi(), idee = sorte === "idee";
    var titre = M(idee ? "msgLancerIdee" : "msgDonnerInfo");
    if (!Msg.peutLancer(g, p)) { return refusEcrire(titre); }
    var sansLimite = Gr.peutGerer(g, p); // dix personnes au plus pour un membre seulement
    var html = retour("#messages/nouveau", M("msgChoixTitre")) + entete(g.nom, titre) +
      '<form class="form-ecrire" data-sorte="' + sorte + '" novalidate>' +
      (idee
        // L'idée : une ligne, 80 caractères au plus ; le champ n'accepte pas le 81e, un compteur le dit.
        ? '<div class="champ"><label for="champ-idee">' + esc(M("msgChampIdee")) + "</label>" +
          '<p class="champ-aide" id="aide-idee">' + esc(M("msgChampIdeeAide")) + "</p>" +
          '<input id="champ-idee" name="idee" type="text" autocomplete="off" autocapitalize="sentences" maxlength="' + Msg.LIMITES.texte + '"' +
          ' aria-describedby="aide-idee compte-idee erreur-idee">' +
          '<p class="discret compte-champ" id="compte-idee">' + esc(M("msgCompteCaracteres", { n: 0 })) + "</p>" +
          '<p class="champ-erreur" id="erreur-idee"></p></div>' +
          // L'explication, facultative, repliée.
          '<details class="repli" id="explication-idee"><summary><span class="repli-titres"><span class="repli-titre">' +
          esc(M("msgIdeeExplication")) + '</span></span></summary><div class="repli-corps repli-corps--formulaire">' +
          champLignes("explication", M("msgChampExplication"), "", 4) + "</div></details>"
        // L'info : un texte, sur plusieurs lignes, 300 caractères au plus.
        : champLignes("info", M("msgChampInfo"), M("msgChampInfoAide"), 6)) +
      choix("a-qui", M("msgChampAQui"), optionsAQui(g, p), [], "radio", "choix--liste") +
      zonePersonnes(g, p, sansLimite) +
      // Toujours visible, quel que soit le choix : le bureau (ou les organisateurs) reçoit aussi l'idée.
      (idee ? '<p class="astuce" id="idee-aussi-gestion">' + esc(M("msgIdeeAussiGestion")) + "</p>" : "") +
      '<p class="erreur-generale" role="alert"></p>' +
      '<button type="submit" class="bouton bouton--principal">' + esc(M(idee ? "msgEnvoyerIdee" : "msgEnvoyerInfo")) + "</button>" +
      "</form>";
    return { titre: titre, onglet: "messages", html: html, champ: idee ? "idee" : "info" };
  }

  // Le compteur sous un champ (« 27 sur 80 », « 64 sur 300 ») ; à la limite, la phrase qui le dit. Un texte posé d'un coup est coupé.
  function compterChamp(c) {
    var court = c.name === "idee";
    var max = court ? Msg.LIMITES.texte : Msg.LIMITES.info;
    var phrase = M(court ? "msgErreurIdeeLongue" : "msgErreur300");
    if (c.value.length > max) { c.value = c.value.slice(0, max); }
    var n = c.value.length;
    document.getElementById("compte-" + c.name).textContent = M(court ? "msgCompteCaracteres" : "msgCompteCaracteres300", { n: n });
    var zone = document.getElementById("erreur-" + c.name);
    if (n >= max) { zone.textContent = phrase; }
    else if (zone.textContent === phrase) { zone.textContent = ""; }
  }

  function envoyerEcrit(form) {
    var g = G(), el = form.elements, idee = form.getAttribute("data-sorte") === "idee";
    var nom = idee ? "idee" : "info";
    var saisie = {
      texte: el[nom].value, explication: idee ? el.explication.value : "", a: valeurRadio(form, "a-qui"),
      personnes: Array.prototype.map.call(form.querySelectorAll('input[name="personnes"]:checked'), function (x) { return x.value; })
    };
    var r = idee ? Msg.lancerIdee(g, moi(), saisie) : Msg.donnerInfo(g, moi(), saisie);
    // Visiteur, ou personne retirée entre-temps : l'écran se redessine et le dit.
    if (r.raison === "droits" || r.raison === "introuvable") { rendre({ focus: true }); return; }
    var e = r.erreurs || {};
    if (e.explication) { form.querySelector("#explication-idee").open = true; }
    var erreurs = { explication: e.explication, "a-qui": e.a, personnes: e.personnes };
    erreurs[nom] = e.texte;
    var fautes = montrerErreurs(form, [nom, "explication", "a-qui", "personnes"], erreurs, {
      "idee:vide": M("msgErreurIdeeVide"), "idee:long": M("msgErreurIdeeLongue"),
      "info:vide": M("msgErreurInfoVide"), "info:long": M("msgErreur300"), explication: M("msgErreur300"),
      "a-qui": M("msgErreurAQuiEnvoyer"), "personnes:aucune": M("msgErreurPersonneAucune"), "personnes:trop": M("msgErreurDixPersonnes")
    });
    if (fautes) {
      // La phrase de la limite des dix personnes n'est pas une erreur d'envoi : elle reste affichée.
      if (!e.personnes) { compterPersonnes(form); }
      amenerErreurALEcran(form);
      return;
    }
    if (!r.ok) { rendre({ focus: true }); return; }
    sauver();
    // Rien n'est envoyé : l'écran suivant montre le message qui partirait.
    aller("#message/" + r.message.id + "/envoi");
  }

  // ----- Demande 009, écran 6 : le message, une idée -----

  function ecranIdee(m) {
    var g = G(), p = moi();
    var c = Msg.decompteIdee(g, m);
    var destinataire = Msg.estDestinataire(g, p, m), dit = Msg.aDitBonneIdee(m, p), decide = Msg.peutDecider(g, p, m);
    var evenement = Msg.evenementDeLIdee(g, m);
    var etat = m.etat === "retenue" ? ' <span class="etiquette etiquette--ok">' + esc(M("msgIdeeRetenue")) + "</span>"
      : m.etat === "classee" ? ' <span class="etiquette">' + esc(M("msgIdeeClassee")) + "</span>" : "";
    var html = retour("#messages", M("msgRetourMessages")) +
      enteteMessage(m, etat, "", m.explication ? '<p class="message-texte" id="idee-explication">' + esc(m.explication) + "</p>" : "") + "</header>" +
      bandeauMessage() +
      // Association : l'événement né de l'idée, sous son nom d'aujourd'hui. La phrase entière est le lien.
      (evenement ? '<p><a class="lien-suite" id="idee-evenement" href="#evenement/' + esc(evenement.id) + '">' + esc(M("msgIdeeDevenueEvenement", { nom: evenement.titre })) + "</a></p>" : "");

    if (m.etat) {
      // Retenue ou classée : plus de bouton « Bonne idée » ; le compteur, les listes et les commentaires restent lisibles.
      html += '<p class="astuce" id="idee-decidee">' +
        esc(M(m.etat === "retenue" ? "msgIdeeRetenueLe" : "msgIdeeClasseeLe", { date: fmtJourMois.format(Msg.dateCloture(m)) })) + "</p>";
      // Association, bureau, idée retenue qui n'est pas encore devenue un événement : le seul bouton principal de l'écran.
      if (Msg.peutEnFaireUnEvenement(g, p, m)) {
        html += '<a class="bouton bouton--principal" id="en-faire-evenement" href="#evenement/nouveau/idee/' + esc(m.id) + '">' + esc(M("msgIdeeEnEvenement")) + "</a>";
      }
    } else if (destinataire) {
      // Un geste pour dire « Bonne idée », un geste pour la retirer ; une seule fois par personne.
      html += '<section class="ma-reponse" id="ma-reponse">' + boutonReponse("msgBonneIdee", "data-bonne-idee", m.id, dit) +
        (dit
          ? '<p class="message-ok" role="status">' + esc(M("msgIdeeVotreReponse")) + "</p>" +
            '<button type="button" class="lien-bouton" data-retirer-idee="' + esc(m.id) + '">' + esc(M("msgIdeeRetirer")) + "</button>"
          : "") + "</section>";
    }

    // Le compteur en toutes lettres, puis les deux listes repliées.
    html += '<section class="section" id="compteur"><h2 class="section-titre"><span id="compteur-texte">' +
      esc(c.bonneIdee.length ? M("msgIdeeCompteur", { n: c.bonneIdee.length }) : M("msgIdeeCompteurZero")) + "</span></h2>" +
      listeNoms("bonne-idee", M("msgBonneIdee"), c.bonneIdee, M("msgIdeeCompteurZero")) +
      listeNoms("destinataires", M("msgListeDestinataires"), c.destinataires, "") + "</section>";

    // Le bureau ou les organisateurs : un toucher, sans confirmation, car on peut changer d'avis. Jamais côte à côte.
    if (decide) {
      html += '<div class="section" id="gestion-idee">' +
        (m.etat !== "retenue" ? '<button type="button" class="bouton bouton--secondaire" data-decider="retenue" data-message="' + esc(m.id) + '">' + esc(M("msgIdeeRetenir")) + "</button>" : "") +
        (m.etat !== "classee" ? '<button type="button" class="bouton bouton--secondaire" data-decider="classee" data-message="' + esc(m.id) + '">' + esc(M("msgIdeeClasser")) + "</button>" : "") +
        "</div>";
    }
    if (Msg.marquerVus(g, p, m)) { sauver(); }
    html += sectionCommentaires(m, !!m.etat);
    return { titre: m.texte, onglet: "messages", html: html, liste: { sorte: "messages", ouvert: "#message/" + m.id } };
  }

  // « Bonne idée », ou « Retirer ma réponse » : sans changer d'écran.
  function direBonneIdee(id, dit) {
    var r = Msg.direBonneIdee(G(), moi(), id, dit);
    if (r.ok) { sauver(); }
    rendre({ garderDefilement: true, garderReplis: true });
    if (r.ok) { animer("#ma-reponse .bouton--choisi, #ma-reponse .message-ok"); }
    var suite = document.querySelector("#ma-reponse .reponse-seule");
    if (suite && !champDeTexteActif()) { suite.focus({ preventScroll: true }); }
  }

  // « Retenir l'idée », « Classer l'idée » : un toucher. L'auteur est prévenu (voir Démo › « Voir ce qui serait envoyé »).
  // Essai 5, « publier d'abord » (journal du 2026-11-25) : un geste qui ferait disparaître un champ en cours de frappe est refusé tant
  // que le texte n'est ni publié ni effacé. Rend vrai si un commentaire est en cours sur l'écran : la phrase s'écrit sous le champ,
  // comme une erreur de formulaire (elle s'efface dès que le champ change), le curseur revient dans le champ, à sa place, et le champ
  // est amené à l'écran. Des espaces seuls ne sont pas un commentaire.
  function commentaireEnCours() {
    var zone = document.getElementById("champ-commentaire"), erreur = document.getElementById("erreur-commentaire");
    if (!zone || !erreur || !zone.value.trim()) { return false; }
    erreur.textContent = M("msgComPublierDAbord");
    zone.setAttribute("aria-invalid", "true");
    zone.focus({ preventScroll: true });
    amenerALEcran(zone);
    amenerALEcran(erreur);
    return true;
  }

  function deciderIdee(bouton) {
    if (commentaireEnCours()) { return; }
    var r = Msg.deciderIdee(G(), moi(), bouton.getAttribute("data-message"), bouton.getAttribute("data-decider"));
    if (r.ok) { sauver(); }
    rendre({ focus: true });
    if (r.ok) { animer("#vue .entete .etiquette, #vue .message-ok"); }
  }

  // ----- Demande 009, écran 7 : le message, une info -----

  function ecranInfo(m) {
    var g = G(), p = moi();
    var d = Msg.decompteInfo(g, m), close = Msg.estClose(m);
    var auteur = Msg.estAuteur(g, p, m), destinataire = Msg.estDestinataire(g, p, m), vu = Msg.aVu(m, p);
    // Le texte de l'info est le titre de la page : elle n'en a pas d'autre.
    var html = retour("#messages", M("msgRetourMessages")) +
      enteteMessage(m, close ? ' <span class="etiquette">' + esc(M("msgClose")) + "</span>" : "", "message-texte message-texte--titre") + "</header>" +
      bandeauMessage();

    // Seul l'auteur lit les noms (décision du 2026-11-19) : le compteur et les deux listes, tout de suite sous le texte, sans dérouler ni toucher.
    if (Msg.peutLireQuiAVu(g, p, m)) {
      var total = d.destinataires.length;
      html += '<section class="section" id="compteur"><h2 class="section-titre"><span id="compteur-texte">' + esc(texteCompteurInfo(d)) + "</span></h2>" +
        (total ? '<div class="barre" aria-hidden="true"><span style="width:' + Math.round(100 * d.vu.length / total) + '%"></span></div>' : "") +
        listeNoms("vu", M("msgInfoListeVu"), d.vu, M("msgInfoListeVuVide")) +
        listeNoms("pas-vu", M("msgInfoListePasVu"), d.pasVu, M("msgInfoToutVu")) + "</section>";
    }
    if (close) {
      // Close : plus de bouton « Vu », plus de relance ; le texte et les listes restent lisibles.
      html += '<p class="astuce" id="info-close">' + esc(M("msgInfoCloseLe", { date: fmtJourMois.format(Msg.dateCloture(m)) })) + "</p>";
    } else if (destinataire) {
      // « Vu » est un geste voulu : ouvrir l'info ne suffit pas. Après le toucher, le bouton laisse la place à la phrase.
      html += '<section class="ma-reponse" id="ma-reponse">' +
        (vu ? '<p class="message-ok" role="status" tabindex="-1">' + esc(M("msgInfoVotreReponse")) + "</p>" : boutonReponse("msgVu", "data-vu", m.id, null)) +
        "</section>";
    }
    // Les destinataires lisent le compteur seul (critère 5 de la situation) : aucun nom, aucune liste. Seul l'auteur lit les noms.
    if (!auteur) {
      html += '<section class="section" id="compteur"><h2 class="section-titre"><span id="compteur-texte">' + esc(texteCompteurInfo(d)) + "</span></h2></section>";
    }
    // L'auteur : « Relancer ceux qui n'ont pas vu » tant qu'il en reste, seul bouton principal ; « Clore l'info », après confirmation.
    if (auteur && !close) {
      html += '<div class="section" id="gestion-info">' +
        (d.pasVu.length ? '<a class="bouton bouton--principal" id="relancer" data-relancer="' + esc(m.id) + '" href="#message/' + esc(m.id) + '/relance">' + esc(M("msgInfoRelancer")) + "</a>" : "") +
        '<button type="button" class="bouton bouton--secondaire" data-clore="' + esc(m.id) + '">' + esc(M("msgInfoClore")) + "</button></div>";
    }
    if (Msg.marquerVus(g, p, m)) { sauver(); }
    html += sectionCommentaires(m, close);
    return { titre: debutTexte(m.texte), onglet: "messages", html: html, liste: { sorte: "messages", ouvert: "#message/" + m.id } };
  }

  // « Vu », en un geste : depuis l'écran de l'info comme depuis le bloc « À répondre » de l'accueil. Sans retour.
  function marquerVu(id) {
    var accueil = adresseActuelle().split("/")[0] === "accueil";
    var r = Msg.marquerVu(G(), moi(), id);
    if (r.ok) {
      sauver();
      if (accueil) { reponseAccueil = { id: id, reponse: "vu" }; }
    }
    rendre({ garderDefilement: true, garderReplis: true });
    if (r.ok) { animer(accueil ? "#bloc-repondre" : "#ma-reponse .message-ok"); }
    var suite = document.querySelector(accueil ? "#bloc-repondre .message-ok" : "#ma-reponse .message-ok");
    if (suite && !champDeTexteActif()) { suite.focus({ preventScroll: true }); }
  }

  // ----- Demande 008 : les commentaires, sous le message -----
  // Le commentaire est le second texte libre, après la question : il passe partout par esc(), jamais écrit comme du HTML.

  // « 17 novembre à 18 h 40 » : le jour et l'heure d'un commentaire ou d'un envoi.
  function quandPrecis(date, heure) {
    if (!date) { return ""; }
    return heure ? M("msgDateHeure", { date: fmtJourMois.format(date), heure: heureLisible(heure) }) : fmtJourMois.format(date);
  }

  // Le nom comme dans « Personnes » ; si la personne n'est plus dans le groupe, le nom noté sur le commentaire.
  function nomCommentaire(c) { var x = Gr.trouverPersonne(G(), c.auteurId); return x ? Gr.nomComplet(x) : (c.auteur || ""); }

  // N8 : un commentaire. Le texte, la signature dessous, puis le lien « Supprimer ce commentaire » pour qui en a le droit.
  // exemple : ligne inerte de la page Charte.
  function ligneCommentaire(o) {
    // « Mehdi Saïdi · le 17 novembre à 18 h 40 » : le point médian tient à la date, qui ne se coupe pas.
    var morceaux = M("msgComSigne").split(" · ");
    var nom = function (t) { return esc(remplacer(t, { nom: o.nom, quand: o.quand })) + (o.moi && t.indexOf("{nom}") >= 0 ? ' <span class="personne-vous">' + esc(M("vous")) + "</span>" : ""); };
    var signature = morceaux.length === 2
      ? '<span class="suite-part">' + nom(morceaux[0]) + '</span><span class="suite-part insecable"><span class="suite-point"> · </span>' + nom(morceaux[1]) + "</span>"
      : '<span class="suite-part">' + nom(morceaux.join(" · ")) + "</span>";
    return '<li class="personne commentaire"' + (o.id ? ' id="commentaire-' + esc(o.id) + '"' : "") + (o.cache ? " hidden" : "") + ">" +
      '<p class="commentaire-texte">' + esc(o.texte) + "</p>" +
      '<span class="personne-detail suite">' + signature + "</span>" +
      (o.supprimable
        ? '<button type="button" class="lien-bouton lien-bouton--ligne"' +
          (o.exemple ? " data-exemple" : ' data-supprimer-commentaire="' + esc(o.id) + '" data-message="' + esc(o.messageId) + '"') + ">" +
          '<span aria-hidden="true">' + esc(M("msgComSupprimer")) + "</span>" +
          '<span class="visuellement-cache">' + esc(M("msgComSupprimerLecture", { nom: o.nom, quand: o.quand })) + "</span></button>"
        : "") + "</li>";
  }

  // N7 : la zone de saisie sur plusieurs lignes, avec son compteur dessous. Le champ n'accepte pas le 301e caractère.
  function champCommentaire(id, valeur, inerte) {
    return '<div class="champ"><label for="' + id + '">' + esc(M("msgComChamp")) + "</label>" +
      '<textarea id="' + id + '"' + (inerte ? " readonly" : ' name="commentaire"') + ' rows="3" maxlength="' + Msg.LIMITES.commentaire + '" autocapitalize="sentences"' +
      (inerte ? "" : ' aria-describedby="compte-commentaire erreur-commentaire"') + ">" + esc(valeur || "") + "</textarea>" +
      '<p class="discret compte-commentaire"' + (inerte ? "" : ' id="compte-commentaire"') + ">" + esc(M("msgCompteCaracteres300", { n: (valeur || "").length })) + "</p>" +
      (inerte ? "" : '<p class="champ-erreur" id="erreur-commentaire"></p>') + "</div>";
  }

  function sectionCommentaires(m, close) {
    var g = G(), p = moi();
    var liste = Msg.commentaires(m);
    // Les trois plus récents sont affichés ; les plus anciens se déplient sur place, sans changer l'ordre.
    var caches = anciensDeplies === m.id ? 0 : Math.max(0, liste.length - 3);
    var fait = commentaireFait && commentaireFait.id === m.id ? commentaireFait.quoi : "";
    commentaireFait = null;
    var html = '<section class="section" id="commentaires"><h2 class="section-titre"><span>' + esc(M("msgComTitre")) +
      '</span><span class="compte" id="compte-commentaires">' + liste.length + "</span></h2>";
    if (caches) { html += '<button type="button" class="lien-bouton" data-voir-anciens="' + esc(m.id) + '">' + esc(Mn("msgComVoirAnciens", caches)) + "</button>"; }
    html += liste.length
      ? '<ul class="personnes" id="liste-commentaires">' + liste.map(function (c, i) {
        return ligneCommentaire({
          id: c.id, messageId: m.id, texte: c.texte, nom: nomCommentaire(c), moi: c.auteurId === p.id,
          quand: quandPrecis(Msg.dateCommentaire(c), c.heure), cache: i < caches, supprimable: Msg.peutSupprimerCommentaire(g, p, m, c)
        });
      }).join("") + "</ul>"
      : '<p class="calme" id="aucun-commentaire">' + esc(M("msgComVide")) + "</p>";
    var statut = '<p class="message-ok" id="commentaire-statut" role="status" tabindex="-1"' + (fait === "publie" || fait === "supprime" ? "" : " hidden") + ">" +
      esc(fait === "publie" ? M("msgComPublie") : fait === "supprime" ? M("msgComSupprime") : "") + "</p>" +
      '<p class="champ-erreur" id="erreur-supprimer-commentaire" role="alert">' + esc(fait === "droits" ? M("msgComErreurSupprimer") : "") + "</p>";
    if (close) {
      // Message clos : les commentaires restent lisibles, on ne peut plus en écrire.
      html += '<p class="calme" id="commentaires-clos">' + esc(M("msgComClos")) + "</p>" + statut;
    } else {
      // Le champ est toujours visible ; « Publier le commentaire » n'est jamais le bouton principal de l'écran.
      html += '<form class="form-commentaire" data-message="' + esc(m.id) + '" novalidate>' + champCommentaire("champ-commentaire", "") +
        '<button type="submit" class="bouton bouton--secondaire" id="publier-commentaire">' + esc(M("msgComPublier")) + "</button>" + statut + "</form>";
    }
    return html + "</section>";
  }

  // Le compteur « 24 sur 300 » ; à 300, la phrase de la limite. Un texte posé d'un coup est coupé à 300.
  function compterCommentaire(zone) {
    var max = Msg.LIMITES.commentaire;
    if (zone.value.length > max) { zone.value = zone.value.slice(0, max); }
    var n = zone.value.length;
    document.getElementById("compte-commentaire").textContent = M("msgCompteCaracteres300", { n: n });
    var erreur = document.getElementById("erreur-commentaire");
    if (n >= max) { erreur.textContent = M("msgComErreurLong"); }
    else if (erreur.textContent === M("msgComErreurLong")) { erreur.textContent = ""; }
  }

  // Entre le bandeau du testeur et la bande du bouton (ou le menu).
  function placeLibre() {
    var bandeau = document.querySelector(".demo-bandeau"), bande = document.getElementById("bande-action"), menu = document.getElementById("onglets");
    return {
      haut: (bandeau ? bandeau.getBoundingClientRect().bottom : 0) + 8,
      bas: (bande ? bande.getBoundingClientRect().top : menu && !menu.hidden && !ORDI.matches ? menu.getBoundingClientRect().top : window.innerHeight) - 8
    };
  }
  // Un élément est amené dans cette place libre, s'il n'y est pas déjà.
  function amenerALEcran(el) {
    if (!el || !el.getClientRects().length) { return; }
    var place = placeLibre(), haut = place.haut, bas = place.bas;
    var r = el.getBoundingClientRect();
    if (r.bottom > bas) { window.scrollBy(0, r.bottom - bas); }
    else if (r.top < haut) { window.scrollBy(0, r.top - haut); }
  }

  // Publier : aucun changement d'écran. Le commentaire apparaît en dernier, le champ se vide, la phrase le dit.
  function publierCommentaire(form) {
    var id = form.getAttribute("data-message"), zone = form.elements.commentaire;
    var r = Msg.commenter(G(), moi(), id, zone.value);
    if (r.raison === "saisie") {
      document.getElementById("erreur-commentaire").textContent = M(r.erreur === "long" ? "msgComErreurLong" : "msgComErreurVide");
      zone.setAttribute("aria-invalid", "true");
      zone.focus();
      amenerALEcran(document.getElementById("erreur-commentaire"));
      return;
    }
    // Message clos entre-temps, ou qui ne m'est plus adressé : l'écran se redessine et le dit ; rien n'est publié.
    if (!r.ok) { rendre({ garderDefilement: true, garderReplis: true }); return; }
    sauver();
    commentaireFait = { id: id, quoi: "publie" };
    // Le commentaire est envoyé : son champ se vide (essai 4 : c'est le seul cas, avec un texte effacé par la personne).
    rendre({ garderDefilement: true, garderReplis: true, neuf: true });
    montrerStatutCommentaire();
  }

  function montrerStatutCommentaire() {
    var statut = document.getElementById("commentaire-statut");
    if (statut && !statut.hidden) { statut.focus({ preventScroll: true }); amenerALEcran(statut); }
  }

  // Supprimer : toujours une confirmation, qui ne recopie pas le texte. Le droit est contrôlé par les règles, avant la question.
  function supprimerCommentaire(bouton) {
    var g = G(), p = moi();
    var id = bouton.getAttribute("data-message"), cid = bouton.getAttribute("data-supprimer-commentaire");
    var m = Msg.trouverVisible(g, p, id);
    var c = m ? Msg.trouverCommentaire(m, cid) : null;
    if (!c) { rendre({ garderDefilement: true, garderReplis: true }); return; }
    if (!Msg.peutSupprimerCommentaire(g, p, m, c)) {
      commentaireFait = { id: id, quoi: "droits" };
      rendre({ garderDefilement: true, garderReplis: true });
      amenerALEcran(document.getElementById("erreur-supprimer-commentaire"));
      return;
    }
    confirmer(M("msgComConfirmerSupprimer"), M("msgComFenetreSupprimer"), function () {
      if (Msg.supprimerCommentaire(g, p, id, cid).ok) {
        sauver();
        commentaireFait = { id: id, quoi: "supprime" };
      }
      rendre({ garderDefilement: true, garderReplis: true });
      montrerStatutCommentaire();
    });
  }

  // « Voir les N commentaires plus anciens » : ils se déplient sur place, au-dessus des trois plus récents.
  function voirAnciens(bouton) {
    anciensDeplies = bouton.getAttribute("data-voir-anciens");
    Array.prototype.forEach.call(document.querySelectorAll("#liste-commentaires > li[hidden]"), function (li) { li.hidden = false; });
    bouton.remove();
  }


  // Oui ou Non, en un geste : depuis l'écran du message comme depuis le bloc « À répondre » de l'accueil.
  function repondreQuestion(bouton) {
    var id = bouton.getAttribute("data-message"), valeur = bouton.getAttribute("data-reponse");
    var accueil = adresseActuelle().split("/")[0] === "accueil";
    var r = Msg.repondre(G(), moi(), id, valeur);
    if (r.ok) {
      sauver();
      if (accueil) { reponseAccueil = { id: id, reponse: valeur }; }
    }
    rendre({ garderDefilement: true, garderReplis: true });
    if (r.ok) { animer(accueil ? "#bloc-repondre" : "#ma-reponse .bouton--choisi, #ma-reponse .message-ok"); }
    var suite = accueil ? document.querySelector("#bloc-repondre .message-ok") : document.querySelector('#ma-reponse [data-reponse="' + (valeur === "non" ? "non" : "oui") + '"]');
    if (suite && !champDeTexteActif()) { suite.focus({ preventScroll: true }); }
  }

  function cloreQuestion(id) {
    var g = G(), p = moi();
    var m = Msg.trouverVisible(g, p, id);
    if (!m || !Msg.peutGerer(g, p, m) || Msg.estClose(m)) { rendre({ focus: true }); return; }
    // Essai 5 : pas de confirmation, rien n'est clos tant qu'un commentaire est en cours de frappe. Le refus vient avant la fenêtre.
    if (commentaireEnCours()) { return; }
    // Clore ne détruit rien : le bouton qui confirme est à la couleur du groupe, et il a le curseur (ergonomie, lignes 4 et 5).
    var info = Msg.sorte(m) === "info";
    confirmer(M(info ? "msgInfoConfirmerClore" : "msgConfirmerClore"), M(info ? "msgInfoClore" : "msgClore"), function () {
      if (Msg.clore(g, p, id).ok) { sauver(); }
      rendre({ focus: true });
      animer("#vue .entete .etiquette, #vue #info-close, #vue .message-ok");
    }, true);
  }

  function ajouterAgendaQuestion(id) {
    var g = G(), p = moi();
    var m = Msg.trouverVisible(g, p, id);
    if (!m || Msg.reponse(m, p) !== "oui") { return; }
    var ics = Msg.fichierAgenda(g, m);
    if (!ics) { return; }
    var url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    telecharger("rendez-vous.ics", url);
    setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
  }

  // ----- Écran 7 : le bloc « À répondre » de l'accueil -----
  // Une seule question, la plus pressée, avec « Oui » et « Non » : un toucher répond, sans quitter l'accueil.
  function blocARepondre() {
    var g = G(), p = moi();
    var liste = Msg.listes(g, p).aRepondre;
    var m = liste[0];
    var html = '<section class="bloc-reponse" id="bloc-repondre" aria-labelledby="titre-repondre">' +
      // Demande 008 : le titre porte le nombre de messages qui attendent, le même que la pastille du menu ; à zéro, pas de nombre.
      '<h2 class="carte-etiquette" id="titre-repondre">' + esc(M("msgListeARepondre")) +
      (liste.length ? ' <span class="compte" id="nombre-repondre">' + liste.length + "</span>" : "") + "</h2>";
    var faite = reponseAccueil ? Msg.trouverVisible(g, p, reponseAccueil.id) : null;
    if (faite && reponseAccueil.reponse === "vu") {
      // Demande 009 : « Vu » ne se retire pas ; la phrase le dit, et le bloc passe au message suivant.
      html += '<p class="message-ok" role="status" tabindex="-1">' + esc(M("msgInfoVotreReponse")) + "</p>";
    } else if (faite) {
      html += '<p class="message-ok" role="status" tabindex="-1">' +
        esc(M("msgReponseEnregistree", { reponse: motReponse(reponseAccueil.reponse), question: faite.texte })) +
        ' <a href="#message/' + esc(faite.id) + '">' + esc(M("msgChangerDAvis")) + "</a></p>";
    }
    if (m && Msg.sorte(m) !== "question") {
      // Demande 009 : une info montre son texte et le bouton « Vu », seul bouton principal de l'accueil à ce moment-là ;
      // une idée montre son titre, sans bouton : un toucher ouvre le message.
      html += '<span class="carte-etiquette sorte-message">' + esc(motSorte(m)) + "</span>" +
        '<a class="carte-titre" id="question-a-repondre" href="#message/' + esc(m.id) + '">' + esc(titreMessage(m)) + "</a>" +
        '<span class="carte-quand">' + esc(deQui(m)) + "</span>" +
        (Msg.sorte(m) === "info" ? choixCompact(boutonReponse("msgVu", "data-vu", m.id, null)) : "");
    } else if (m) {
      // Grand vert, 2ᵉ passe (retouche 2 de Yoann, 6 déc.) : une question est une ligne (le mégaphone, la question, l'auteur et la date
      // abrégée du rendez-vous), puis Oui et Non compacts dessous.
      html += '<a class="ligne ligne-question" href="#message/' + esc(m.id) + '">' +
        '<span class="ligne-picto" data-picto="megaphone" aria-hidden="true"></span>' +
        '<span class="ligne-texte"><span class="ligne-libelle" id="question-a-repondre">' + libelleFin(m.texte) + "</span>" +
        '<span class="ligne-detail carte-quand">' + esc([deQui(m), quandRendezVousCourt(m)].filter(Boolean).join(" · ")) + "</span></span></a>" +
        choixCompact(paireReponse(m.id, ""));
    } else {
      html += '<p class="calme">' + esc(M("msgRienARepondre")) + "</p>";
    }
    // Grand vert, 2ᵉ passe (retouche 2) : plus de lien vers les autres messages ; le nombre à côté du titre suffit.
    // Groupe simple : « Voir le calendrier » est en bas du bloc « Prochains rendez-vous », juste dessous (demande 008).
    return html + "</section>";
  }

  // ---------- Page du groupe (Association, ou Groupe pour un groupe simple) ----------

  function ecranGroupe() {
    var g = G();
    var equipes = Gr.equipes(g);
    var sous = [g.ecole, g.ville].filter(Boolean).map(esc).join(" · ");
    var html = entete(M("surtitreGroupe"), g.nom, sous) + bandeauMessage() + carteFiche("cadre", "#association/cadre", "cadreTitre", "cadreCarte") +
      '<a class="carte" id="carte-personnes" href="#personnes">' +
      '<span class="carte-etiquette">' + esc(M("personnes")) + "</span>" +
      '<span class="carte-titre">' + esc(Mn("nPersonnes", g.personnes.length)) + "</span>" +
      '<span class="carte-quand">' + esc(compteRoles(g)) + "</span></a>" +
      '<a class="carte" id="carte-equipes" href="#equipes">' +
      '<span class="carte-etiquette">' + esc(M("equipes")) + "</span>" +
      '<span class="carte-titre">' + esc(Mn("nEquipes", equipes.length)) + "</span>" +
      (equipes.length ? '<span class="carte-quand">' + esc(equipes.map(nomEquipe).join(", ")) + "</span>" : "") + "</a>" +
      carteReunions() + carteFiche("contacts", "#association/contacts", "contactsTitre", "contactsCarte") + carteFiche("acces", "#association/acces", "accesTitre", "accesCarte") +
      (Pa.peutVoir(g, moi()) ? '<a class="bouton bouton--principal" id="preparer-passation" href="#association/passation">' + esc(M("preparerLaPassation")) + "</a>" : "") +
      sectionReglage() +
      '<section class="section"><h2 class="section-titre">' + esc(M("apparence")) + "</h2>" +
      '<p class="discret">' + esc(M("apparenceTexte")) + "</p>" +
      '<a class="lien-suite" href="#charte">' + esc(M("voirLaCharte")) + "</a></section>" +
      '<section class="section"><h2 class="section-titre">' + esc(M("demonstration")) + "</h2>" +
      '<p class="discret">' + esc(M("demonstrationTexte")) + "</p>" +
      '<button type="button" class="bouton bouton--secondaire" data-reinitialiser>' + esc(M("reinitialiser")) + "</button></section>";
    return { titre: M("ongletGroupe"), onglet: "groupe", html: html };
  }

  // Réglage « Les membres peuvent écrire à tout le groupe » (demande 007) : seuls le bureau ou les organisateurs
  // voient cette section. Un toucher change l'état et l'enregistre ; l'état se lit en toutes lettres.
  function sectionReglage() {
    if (!gere()) { return ""; }
    var allume = Msg.reglageToutLeGroupe(G());
    var mot = M(allume ? "msgReglageAllume" : "msgReglageEteint");
    var enregistre = reglageEnregistre;
    reglageEnregistre = false;
    return '<section class="section" id="reglage-messages"><h2 class="section-titre">' + esc(M("msgReglageTitre")) + "</h2>" +
      '<ul class="actions"><li class="action"><div class="action-texte"><p class="action-libelle">' + esc(M("msgReglageToutLeGroupe")) + "</p>" +
      // Demande 007b : la phrase d'aide dit ce qui se passe dans l'état affiché par le bouton.
      '<p class="action-meta">' + esc(M(allume ? "msgReglageAideAllume" : "msgReglageAideEteint")) + "</p></div>" +
      '<button type="button" class="statut" data-reglage aria-pressed="' + allume + '" aria-label="' + esc(M("msgReglageToutLeGroupe") + " : " + mot) + '">' +
      esc(mot) + "</button></li></ul>" +
      (enregistre ? '<p class="message-ok" role="status">' + esc(M("msgReglageEnregistre")) + "</p>" : "") + "</section>";
  }

  function changerReglage() {
    var r = Msg.changerReglage(G(), moi(), !Msg.reglageToutLeGroupe(G()));
    if (r.ok) { sauver(); reglageEnregistre = true; }
    rendre({ garderDefilement: true });
    var bouton = document.querySelector("#reglage-messages .statut");
    if (bouton) { bouton.focus({ preventScroll: true }); }
  }

  // ---------- Personnes ----------

  function ligneEquipes(g, p) {
    var eq = Gr.equipesDePersonne(g, p.id).filter(function (e) { return !e.bureau; }).map(nomEquipe);
    return eq.length ? M("equipesDeLaPersonne", { liste: eq.join(", ") }) : M("aucuneEquipePersonne");
  }

  function ecranPersonnes() {
    var g = G(), p = moi(), gerer = gere();
    var liste = Gr.personnesTriees(g);
    var html = retour(hrefGroupe(), M("ongletGroupe")) +
      entete(g.nom, M("personnes"), esc(Mn("nPersonnes", liste.length)) + " · " + esc(compteRoles(g))) + bandeauMessage() +
      (gerer ? '<a class="bouton bouton--principal" id="ajouter-personne" href="#personne/nouvelle">' + esc(M("ajouterUnePersonne")) + "</a>" : "") +
      '<ul class="personnes">' + liste.map(function (x) {
        var contenu = '<span class="personne-nom">' + esc(Gr.nomComplet(x)) + (x.id === p.id ? ' <span class="personne-vous">' + esc(M("vous")) + "</span>" : "") + "</span>" +
          '<span class="personne-detail">' + esc(nomRole(x.role) + (x.fonction ? " · " + x.fonction : "")) + "</span>" +
          '<span class="personne-detail">' + esc(ligneEquipes(g, x)) + "</span>" +
          (gerer && x.contact ? '<span class="personne-detail personne-contact">' + esc(x.contact) + "</span>" : "");
        return gerer
          ? '<li><a class="personne personne--lien" id="personne-' + esc(x.id) + '" href="#personne/' + esc(x.id) + '">' + contenu + "</a></li>"
          : '<li><div class="personne" id="personne-' + esc(x.id) + '">' + contenu + "</div></li>";
      }).join("") + "</ul>" +
      '<p class="discret note-bas">' + esc(gerer ? M("contactsReserves") : M("reserveGestion")) + "</p>";
    return { titre: M("personnes"), onglet: "groupe", html: html };
  }

  function optionsRoles(g) {
    var aides = M("rolesAide");
    return Gr.ROLES[g.sorte].map(function (r) { return { valeur: r, titre: nomRole(r), detail: aides[r] }; });
  }

  function ecranPersonne(id) {
    var g = G();
    var nouvelle = id === "nouvelle";
    var x = nouvelle ? null : Gr.trouverPersonne(g, id);
    var html = retour("#personnes", M("personnes"));
    if (!nouvelle && !x) {
      return { titre: M("personnes"), onglet: "groupe", html: html + entete(g.nom, M("personnes")) + etatVide("chemin", M("personneIntrouvable"), "") };
    }
    if (!gere()) {
      if (nouvelle) { return ecranPersonnes(); }
      html += entete(g.nom, Gr.nomComplet(x), esc(nomRole(x.role) + (x.fonction ? " · " + x.fonction : ""))) +
        '<p>' + esc(ligneEquipes(g, x)) + "</p>" +
        '<p class="discret note-bas">' + esc(M("reserveGestion")) + "</p>";
      return { titre: Gr.nomComplet(x), onglet: "groupe", html: html };
    }
    var v = function (k) { return x ? ' value="' + esc(x[k] || "") + '"' : ""; };
    html += entete(g.nom, nouvelle ? M("ajouterUnePersonne") : Gr.nomComplet(x)) + bandeauMessage() +
      '<form class="form-personne" data-personne="' + (x ? esc(x.id) : "") + '" novalidate>' +
      champ("prenom", M("champPrenom"), 'autocomplete="off" autocapitalize="words" maxlength="40"' + v("prenom"), "") +
      champ("nom", M("champNom"), 'autocomplete="off" autocapitalize="words" maxlength="40"' + v("nom"), "") +
      champ("contact", M("champContact"), 'autocomplete="off" inputmode="email" autocapitalize="off" spellcheck="false"' + v("contact"),
        M("champContactAide")) +
      choix("role", M("champRole"), optionsRoles(g), [x ? x.role : "membre"]) +
      '<p class="erreur-generale" role="alert"></p>' +
      '<button type="submit" class="bouton bouton--principal">' + esc(nouvelle ? M("ajouterLaPersonne") : M("enregistrerLesChangements")) + "</button>" +
      (nouvelle
        ? '<a class="lien-suite" href="#personnes">' + esc(M("voirLaListe")) + "</a>"
        : '<button type="button" class="lien-bouton lien-bouton--alerte" data-retirer="' + esc(x.id) + '">' + esc(M("retirerLaPersonne")) + "</button>") +
      "</form>";
    return { titre: nouvelle ? M("ajouterUnePersonne") : Gr.nomComplet(x), onglet: "groupe", html: html, champ: nouvelle ? "prenom" : null };
  }

  var TEXTES_PERSONNE = function () {
    return {
      "prenom:vide": M("erreurPrenomVide"), "prenom:long": M("erreurTropLong"), "nom:long": M("erreurTropLong"),
      contact: M("erreurContact"), role: M("erreurRole")
    };
  };

  function envoyerPersonne(form) {
    if (!gere()) { return; }
    var g = G();
    var id = form.getAttribute("data-personne");
    var saisie = {
      prenom: form.elements.prenom.value, nom: form.elements.nom.value,
      contact: form.elements.contact.value, role: valeurRadio(form, "role")
    };
    erreurGenerale(form, "");
    // Demande 018, essai 3 : quitter soi-même le bureau retire la case et le champ des actions dont on n'est pas référent.
    if (id === moi().id && Gr.gestionnaires(g).length > 1 && refuserPourCommentaire(form, function (a) {
      return !Ev.peutChangerEtat(g, { id: id, role: saisie.role }, a);
    })) { return; }
    // Demande 025 : quitter soi-même le bureau ferait perdre l'action commencée dans un compte rendu.
    if (id === moi().id && Gr.gestionnaires(g).length > 1 && saisie.role !== "bureau" && (refuserPourActionCommencee(form) || refuserPourRemarque(form))) { return; }
    var r = id ? Gr.modifierPersonne(g, id, saisie) : Gr.ajouterPersonne(g, saisie);
    if (montrerErreurs(form, ["prenom", "nom", "contact", "role"], r.erreurs || {}, TEXTES_PERSONNE())) { return; }
    if (r.raison === "dernier-gestionnaire") { erreurGenerale(form, M("dernierGestionnaire")); return; }
    if (!r.ok) { return; }
    sauver();
    remplirDemo();
    if (id) {
      message = M("personneModifiee", { nom: Gr.nomComplet(r.personne) });
      aller("#personnes");
    } else {
      // On reste sur le formulaire, vide, pour enchaîner la personne suivante.
      message = M("personneAjoutee", { nom: Gr.nomComplet(r.personne) });
      aller("#personne/nouvelle");
    }
  }

  function retirerPersonne(bouton) {
    var g = G();
    var x = Gr.trouverPersonne(g, bouton.getAttribute("data-retirer"));
    if (!x || !gere()) { return; }
    var form = bouton.closest("form");
    if (Gr.gestionnaires(g).length <= 1 && Gr.peutGerer(g, x)) { erreurGenerale(form, M("dernierGestionnaire")); return; }
    erreurGenerale(form, "");
    // Demande 018, essai 3 : se retirer soi-même fait disparaître tous ses champs.
    if (x.id === moi().id && refuserPourCommentaire(form, function () { return true; })) { return; }
    if (x.id === moi().id && (refuserPourActionCommencee(form) || refuserPourRemarque(form))) { return; }
    confirmer(M("confirmerRetrait", { nom: Gr.nomComplet(x) }), M("fenetreRetirerPersonne"), function () {
      var r = Gr.retirerPersonne(g, x.id);
      if (!r.ok) { erreurGenerale(form, M("dernierGestionnaire")); return; }
      // Demande 021 : ses inscriptions de volontaire ne tenaient qu'à sa fiche, elles partent avec elle.
      if (g.evenements) { L.retirerInscriptionsDe(g, x.id); }
      sauver();
      remplirDemo();
      message = M("personneRetiree", { nom: Gr.nomComplet(x) });
      aller(gere() ? "#personnes" : hrefGroupe());
    });
  }

  // ---------- Équipes ----------

  function apercuNoms(g, e) {
    var noms = Gr.membresEquipe(g, e).map(function (p) { return p.prenom; });
    if (!noms.length) { return M("equipeVide"); }
    return noms.length > 4 ? noms.slice(0, 4).join(", ") + " " + M("etAutres", { n: noms.length - 4 }) : noms.join(", ");
  }

  function ecranEquipes() {
    var g = G(), gerer = gere();
    var liste = Gr.equipes(g);
    var html = retour(hrefGroupe(), M("ongletGroupe")) + entete(g.nom, M("equipes"), esc(Mn("nEquipes", liste.length))) + bandeauMessage() +
      (gerer ? '<a class="bouton bouton--principal" id="creer-equipe" href="#equipe/nouvelle">' + esc(M("creerUneEquipe")) + "</a>" : "");
    if (!liste.length) {
      html += '<div class="section">' + etatVide("panneau", M("aucuneEquipe"), esc(M("aucuneEquipeAide"))) + "</div>";
    } else {
      html += '<div class="section">' + liste.map(function (e) {
        return '<a class="carte" id="equipe-' + esc(e.id) + '" href="#equipe/' + esc(e.id) + '">' +
          '<span class="carte-titre">' + esc(nomEquipe(e)) + "</span>" +
          '<span class="carte-quand">' + esc(Mn("nPersonnes", e.personnes.length)) + "</span>" +
          '<span class="carte-infos">' + esc(apercuNoms(g, e)) + "</span></a>";
      }).join("") + "</div>";
    }
    if (!gerer) { html += '<p class="discret note-bas">' + esc(M("reserveGestion")) + "</p>"; }
    return { titre: M("equipes"), onglet: "groupe", html: html };
  }

  function ecranEquipe(id) {
    var g = G();
    var nouvelle = id === "nouvelle";
    var e = nouvelle ? null : Gr.trouverEquipe(g, id);
    var html = retour("#equipes", M("equipes"));
    if (!nouvelle && !e) {
      return { titre: M("equipes"), onglet: "groupe", html: html + entete(g.nom, M("equipes")) + etatVide("chemin", M("equipeIntrouvable"), "") };
    }
    if (nouvelle && !gere()) { return ecranEquipes(); }
    if (!nouvelle && (e.bureau || !gere())) {
      var membres = Gr.membresEquipe(g, e);
      html += entete(g.nom, nomEquipe(e), esc(Mn("nPersonnes", membres.length))) +
        (membres.length
          ? '<ul class="membres">' + membres.map(function (p) {
            return '<li><span class="membre-nom">' + esc(Gr.nomComplet(p)) + "</span>" +
              '<span class="membre-role">' + esc(p.fonction || nomRole(p.role)) + "</span></li>";
          }).join("") + "</ul>"
          : etatVide("calme", M("equipeVide"), "")) +
        '<p class="discret note-bas">' + esc(e.bureau ? M("equipeBureauNote") : M("reserveGestion")) + "</p>";
      return { titre: nomEquipe(e), onglet: "groupe", html: html };
    }
    var options = Gr.personnesTriees(g).map(function (p) { return { valeur: p.id, titre: Gr.nomComplet(p) }; });
    html += entete(g.nom, nouvelle ? M("creerUneEquipe") : e.nom) +
      '<form class="form-equipe" data-equipe="' + (e ? esc(e.id) : "") + '" novalidate>' +
      champ("nom-equipe", M("champNomEquipe"), 'autocomplete="off" autocapitalize="sentences" maxlength="40"' + (e ? ' value="' + esc(e.nom) + '"' : ""), "") +
      choix("membres", M("champMembresEquipe"), options, e ? e.personnes : [], "checkbox", "choix--liste") +
      '<p class="erreur-generale" role="alert"></p>' +
      '<button type="submit" class="bouton bouton--principal">' + esc(nouvelle ? M("creerLEquipe") : M("enregistrerLEquipe")) + "</button>" +
      (nouvelle ? "" : '<button type="button" class="lien-bouton lien-bouton--alerte" data-supprimer-equipe="' + esc(e.id) + '">' + esc(M("supprimerLEquipe")) + "</button>") +
      "</form>";
    return { titre: nouvelle ? M("creerUneEquipe") : e.nom, onglet: "groupe", html: html, champ: nouvelle ? "nom-equipe" : null };
  }

  function envoyerEquipe(form) {
    if (!gere()) { return; }
    var g = G();
    var id = form.getAttribute("data-equipe");
    var saisie = {
      nom: form.elements["nom-equipe"].value,
      personnes: Array.prototype.map.call(form.querySelectorAll('input[name="membres"]:checked'), function (c) { return c.value; })
    };
    var r = id ? Gr.modifierEquipe(g, id, saisie) : Gr.creerEquipe(g, saisie);
    var erreurs = r.erreurs ? { "nom-equipe": r.erreurs.nom } : {};
    if (montrerErreurs(form, ["nom-equipe"], erreurs, { "nom-equipe:vide": M("erreurNomEquipeVide"), "nom-equipe:long": M("erreurTropLong") })) { return; }
    if (!r.ok) { return; }
    sauver();
    message = M(id ? "equipeModifiee" : "equipeCreee", { nom: r.equipe.nom });
    aller("#equipes");
  }

  function supprimerEquipe(bouton) {
    var g = G();
    var e = Gr.trouverEquipe(g, bouton.getAttribute("data-supprimer-equipe"));
    if (!e || e.bureau || !gere()) { return; }
    confirmer(M("confirmerSuppressionEquipe", { nom: e.nom }), M("fenetreSupprimerEquipe"), function () {
      Gr.supprimerEquipe(g, e.id);
      sauver();
      message = M("equipeSupprimee", { nom: e.nom });
      aller("#equipes");
    });
  }

  // ---------- Demande 028 : la fiche de l'association et le dossier de passation (#association/…) ----------
  // Association seulement, et le bureau seul : pour les autres, ni carte, ni écran ; l'adresse tapée ouvre la page de l'association.
  // Chaque geste est contrôlé une seconde fois par les règles (js/passation.js).

  function carteFiche(id, href, titre, phrase) {
    return !Pa.peutVoir(G(), moi()) ? "" : '<a class="carte" id="carte-' + id + '" href="' + href + '"><span class="carte-etiquette">' + esc(M(titre)) + "</span>" +
      '<span class="carte-titre">' + esc(M(phrase)) + "</span></a>";
  }

  function ecranAssociation(sous, reste, plus) {
    if (Pa.peutVoir(G(), moi()) && !plus) {
      if (sous === "cadre" && !reste) { return ecranCadre(); }
      if (sous === "cadre" && reste === "modifier") { return ecranModifierCadre(); }
      if (sous === "passation" && !reste) { return ecranPassation(); }
      if (sous === "contacts" || sous === "acces") { return reste ? ecranLigne(sous, reste) : ecranLignes(sous); }
    }
    return ecranGroupe();
  }

  // ----- Le cadre administratif -----

  // « 000 000 000 00000 » ; ce qui n'est pas un SIRET s'écrit tel quel.
  function siretEcrit(siret) { return siret.replace(/^(\d{3})(\d{3})(\d{3})(\d{5})$/, "$1 $2 $3 $4"); }
  function regimes() { return [{ valeur: "loi1901", titre: M("regimeLoi1901") }, { valeur: "droitlocal", titre: M("regimeDroitLocal") }]; }

  // Les lignes remplies, pour l'écran et pour le dossier ; rien si tout est vide.
  function htmlCadre(c) {
    var regime = regimes().filter(function (r) { return r.valeur === c.regime; })[0];
    var date = function (le) { return le ? jourEcrit(le, fmtJourMoisLong) : ""; };
    var lignes = [["champRegime", regime ? regime.titre : ""], ["champNumeroInscription", c.inscription], ["champSiret", siretEcrit(c.siret)],
      ["champCreation", date(c.creation)], ["champDerniereAG", date(c.derniereAG)]].filter(function (x) { return x[1]; });
    return !lignes.length ? "" : '<ul class="fiche fiche--cadre">' + lignes.map(function (x) {
      return '<li><span class="fiche-cle">' + esc(M(x[0])) + "</span><span" + (x[0] === "champSiret" && /^\d{14}$/.test(c.siret) ? ' class="insecable"' : "") + ">" + esc(x[1]) + "</span></li>";
    }).join("") + "</ul>";
  }

  function ecranCadre() {
    var html = retour(hrefGroupe(), M("ongletGroupe")) + entete(G().nom, M("cadreTitre")) + bandeauMessage() +
      (htmlCadre(Pa.cadre(G(), moi())) || etatVide("panneau", M("cadreVide"), "")) +
      '<div class="section"><a class="bouton bouton--principal" id="modifier-cadre" href="#association/cadre/modifier">' + esc(M("modifierLeCadre")) + "</a></div>";
    return { titre: M("cadreTitre"), onglet: "groupe", html: html };
  }

  function valeurChamp(v) { return v ? ' value="' + esc(v) + '"' : ""; }

  function ecranModifierCadre() {
    var c = Pa.cadre(G(), moi()), max = 'max="' + esc(Ev.ecrireDate(L.aujourdhui())) + '"';
    var html = retour("#association/cadre", M("cadreTitre")) + entete(G().nom, M("modifierLeCadre")) +
      '<form class="form-cadre" novalidate>' +
      choix("regime", M("champRegime"), regimes(), [c.regime]) +
      champ("inscription", M("champNumeroInscription"), 'autocomplete="off" autocapitalize="characters" spellcheck="false"' + valeurChamp(c.inscription), "") +
      champ("siret", M("champSiret"), 'autocomplete="off" inputmode="numeric"' + valeurChamp(siretEcrit(c.siret)), "") +
      champ("creation", M("champCreation"), max + valeurChamp(c.creation), "", "date") +
      champ("derniere-ag", M("champDerniereAG"), max + valeurChamp(c.derniereAG), "", "date") +
      '<button type="submit" class="bouton bouton--principal">' + esc(M("enregistrerLeCadre")) + "</button></form>";
    return { titre: M("modifierLeCadre"), onglet: "groupe", html: html };
  }

  // Une date à moitié tapée n'est pas une date vide : elle est refusée, rien n'est effacé.
  function dateTapee(c) { return c.validity.badInput ? "?" : c.value; }

  function envoyerCadre(form) {
    var el = form.elements;
    var r = Pa.enregistrerCadre(G(), moi(), { regime: valeurRadio(form, "regime"), inscription: el.inscription.value, siret: el.siret.value,
      creation: dateTapee(el.creation), derniereAG: dateTapee(el["derniere-ag"]) });
    var e = r.erreurs || {};
    if (montrerErreurs(form, ["inscription", "siret", "creation", "derniere-ag"], { inscription: e.inscription, siret: e.siret, creation: e.creation, "derniere-ag": e.derniereAG }, {
      inscription: M("erreurLibelleLong"), siret: M("erreurSiret"), "creation:vide": M("erreurDateVide"), "derniere-ag:vide": M("erreurDateVide"),
      creation: M("erreurDateAVenir"), "derniere-ag": M("erreurDateAVenir")
    })) { return; }
    if (!r.ok) { rendre({ focus: true }); return; } // droits perdus entre-temps
    sauver();
    message = M("cadreEnregistre");
    aller("#association/cadre");
  }

  // ----- Les deux listes : contacts et contrats, accès et documents -----

  // Pour chaque liste : ses mots, et ses champs dans l'ordre (la clé de la règle, le mot, l'aide, les attributs, la sorte de champ).
  var LISTES_FICHE = {
    contacts: { titre: "contactsTitre", vide: "contactsVide", ajouter: "ajouterUnContact", creer: "ajouterLeContact", enregistrer: "enregistrerLeContact", erreur: "erreurContactQui", champs: [
      ["qui", "champContactQui", "champContactQuiAide"], ["pourquoi", "champContactPourquoi"],
      ["joindre", "champContact", "", 'inputmode="email" autocapitalize="off" spellcheck="false"'], ["fin", "champContactEcheance", "", "", "date"]] },
    acces: { titre: "accesTitre", vide: "accesVide", ajouter: "ajouterUnAcces", creer: "ajouterCetteLigne", enregistrer: "enregistrerCetteLigne", erreur: "erreurAccesQuoi", champs: [
      ["quoi", "champAccesQuoi", "champAccesQuoiAide"], ["ou", "champAccesOu"], ["detenteur", "champAccesQui"]] }
  };
  function astuceAcces(liste) { return liste === "acces" ? '<p class="astuce">' + esc(M("accesAide")) + "</p>" : ""; }

  // Tout ce qui est rempli dans une ligne, pour la liste et pour le dossier.
  function htmlLigneFiche(liste, x) {
    var details = liste === "contacts"
      ? [x.pourquoi, x.joindre, x.fin ? M("contactEcheance", { date: jourEcrit(x.fin, fmtJourMoisLong) }) : ""]
      : [x.ou, x.detenteur ? M("accesDetenuPar", { nom: x.detenteur }) : ""];
    return '<span class="personne-nom">' + esc(Pa.nom(liste, x)) + "</span>" + details.filter(Boolean).map(function (d) {
      return '<span class="personne-detail' + (liste === "contacts" && d === x.joindre ? " personne-contact" : "") + '">' + esc(d) + "</span>";
    }).join("");
  }

  // Aucun champ sur cet écran : supprimer une ligne n'y fait perdre aucun texte.
  function ecranLignes(liste) {
    var m = LISTES_FICHE[liste], lignes = Pa.lignes(G(), moi(), liste), ici = "#association/" + liste;
    var html = retour(hrefGroupe(), M("ongletGroupe")) + entete(G().nom, M(m.titre)) + astuceAcces(liste) + bandeauMessage() +
      '<a class="bouton bouton--principal" id="ajouter-ligne" href="' + ici + '/nouveau">' + esc(M(m.ajouter)) + "</a>" +
      (lignes.length ? '<ul class="personnes lignes-fiche">' + lignes.map(function (x) {
        return '<li><a class="personne personne--lien" id="ligne-' + esc(x.id) + '" href="' + ici + "/" + esc(x.id) + '">' + htmlLigneFiche(liste, x) + "</a>" +
          '<button type="button" class="lien-bouton lien-bouton--ligne" data-supprimer-ligne="' + esc(x.id) + '" data-liste="' + liste + '" aria-describedby="ligne-' + esc(x.id) + '">' + esc(M("supprimerCetteLigne")) + "</button></li>";
      }).join("") + "</ul>" : etatVide("panneau", M(m.vide), ""));
    return { titre: M(m.titre), onglet: "groupe", html: html };
  }

  function ecranLigne(liste, id) {
    var m = LISTES_FICHE[liste], nouvelle = id === "nouveau", x = nouvelle ? {} : Pa.trouver(G(), moi(), liste, id);
    if (!x) { message = M("ligneIntrouvable"); return ecranLignes(liste); }
    var titre = nouvelle ? M(m.ajouter) : Pa.nom(liste, x);
    var html = retour("#association/" + liste, M(m.titre)) + entete(G().nom, titre) + astuceAcces(liste) + bandeauMessage() +
      '<form class="form-ligne-fiche" data-liste="' + liste + '" data-ligne="' + (nouvelle ? "" : esc(x.id)) + '" novalidate>' +
      m.champs.map(function (c) {
        return champ("fiche-" + c[0], M(c[1]), (c[4] ? "" : 'autocomplete="off" ' + (c[3] || 'autocapitalize="sentences"')) + valeurChamp(x[c[0]]), c[2] ? M(c[2]) : "", c[4]);
      }).join("") +
      '<button type="submit" class="bouton bouton--principal">' + esc(M(nouvelle ? m.creer : m.enregistrer)) + "</button>" +
      (nouvelle ? '<a class="lien-suite" href="#association/' + liste + '">' + esc(M("voirLaListe")) + "</a>" : "") + "</form>";
    return { titre: titre, onglet: "groupe", html: html, champ: nouvelle ? "fiche-" + m.champs[0][0] : null };
  }

  var ligneAjouteeA = 0; // deux touchers de suite sur « Ajouter… » : le second, sur le formulaire vidé, ne dit pas qu'il est vide
  function envoyerLigneFiche(form) {
    var liste = form.getAttribute("data-liste"), id = form.getAttribute("data-ligne"), m = LISTES_FICHE[liste], saisie = {}, erreurs = {};
    m.champs.forEach(function (c) { var el = form.elements["fiche-" + c[0]]; saisie[c[0]] = c[4] ? dateTapee(el) : el.value; });
    if (!id && Date.now() - ligneAjouteeA < 600 && m.champs.every(function (c) { return !saisie[c[0]]; })) { return; }
    var r = Pa.enregistrerLigne(G(), moi(), liste, id, saisie);
    Object.keys(r.erreurs || {}).forEach(function (k) { erreurs["fiche-" + k] = r.erreurs[k]; });
    var textes = { "fiche-joindre:invalide": M("erreurContact"), "fiche-fin": M("erreurDateVide") };
    m.champs.forEach(function (c) { textes["fiche-" + c[0] + ":long"] = M("erreurLibelleLong"); });
    textes["fiche-" + m.champs[0][0] + ":vide"] = M(m.erreur);
    if (montrerErreurs(form, m.champs.map(function (c) { return "fiche-" + c[0]; }), erreurs, textes)) { return; }
    if (r.raison === "introuvable") { message = M("ligneIntrouvable"); aller("#association/" + liste); return; }
    if (!r.ok) { rendre({ focus: true }); return; } // droits perdus entre-temps
    sauver();
    message = M(id ? "ligneEnregistree" : "ligneAjoutee", { nom: r.nom });
    if (!id) { ligneAjouteeA = Date.now(); }
    // Après un ajout, le formulaire se vide pour la ligne suivante.
    aller("#association/" + liste + (id ? "" : "/nouveau"));
  }

  function supprimerLigneFiche(bouton) {
    var liste = bouton.getAttribute("data-liste"), x = Pa.trouver(G(), moi(), liste, bouton.getAttribute("data-supprimer-ligne"));
    var dire = function (phrase) { message = phrase; aller("#association/" + liste); };
    if (!Pa.peutVoir(G(), moi())) { return; }
    if (!x) { dire(M("ligneIntrouvable")); return; }
    confirmer(M("confirmerSuppressionLigne", { nom: Pa.nom(liste, x) }), M("fenetreSupprimerLigne"), function () {
      var r = Pa.supprimerLigne(G(), moi(), liste, x.id);
      if (r.ok) { sauver(); }
      dire(r.ok ? M("ligneSupprimee", { nom: r.nom }) : M("ligneIntrouvable"));
    });
  }

  // ----- Le dossier -----
  // Une seule page, sans repli : le papier est l'écran, en A4 portrait. Une partie vide n'y figure pas.

  function ecranPassation() {
    var g = G(), d = Pa.dossier(g, moi());
    var partie = function (titre, html) { return html ? '<section class="section"><h2 class="section-titre">' + esc(M(titre)) + "</h2>" + html + "</section>" : ""; };
    var lignes = function (liste) {
      return !d[liste].length ? "" : '<ul class="personnes">' + d[liste].map(function (x) { return '<li><div class="personne">' + htmlLigneFiche(liste, x) + "</div></li>"; }).join("") + "</ul>";
    };
    var evenement = function (e, html) {
      return '<div class="dossier-evenement"><h3 class="carte-titre">' + esc(e.titre) + '</h3><p class="discret">' + esc(dateEvenementLongue(e) + " " + L.dateEvenement(e).getFullYear()) + "</p>" + html + "</div>";
    };
    var html = retour(hrefGroupe(), M("ongletGroupe")) +
      entete(g.nom, M("passationTitre"), [g.ecole, g.ville, fmtJourMoisLong.format(L.aujourdhui())].filter(Boolean).map(esc).join(" · ")) +
      '<p class="avertissement">' + esc(M("passationAvertissement")) + "</p>" +
      '<button type="button" class="bouton bouton--principal" data-imprimer-dossier>' + esc(M("imprimerLeDossier")) + "</button>" +
      '<div class="dossier">' + partie("cadreTitre", htmlCadre(d.cadre)) +
      partie("equipeBureau", '<ul class="membres">' + d.bureau.map(function (p) {
        return '<li><span class="membre-nom">' + esc(Gr.nomComplet(p)) + '</span><span class="membre-role">' + esc(p.fonction || nomRole(p.role)) + "</span></li>";
      }).join("") + "</ul>") +
      partie("contactsTitre", lignes("contacts")) + partie("accesTitre", lignes("acces")) +
      partie("passationEvenements", d.evenements.map(function (e) {
        var remarques = Ev.remarques(g, moi(), e);
        return evenement(e, !remarques.length ? "" : '<ul class="regles">' + remarques.map(function (x) { return "<li>" + esc(x.texte) + "</li>"; }).join("") + "</ul>");
      }).join("")) +
      partie("passationActions", d.actions.map(function (x) {
        return evenement(x.evenement, '<ul class="actions">' + x.actions.map(function (a) {
          var quand = a.sansDate ? M("echeanceSansDate") : M("actionDecideePourLe", { jour: fmtJourMoisAnnee.format(L.dateLimite(a, x.evenement)).replace(/ /g, " ") });
          return '<li class="action action--ligne"><div class="action-texte"><p class="action-libelle">' + esc(a.libelle) + '</p><p class="action-meta">' +
            metaSuivie([L.estAPrendre(a) ? aPrendreEcrit() : nomsEcrits(a, 0), esc(quand)].filter(Boolean)) + "</p></div></li>";
        }).join("") + "</ul>");
      }).join("")) + "</div>";
    return { titre: M("passationTitre"), onglet: "groupe", html: html, apres: function () { poserFormat("@page { size: A4 portrait; margin: 15mm; }"); } };
  }

  // ---------- Demande 025 : les réunions et leurs comptes rendus ----------
  // Association seulement, et le bureau seul : pour les autres, ni carte, ni lien, ni écran. Chaque geste est contrôlé une seconde fois par les
  // règles (js/reunions.js). Le texte d'un chapitre n'est jamais gardé ni relu comme du HTML (js/texte-riche.js).

  var fmtJourMoisLong = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" });
  var actionsCommencees = {};  // par réunion : l'action commencée (un texte tapé, pas encore ajouté), jusqu'à un rechargement de la page
  var chapitresOuverts = {};   // les chapitres dépliés, retrouvés ainsi au retour sur l'écran
  var chapitreVise = null;     // au prochain dessin d'un brouillon : { chapitre, note } ; note : la phrase d'après « Ajouter l'action »
  var curseurTexte = null;     // le dernier curseur posé dans une zone de texte enrichi : { zone, choix }
  var frappe = { minuteur: null, derniere: 0 };

  function hrefReunion(r, suite) { return "#reunion/" + esc(r.id) + (suite ? "/" + suite : ""); }
  function sorteReunion(r) { return M(r.sorte === "ag" ? "reunionAG" : "reunionBureau"); }
  function titreReunion(r) { return M("reunionDu", { sorte: sorteReunion(r), date: jourEcrit(r.date, fmtJourMoisLong) }); }
  function quandReunion(r) { return [r.heure ? heureLisible(r.heure) : "", r.lieu].filter(Boolean).join(" · "); }
  function etatReunion(r) { return M(r.etat === "valide" ? "compteRenduValide" : "compteRenduBrouillon"); }
  // La réunion de l'écran affiché, si cette personne peut la voir.
  function reunionAffichee() {
    var m = /^reunion\/([^/]+)/.exec(adresseActuelle());
    return m ? Re.trouver(G(), moi(), decodeURIComponent(m[1])) : null;
  }

  function carteReunions() {
    if (!Re.peutVoir(G(), moi())) { return ""; }
    return '<a class="carte" id="carte-reunions" href="#reunions"><span class="carte-etiquette">' + esc(M("reunions")) + "</span>" +
      '<span class="carte-titre">' + esc(Mn("nReunions", Re.reunions(G(), moi()).length)) + "</span></a>";
  }

  function ecranReunions() {
    var liste = Re.reunions(G(), moi());
    var html = retour(hrefGroupe(), M("ongletGroupe")) + entete(G().nom, M("reunions"), esc(Mn("nReunions", liste.length))) +
      '<a class="bouton bouton--principal" id="creer-reunion" href="#reunion/nouvelle">' + esc(M("creerUneReunion")) + "</a>" +
      '<div class="section">' + (liste.length ? liste.map(function (r) {
        return '<a class="carte" href="' + hrefReunion(r) + '"><span class="carte-titre">' + esc(sorteReunion(r)) + "</span>" +
          '<span class="carte-quand">' + esc([majuscule(fmtLongAnnee.format(Ev.lireDate(r.date))), quandReunion(r)].filter(Boolean).join(" · ")) + "</span>" +
          '<span class="carte-infos">' + etiquette(etatReunion(r)) + "</span></a>";
      }).join("") : etatVide("panneau", M("aucuneReunion"), esc(M("aucuneReunionAide")))) + "</div>";
    return { titre: M("reunions"), onglet: "groupe", html: html };
  }

  // r : la réunion à modifier ; sans elle, une nouvelle. data-garde-saisie : un texte commencé ici est retrouvé au retour (voir garderBrouillon).
  function ecranFormReunion(r) {
    var valeur = function (v) { return v ? ' value="' + esc(v) + '"' : ""; }, titre = M(r ? "modifierLaReunion" : "creerUneReunion");
    var html = (r ? retour(hrefReunion(r), titreReunion(r)) : retour("#reunions", M("reunions"))) + entete(G().nom, titre) +
      '<form class="form-reunion" data-reunion="' + (r ? esc(r.id) : "") + '" data-garde-saisie novalidate>' +
      choix("sorte-reunion", M("champSorteReunion"), [{ valeur: "bureau", titre: M("reunionBureau") }, { valeur: "ag", titre: M("reunionAG") }], r ? [r.sorte] : []) +
      champ("date-reunion", M("champDateEvenement"), valeur(r ? r.date : Ev.ecrireDate(L.aujourdhui())), "", "date") +
      champ("heure-reunion", M("champDebutEvenement"), valeur(r && r.heure), "", "time") +
      champ("lieu-reunion", M("champLieuEvenement"), 'autocomplete="off" autocapitalize="sentences" maxlength="60"' + valeur(r && r.lieu), "") +
      '<button type="submit" class="bouton bouton--principal">' + esc(M(r ? "enregistrerLaReunion" : "creerLaReunion")) + "</button></form>";
    return { titre: titre, onglet: "groupe", html: html };
  }

  function envoyerReunion(form) {
    if (form.hasAttribute("data-envoye")) { return; } // deux touchers de suite : une seule réunion
    var id = form.getAttribute("data-reunion"), el = form.elements;
    var saisie = { sorte: valeurRadio(form, "sorte-reunion"), date: el["date-reunion"].value, heure: el["heure-reunion"].value, lieu: el["lieu-reunion"].value };
    var r = id ? Re.modifier(G(), moi(), id, saisie) : Re.creer(G(), moi(), saisie, { bureau: M("chapitresBureau"), ag: M("chapitresAG") });
    var e = r.erreurs || {};
    if (montrerErreurs(form, ["sorte-reunion", "date-reunion", "lieu-reunion"], { "sorte-reunion": e.sorte, "date-reunion": e.date, "lieu-reunion": e.lieu },
      { "sorte-reunion": M("erreurSorteReunion"), "date-reunion": M("erreurDateVide"), "lieu-reunion": M("erreurNomGroupeLong") })) { return; }
    if (!r.ok) { rendre({ focus: true }); return; }
    form.setAttribute("data-envoye", "");
    garderCompteRendu();
    if (!id) { chapitreVise = { chapitre: r.reunion.chapitres[0].id }; }
    aller("#reunion/" + r.reunion.id);
  }

  // ----- Enregistrer pendant la frappe -----
  // Le texte est dans l'état de l'application à chaque lettre, et dans le navigateur une demi-seconde après au plus tard, même sans pause ;
  // aussi dès qu'on quitte l'écran, l'appli ou la page. « Enregistré. » ne s'écrit que si le navigateur l'a vraiment fait.

  function garderCompteRendu() { aEnregistrer = true; return sauver(); }
  function ecritureEnCours() { return Date.now() - frappe.derniere < 400; }
  function compteRenduTape() {
    aEnregistrer = true;
    frappe.derniere = Date.now();
    majEnregistrement();
    if (!frappe.minuteur) { frappe.minuteur = setTimeout(finFrappe, 500); }
  }
  function finFrappe() {
    frappe.minuteur = null;
    if (aEnregistrer) { sauver(); } else { majEnregistrement(); }
    if (ecritureEnCours()) { frappe.minuteur = setTimeout(finFrappe, 500); }
  }
  function majEnregistrement() {
    var z = document.getElementById("etat-enregistrement");
    if (!z) { return; }
    var t = M(!enregistre ? "compteRenduPasEnregistre" : aEnregistrer || ecritureEnCours() ? "compteRenduEnCours" : "compteRenduEnregistre");
    z.className = enregistre ? "discret" : "texte-alerte pas-enregistre";
    if (enregistre) { z.removeAttribute("role"); } else { z.setAttribute("role", "alert"); }
    if (z.textContent !== t) { z.textContent = t; }
  }
  window.addEventListener("pagehide", function () { if (aEnregistrer) { sauver(); } });
  document.addEventListener("visibilitychange", function () { if (document.hidden && aEnregistrer) { sauver(); } });
  window.addEventListener("beforeunload", function (ev) {
    if (aEnregistrer && !sauver()) { ev.preventDefault(); ev.returnValue = ""; }
  });

  // Le même prototype ouvert dans un autre onglet du navigateur (« Voir l'action », par exemple) : chacun reprend ce que l'autre enregistre, pour
  // que le premier geste fait à côté n'efface pas le texte d'ici.
  window.addEventListener("storage", function (ev) {
    if (ev.key !== CLE || !ev.newValue || aEnregistrer) { return; }
    var lu = charger();
    lu.groupeActif = etat.groupeActif; // chaque onglet garde son groupe et sa personne
    lu.personneActive = etat.personneActive;
    etat = lu;
  });

  // ----- Lire un compte rendu : l'écran d'un compte rendu validé, et le papier -----

  function titreChapitre(r, c) { return M("chapitreNumerote", { n: r.chapitres.indexOf(c) + 1, titre: c.titre.trim() || M("chapitreSansTitre") }); }
  function enteteReunion(r) {
    var quand = quandReunion(r);
    return '<header class="entete"><p class="surtitre">' + esc(G().nom) + '</p><h1 tabindex="-1">' + esc(titreReunion(r)) + "</h1>" +
      (quand ? '<p class="sous-titre">' + esc(quand) + "</p>" : "") + '<p class="sous-titre etat-reunion--' + esc(r.etat) + '">' + etiquette(etatReunion(r)) + "</p></header>";
  }
  function htmlCompteRendu(r, papier) {
    return enteteReunion(r) + r.chapitres.map(function (c) {
      return '<section class="section chapitre-lu"><h2 class="section-titre">' + esc(titreChapitre(r, c)) + "</h2>" +
        (Tx.estVide(c.lignes) ? "" : '<div class="message-texte">' + Tx.html(c.lignes, true) + "</div>") + htmlDecisions(c, papier ? "papier" : "lecture") + "</section>";
    }).join("");
  }

  // Ce qui a été décidé ce jour-là, tel quel ; « Voir l'action » tant qu'elle existe. ou : "papier", "lecture" ou "brouillon".
  function htmlDecisions(c, ou) {
    return !c.decisions.length ? "" : '<ul class="actions decisions">' + c.decisions.map(function (d) {
      var e = L.trouverEvenement(G(), d.evenementId), a = e ? Ev.trouverAction(e, d.actionId) : null;
      var meta = [d.evenement, nomsEnPhrase(d.referents) || M("actionAPrendre"), d.date ? M("actionDecideePourLe", { jour: jourEcrit(d.date, fmtJourMoisAnnee) }) : M("echeanceSansDate")];
      var suite = (a && ou !== "papier" ? '<a class="lien-suite" href="' + hrefAction(a, e) + '">' + esc(M("voirLAction")) + "</a>" : "") +
        (ou === "brouillon" ? '<button type="button" class="lien-bouton lien-bouton--ligne" data-retirer-decision="' + esc(d.id) + '">' + esc(M("retirerDuCompteRendu")) + "</button>" : "");
      return '<li class="action action--ligne"><div class="action-texte"><p class="surtitre">' + esc(M("actionDecidee")) + '</p><p class="action-libelle">' + esc(d.libelle) + "</p>" +
        '<p class="action-meta">' + metaSuivie(meta.map(esc)) + "</p></div>" + (suite ? '<div class="suite-action">' + suite + "</div>" : "") + "</li>";
    }).join("") + "</ul>";
  }

  // ----- Le brouillon -----

  function htmlChapitre(r, c) {
    var id = esc(c.id), pastille = function (forme, cle) {
      return '<button type="button" class="choix-pastille" data-forme="' + forme + '" aria-pressed="false">' + esc(M(cle)) + "</button>";
    };
    return '<details class="repli chapitre" id="chapitre-' + id + '" data-chapitre="' + id + '"' + (chapitresOuverts[c.id] ? " open" : "") + ">" +
      '<summary><span class="repli-titres"><span class="repli-titre">' + esc(titreChapitre(r, c)) + "</span></span></summary>" +
      '<div class="repli-corps repli-corps--formulaire">' +
      champ("titre-" + id, M("champTitreChapitre"), 'data-titre-chapitre autocomplete="off" autocapitalize="sentences" value="' + esc(c.titre) + '"', "") +
      '<div class="champ"><p class="champ-nom" id="nom-texte-' + id + '">' + esc(M("champTexteChapitre")) + "</p>" +
      '<div class="choix-pastilles">' + pastille("bold", "mettreEnGras") + pastille("insertUnorderedList", "faireUneListe") + "</div>" +
      '<div class="texte-riche" id="champ-texte-' + id + '" contenteditable="true" role="textbox" aria-multiline="true" autocapitalize="sentences" aria-labelledby="nom-texte-' + id + '">' +
      Tx.html(c.lignes) + "</div></div>" + htmlDecisions(c, "brouillon") +
      '<p><a class="lien-suite" href="' + hrefReunion(r, "action") + '" data-decider>' + esc(M("ajouterUneAction")) + "</a></p>" +
      '<button type="button" class="lien-bouton lien-bouton--ligne" data-supprimer-chapitre' + (r.chapitres.length < 2 ? " hidden" : "") + ">" + esc(M("supprimerCeChapitre")) + "</button>" +
      "</div></details>";
  }

  function ecranBrouillon(r) {
    if (chapitreVise) { chapitresOuverts[chapitreVise.chapitre] = true; }
    var html = retour("#reunions", M("reunions")) + enteteReunion(r) + '<p id="etat-enregistrement"></p>' +
      '<p><a class="lien-suite" id="modifier-reunion" href="' + hrefReunion(r, "modifier") + '">' + esc(M("modifierLaReunion")) + "</a></p>" +
      '<div class="chapitres" id="chapitres">' + r.chapitres.map(function (c) { return htmlChapitre(r, c); }).join("") + "</div>" +
      '<div id="fin-brouillon"><button type="button" class="bouton bouton--secondaire" data-ajouter-chapitre>' + esc(M("ajouterUnChapitre")) + "</button>" +
      '<p class="erreur-generale" role="alert"></p><button type="button" class="bouton bouton--principal" data-valider-reunion>' + esc(M("validerLeCompteRendu")) + "</button></div>";
    return { titre: titreReunion(r), onglet: "groupe", html: html, apres: function () { majEnregistrement(); remplirFeuilleReunion(); viserChapitre(); } };
  }

  // Après « Créer la réunion » : le curseur dans le texte du premier chapitre. Après « Ajouter l'action » : sa phrase, sous l'action.
  function viserChapitre() {
    var v = chapitreVise, d = v && document.getElementById("chapitre-" + v.chapitre);
    chapitreVise = null;
    if (!d) { return; }
    if (!v.note) { d.querySelector(".texte-riche").focus({ preventScroll: true }); d.scrollIntoView({ block: "nearest" }); return; }
    d.querySelector(".decisions").insertAdjacentHTML("afterend", '<p class="message-ok" id="note-decision" role="status" tabindex="-1">' + esc(v.note) + "</p>");
    var note = document.getElementById("note-decision");
    note.focus({ preventScroll: true });
    note.scrollIntoView({ block: "center" });
  }

  function ecranReunion(id, sous, reste) {
    if (!Re.peutVoir(G(), moi()) || reste) { return introuvable(); }
    if (id === "nouvelle" && !sous) { return ecranFormReunion(null); }
    var r = Re.trouver(G(), moi(), id);
    if (!r || (sous && sous !== "modifier" && sous !== "action")) { return introuvable(); }
    if (sous && r.etat === "valide") { location.replace("#reunion/" + r.id); return null; }
    if (sous) { return sous === "modifier" ? ecranFormReunion(r) : ecranDecision(r); }
    if (r.etat !== "valide") { return ecranBrouillon(r); }
    return { titre: titreReunion(r), onglet: "groupe", html: retour("#reunions", M("reunions")) + htmlCompteRendu(r) +
      '<div class="section"><button type="button" class="bouton bouton--principal" data-imprimer-reunion>' + esc(M("imprimerLeCompteRendu")) + "</button>" +
      '<button type="button" class="bouton bouton--secondaire" data-rouvrir-reunion>' + esc(M("rouvrirLeCompteRendu")) + "</button></div>", apres: remplirFeuilleReunion };
  }

  // Le papier d'un compte rendu, brouillon ou validé ; refait au moment d'imprimer, avec la dernière lettre tapée.
  function remplirFeuilleReunion() {
    var r = /^reunion\/[^/]+$/.test(adresseActuelle()) ? reunionAffichee() : null;
    if (r) { poserFeuille(htmlCompteRendu(r, true), "feuille--texte", "@page { size: A4 portrait; margin: 15mm; }"); }
  }
  window.addEventListener("beforeprint", remplirFeuilleReunion);

  // Aucun geste ne redessine un autre chapitre : le texte, le curseur et « annuler la frappe » y restent.
  function majChapitres(r) {
    r.chapitres.forEach(function (c) {
      var d = document.getElementById("chapitre-" + c.id);
      if (!d) { return; }
      d.querySelector(".repli-titre").textContent = titreChapitre(r, c);
      d.querySelector("[data-supprimer-chapitre]").hidden = r.chapitres.length < 2;
    });
  }
  // Le chapitre où se trouve cet élément : { reunion, chapitre, bloc }.
  function chapitreDe(el) {
    var bloc = el.closest("[data-chapitre]"), r = bloc ? reunionAffichee() : null, c = r && Re.trouverChapitre(r, bloc.getAttribute("data-chapitre"));
    return c ? { reunion: r, chapitre: c, bloc: bloc } : null;
  }

  function suivreChapitre(zone) {
    var x = chapitreDe(zone);
    if (!x) { return; }
    var titre = zone.hasAttribute("data-titre-chapitre");
    if (!Re.ecrire(G(), moi(), x.reunion.id, x.chapitre.id, titre ? { titre: zone.value } : { lignes: Tx.lire(zone) }).ok) { return; }
    if (titre) { majChapitres(x.reunion); }
    compteRenduTape();
    montrerLigneEcrite(zone);
  }
  // Le navigateur n'enregistre pas : la phrase qui reste en haut de l'écran ne cache pas ce qu'on écrit.
  function montrerLigneEcrite(champ) {
    var phrase = document.querySelector(".pas-enregistre"), s = window.getSelection(), n = s.anchorNode, i = s.anchorOffset, r = champ.getClientRects();
    if (!phrase) { return; }
    if (champ.classList.contains("texte-riche")) {
      if (!n || n.nodeType !== 3 || !i) { return; } // une ligne encore vide : la lettre suivante la montrera
      var lettre = document.createRange();
      lettre.setStart(n, i - 1);
      lettre.setEnd(n, i);
      r = lettre.getClientRects();
    }
    var cache = r.length ? phrase.getBoundingClientRect().bottom + 8 - r[r.length - 1].top : 0;
    if (cache > 0) { window.scrollBy(0, -cache); }
  }

  function ajouterUnChapitre() {
    var r = reunionAffichee(), o = r ? Re.ajouterChapitre(G(), moi(), r.id) : { ok: false };
    if (!o.ok) { rendre({ focus: true }); return; }
    garderCompteRendu();
    chapitresOuverts[o.chapitre.id] = true;
    document.getElementById("chapitres").insertAdjacentHTML("beforeend", htmlChapitre(r, o.chapitre));
    majChapitres(r);
    habillerLiens();
    var d = document.getElementById("chapitre-" + o.chapitre.id);
    d.querySelector("[data-titre-chapitre]").focus({ preventScroll: true });
    d.scrollIntoView({ block: "center" });
  }

  // Un chapitre où la personne a écrit quelque chose (un texte, un titre à elle, une action) demande une confirmation.
  function supprimerUnChapitre(bouton) {
    var x = chapitreDe(bouton);
    if (!x) { return; }
    var c = x.chapitre, titre = c.titre.trim(), pose = M("chapitresBureau").concat(M("chapitresAG")).indexOf(titre) >= 0;
    var faire = function () {
      var voisin = x.bloc.nextElementSibling || x.bloc.previousElementSibling, dedans = x.bloc.contains(document.activeElement);
      if (!Re.supprimerChapitre(G(), moi(), x.reunion.id, c.id).ok) { rendre({ focus: true }); return; }
      garderCompteRendu();
      x.bloc.remove();
      majChapitres(x.reunion);
      if (dedans && voisin) { voisin.querySelector("summary").focus(); }
    };
    if (Tx.estVide(c.lignes) && !c.decisions.length && (!titre || pose)) { faire(); return; }
    confirmer(M(c.decisions.length ? "confirmerSuppressionChapitreActions" : "confirmerSuppressionChapitre", { titre: titre || M("chapitreSansTitre") }), M("fenetreSupprimerChapitre"), faire);
  }

  function retirerUneDecision(bouton) {
    var x = chapitreDe(bouton), id = bouton.getAttribute("data-retirer-decision");
    var d = x ? x.chapitre.decisions.filter(function (y) { return y.id === id; })[0] : null;
    if (!d) { return; }
    confirmer(M("confirmerRetraitCompteRendu", { libelle: d.libelle }), M("fenetreRetirerAction"), function () {
      if (!Re.retirerDecision(G(), moi(), x.reunion.id, x.chapitre.id, id).ok) { rendre({ focus: true }); return; }
      garderCompteRendu();
      var liste = x.bloc.querySelector(".decisions"), dedans = x.bloc.contains(document.activeElement), note = document.getElementById("note-decision");
      if (note) { note.remove(); }
      bouton.closest("li").remove();
      if (!liste.children.length) { liste.remove(); }
      if (dedans) { x.bloc.querySelector("[data-decider]").focus({ preventScroll: true }); }
    });
  }

  function validerReunion() {
    var r = reunionAffichee();
    if (!r || refuserPourActionCommencee(document.getElementById("fin-brouillon"), r)) { return; }
    if (!Re.valider(G(), moi(), r.id).ok) { rendre({ focus: true }); return; }
    // Le navigateur n'enregistre pas : rien n'est figé, et la phrase le dit en haut de l'écran.
    if (!garderCompteRendu()) { Re.rouvrir(G(), moi(), r.id); return; }
    rendre({ focus: true, neuf: true });
  }
  function rouvrirReunion() {
    var r = reunionAffichee();
    if (r && Re.rouvrir(G(), moi(), r.id).ok) { garderCompteRendu(); }
    rendre({ focus: true, neuf: true });
  }

  // ----- Le texte enrichi : le gras et la liste à puces, rien d'autre -----

  function zoneTexte(el) { return el && el.closest ? el.closest(".texte-riche") : null; }
  function majFormes() {
    Array.prototype.forEach.call(document.querySelectorAll("#vue [data-forme]"), function (b) {
      var zone = b.closest(".champ").querySelector(".texte-riche");
      b.setAttribute("aria-pressed", String(!!curseurTexte && curseurTexte.zone === zone && document.queryCommandState(b.getAttribute("data-forme"))));
    });
  }
  document.addEventListener("selectionchange", function () {
    var s = window.getSelection(), n = s.rangeCount ? s.anchorNode : null, zone = n && zoneTexte(n.nodeType === 1 ? n : n.parentElement);
    if (!zone || !zone.contains(s.focusNode)) { return; }
    curseurTexte = { zone: zone, choix: s.getRangeAt(0).cloneRange() };
    majFormes();
  });

  // Agit sur le texte choisi, ou sur ce qu'on va taper. Le curseur ne bouge pas : le navigateur le perd quand il fait une liste, on le remet.
  function mettreEnForme(bouton) {
    var zone = bouton.closest(".champ").querySelector(".texte-riche"), s = window.getSelection(), forme = bouton.getAttribute("data-forme"), gras = null;
    if (document.activeElement !== zone) {
      // Le navigateur garde en général le texte choisi quand le curseur passe sur un bouton ; sinon, le dernier noté.
      var avant = s.rangeCount && zone.contains(s.anchorNode) && zone.contains(s.focusNode) ? s.getRangeAt(0).cloneRange() : curseurTexte && curseurTexte.zone === zone ? curseurTexte.choix : null;
      zone.focus({ preventScroll: true });
      // Reposer le curseur fait oublier au navigateur un gras allumé ou éteint sans rien taper : le bouton le dit encore.
      if (avant) { gras = bouton.closest(".champ").querySelector('[data-forme="bold"]').getAttribute("aria-pressed") === "true"; s.removeAllRanges(); s.addRange(avant); } else { s.selectAllChildren(zone); s.collapseToEnd(); }
    }
    document.execCommand("styleWithCSS", false, false);
    if (forme === "insertUnorderedList") { faireListe(zone, s, gras === null ? document.queryCommandState("bold") : gras); } else { document.execCommand(forme); }
    majFormes();
  }

  // Toutes les lignes choisies deviennent des puces ; si elles le sont déjà toutes, elles redeviennent des lignes. Une ligne à la fois : sur un choix
  // mêlé, le navigateur échange les deux.
  // gras : le gras d'avant. Faire une liste déplace le curseur, et le navigateur reprend alors le gras de la lettre d'avant : il est remis.
  function faireListe(zone, s, gras) {
    var remettre = function () {
      if (s.isCollapsed && document.queryCommandState("bold") !== gras) { document.execCommand("bold"); }
    };
    var de = Tx.position(zone, s.anchorNode, s.anchorOffset), a = Tx.position(zone, s.focusNode, s.focusOffset);
    if (!de || !a) { return; }
    var poser = function (x, y) { x = Tx.lieu(zone, x); y = Tx.lieu(zone, y); s.setBaseAndExtent(x[0], x[1], y[0], y[1]); };
    var premiere = Math.min(de.ligne, a.ligne), choisies = Tx.lire(zone).slice(premiere, Math.max(de.ligne, a.ligne) + 1);
    var toutes = choisies.every(function (l) { return l.puce; });
    if (!choisies.length) { document.execCommand("insertUnorderedList"); remettre(); return; }
    choisies.forEach(function (l, i) {
      if (!!l.puce !== toutes) { return; }
      poser({ ligne: premiere + i, lettre: 0 }, { ligne: premiere + i, lettre: 0 });
      document.execCommand("insertUnorderedList");
    });
    poser(de, a);
    remettre();
  }

  // Ce qui entre dans la zone : des lettres et des retours à la ligne. Un texte collé perd tout le reste ; un texte déposé à la souris et les
  // autres mises en forme du navigateur (italique, souligné, lien…) sont refusés.
  function collerTexte(ev) {
    var zone = zoneTexte(ev.target);
    if (!zone) { return; }
    ev.preventDefault();
    var d = ev.clipboardData, t = d ? d.getData("text/plain") : "";
    // Un logiciel qui ne donne que du HTML : ses mots sont lus dans un document à part, où rien ne s'exécute ni ne se charge.
    if (!t && d && d.getData("text/html")) { t = Tx.brut(Tx.lire(new DOMParser().parseFromString(d.getData("text/html"), "text/html").body)); }
    if (t) { document.execCommand("insertText", false, t.replace(/\r\n?/g, "\n")); }
  }
  document.addEventListener("paste", collerTexte);
  ["drop", "dragstart"].forEach(function (nom) {
    document.addEventListener(nom, function (ev) { if (zoneTexte(ev.target.nodeType === 1 ? ev.target : ev.target.parentElement)) { ev.preventDefault(); } });
  });
  document.addEventListener("beforeinput", function (ev) {
    if (zoneTexte(ev.target) && /^(format(?!Bold)|insertFrom(Paste|Drop)|insertLink|insertHorizontalRule|insertOrderedList)/.test(ev.inputType)) { ev.preventDefault(); }
  });
  // Si le navigateur ajoute de lui-même autre chose que du gras et des puces (une couleur, une taille), la zone est réécrite, curseur compris.
  function suivreTexte(zone, ev) {
    suivreChapitre(zone);
    if (ev.isComposing || !zone.querySelector("[style], [class]:not(.regles), :not(div):not(p):not(br):not(b):not(strong):not(ul):not(li)")) { return; }
    var s = window.getSelection(), p = s.rangeCount ? Tx.position(zone, s.focusNode, s.focusOffset) : null;
    zone.innerHTML = Tx.html(Tx.lire(zone));
    if (p) { var x = Tx.lieu(zone, p); s.collapse(x[0], x[1]); }
  }

  // ----- Ajouter une action -----

  // Un texte tapé, pas encore ajouté. Des espaces seuls ne comptent pas.
  function actionCommencee(r) {
    var x = actionsCommencees[r.id];
    return !!x && !!((x.libelle || "").trim() || (x.referents.indexOf("tous") < 0 && (x.exterieur || "").trim()));
  }
  // « Ajoutez ou effacez d'abord l'action commencée. » et le lien pour la reprendre, au-dessus du bouton du bloc. r : cette réunion seulement ;
  // sans elle, toutes celles du groupe (quitter soi-même le bureau ou l'association).
  function refuserPourActionCommencee(bloc, r) {
    var trouvee = Re.reunions(G(), moi()).filter(function (x) { return (!r || x === r) && x.etat !== "valide" && actionCommencee(x); })[0];
    if (!trouvee) { return false; }
    direRefus(bloc, M("actionCommenceeDAbord"), hrefReunion(trouvee, "action"), M("reprendreLAction"));
    return true;
  }

  function ecranDecision(r) {
    var x = actionsCommencees[r.id] || { referents: [] }, evenements = L.evenementsAVenir(G()), aucun = !evenements.length;
    var html = retour(hrefReunion(r), titreReunion(r)) + entete(G().nom, M("ajouterUneAction"));
    if (aucun && !actionCommencee(r)) {
      return { titre: M("ajouterUneAction"), onglet: "groupe", html: html + etatVide("calme", M("aucunEvenementPourAction"), "") };
    }
    var valeur = function (v) { return v ? ' value="' + esc(v) + '"' : ""; }, tous = x.referents.indexOf("tous") >= 0;
    html += '<form class="form-decision" data-reunion="' + esc(r.id) + '" novalidate>' +
      champ("libelle-action", M("champLibelleAction"), 'autocomplete="off" autocapitalize="sentences" maxlength="80"' + valeur(x.libelle), M("champLibelleActionAide")) +
      choix("evenement-action", M("msgChampEvenement"), evenements.map(function (e) { return { valeur: e.id, titre: e.titre, detail: dateEvenementLongue(e) }; }), [x.evenement], "radio", "choix--liste") +
      choixPlusieurs("referent", M("champReferent"), M("champReferentAide"), sectionsReferent(null).sections, x.referents, false, {
        texte: tous ? "" : x.exterieur,
        html: '<div class="zone-exterieur" id="zone-exterieur"' + (tous ? " hidden" : "") + ">" + champ("referent-exterieur", M("champReferentExterieur"),
          'autocomplete="off" autocapitalize="none" maxlength="' + Ev.LIMITE_EXTERIEUR + '"' + valeur(x.exterieur), M("champReferentExterieurAide")) + "</div>"
      }) +
      champ("date-limite", M("champDateLimiteFacultatif"), valeur(x.date), "", "date") +
      '<button type="submit" class="bouton bouton--principal">' + esc(M("ajouterLAction")) + "</button></form>";
    return { titre: M("ajouterUneAction"), onglet: "groupe", html: html, champ: "libelle-action", apres: function () {
      if (aucun) { document.getElementById("erreur-evenement-action").textContent = M("aucunEvenementPourAction"); }
    } };
  }

  // À chaque lettre et à chaque choix : l'action commencée est retenue, pour le chapitre d'où on vient.
  function retenirAction(form) {
    var el = form.elements, x = actionsCommencees[form.getAttribute("data-reunion")] || {};
    x.libelle = el["libelle-action"].value;
    x.evenement = valeurRadio(form, "evenement-action");
    x.referents = Array.prototype.map.call(form.querySelectorAll('input[name="referent"]:checked'), function (c) { return c.value; });
    x.exterieur = el["referent-exterieur"].value;
    x.date = el["date-limite"].value;
    actionsCommencees[form.getAttribute("data-reunion")] = x;
    return x;
  }

  function envoyerDecision(form) {
    if (form.hasAttribute("data-envoye")) { return; } // deux touchers de suite : une seule action
    var id = form.getAttribute("data-reunion"), x = retenirAction(form), date = form.elements["date-limite"];
    var r = Re.decider(G(), moi(), id, x.chapitre, {
      libelle: x.libelle, evenement: x.evenement, referents: x.referents, exterieur: x.referents.indexOf("tous") >= 0 ? "" : x.exterieur,
      date: date.validity.badInput ? "?" : x.date // une date à moitié tapée n'est pas « pas de date »
    }, nomsReferents);
    var e = r.erreurs || {};
    if (e.exterieur) { form.querySelector("#champ-referent details").open = true; }
    if (montrerErreurs(form, ["libelle-action", "evenement-action", "referent-exterieur", "referent", "date-limite"],
      { "libelle-action": e.libelle, "evenement-action": e.evenement, "referent-exterieur": e.exterieur, referent: e.referent, "date-limite": e.date }, {
        "libelle-action:vide": M("erreurLibelleVide"), "libelle-action:long": M("erreurLibelleLong"),
        "evenement-action": M(L.evenementsAVenir(G()).length ? "erreurEvenementAction" : "aucunEvenementPourAction"),
        "referent-exterieur": M("erreurTropLong"), referent: M("champReferent"),
        "date-limite:vide": M("erreurDateEcheanceVide"), "date-limite:apres": M("erreurDateEcheanceApres")
      })) { return; }
    if (!r.ok) { rendre({ focus: true }); return; }
    form.setAttribute("data-envoye", "");
    delete actionsCommencees[id];
    garderCompteRendu();
    chapitreVise = { chapitre: r.chapitre.id, note: M("actionAjouteeReunion", { libelle: r.action.libelle, evenement: r.evenement.titre }) };
    aller("#reunion/" + id);
  }

  // Les gestes des écrans de réunion ; rend vrai si le bouton était l'un d'eux.
  function gesteReunion(cible) {
    var gestes = { "data-forme": mettreEnForme, "data-ajouter-chapitre": ajouterUnChapitre, "data-supprimer-chapitre": supprimerUnChapitre, "data-retirer-decision": retirerUneDecision,
      "data-valider-reunion": validerReunion, "data-rouvrir-reunion": rouvrirReunion, "data-imprimer-reunion": function () { window.print(); } };
    if (cible.hasAttribute("data-decider")) {
      var x = chapitreDe(cible);
      if (x) { (actionsCommencees[x.reunion.id] = actionsCommencees[x.reunion.id] || { referents: [] }).chapitre = x.chapitre.id; }
      return false; // le lien ouvre son écran
    }
    return Object.keys(gestes).some(function (k) { if (cible.hasAttribute(k)) { gestes[k](cible); return true; } return false; });
  }
  document.addEventListener("toggle", function (ev) {
    var d = ev.target;
    if (d.hasAttribute && d.hasAttribute("data-chapitre") && document.body.contains(d)) { chapitresOuverts[d.getAttribute("data-chapitre")] = d.open; }
  }, true);
  // Entrée, dans le titre d'un chapitre, passe à son texte.
  document.addEventListener("keydown", function (ev) {
    if (ev.key !== "Enter" || ev.isComposing || !ev.target.hasAttribute || !ev.target.hasAttribute("data-titre-chapitre")) { return; }
    ev.preventDefault();
    ev.target.closest("[data-chapitre]").querySelector(".texte-riche").focus();
  });

  // ---------- Charte (page interne) ----------

  function ecranCharte() {
    var p = L.paletteAssociation(G().couleur, FOND);
    function ratio(a, b) { return L.contraste(a, b).toFixed(1).replace(".", ",") + ":1"; }
    var F = M("charteFinition");
    // Habillage v2 : les couleurs de la charte (docs/charte-v2.md). Les mots de cette page qui sont nouveaux sont
    // écrits ici : mots.js ne change pas dans cette demande.
    var nuances = [
      ["Vert sapin", "#0E4F43", "Ce qui se touche : bouton principal, onglet ouvert, liens. Texte blanc : " + ratio("#FFFFFF", "#0E4F43")],
      ["Vert pâle", "#DCEBE4", "Page ouverte dans le menu, votre place"],
      ["Craie", "#FFD447", "Le trait sous ce qui manque. Jamais en texte"],
      ["Craie pâle", "#FFF1BF", "Encarts"],
      ["Texte", "#14171A", "Texte courant : " + ratio("#14171A", FOND)],
      ["Texte secondaire", "#5E636B", "Détails : " + ratio("#5E636B", FOND)],
      ["Papier", FOND, "Fond de toutes les pages"],
      ["Blanc", "#FFFFFF", "Ce qu'on lit : listes, cartes, fenêtres"],
      ["Creux", "#EFEAE0", "Place prise, encadrés"],
      ["Filet", "#E3DDD1", "Filets entre les lignes"],
      ["Contour", "#8C8676", "Champs et cases : " + ratio("#8C8676", "#FFFFFF") + " sur blanc"]
    ];
    var etats = [["retard", "En retard", "#C1271B"], ["en-cours", "Bientôt", "#8A5300"], ["rendez-vous", "Rendez-vous", "#1F57C3"], ["ok", "Fait", "#5E636B"]];
    var teintes = [["Coquelicot", "#B42318"], ["Capucine", "#B54708"], ["Moutarde", "#8A6A00"], ["Pré", "#2F7A3A"], ["Lagon", "#0B6E79"], ["Bleuet", "#2456B8"], ["Encre", "#3E3BA6"],
      ["Lavande", "#6E3FA3"], ["Framboise", "#A8245F"], ["Châtaigne", "#7A4A2B"]];
    var styles = [["Titre d'écran", "Bricolage Grotesque, 28 px (34 à l'ordinateur), 500"], ["Titre de section", "Bricolage Grotesque, 20 px, 600"],
      ["Texte fort", "Figtree, 17 px, 600"], ["Texte : phrases simples, mots du quotidien.", "Figtree, 17 px, 400"], ["Détail", "Figtree, 16 px, 400, le minimum"]];
    var regleVocabulaire = M("charteRegleVocabulaire");
    var html = retour(hrefGroupe(), M("ongletGroupe")) + entete("Page interne", "Charte graphique", "Ce que chaque écran doit respecter") +
      '<p class="discret">Charte v2. Modèle de référence : le fichier Figma « MonAsso — Identité et écrans ».</p>' +
      '<section class="section"><h2 class="section-titre">Règles</h2><ul class="regles">' +
      "<li>Une liste courte ou un résumé par écran ; le détail s'ouvre au toucher.</li>" +
      "<li>Un seul bouton principal par écran.</li>" +
      "<li>" + esc(M("charteReglePaire")) + "</li>" +
      "<li>Boutons nommés par un verbe et son objet, jamais une icône seule.</li>" +
      // Corrections du 1er déc. 2026 (demande 020) : ce que cette règle ne vise pas (association seulement).
      (estAsso() ? "<li>" + esc(remplacer(M("charteVolontaires").regleFermer, { fermer: M("fenetreFermer") })) + "</li><li>" +
        esc(remplacer(M("charteVolontaires").regleCasesFiltres, { resume: Mn("creneauResumeLibres", 2, { total: 2 }), complet: M("msgComplet"), tous: M("pastilleTous") })) + "</li>" : "") +
      "<li>Texte de 16 px minimum, contraste AA (4,5:1).</li>" +
      "<li>Aucun défilement de côté sur un téléphone de 360 px.</li>" +
      "<li>" + esc(F.regleSouligne) + "</li>" +
      "<li>" + esc(F.regleMouvements) + "</li>" +
      "<li>" + esc(M("charteRegleToucher")) + "</li>" +
      (regleVocabulaire ? "<li>" + esc(regleVocabulaire) + "</li>" : "") +
      // Demande 020 : les cases et les résumés dans la règle de la couleur ; les 44 px des cases (association seulement).
      // Demande 020c, essai 2 (direction artistique, C2) : le « Supprimer » gris d'une liste est une règle, avec les autres.
      (estAsso() ? "<li>" + esc(M("charteVolontaires").regleCouleur) + "</li><li>" + esc(M("charteVolontaires").regleTailles) + "</li>" +
        '<li id="regle-supprimer">' + esc(M("charteVolontaires").regleSupprimer) + "</li>" : "") + "</ul></section>" +

      '<section class="section"><h2 class="section-titre">Couleurs</h2><ul class="nuancier">' +
      nuances.map(function (n) {
        return '<li class="nuance"><span class="nuance-carre" style="background:' + esc(n[1]) + '"></span>' +
          '<span><span class="nuance-nom">' + esc(n[0]) + " · " + esc(n[1]) + '</span><span class="nuance-detail">' + esc(n[2]) + "</span></span></li>";
      }).join("") + "</ul></section>" +

      '<section class="section" id="charte-etats"><h2 class="section-titre">États</h2><p class="discret">Toujours un mot, jamais la couleur seule.</p><ul class="echelle">' +
      etats.map(function (e) { return '<li><span class="etiquette etiquette--' + e[0] + '">' + esc(e[1]) + '</span> <span class="nuance-detail">' + e[2] + " : " + ratio(e[2], "#FFFFFF") + " sur blanc</span></li>"; }).join("") + "</ul></section>" +

      '<section class="section" id="charte-teintes"><h2 class="section-titre">Les dix teintes</h2><p class="discret">Pour la pastille et le nom du menu, et la bande en tête des pages partagées. Rien d\'autre.</p><ul class="nuancier">' +
      teintes.map(function (x) {
        return '<li class="teinte"><span class="nuance-carre" style="background:' + x[1] + '"></span><span><span class="nuance-nom">' + esc(x[0]) + '</span><span class="nuance-detail">' + x[1] + " · blanc " + ratio("#FFFFFF", x[1]) + "</span></span></li>";
      }).join("") + "</ul></section>" +

      '<section class="section" id="charte-couleur"><h2 class="section-titre">' + esc(M("charteCouleurTitre")) + "</h2>" +
      (gere()
        ? '<p class="discret">' + "Choisissez une couleur : l'appli montre la plus proche des dix teintes. Boutons, liens, onglets et états ne changent pas.</p>" +
          '<div class="choix-couleurs" style="margin-top:10px">' + M("couleurs").map(function (c) {
            var choisi = c[1].toUpperCase() === p.principale;
            return '<button type="button" class="choix-couleur" data-couleur="' + esc(c[1]) + '" aria-pressed="' + choisi + '">' +
              '<span style="background:' + esc(c[1]) + '" aria-hidden="true"></span>Choisir ' + esc(minuscule(c[0])) + "</button>";
          }).join("") + "</div>"
        : '<p class="discret">' + esc(M("charteCouleurReservee")) + "</p>") + "</section>" +

      // Demande 017 : l'échelle dit les graisses. Grand vert, 2ᵉ passe (décision 2) : plus de 700, le titre d'écran en 500.
      '<section class="section"><h2 class="section-titre">Textes</h2><ul class="echelle">' +
      styles.map(function (x, i) {
        var style = ["font-size:1.75rem;font-weight:500;line-height:1.2143", "font-size:1.25rem;font-weight:600;line-height:1.3", "font-weight:600;line-height:1.4", "", ""][i];
        return "<li><span" + (i === 4 ? ' class="discret" style="display:inline"' : style ? ' style="' + style + '"' : "") + ">" + esc(x[0]) + '</span><span class="discret">' + esc(x[1]) + "</span></li>";
      }).join("") + "</ul></section>" +

      '<section class="section exemples"><h2 class="section-titre">Composants</h2>' +
      '<button type="button" class="bouton bouton--principal" data-exemple>' + esc(M("charteExemplePrincipal")) + "</button>" +
      '<button type="button" class="bouton bouton--secondaire" data-exemple>' + esc(M("charteExempleSecondaire")) + "</button>" +
      '<p><a class="lien-suite" href="#charte">Voir le détail</a></p>' +
      '<a class="carte" href="#charte"><span class="carte-etiquette">Carte</span><span class="carte-titre">Un résumé qui s\'ouvre au toucher</span></a>' +
      '<p><span class="etiquette">Manquent 2</span> <span class="etiquette etiquette--alerte">En retard</span> <span class="etiquette etiquette--ok">Complet</span></p>' +
      // L'état qui se lit sans se toucher : une étiquette, pas un bouton (demande 006b).
      '<ul class="actions">' + htmlLigneAction({ libelle: M("charteEtatLecture"), meta: [esc(M("charteSuppression").actionLectureMeta)], etat: etiquette(L.LIBELLES_STATUT["a-faire"]) }) + "</ul>" +
      exemplesSuppression() +
      etatVide("calme", "État vide", "Une petite illustration et une phrase qui dit quoi faire.") +
      exemplesFormulaire() +
      // Demande 018, essai 2 (direction artistique, C3) : deux groupes qui ont leur titre, à la suite ; rien ne se lit sous « Actions » par erreur.
      (estAsso() ? exemplesActions() : "") +
      exemplesMessages() +
      "</section>" + exemplesFinition() + exemplesLien() + (estAsso() ? exemplesAppel() + exemplesVolontaires() + exemplesInscription() : "");
    return { titre: "Charte graphique", onglet: "groupe", html: html };
  }

  // Demande 018 (association seulement) : la case d'une action, ce que lit qui ne l'a pas, le commentaire proposé, le retard. Tous inertes.
  function exemplesActions() {
    var C = M("charteActions");
    var ligne = function (cle, quand, x) {
      var noms = C.exemples[cle];
      return htmlLigneAction({ libelle: noms[0], meta: [esc(C.exempleEvenement), esc(noms[1])].concat(quand ? [quandEcrit(quand)] : []), fait: x.fait, retard: x.retard, href: x.lecture ? "" : "#charte", etat: x.lecture ? etiquette(x.lecture) : caseExemple(x.fait), suite: x.suite });
    };
    var bloc = function (legende, lignes) { return '<p class="discret">' + esc(legende) + '</p><ul class="actions">' + lignes + "</ul>"; };
    var fait = M("actionFaiteLe", { jour: C.exempleJour });
    return '<h3 id="charte-actions">' + esc(C.titre) + "</h3>" +
      bloc(C.caseVide, ligne("caseVide", C.exempleQuand, {})) +
      bloc(C.caseCochee, ligne("caseCochee", fait, { fait: true })) +
      bloc(C.etiquettes, ligne("aFaire", C.exempleQuand, { lecture: L.LIBELLES_STATUT["a-faire"] }) + ligne("faite", "", { fait: true, lecture: fait })) +
      bloc(C.commentaire, ligne("commentaire", fait, { fait: true, suite: '<div class="suite-action">' + champCommentaireAction("", "") +
        '<button type="button" class="bouton bouton--secondaire bouton--petit" data-exemple>' + esc(M("enregistrerLeCommentaire")) + "</button></div>" })) +
      bloc(C.retard, ligne("retard", C.exempleRetard, { retard: true })) +
      // Demande 018b : « À prendre » et son bouton, « Réservée au bureau », le choix à plusieurs cases.
      bloc(C.aPrendre, htmlLigneAction({ libelle: C.exemples.aPrendre[0], meta: [esc(C.exempleEvenement), aPrendreEcrit(), quandEcrit(C.exempleQuand)], suivie: true, etat: etiquette(L.LIBELLES_STATUT["a-faire"]),
        rang: '<button type="button" class="bouton bouton--secondaire bouton--petit prendre-action" data-exemple>' + esc(M("jeMenOccupe")) + "</button>" })) +
      bloc(C.reservee, htmlLigneAction({ libelle: C.exemples.reservee[0], meta: [esc(C.exempleEvenement), esc(C.exemples.reservee[1]), quandEcrit(C.exempleQuand), reserveeEcrite()], suivie: true, href: "#charte", etat: caseExemple(false) })) +
      '<p class="discret">' + esc(C.choixPlusieurs) + "</p>" +
      choixPlusieurs("exemple-plusieurs", M("champReferent"), "", [{ options: C.exemplePersonnes.map(function (nom, i) { return { valeur: String(i), titre: nom, nom: nom }; }) }], ["1", "2"], true);
  }

  // Demande 017 (direction artistique, point 9) : contours et ombres, chevrons, la fenêtre de confirmation (à plat sur un pavé de voile,
  // une fois rouge, une fois à la couleur du groupe), la carte d'un message, le tableau des mouvements. Tous inertes.
  function exemplesFinition() {
    var F = M("charteFinition");
    var fenetre = function (phrase, bouton, rouge) {
      return '<div class="voile-exemple"><div class="fenetre fenetre--exemple" role="group" aria-label="' + esc(F.fenetreTitre) + '">' +
        '<p class="fenetre-phrase">' + esc(phrase) + '</p><div class="fenetre-boutons">' +
        '<button type="button" class="bouton ' + (rouge ? "bouton--alerte" : "bouton--principal") + '" data-exemple>' + esc(bouton) + "</button>" +
        '<button type="button" class="bouton bouton--secondaire" data-exemple>' + esc(M("fenetreAnnuler")) + "</button></div></div></div>";
    };
    var compteur = Mn("msgCompteurAttendus", F.carteDenseAttendus, { oui: F.carteDenseOui });
    return '<section class="section exemples-finition" id="charte-finition"><h2 class="section-titre">' + esc(F.contoursTitre) + "</h2>" +
      '<p class="discret">' + esc(F.contoursPrincipal) + "</p>" +
      '<button type="button" class="bouton bouton--principal" data-exemple>' + esc(M("charteExemplePrincipal")) + "</button>" +
      '<p class="discret">' + esc(F.contoursSecondaire) + "</p>" +
      '<button type="button" class="bouton bouton--secondaire" data-exemple>' + esc(M("charteExempleSecondaire")) + "</button>" +
      '<p class="discret">' + esc(F.contoursCarte) + "</p>" +
      '<div class="carte" id="exemple-carte-plate"><span class="carte-titre">' + esc(F.carteExemple) + "</span></div>" +
      champ("exemple-repos", F.champRepos, 'autocomplete="off"', "") +
      '<div class="champ--exemple-actif">' + champ("exemple-actif", F.champActif, 'autocomplete="off"', "") + "</div>" +
      champ("exemple-en-erreur", F.champErreur, 'autocomplete="off" aria-invalid="true"', "", "text", F.champErreurPhrase) +

      '<h2 class="section-titre" id="charte-chevrons">' + esc(F.chevronsTitre) + "</h2>" +
      '<p class="discret">' + esc(F.chevronCarte) + "</p>" +
      '<a class="carte" href="#charte"><span class="carte-titre">' + esc(F.chevronCarteTitre) + "</span></a>" +
      '<p class="discret">' + esc(F.chevronRepli) + "</p>" +
      '<details class="repli" id="exemple-repli-ferme"><summary><span class="repli-titres"><span class="repli-titre">' + esc(F.repliFerme) + "</span></span></summary>" +
      '<div class="repli-corps"><p class="calme">' + esc(F.repliCorps) + "</p></div></details>" +
      '<details class="repli" id="exemple-repli-ouvert" open><summary><span class="repli-titres"><span class="repli-titre">' + esc(F.repliOuvert) + "</span></span></summary>" +
      '<div class="repli-corps"><p class="calme">' + esc(F.repliCorps) + "</p></div></details>" +
      '<p class="discret">' + esc(F.chevronRetour) + "</p>" +
      "<p>" + retour("#charte", F.retour) + "</p>" +
      '<p><a class="lien-suite" href="#charte">' + esc(F.lienSuite) + "</a></p>" +

      '<h2 class="section-titre" id="charte-fenetre">' + esc(F.fenetreTitre) + "</h2>" +
      '<p class="discret">' + esc(F.fenetreTexte) + "</p>" +
      fenetre(M("confirmerSuppressionEquipe", { nom: F.fenetreEquipe }), M("fenetreSupprimerEquipe"), true) +
      fenetre(M("msgConfirmerClore"), M("msgClore"), false) +

      '<h2 class="section-titre" id="charte-carte-message">' + esc(F.carteDenseTitre) + "</h2>" +
      '<p class="discret">' + esc(F.carteDenseTexte) + "</p>" +
      // Essai 2 (direction artistique, B1) : l'exemple posé comme dans la liste des messages, avec ses valeurs (.section--messages) :
      // le titre de section et son compteur, puis deux cartes. La seconde reprend les mots de l'exemple de l'idée.
      '<div class="section section--messages" id="exemple-liste-messages"><h3 class="section-titre"><span>' + esc(M("msgListeARepondre")) + '</span><span class="compte">2</span></h3>' +
      '<a class="carte carte--message" href="#charte" id="exemple-carte-message">' + ligneSorteAuteur(M("msgSorteQuestion"), M("msgDe", { prenom: F.carteDenseAuteur })) +
      '<span class="carte-titre">' + esc(F.carteDenseQuestion) + "</span>" +
      '<span class="carte-quand">' + esc(F.carteDenseDate) + "</span>" +
      '<span class="carte-infos">' + esc(compteur) + "</span></a>" +
      '<a class="carte carte--message" href="#charte">' + ligneSorteAuteur(M("msgSorteIdee"), M("msgDe", { prenom: M("charteIdeeInfo").de })) +
      '<span class="carte-titre">' + esc(M("charteIdeeInfo").idee) + "</span>" +
      '<span class="carte-infos">' + esc(M("msgIdeeCompteur", { n: M("charteIdeeInfo").compte })) + "</span></a></div>" +

      '<h2 class="section-titre" id="charte-mouvements">' + esc(F.mouvementsTitre) + "</h2>" +
      '<table class="tableau"><thead><tr>' + F.mouvementsEntetes.map(function (t) { return '<th scope="col">' + esc(t) + "</th>"; }).join("") + "</tr></thead><tbody>" +
      F.mouvements.map(function (x) {
        return '<tr><th scope="row">' + esc(x[0]) + "</th><td>" + esc(x[1]) + "</td><td>" + esc(F.courbe) + "</td><td>" + esc(F.coupe) + "</td></tr>";
      }).join("") + "</tbody></table></section>";
  }

  // Confirmation d'une suppression (demande 006b, à la demande de la direction artistique) : la phrase qui dit quoi,
  // le texte d'alerte et le bouton rouge, montrés une fois chacun.
  function exemplesSuppression() {
    var C = M("charteSuppression");
    return '<p class="confirmation-quoi">' + esc(C.quoi) + "</p>" +
      '<p class="texte-alerte">' + esc(C.definitif) + "</p>" +
      '<button type="button" class="bouton bouton--alerte" data-exemple>' + esc(C.bouton) + "</button>";
  }

  // Les éléments de formulaire, montrés une fois chacun (demande 006, à la demande de la direction artistique).
  function exemplesFormulaire() {
    var C = M("charteFormulaire");
    var numeroter = function (t, i) { return { valeur: String(i), titre: t }; };
    return champ("exemple-champ", C.champ, 'autocomplete="off"', C.champAide) +
      champ("exemple-date", C.date, "", "", "date") +
      champ("exemple-heure", C.heure, "", "", "time") +
      champ("exemple-court", C.court, 'inputmode="numeric" autocomplete="off" maxlength="2" class="champ-court" value="2"', "") +
      champ("exemple-erreur", C.erreurChamp, 'autocomplete="off" aria-invalid="true"', "", "text", C.erreur) +
      choix("exemple-choix", C.choix, C.choixOptions.map(numeroter), ["1"]) +
      choixReplie("exemple-replie", C.replie, [{ options: C.replieOptions.map(numeroter) }], "0") +
      '<p class="message-ok">' + esc(C.messageOk) + "</p>" +
      '<button type="button" class="lien-bouton" data-exemple>' + esc(C.lienBouton) + "</button>" +
      '<button type="button" class="lien-bouton lien-bouton--alerte" data-exemple>' + esc(C.lienBoutonAlerte) + "</button>" +
      '<ul class="actions">' + htmlLigneAction({ libelle: C.actionLibelle, meta: [esc(M("charteLigneOuvre"))], href: "#charte", etat: caseExemple(false) }) + "</ul>";
  }

  // Les composants de la demande 007, montrés une fois chacun : la paire de réponse dans ses trois états (N1),
  // le bloc « À répondre » (N2), le repère « Rendez-vous » (N3), la case à toucher en grille et en ligne (N13, demande 007d),
  // la bande du bouton (N14, demande 007d), la case qui ne se coche plus (N5), le réglage allumé (N6).
  function exemplesMessages() {
    var C = M("chartePaire");
    var F = M("charteFormulaire");
    // N13 (demande 007d) : quatre cases de la grille des jours, la première choisie ; la ligne des heures, « 20 h » choisie.
    var exemplesJours = joursProposes(L.aujourdhui()).slice(0, 4).map(function (d, i) { return { valeur: String(i), titre: titreJour(d, i) }; });
    return '<h3 id="charte-paire">' + esc(C.titre) + "</h3>" +
      '<p class="discret">' + esc(C.avant) + "</p>" + paireReponse("", "", true) +
      '<p class="discret">' + esc(C.apresOui) + "</p>" + paireReponse("", "oui", true) +
      '<p class="discret">' + esc(C.apresNon) + "</p>" + paireReponse("", "non", true) +
      '<p class="discret">' + esc(C.bloc) + "</p>" +
      '<div class="bloc-reponse"><p class="carte-etiquette">' + esc(M("msgListeARepondre")) + "</p>" +
      '<a class="carte-titre" href="#charte">' + esc(C.question) + "</a>" +
      '<span class="carte-quand">' + esc(M("msgDe", { prenom: C.de }) + " · " + C.rendezVous) + "</span>" +
      paireReponse("", "", true) +
      '<a class="lien-suite" href="#charte">' + esc(Mn("msgAccueilAutres", C.autres)) + "</a></div>" +
      '<ul class="legende">' + legendeRendezVous() + "</ul>" +
      '<fieldset class="choix quand" id="exemple-choix-jour"><legend>' + esc(M("msgQuand")) + "</legend>" +
      choixCases("exemple-jour", M("msgChampJour"), exemplesJours, "0", "choix--cases", true) +
      choixCases("exemple-heure", M("msgChampHeure"), heuresProposees(), "20:00", "choix--ligne", true) + "</fieldset>" +
      // N14 (demande 007d) : la bande du bouton, posée à plat dans la page (fixe, elle couvrirait la Charte).
      '<div class="bande-action bande-action--exemple" id="exemple-bande-action"><button type="button" class="bouton bouton--secondaire" data-exemple>' +
      esc(M("msgEnvoyer")) + "</button></div>" +
      '<fieldset class="choix choix--liste"><legend>' + esc(M("msgAPersonnes")) + ' <span class="compte">' + esc(M("msgPersonnesCompte", { n: 10 })) + "</span></legend>" +
      '<label class="choix-option"><input type="checkbox" checked disabled><span class="choix-texte"><span class="choix-titre">' + esc(F.replieOptions[1]) + "</span></span></label>" +
      '<label class="choix-option choix-option--bloquee"><input type="checkbox" disabled><span class="choix-texte"><span class="choix-titre">' + esc(F.replieOptions[2]) + "</span></span></label>" +
      '<p class="champ-erreur">' + esc(M("msgErreurDixPersonnes")) + "</p></fieldset>" +
      '<ul class="actions"><li class="action"><div class="action-texte"><p class="action-libelle">' + esc(M("msgReglageToutLeGroupe")) + "</p></div>" +
      '<span class="statut" aria-pressed="true" style="display:inline-flex;align-items:center;justify-content:center">' + esc(M("msgReglageAllume")) + "</span></li></ul>" +
      exemplesCommentaires() + exemplesIdeeInfo();
  }

  // Les composants de la demande 009, tous inertes : le bouton de réponse seul, avant et après (N1) ; une ligne de liste avec
  // son mot de sorte, « Retenue » et « Classée » ; le texte saisi sur plusieurs lignes et sa variante de titre (N11).
  function exemplesIdeeInfo() {
    var C = M("charteIdeeInfo");
    var ligne = function (titre, cleEtat, ok, passee) {
      // Demande 017 : l'ordre de la carte de l'écran Messages (« Idée · De … », puis le titre).
      return '<a class="carte carte--message' + (passee ? " carte--passee" : "") + '" href="#charte">' +
        ligneSorteAuteur(M("msgSorteIdee"), M("msgDe", { prenom: C.de })) +
        '<span class="carte-titre">' + esc(titre) + "</span>" +
        '<span class="carte-infos">' + esc(M("msgIdeeCompteur", { n: C.compte })) +
        ' <span class="etiquette' + (ok ? " etiquette--ok" : "") + '">' + esc(M(cleEtat)) + "</span></span></a>";
    };
    return '<h3 id="charte-idee-info">' + esc(C.titre) + "</h3>" +
      '<p class="discret">' + esc(C.avant) + "</p>" +
      '<div id="exemple-reponse-seule">' + boutonReponse("msgBonneIdee", "", "", false, true) + "</div>" +
      '<p class="discret">' + esc(C.apres) + "</p>" +
      '<div id="exemple-reponse-seule-choisie">' + boutonReponse("msgBonneIdee", "", "", true, true) +
      '<p class="message-ok">' + esc(M("msgIdeeVotreReponse")) + "</p></div>" +
      '<p class="discret">' + esc(C.ligne) + "</p>" +
      '<div id="exemple-ligne-sorte">' + ligne(C.idee, "msgIdeeRetenue", true, false) + ligne(C.ideeClassee, "msgIdeeClassee", false, true) + "</div>" +
      '<p class="discret">' + esc(C.texte) + "</p>" +
      '<div id="exemple-message-texte"><p class="message-texte">' + esc(C.explication) + "</p>" +
      '<p class="message-texte message-texte--titre">' + esc(C.info) + "</p></div>";
  }

  // Les composants de la demande 008, montrés une fois chacun, tous inertes : un commentaire avec son lien de suppression (N8),
  // la zone de saisie sur plusieurs lignes et son compteur (N7), la pastille du menu, « 2 » et « 9+ » (N9),
  // les lignes d'un bloc avec son lien de fin (N10).
  // Demande 021b : la section « Bloc d'appel » de la page Charte (association seulement), inerte : le bloc N19 deux fois,
  // « Je m'inscris » principal puis secondaire, avec les actions en retard, la ligne du bureau et les autres appels.
  function exemplesAppel() {
    var C = M("charteAppel");
    var bloc = function (secondaire) {
      return htmlBlocAppel({
        exemple: true, titre: C.evenement, date: new Date(2026, 5, 13), quand: C.quand, fiche: "#charte", tableau: "#charte",
        retards: '<span class="texte-alerte">' + esc(Mn("accueilActionsEnRetard", C.retards)) + "</span>",
        libres: C.libres, places: C.places, secondaire: secondaire, manque: 0, autres: C.autres
      });
    };
    // Grand vert, 2ᵉ passe (décision 3) : « Je m'inscris » n'est plus jamais en contour, et la ligne des créneaux est dans « À faire » :
    // un seul exemple, le bouton plein.
    return '<section class="section exemples-appel" id="charte-appel"><h2 class="section-titre">' + esc(C.titre) + "</h2>" +
      '<p class="discret" id="regle-bloc-appel">' + esc(C.regle) + "</p>" +
      '<p class="discret">' + esc(C.principal) + "</p>" + bloc(false) + "</section>";
  }

  // Demandes 020 et 020b : la section « Tableau des volontaires » de la page Charte (association seulement), inerte.
  function exemplesVolontaires() {
    var V = M("charteVolontaires"), h = V.horaires;
    var prise = function (nom) { return '<span class="case case--prise">' + esc(nom) + "</span>"; };
    var libre = '<span class="case case--libre">' + esc(M("caseLibre")) + "</span>";
    var resume = function (texte, complet) {
      return '<button type="button" class="resume-creneau' + (complet ? " resume-creneau--complet" : "") + '" data-exemple><span class="resume-texte">' + esc(texte) + "</span></button>";
    };
    var ratio = function (a, b) { return L.contraste(a, b).toFixed(1).replace(".", ",") + ":1"; };
    // N22 : un petit événement d'exemple, passé (rien n'y réagit), dessiné par le tableau lui-même : deux postes de 9 h 30 à 12 h,
    // un créneau d'1 h à deux cases l'une sous l'autre, un créneau de 30 min en résumé étroit, un créneau fermé, un vide.
    var inscrit = function (nom, n) { var m = nom.split(" "); return { prenom: m[0], initiale: m[1].charAt(0), jeton: "exemple-charte-" + n }; };
    var creneau = function (id, poste, debut, fin, places, inscrits) {
      return { id: "exemple-" + id, posteId: "exemple-poste-" + poste, jour: 0, debut: debut, fin: fin, titre: V.postes[poste], horaire: horaires(debut, fin), places: places, inscrits: inscrits || [] };
    };
    var exemple = {
      id: "exemple-charte", titre: V.exempleEvenement, date: "2000-01-01", lieu: "", actions: [],
      postes: V.postes.map(function (nom, n) { return { id: "exemple-poste-" + n, nom: nom }; }),
      creneaux: [
        creneau("a", 0, "09:30", "10:30", 2, [inscrit(V.prises[0], 1)]), creneau("b", 0, "10:30", "11:00", 2), creneau("c", 0, "11:00", "12:00", 2, [inscrit(V.prises[1], 2)]),
        creneau("d", 1, "09:30", "10:30", 0), creneau("e", 1, "11:30", "12:00", 2, [inscrit(V.prises[0], 3), inscrit(V.prises[1], 4)])
      ]
    };
    var jour = Ev.joursDeLaGrille(exemple, horairePoste)[0];
    // À l'échelle de la kermesse à 1440 px : 1 h = 102 px, 30 min = 51 px.
    // Demande 020c (N24) : la première tête de ligne porte son chevron, la seconde non.
    var tableau = htmlJour(exemple, jour, { col: 128, place: 255, plancher: false, titre: false, actif: false, ouvre: function (p) { return p === exemple.postes[0] ? "exemple" : false; } });
    var etroit = function (libres, places, largeur) {
      var c = creneau("x", 0, "10:00", "10:30", places, []);
      for (var n = 0; n < places - libres; n++) { c.inscrits.push(inscrit(V.prises[n % 2], 10 + n)); }
      return '<div class="bloc-creneau bloc-creneau--resume bloc-creneau--etroit" style="width:' + largeur + 'px">' + htmlResume(exemple, exemple.postes[0], c, false, largeur, true) + "</div>";
    };
    var ferme = function (largeur, mot) {
      return '<div class="bloc-creneau bloc-creneau--ferme" style="width:' + largeur + 'px">' +
        (mot === "etiquette" ? '<span class="etiquette">' + esc(M("creneauFerme")) + "</span>" : mot ? '<span class="ferme-mot">' + esc(M("creneauFerme")) + "</span>" : "") + "</div>";
    };
    // Demande 020c : la fenêtre qui nomme, à plat ; les lignes de créneaux (N25) ; l'écran du poste au téléphone.
    var pertes = partiesPertes(formeSelon("confirmerSuppressionPosteInscrits", V.exemplePertes.length), { nom: V.exemplePoste }, V.exemplePertes);
    var ouvert = exemple.creneaux[0], fermeEx = exemple.creneaux[3], faux = exemple.creneaux[2];
    var feuille = function (classe, texte) { return '<span class="f-case f-case--' + classe + '">' + esc(texte) + "</span>"; };
    return '<section class="section exemples-volontaires" id="charte-volontaires"><h2 class="section-titre">' + esc(V.titre) + "</h2>" +
      '<p class="discret">' + esc(remplacer(V.cases, { libre: ratio("#0E4F43", "#FFFFFF"), prise: ratio("#14171A", "#EFEAE0") })) + "</p>" +
      '<div class="cases cases--exemple">' + libre + prise(V.prises[0]) + "</div>" +
      // Demande 021 : sa propre case (N20), à côté des autres.
      '<p class="discret">' + esc(V.caseMoi) + "</p>" +
      '<div class="cases cases--exemple" id="exemple-case-moi">' + prise(V.prises[1]) + '<span class="case case--prise case--moi">' + esc(V.prises[0]) + "</span>" + libre + "</div>" +
      '<ul class="creneaux"><li class="creneau creneau--ferme"><p class="creneau-titre">' + esc(h[0]) + '</p><span class="etiquette">' + esc(M("creneauFerme")) + "</span></li></ul>" +
      // Le tableau est un composant de l'ordinateur : son exemple ne se montre qu'à partir de 1024 px.
      '<div class="tableau-exemple" id="exemple-tableau"><p class="discret">' + esc(V.tableau) + '</p><div class="grille-exemple">' + tableau + "</div>" +
      // Demande 020b : la ligne des outils du bureau, deux liens gris côte à côte.
      '<p class="outils-volontaires" id="exemple-outils"><button type="button" class="lien-bouton lien-bouton--ligne" data-exemple>' + esc(M("imprimerLeTableau")) + "</button>" +
      '<button type="button" class="lien-bouton lien-bouton--ligne" data-exemple>' + esc(M("exporterLesInscrits")) + "</button></p></div>" +
      '<p class="discret">' + esc(V.resumes) + "</p>" +
      '<div class="resumes-exemple">' + resume(Mn("creneauResumeLibres", 1, { total: 6 })) + resume(M("msgComplet"), true) + "</div>" +
      // Demande 020b : les résumés étroits (« 2 » / « libres », « 0 » / « libre » sur l'aplat gris, « 2 » seul), le créneau fermé étroit.
      '<p class="discret" id="regle-resumes-etroits">' + esc(V.resumesEtroits) + "</p>" +
      '<div class="etroits-exemple" id="exemple-resumes-etroits">' + etroit(2, 2, 64) + etroit(0, 2, 64) + etroit(2, 2, 51) + "</div>" +
      '<p class="discret" id="regle-ferme-etroit">' + esc(V.fermeEtroit) + "</p>" +
      '<div class="etroits-exemple" id="exemple-ferme-etroit">' + ferme(102, "etiquette") + ferme(64, true) + ferme(51, false) + "</div>" +
      // Demande 020c, N24 : le titre d'un poste au téléphone, avec son chevron (la tête de ligne est dans l'exemple du tableau).
      '<p class="discret" id="regle-nom-poste">' + esc(V.nomPoste) + "</p>" +
      '<div class="section-poste" id="exemple-nom-poste"><p class="section-titre section-titre--ouvre titre-poste-exemple">' + nomPosteQuiSOuvre(exemple, exemple.postes[0], true) +
      '<span class="discret">' + esc(Mn("posteNPlacesLibres", 3)) + "</span></p></div>" +
      // N25 : les noms des champs, puis trois lignes (ouverte, fermée, en erreur) et « Ajouter un créneau » ; à l'ordinateur seulement.
      '<div class="tableau-exemple" id="exemple-lignes-creneaux"><p class="discret">' + esc(V.lignesCreneaux) + '</p><div class="lignes-exemple">' + nomsDesChamps(true) +
      '<div class="lignes-creneaux">' + ligneCreneauPoste(ouvert, false, {}) + ligneCreneauPoste(fermeEx, false, {}) +
      ligneCreneauPoste(faux, false, { finTapee: "10:30", fin: M("erreurFinAvantDebut") }) + "</div>" +
      '<button type="button" class="bouton bouton--secondaire bouton--petit" data-exemple>' + esc(M("ajouterUnCreneau")) + "</button></div></div>" +
      // L'écran du poste, au téléphone : un créneau ouvert, puis fermé, avec son bouton.
      '<p class="discret" id="regle-carte-poste">' + esc(V.cartePoste) + "</p>" +
      '<ul class="creneaux cartes-poste-exemple" id="exemple-carte-poste">' + cartePoste(exemple, ouvert, true) + cartePoste(exemple, fermeEx, true) + "</ul>" +
      // La fenêtre qui nomme : la question, « 3 personnes perdent leur place : », les noms, « Elles seront prévenues. » ; toujours rouge.
      '<p class="discret" id="regle-fenetre-noms">' + esc(V.fenetreNoms) + "</p>" +
      '<div class="voile-exemple"><div class="fenetre fenetre--exemple" id="exemple-fenetre-noms" role="group" aria-label="' + esc(pertes.question) + '">' +
      '<p class="fenetre-phrase"><span class="fenetre-question">' + esc(pertes.question) + '</span> <span class="fenetre-suite">' + pertes.suite + "</span></p>" +
      '<div class="fenetre-boutons"><button type="button" class="bouton bouton--alerte" data-exemple>' + esc(M("fenetreSupprimerPoste")) + "</button>" +
      '<button type="button" class="bouton bouton--secondaire" data-exemple>' + esc(M("fenetreAnnuler")) + "</button></div></div></div>" +
      '<p class="discret">' + esc(V.fenetre) + "</p>" +
      '<div class="voile-exemple"><div class="fenetre fenetre--exemple fenetre--cases" role="group" aria-label="' + esc(M("fenetreCasesTitre", { poste: V.postes[0], horaire: h[0] })) + '">' +
      '<p class="fenetre-phrase">' + esc(M("fenetreCasesTitre", { poste: V.postes[0], horaire: h[0] })) + '</p><div class="cases">' + prise(V.prises[0]) + prise(V.prises[1]) + libre + libre + libre + libre + "</div>" +
      '<div class="fenetre-boutons"><button type="button" class="bouton bouton--secondaire" data-exemple>' + esc(M("fenetreFermer")) + "</button></div></div></div>" +
      '<p class="discret">' + esc(V.pastilles) + "</p>" +
      '<p><button type="button" class="interrupteur" aria-pressed="false" data-exemple>' + esc(M("pastillePlacesLibres")) + "</button></p>" +
      '<p class="interrupteur-exemple"><button type="button" class="interrupteur" aria-pressed="true" data-exemple>' + esc(M("pastillePlacesLibres")) + "</button></p>" +
      '<div class="choix-pastilles">' + [M("pastilleTous")].concat(V.postes).map(function (x, i) {
        return '<button type="button" class="choix-pastille" aria-pressed="' + (i === 0) + '" data-exemple>' + esc(x) + "</button>";
      }).join("") + "</div>" +
      '<p class="discret">' + esc(V.compteur) + "</p>" +
      '<p class="compteur-volontaires">' + esc(Mn("compteurPlacesLibres", 19, { total: 36 })) + "</p>" +
      '<p class="discret">' + esc(V.champs) + "</p>" +
      '<div class="champs-ligne">' + champ("exemple-debut-poste", M("champDebutCreneau"), 'value="09:30" disabled', "", "time") +
      champ("exemple-fin-poste", M("champFinCreneau"), 'value="19:00" disabled', "", "time") + "</div>" +
      // Demande 020b, N23 : la feuille imprimée, à plat sur fond blanc : « Libre » dans son cadre, une case prise, « Fermé » en
      // pointillé, un bloc resté vide, et une ligne de « Créneaux courts ».
      '<p class="discret" id="regle-papier">' + esc(V.papier) + "</p>" +
      '<div class="feuille-exemple" id="exemple-feuille"><div class="f-cases f-cases--ligne">' + feuille("libre", M("caseLibre")) + feuille("prise", V.prises[0]) + feuille("ferme", M("creneauFerme")) +
      '<span class="f-bloc-vide"><span class="f-renvoi">1</span></span></div>' +
      '<p class="f-sous-titre">' + esc(M("feuilleCreneauxCourts")) + "</p>" +
      '<div class="f-ligne"><span class="f-nom"><span class="f-renvoi">1</span> ' + esc(M("feuilleCreneauCourt", { poste: V.postes[0], horaire: h[2] })) + '</span><span class="f-cases f-cases--ligne">' +
      feuille("prise", V.prises[1]) + feuille("libre", M("caseLibre")) + "</span></div></div></section>";
  }

  // Demande 021 : la section « Inscription d'un volontaire » de la page Charte (association seulement), inerte : la fenêtre du parent
  // à plat, rappel coché ; « Vous êtes Karim B. ? » et « Ce n'est pas moi » ; la fiche d'un inscrit ; la bande du message (N21).
  function exemplesInscription() {
    var V = M("charteVolontaires");
    var quoi = { poste: V.postes[0], jour: V.exempleJour, horaire: V.exempleHoraire };
    var ligne = M("rappelLigne", { moyen: M("rappelParSms"), jour: V.exempleVeille });
    var bouton = function (classe, cle) { return '<button type="button" class="bouton bouton--' + classe + '" data-exemple>' + esc(M(cle)) + "</button>"; };
    var fenetre = function (id, nom, contenu) {
      return '<div class="voile-exemple"><div class="fenetre fenetre--exemple fenetre--volontaire" id="' + id + '" role="group" aria-label="' + esc(nom) + '">' + contenu + "</div></div>";
    };
    var rappel = '<label class="choix-option rappel-option"><input type="checkbox" checked disabled>' +
      '<span class="choix-texte"><span class="choix-titre">' + esc(M("rappelCase")) + '</span><span class="choix-detail">' + esc(ligne) + "</span></span></label>";
    var option = function (cle, coche) {
      return '<label class="choix-option"><input type="radio" name="exemple-moyen"' + (coche ? " checked" : "") + ' disabled><span class="choix-titre">' + esc(M(cle)) + "</span></label>";
    };
    var moyen = '<fieldset class="choix rappel-moyen" id="exemple-rappel-moyen"><legend class="visuellement-cache">' + esc(M("rappelChoixTitre")) + "</legend>" +
      option("rappelChoixSms", true) + option("rappelChoixEmail", false) + "</fieldset>";
    var vousEtes = '<p class="vous-etes">' + esc(M("vousEtes", { nom: V.prises[0] })) + "</p>" +
      '<button type="button" class="lien-bouton lien-bouton--ligne" data-exemple>' + esc(M("ceNEstPasMoi")) + "</button>";
    return '<section class="section exemples-inscription" id="charte-inscription"><h2 class="section-titre">' + esc(V.inscriptionTitre) + "</h2>" +
      '<p class="discret">' + esc(V.inscriptionFenetre) + "</p>" +
      '<p class="discret" id="regle-marges-inscription">' + esc(V.inscriptionMarges) + "</p>" +
      '<p class="discret">' + esc(V.inscriptionChoixMoyen) + "</p>" +
      fenetre("exemple-fenetre-inscription", M("inscriptionQuestion", quoi),
        '<p class="fenetre-phrase">' + horaireInsecable(M("inscriptionQuestion", reperHoraire(quoi)), quoi.horaire) + "</p>" +
        champ("exemple-vol-prenom", M("msgLienChampPrenom"), "disabled", "") +
        champ("exemple-vol-nom", M("champNomVolontaire"), "disabled", M("champNomVolontaireAide")) +
        champ("exemple-vol-telephone", M("champTelephoneVolontaire"), 'value="' + esc(V.exempleTelephone) + '" disabled', M("champContactVolontaireAide"), "tel") +
        champ("exemple-vol-email", M("champEmailVolontaire"), 'value="' + esc(V.exempleEmail) + '" disabled', "", "email") + rappel + moyen +
        '<div class="fenetre-boutons">' + bouton("principal", "jeMInscris") + bouton("secondaire", "fenetreAnnuler") + "</div>") +
      '<p class="discret">' + esc(V.inscriptionVousEtes) + "</p>" +
      fenetre("exemple-fenetre-souvient", M("inscriptionQuestion", quoi),
        '<p class="fenetre-phrase">' + horaireInsecable(M("inscriptionQuestion", reperHoraire(quoi)), quoi.horaire) + "</p>" + vousEtes +
        '<div class="fenetre-boutons">' + bouton("principal", "jeMInscris") + bouton("secondaire", "fenetreAnnuler") + "</div>") +
      '<p class="discret">' + esc(V.inscriptionFiche) + "</p>" +
      fenetre("exemple-fiche-inscrit", V.exempleNomComplet,
        '<p class="fenetre-titre">' + esc(V.exempleNomComplet) + '</p><p class="personne-detail">' + esc(M("fenetreCasesTitre", { poste: V.postes[0], horaire: V.exempleHoraire })) + "</p>" +
        '<p class="personne-contact">' + esc(V.exempleTelephone) + "</p>" +
        '<div class="fenetre-boutons">' + bouton("secondaire", "retirerCetInscrit") + bouton("secondaire", "fenetreFermer") + "</div>") +
      '<p class="discret">' + esc(V.inscriptionBande) + "</p>" +
      '<div class="bande-message bande-message--exemple" id="exemple-bande-message"><div class="message-ok"><p><strong>' + esc(M("inscriptionNotee")) + "</strong></p>" +
      '<p class="bande-rappel">' + esc(ligne) + "</p>" +
      '<p class="bande-liens"><button type="button" class="lien-bouton lien-bouton--ligne" data-exemple>' + esc(M("annulerMonInscription")) + "</button>" +
      '<button type="button" class="lien-bouton lien-bouton--ligne" data-exemple>' + esc(M("garderMonLien")) + "</button></p></div></div></section>";
  }

  function exemplesCommentaires() {
    var C = M("charteCommentaires");
    return '<h3 id="charte-commentaires">' + esc(C.titre) + "</h3>" +
      '<ul class="personnes" id="exemple-commentaire">' +
      ligneCommentaire({ texte: C.commentaire, nom: C.nom, quand: C.quand, supprimable: true, exemple: true }) + "</ul>" +
      '<div id="exemple-champ-commentaire">' + champCommentaire("exemple-commentaire-champ", C.saisie, true) + "</div>" +
      '<p class="discret">' + esc(C.pastille) + "</p>" +
      '<div class="onglets onglets--exemple" id="exemple-pastille">' + C.pastilleNombres.map(function (n) {
        return lienOnglet("messages", "#charte", M("ongletMessages"), n, true);
      }).join("") + "</div>" +
      '<p class="discret">' + esc(C.lignes) + "</p>" +
      '<div class="bloc-reponse" id="exemple-lignes-bloc"><p class="carte-etiquette">' + esc(C.lignesTitre) + "</p>" +
      '<ul class="lignes-bloc">' + C.rendezVous.map(function (r) { return ligneRendezVous("#charte", r[0], r[1], r[2]); }).join("") + "</ul>" +
      '<a class="lien-suite" href="#charte">' + esc(M("msgVoirCalendrier")) + "</a></div>";
  }

  // Réservé au bureau ou aux organisateurs : le geste est refusé même sans passer par les boutons.
  function choisirCouleur(couleur) {
    if (!gere() || hexCouleurs().indexOf(couleur) < 0) { return; }
    G().couleur = couleur;
    sauver();
    appliquerCouleur();
    rendre({ garderDefilement: true });
  }

  // ---------- Aide (lien texte en haut de chaque écran) ----------

  function ecranAide() {
    var questions = M("aideQuestions");
    var html = entete(G().nom, M("aideTitre"), esc(M("aideSousTitre"))) +
      '<div class="questions">' + questions.map(function (q, i) {
        return '<details class="repli" id="question-' + (i + 1) + '"><summary><span class="repli-titres">' + esc(q[0]) + "</span></summary>" +
          '<div class="repli-corps"><p>' + esc(q[1]) + "</p></div></details>";
      }).join("") + "</div>" +
      '<section class="section">' + etatVide("chemin", M("aideAutre"), esc(M("aideAutreTexte"))) + "</section>";
    return { titre: M("aideTitre"), onglet: null, aide: true, html: html };
  }

  // ---------- Démo (outil du testeur) : créer un groupe, enregistrer et ouvrir un essai ----------

  function hexCouleurs() { return M("couleurs").map(function (c) { return c[1]; }); }

  function ecranCreerGroupe() {
    var sortes = M("sortes");
    var html = retour("#accueil", M("ongletAccueil")) +
      entete(D("etiquette"), M("creerGroupeTitre"), esc(M("creerGroupeSousTitre"))) + avertissement() +
      '<form class="form-groupe" novalidate>' +
      champ("nom-groupe", M("champNomGroupe"), 'autocomplete="off" autocapitalize="sentences" maxlength="60"', M("champNomGroupeAide")) +
      choix("sorte", M("champSorte"), Gr.SORTES.map(function (s) { return { valeur: s, titre: sortes[s][0], detail: sortes[s][1] }; }), ["simple"]) +
      choix("couleur", M("champCouleur"), M("couleurs").map(function (c) { return { valeur: c[1], titre: c[0], pastille: c[1] }; }), [M("couleurs")[0][1]], "radio", "choix--couleurs") +
      champ("prenom-createur", M("champVotrePrenom"), 'autocomplete="given-name" autocapitalize="words" maxlength="40"', M("champVotrePrenomAide")) +
      '<p class="erreur-generale" role="alert"></p>' +
      '<button type="submit" class="bouton bouton--principal">' + esc(M("creerLeGroupe")) + "</button>" +
      "</form>";
    return { titre: M("creerGroupeTitre"), onglet: null, html: html, champ: "nom-groupe" };
  }

  function envoyerGroupe(form) {
    var saisie = {
      nom: form.elements["nom-groupe"].value, sorte: valeurRadio(form, "sorte"),
      couleur: valeurRadio(form, "couleur"), prenom: form.elements["prenom-createur"].value
    };
    var r = Gr.creerGroupe(etat, saisie, hexCouleurs());
    var e = r.erreurs || {};
    var erreurs = { "nom-groupe": e.nom, sorte: e.sorte, couleur: e.couleur, "prenom-createur": e.prenom };
    if (montrerErreurs(form, ["nom-groupe", "sorte", "couleur", "prenom-createur"], erreurs, {
      "nom-groupe:vide": M("erreurNomGroupeVide"), "nom-groupe:long": M("erreurNomGroupeLong"),
      sorte: M("champSorte"), couleur: M("champCouleur"),
      "prenom-createur:vide": M("erreurPrenomVide"), "prenom-createur:long": M("erreurTropLong")
    })) { return; }
    sauver();
    moisAffiche = null;
    appliquerCouleur();
    remplirOnglets();
    remplirDemo();
    message = M("groupeCree", { nom: r.groupe.nom });
    aller("#personnes");
  }

  // Démo › « Voir ce qui serait envoyé » (demande 008) : les notifications simulées du groupe en cours, la plus récente
  // d'abord, chacune avec ses destinataires et son texte complet. Lecture seule : rien n'est envoyé, rien ne se touche pour répondre.
  function entreeEnvoi(e) {
    var g = G();
    var m = Msg.trouver(g, e.messageId);
    var personnes = Gr.personnesTriees(g).filter(function (x) { return (e.a || []).indexOf(x.id) >= 0; });
    // Demande 009 : l'envoi d'une idée ou d'une info, une idée retenue ou classée (vers son auteur seul).
    var sortes = {
      relance: "msgDemoSorteRelance", commentaire: "msgDemoSorteCommentaire", idee: "msgDemoSorteIdee", info: "msgDemoSorteInfo",
      "idee-retenue": "msgDemoSorteIdeeRetenue", "idee-classee": "msgDemoSorteIdeeClassee"
    };
    var sorte = M(sortes[e.sorte] || "msgDemoSorteQuestion");
    var a = personnes.length === 1
      ? '<p class="envoi-a">' + esc(M("msgA", { destinataires: Gr.nomComplet(personnes[0]) })) + "</p>"
      : '<details class="repli envoi-a"><summary><span class="repli-titres"><span class="repli-titre">' +
        esc(M("msgA", { destinataires: Mn("nPersonnes", personnes.length) })) + "</span></span></summary>" +
        '<div class="repli-corps"><ul class="noms">' + personnes.map(function (x) {
          return '<li><span class="personne-nom">' + esc(Gr.nomComplet(x)) + "</span></li>";
        }).join("") + "</ul></div></details>";
    return '<section class="section confirmation envoi" id="envoi-' + esc(e.id) + '" data-sorte="' + esc(e.sorte) + '">' +
      "<h2>" + esc(sorte) + "</h2>" +
      '<p class="discret envoi-quand"><span class="insecable">' + esc(M("msgDemoQuand", { quand: quandPrecis(Msg.dateEnvoi(e), e.heure) })) + "</span></p>" + a +
      blocNotification(lignesNotification(m, e.sorte, e.de || "", e.commentaire || "")) +
      (e.sorte === "commentaire" && e.supprime ? '<p class="calme envoi-supprime">' + esc(M("msgDemoComSupprime")) + "</p>" : "") +
      "</section>";
  }

  // Demande 021 : un rappel de la veille demandé par un volontaire. La sorte, la ligne de la fenêtre, puis le texte entier ; pour une
  // inscription par lien, il finit par le lien personnel. Ni nom complet, ni téléphone, ni e-mail. Rien n'est envoyé.
  function entreeRappel(x) {
    var g = G(), v = x.volontaire;
    var texte = M("rappelTexte", { groupe: g.nom, poste: nomDuPoste(x.evenement, x.creneau), horaire: horaires(x.creneau.debut, x.creneau.fin), evenement: x.evenement.titre }) +
      (v.personneId ? "" : " " + M("rappelTexteLien", { lien: lienPersonnel(v.jeton) }));
    return '<section class="section confirmation envoi" id="envoi-rappel-' + esc(v.jeton) + '" data-sorte="rappel">' +
      "<h2>" + esc(M("demoSorteRappel")) + "</h2>" +
      '<p class="discret envoi-quand">' + esc(ligneRappel(x.evenement, x.creneau, v.rappel)) + "</p>" +
      '<p class="confirmation-quoi">' + esc(texte) + "</p></section>";
  }

  // Demande 020c (journal du 2026-12-02, « Prévenir ») : ce qui partirait vers les personnes inscrites quand le bureau supprime ou ferme
  // leur créneau, supprime leur poste ou l'événement (« Place annulée »), les retire (« Inscription retirée »), ou change l'heure de
  // leur créneau (« Heure changée »). La sorte, la date du geste, les destinataires en prénom et initiale, puis le texte. Le poste,
  // l'événement, le jour et l'horaire sont ceux du moment du geste. Ni nom complet, ni téléphone, ni e-mail. Rien n'est envoyé.
  // Correction du 2026-12-03 (verdict de Yoann) : un message d'annulation ou de changement donne toujours les heures réelles du créneau
  // (« 7 h 30 – 9 h »), jamais l'horaire écrit à la main (« Le matin, avant 9 h »). Cela défait le point 4 de l'essai 2.
  // Demande 018b : un désistement, à la même place et sous la même forme.
  function entreeDesistement(a) {
    var v = { groupe: G().nom, nom: a.qui, libelle: a.libelle, evenement: a.evenement, noms: nomsEnPhrase(a.reste) };
    return htmlAvis(a, M("demoSorteDesistement"), a.reste.length ? Mn("desistementTexteReste", a.reste.length, v) : M("desistementTexte", v));
  }
  function htmlAvis(a, sorte, texte) {
    return '<section class="section confirmation envoi" id="envoi-' + esc(a.id) + '" data-sorte="' + esc(a.sorte) + '">' +
      "<h2>" + esc(sorte) + "</h2>" +
      '<p class="discret envoi-quand"><span class="insecable">' + esc(M("msgDemoQuand", { quand: quandPrecis(Ev.lireDate(a.le), a.heure) })) + "</span></p>" +
      '<p class="envoi-a">' + esc(M("msgA", { destinataires: nomsEnPhrase(a.a || []) })) + "</p>" +
      '<p class="confirmation-quoi">' + esc(texte) + "</p></section>";
  }
  function entreeAvis(a) {
    if (a.sorte === "desistement") { return entreeDesistement(a); }
    var sortes = {
      "place-annulee": ["demoSortePlaceAnnulee", "placeAnnuleeTexte"], "inscription-retiree": ["demoSorteInscriptionRetiree", "inscriptionRetireeTexte"],
      "heure-changee": ["demoSorteHeureChangee", "heureChangeeTexte"]
    };
    var s = sortes[a.sorte], jour = Ev.lireDate(a.jour);
    if (!s) { return ""; }
    var texte = MA(s[1], {
      groupe: G().nom, poste: a.poste, jour: jour ? fmtLong.format(jour) : "", horaire: horaires(a.debut, a.fin),
      ancien: a.ancienDebut ? horaires(a.ancienDebut, a.ancienFin) : "", evenement: a.evenement
    });
    return htmlAvis(a, MA(s[0]), texte);
  }

  function ecranEnvois() {
    var liste = Msg.envois(G());
    var rappelsVeille = estAsso() ? L.rappelsDemandes(G()) : [];
    var avis = estAsso() ? L.avisVolontaires(G()) : [];
    var html = retour("#accueil", M("ongletAccueil")) + entete(D("etiquette"), M("msgEnvoiTitre"));
    if (!liste.length && !rappelsVeille.length && !avis.length) {
      html += etatVide("panneau", M("msgDemoVide"), "");
    } else {
      // Les rappels demandés d'abord ; puis les entrées de la 020c (place annulée, inscription retirée, heure changée), la plus
      // récente d'abord ; puis les cinq notifications les plus récentes, et « Voir les N notifications plus anciennes ».
      html += '<p class="astuce" id="envois-texte">' + esc(M("msgDemoEnvoisTexte")) + "</p>" +
        '<div id="envois">' + rappelsVeille.map(entreeRappel).join("") + avis.map(entreeAvis).join("") + liste.slice(0, 5).map(entreeEnvoi).join("") +
        (liste.length > 5
          ? '<div class="suite-liste" hidden>' + liste.slice(5).map(entreeEnvoi).join("") + "</div>" +
            '<button type="button" class="lien-bouton" data-voir-suite>' + esc(Mn("msgDemoVoirAnciennes", liste.length - 5)) + "</button>"
          : "") + "</div>";
    }
    return { titre: M("msgEnvoiTitre"), onglet: null, html: html };
  }

  function ecranEnregistrer() {
    var nbPersonnes = etat.groupes.reduce(function (n, g) { return n + g.personnes.length; }, 0);
    var partage = typeof navigator.canShare === "function" && typeof File === "function";
    var html = retour("#accueil", M("ongletAccueil")) + entete(D("etiquette"), M("enregistrerTitre")) + avertissement() +
      "<p>" + esc(M("enregistrerTexte")) + "</p>" +
      '<p class="discret note-bas">' + esc(M("enregistrerContenu", { groupes: Mn("nGroupes", etat.groupes.length), personnes: Mn("nPersonnes", nbPersonnes) })) + "</p>" +
      '<div class="section">' +
      '<button type="button" class="bouton bouton--principal" data-enregistrer-essai>' + esc(M("enregistrerBouton")) + "</button>" +
      (partage ? '<button type="button" class="bouton bouton--secondaire" data-envoyer-essai>' + esc(M("envoyerBouton")) + "</button>" : "") +
      '<p class="message-ok" id="essai-statut" role="status" hidden></p></div>';
    return { titre: M("enregistrerTitre"), onglet: null, html: html };
  }

  function fichierEssai() {
    var nom = Gr.nomFichierEssai();
    return { nom: nom, texte: Gr.exporterEssai(etat) };
  }

  function statutEssai(texte) {
    var z = document.getElementById("essai-statut");
    if (z) { z.hidden = !texte; z.textContent = texte; }
  }

  function enregistrerEssai() {
    var f = fichierEssai();
    var url = URL.createObjectURL(new Blob([f.texte], { type: "application/json" }));
    telecharger(f.nom, url);
    setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
    statutEssai(M("essaiEnregistre", { nom: f.nom }));
  }

  function envoyerEssai() {
    var f = fichierEssai();
    var fichier = new File([f.texte], f.nom, { type: "application/json" });
    if (!navigator.canShare || !navigator.canShare({ files: [fichier] })) { statutEssai(M("essaiEnvoiImpossible")); return; }
    navigator.share({ files: [fichier], title: M("enregistrerTitre") }).catch(function (err) {
      if (!err || err.name !== "AbortError") { statutEssai(M("essaiEnvoiImpossible")); }
    });
  }

  function ecranOuvrir() {
    var html = retour("#accueil", M("ongletAccueil")) + entete(D("etiquette"), M("ouvrirTitre")) +
      "<p>" + esc(M("ouvrirTexte")) + "</p>" +
      '<div class="section">' +
      '<input type="file" id="fichier-essai" class="visuellement-cache">' +
      '<label class="bouton bouton--principal" for="fichier-essai">' + esc(M("choisirFichier")) + "</label>" +
      '<p class="champ-erreur" id="essai-erreur" role="alert"></p></div>';
    return { titre: M("ouvrirTitre"), onglet: null, html: html };
  }

  function ouvrirEssai(fichier) {
    var zone = document.getElementById("essai-erreur");
    var lecteur = new FileReader();
    lecteur.onload = function () {
      var r = Gr.lireEssai(String(lecteur.result), DONNEES.version);
      if (!r.ok) { zone.textContent = M(r.raison === "ancien" ? "essaiAncien" : "essaiIllisible"); return; }
      // Demande 017 : ouvrir un essai efface ce qui est sur le téléphone ; bouton rouge, curseur sur « Annuler » (ergonomie, ligne 8).
      confirmer(M("confirmerOuvrir", { nom: fichier.name }), M("fenetreOuvrirEssai"), function () {
        // Grand vert, 2ᵉ passe, essai 3 : un essai enregistré avant l'arrivée des Tilleuls les reçoit tout de suite, comme au chargement.
        ajouterExemples(r.etat);
        etat = Pa.reprendre(Re.reprendre(Ev.reprendreTout(Gr.rattacherActions(r.etat)))); // essais enregistrés avant la demande 005b ; postes repris (demande 020)
        sauver();
        annulationFaite = null; moisAffiche = null; noteVolontaire = null;
        appliquerCouleur();
        remplirOnglets();
        remplirDemo();
        var nb = etat.groupes.reduce(function (n, g) { return n + g.personnes.length; }, 0);
        message = M("essaiOuvert", { groupes: Mn("nGroupes", etat.groupes.length), personnes: Mn("nPersonnes", nb) });
        aller("#accueil");
      });
    };
    lecteur.onerror = function () { zone.textContent = M("essaiIllisible"); };
    lecteur.readAsText(fichier);
  }

  // ---------- Demande 021 : le tableau ouvert par lien, s'inscrire et se retirer ----------
  // Le lien des parents marche quel que soit le groupe ouvert dans la démo :
  // on cherche l'événement (ou l'inscription) dans tous les groupes.

  function evenementPartout(id) {
    for (var i = 0; i < etat.groupes.length; i++) {
      var g = etat.groupes[i];
      var e = g.evenements ? L.trouverEvenement(g, id) : null;
      if (e) { return { groupe: g, evenement: e }; }
    }
    return null;
  }

  function inscriptionPartout(jeton) {
    for (var i = 0; i < etat.groupes.length; i++) {
      var g = etat.groupes[i];
      var t = g.evenements ? L.trouverInscription(g, jeton) : null;
      if (t) { t.groupe = g; return t; }
    }
    return null;
  }

  // L'événement du tableau affiché : sur le tableau ouvert par lien, il peut être celui d'un autre groupe que celui de la démo.
  function evenementAffiche(id) {
    if (!parLien) { return L.trouverEvenement(G(), id); }
    var t = evenementPartout(id);
    return t ? t.evenement : null;
  }

  // Ce que l'appareil retient (stockage du navigateur, à part de l'état de l'appli) : prénom, nom, téléphone, e-mail, et les liens
  // personnels des inscriptions faites d'ici. Jamais montré en clair : seulement « Karim B. ». Effacé par « Ce n'est pas moi » et par
  // « Réinitialiser la démo » ; absent du fichier d'essai.
  var volontaireGarde = null; // la même chose, gardée le temps de la visite quand le navigateur refuse d'écrire
  function memoireVolontaire() {
    var o;
    try { var texte = window.localStorage.getItem(CLE_VOLONTAIRE); o = texte ? JSON.parse(texte) : null; } catch (err) { o = volontaireGarde; }
    if (!o || typeof o !== "object" || typeof o.prenom !== "string" || typeof o.nom !== "string" || !o.prenom || !o.nom) { return null; }
    return {
      prenom: o.prenom, nom: o.nom, telephone: typeof o.telephone === "string" ? o.telephone : "", email: typeof o.email === "string" ? o.email : "",
      jetons: Array.isArray(o.jetons) ? o.jetons.filter(function (j) { return typeof j === "string"; }) : []
    };
  }
  function ecrireMemoireVolontaire(o) {
    volontaireGarde = o;
    try {
      if (o) { window.localStorage.setItem(CLE_VOLONTAIRE, JSON.stringify(o)); } else { window.localStorage.removeItem(CLE_VOLONTAIRE); }
    } catch (err) { /* la démo marche quand même */ }
  }
  function oublierJeton(jeton) {
    var m = memoireVolontaire();
    if (!m) { return; }
    m.jetons = m.jetons.filter(function (j) { return j !== jeton; });
    ecrireMemoireVolontaire(m);
  }

  // Qui regarde le tableau de cet événement. Dans l'appli : la personne choisie (sa fiche). Par lien : personne d'autre que ce que
  // l'appareil a retenu, quel que soit le choix du menu Démo.
  function contexteVolontaires(e) {
    var t = parLien ? evenementPartout(e.id) : null;
    return {
      groupe: t ? t.groupe : G(), lien: parLien, bureau: !parLien && gere(), actif: !L.estPasse(e),
      memoire: parLien ? memoireVolontaire() : null, moi: parLien ? null : moi()
    };
  }
  function estAMoi(v, ctx) {
    if (ctx.lien) { return !v.personneId && !!ctx.memoire && ctx.memoire.jetons.indexOf(v.jeton) >= 0; }
    return !!ctx.moi && v.personneId === ctx.moi.id;
  }

  // Écran 2 : le même tableau que dans l'appli, sans menu ni connexion. En tête, l'association, l'événement, la date et le lieu.
  function ecranTableauLien(id) {
    var trouve = evenementPartout(id);
    // Dans un groupe simple, un lien inconnu garde la page d'avant, sans mot d'association.
    if (!trouve) { return estAsso() ? lienTableauInconnu() : lienInconnu(); }
    var e = trouve.evenement, asso = trouve.groupe, passe = L.estPasse(e);
    var vide = !postesDe(e).length || !e.creneaux.length;
    var html = '<header class="affiche">' +
      '<p class="surtitre">' + esc(asso.nom) + "</p>" +
      '<h1 tabindex="-1">' + esc(e.titre) + "</h1>" +
      '<p class="affiche-date">' + esc([dateEvenementLongue(e), e.lieu].filter(Boolean).join(" · ")) + "</p>" +
      (passe || vide ? "" : '<p class="affiche-texte">' + esc(MA("tableauLienTexte")) + "</p>") +
      "</header>";
    if (passe) { html += etatVide("chemin", MA("lienTableauPasse"), ""); }
    else if (vide) { html += etatVide("panneau", MA("aucunPoste"), esc(MA("aucunPosteAideMembre"))); }
    else { html += compteurVolontaires(e) + tableauVolontaires(e); }
    // Demande 020b : à l'ordinateur, le même tableau en lignes, sur toute la largeur ; la même feuille sur le papier.
    var tableau = !passe && !vide;
    return { titre: MA("tableauVolontairesTitre", { nom: e.titre }), parent: true, groupe: asso, tableauLien: true, html: html, large: tableau, feuille: tableau ? e.id : "", vert: "lien" };
  }
  function lienTableauInconnu() {
    return {
      titre: MA("lienTableauInconnu"), parent: true,
      html: '<section class="confirmation"><h1 tabindex="-1">' + esc(MA("lienTableauInconnu")) + "</h1>" +
        etatVide("chemin", MA("lienInconnuAide"), "") + "</section>"
    };
  }

  // N21 · Le message d'après-inscription : une bande fixe en bas de l'écran, qui reste jusqu'au geste suivant. Aucun bouton.
  // Jamais de nom complet ni de contact : « C'est noté. », la ligne du rappel s'il est demandé, puis les liens.
  function bandeMessage(e) {
    var n = noteVolontaire, h;
    if (!n || n.evenement !== e.id) { return ""; }
    if (n.sorte === "notee") {
      h = "<p><strong>" + esc(MA("inscriptionNotee")) + "</strong></p>" +
        (n.rappel ? '<p class="bande-rappel">' + esc(n.rappel) + "</p>" : "") +
        '<p class="bande-liens"><button type="button" class="lien-bouton lien-bouton--ligne" data-annuler-note>' + esc(MA("annulerMonInscription")) + "</button>" +
        (n.lien ? '<a class="lien-bouton lien-bouton--ligne" id="garder-mon-lien" href="#annuler/' + esc(n.jeton) + '">' + esc(MA("garderMonLien")) + "</a>" : "") + "</p>";
    } else {
      h = "<p>" + esc(n.sorte === "retiree" ? MA("inscriptionRetiree", { nom: n.nom }) : MA("placeLiberee")) + "</p>";
    }
    return '<div class="bande-message" id="bande-message"><div class="message-ok" role="status">' + h + "</div></div>";
  }

  // Après un geste : le curseur revient sur la case touchée (la sienne, sinon une case libre du créneau, sinon son résumé),
  // et elle remonte au-dessus de la bande si elle était dessous.
  function curseurSurCreneau(creneauId, jeton) {
    var c = CSS.escape(creneauId || ""), j = CSS.escape(jeton || "");
    var selecteurs = (jeton ? ['[data-ma-case="' + j + '"]', '[data-inscrit="' + j + '"]'] : [])
      .concat(['[data-inscrire="' + c + '"]', '[data-resume="' + c + '"]']);
    for (var i = 0; i < selecteurs.length; i++) {
      var el = Array.prototype.filter.call(document.querySelectorAll("#vue " + selecteurs[i]), function (x) { return x.getClientRects().length > 0; })[0];
      if (el) { el.focus({ preventScroll: true }); el.scrollIntoView({ block: "nearest" }); return; }
    }
  }

  // ---------- Les fenêtres sans adresse : s'inscrire (3), se retirer (5), la fiche d'un inscrit pour le bureau (7) ----------
  // Une seule fenêtre à la fois (#fenetre-volontaire, dans index.html), au même aspect que celle de la 017 : collée en bas au
  // téléphone, au centre à l'ordinateur ; Échap, « Annuler » et le retour du navigateur la ferment ; le curseur revient sur la case.
  // Tout ce qui est saisi passe par esc() : un nom s'affiche comme du texte, jamais comme du HTML.
  var fenetreVol = null; // { sorte, evenement, creneau, jeton, retour, oublie, refus }

  function fenetreVolontaire() { return document.getElementById("fenetre-volontaire"); }
  // Le jour du créneau et ses heures (« samedi 13 juin », « 10 h – 11 h »), et non l'horaire écrit (« La veille, 18 h – 20 h »).
  function quoiCreneau(e, c) { return { poste: nomDuPoste(e, c), jour: fmtLong.format(L.jourCreneau(e, c)), horaire: horaires(c.debut, c.fin) }; }
  // Essai 2 de la demande 021 (direction artistique) : dans une phrase de mots.js, l'horaire ne se coupe pas au tiret. Il est mis
  // dans un span.insecable ; s'il ne tient pas sur la ligne, il passe à la ligne en bloc. Tout reste du texte : la phrase et
  // l'horaire sont échappés, seul le span est écrit ici. La phrase est d'abord lue avec un repère à la place de l'horaire
  // (reperHoraire), puis le repère est remplacé (horaireInsecable).
  var REPERE_HORAIRE = "\u0001";
  function reperHoraire(valeurs) {
    var v = {};
    Object.keys(valeurs).forEach(function (k) { v[k] = k === "horaire" ? REPERE_HORAIRE : String(valeurs[k]).split(REPERE_HORAIRE).join(""); });
    return v;
  }
  function horaireInsecable(phrase, horaire) {
    return esc(phrase).split(REPERE_HORAIRE).join('<span class="insecable">' + esc(horaire) + "</span>");
  }
  // « Rappel par SMS le vendredi 12 juin à 18 h. » ; sans moyen tant qu'aucun contact n'est bon.
  function ligneRappel(e, c, moyen) {
    var jour = fmtLong.format(L.ajouterJours(L.jourCreneau(e, c), -1));
    return moyen ? MA("rappelLigne", { moyen: MA(moyen === "sms" ? "rappelParSms" : "rappelParEmail"), jour: jour }) : MA("rappelLigneSansMoyen", { jour: jour });
  }
  function boutonFermerSeul() {
    return '<div class="fenetre-boutons"><button type="button" class="bouton bouton--secondaire" data-fermer-volontaire>' + esc(MA("fenetreFermer")) + "</button></div>";
  }
  function htmlVousEtes(memoire) {
    return '<p class="vous-etes" id="vous-etes">' + esc(MA("vousEtes", { nom: L.nomPublic(memoire) })) + "</p>" +
      '<button type="button" class="lien-bouton lien-bouton--ligne" data-pas-moi>' + esc(MA("ceNEstPasMoi")) + "</button>";
  }
  // Les contacts qui servent au rappel : ceux de la fiche pour un membre, ceux que l'appareil a retenus, sinon ceux des champs (null).
  function contactsConnus(ctx) {
    if (!ctx.lien) { return L.contactsDe({ personneId: ctx.moi.id }, ctx.groupe); }
    return ctx.memoire ? { telephone: ctx.memoire.telephone, email: ctx.memoire.email } : null;
  }

  function htmlInscription(e, c, ctx, x) {
    var deja = c.inscrits.some(function (v) { return estAMoi(v, ctx); });
    if (deja) { return '<p class="fenetre-phrase" id="fenetre-volontaire-nom">' + esc(MA("refusDejaInscrit")) + "</p>" + boutonFermerSeul(); }
    var q = quoiCreneau(e, c);
    var h = '<form class="form-inscription" novalidate>' +
      '<p class="fenetre-phrase" id="fenetre-volontaire-nom">' + horaireInsecable(MA("inscriptionQuestion", reperHoraire(q)), q.horaire) + "</p>";
    var champNom = champ("nom", MA("champNomVolontaire"), 'autocomplete="family-name" autocapitalize="words" maxlength="' + L.LIMITES_VOLONTAIRE.nom + '"', MA("champNomVolontaireAide"));
    if (ctx.lien && ctx.memoire) {
      h += htmlVousEtes(ctx.memoire);
    } else if (ctx.lien) {
      h += (x.oublie ? '<p class="discret appareil-oublie" id="appareil-oublie" role="status">' + esc(MA("appareilOublie", { nom: x.oublie })) + "</p>" : "") +
        champ("prenom", MA("msgLienChampPrenom"), 'autocomplete="given-name" autocapitalize="words" maxlength="' + L.LIMITES_VOLONTAIRE.prenom + '"', "") + champNom +
        champ("telephone", MA("champTelephoneVolontaire"), 'autocomplete="tel" inputmode="tel"', MA("champContactVolontaireAide"), "tel") +
        champ("email", MA("champEmailVolontaire"), 'autocomplete="email" inputmode="email" autocapitalize="off" spellcheck="false"', "", "email");
    } else if (!String(ctx.moi.nom || "").trim()) {
      // Une personne sans nom dans sa fiche le tape pour cette inscription seulement.
      h += champNom;
    }
    // Pas de case de rappel : membre sans contact dans sa fiche ; veille du créneau, 18 h, déjà passée.
    var connus = contactsConnus(ctx);
    if (L.rappelPossible(e, c) && (!connus || L.moyensRappel(connus).length)) {
      var option = function (valeur, cle, coche) {
        return '<label class="choix-option"><input type="radio" name="moyen" value="' + valeur + '"' + (coche ? " checked" : "") + '><span class="choix-titre">' + esc(MA(cle)) + "</span></label>";
      };
      h += '<label class="choix-option rappel-option"><input type="checkbox" name="rappel" id="rappel-veille">' +
        '<span class="choix-texte"><span class="choix-titre">' + esc(MA("rappelCase")) + '</span><span class="choix-detail" id="rappel-ligne" aria-live="polite" hidden></span></span></label>' +
        '<fieldset class="choix rappel-moyen" id="rappel-moyen" hidden><legend class="visuellement-cache">' + esc(MA("rappelChoixTitre")) + "</legend>" +
        option("sms", "rappelChoixSms", true) + option("email", "rappelChoixEmail", false) + "</fieldset>";
    }
    return h + '<p class="erreur-generale" id="erreur-inscription" role="alert"></p>' +
      '<div class="fenetre-boutons"><button type="submit" class="bouton bouton--principal" id="je-m-inscris">' + esc(MA("jeMInscris")) + "</button>" +
      '<button type="button" class="bouton bouton--secondaire" data-fermer-volontaire>' + esc(MA("fenetreAnnuler")) + "</button></div></form>";
  }

  function htmlRetrait(e, c, ctx) {
    var q = quoiCreneau(e, c);
    return '<p class="fenetre-phrase" id="fenetre-volontaire-nom">' + horaireInsecable(MA("retraitQuestion", reperHoraire(q)), q.horaire) + "</p>" +
      (ctx.lien && ctx.memoire ? htmlVousEtes(ctx.memoire) : "") +
      '<div class="fenetre-boutons"><button type="button" class="bouton bouton--principal" id="je-me-retire" data-me-retirer>' + esc(MA("jeMeRetire")) + "</button>" +
      '<button type="button" class="bouton bouton--secondaire" data-fermer-volontaire>' + esc(MA("fenetreAnnuler")) + "</button></div>";
  }

  // Bureau seul : le nom complet, le poste et l'horaire, le contact en texte (le téléphone, puis l'e-mail), puis deux boutons secondaires.
  function htmlFiche(e, c, ctx, v) {
    var contacts = L.contactsDe(v, ctx.groupe);
    var lignes = [contacts.telephone, contacts.email].filter(Boolean);
    return '<h2 class="fenetre-titre" id="fenetre-volontaire-nom">' + esc(L.nomEntier(v, ctx.groupe)) + "</h2>" +
      '<p class="personne-detail">' + esc(MA("fenetreCasesTitre", { poste: nomDuPoste(e, c), horaire: horaireLu(e, c) })) + "</p>" +
      (lignes.length
        ? lignes.map(function (l) { return '<p class="personne-contact">' + esc(l) + "</p>"; }).join("")
        : '<p class="calme" id="inscrit-sans-contact">' + esc(MA("inscritSansContact")) + "</p>") +
      '<div class="fenetre-boutons">' +
      (ctx.actif ? '<button type="button" class="bouton bouton--secondaire" data-retirer-inscrit>' + esc(MA("retirerCetInscrit")) + "</button>" : "") +
      '<button type="button" class="bouton bouton--secondaire" data-fermer-volontaire>' + esc(MA("fenetreFermer")) + "</button></div>";
  }

  function dessinerFenetreVolontaire() {
    var x = fenetreVol, f = fenetreVolontaire();
    var e = evenementAffiche(x.evenement), c = e && L.trouverCreneau(e, x.creneau);
    var html;
    if (x.refus || !c) {
      html = '<p class="fenetre-phrase" id="fenetre-volontaire-nom">' + esc(x.refus || MA("creneauIntrouvable")) + "</p>" + boutonFermerSeul();
    } else {
      var ctx = contexteVolontaires(e);
      var t = x.jeton ? L.trouverInscription(ctx.groupe, x.jeton) : null;
      html = x.sorte === "inscription" ? htmlInscription(e, c, ctx, x)
        : !t ? boutonFermerSeul()
        : x.sorte === "retrait" ? htmlRetrait(e, c, ctx) : htmlFiche(e, c, ctx, t.volontaire);
    }
    f.innerHTML = html;
    var form = f.querySelector(".form-inscription");
    if (form) { majRappel(form); }
  }
  // Curseur à l'ouverture : le premier champ s'il y en a un, sinon « Je m'inscris » ou « Je me retire » ; « Fermer » sur la fiche.
  function curseurFenetreVolontaire() {
    var f = fenetreVolontaire();
    var el = f.querySelector(".champ input") || f.querySelector(".bouton--principal") || f.querySelector("[data-fermer-volontaire]");
    if (el) { el.focus(); }
  }

  // sorte : « inscription » (une case « Libre »), « retrait » (sa propre case), « fiche » (une case prise, pour le bureau).
  // Chaque droit est contrôlé ici : un geste fabriqué n'ouvre rien.
  function ouvrirFenetreVolontaire(sorte, cible) {
    var f = fenetreVolontaire();
    if (!f || f.open || fenetreEnCours) { return; }
    var e = evenementAffiche(cible.getAttribute("data-evenement") || "");
    if (!e) { return; }
    var ctx = contexteVolontaires(e);
    var jeton = sorte === "inscription" ? "" : cible.getAttribute(sorte === "retrait" ? "data-ma-case" : "data-inscrit") || "";
    var t = jeton ? L.trouverInscription(ctx.groupe, jeton) : null;
    var c = sorte === "inscription" ? L.trouverCreneau(e, cible.getAttribute("data-inscrire") || "") : t && t.evenement === e ? t.creneau : null;
    if (!c) { return; }
    // Aucune fenêtre : événement passé, créneau fermé ou complet, case d'un autre (hors bureau).
    if (sorte === "inscription" && (!ctx.actif || L.estComplet(c))) { return; }
    if (sorte === "retrait" && (!ctx.actif || !estAMoi(t.volontaire, ctx))) { return; }
    if (sorte === "fiche" && (!ctx.bureau || estAMoi(t.volontaire, ctx))) { return; }
    // Jamais deux fenêtres : celle des cases laisse la place, et le curseur reviendra sur le résumé.
    var retour = cible, cases = document.getElementById("fenetre-cases");
    if (cases && cases.open) { retour = retourCases; fermerCases(false); }
    // Le message d'après-inscription reste jusqu'au geste suivant : toucher une case l'efface.
    if (noteVolontaire) {
      noteVolontaire = null;
      var bande = document.getElementById("bande-message");
      if (bande) { bande.remove(); poserBande(); }
    }
    fenetreVol = { sorte: sorte, evenement: e.id, creneau: c.id, jeton: jeton, retour: retour, oublie: "", refus: "" };
    dessinerFenetreVolontaire();
    f.showModal();
    curseurFenetreVolontaire();
  }

  // rendreCurseur : vrai pour « Annuler », « Fermer » et Échap ; faux quand l'écran change ou qu'il vient d'être redessiné.
  function fermerFenetreVolontaire(rendreCurseur) {
    var f = fenetreVolontaire(), x = fenetreVol;
    if (!x) { return; }
    fenetreVol = null;
    if (f.open) { f.close(); }
    f.innerHTML = "";
    if (!rendreCurseur) { return; }
    if (x.retour && document.body.contains(x.retour)) { x.retour.focus({ preventScroll: true }); } else { curseurSurCreneau(x.creneau, x.jeton); }
  }

  // La case du rappel, sa ligne et le choix du moyen suivent les contacts, sans redessiner aucun champ. Rend le moyen demandé, ou "".
  function majRappel(form) {
    var coche = form.querySelector("#rappel-veille"), x = fenetreVol;
    if (!coche || !x) { return ""; }
    var e = evenementAffiche(x.evenement), c = e && L.trouverCreneau(e, x.creneau);
    if (!c) { return ""; }
    var contacts = form.elements.telephone
      ? { telephone: form.elements.telephone.value, email: form.elements.email.value }
      : contactsConnus(contexteVolontaires(e)) || { telephone: "", email: "" };
    var moyens = L.moyensRappel(contacts);
    // Le moyen suit le contact ; on ne choisit que si les deux sont donnés, « Par SMS » d'abord.
    var moyen = moyens.length === 2 ? (valeurRadio(form, "moyen") || "sms") : moyens[0] || "";
    form.querySelector("#rappel-moyen").hidden = !(coche.checked && moyens.length === 2);
    var ligne = form.querySelector("#rappel-ligne");
    ligne.hidden = !coche.checked;
    ligne.textContent = coche.checked ? ligneRappel(e, c, moyen) : "";
    return coche.checked ? moyen : "";
  }
  // Pendant la frappe : la phrase « un téléphone ou un e-mail » porte sur les deux champs, elle s'efface si l'un des deux change.
  function saisieInscription(champ) {
    var form = champ.form;
    if (champ.name === "email") {
      var zone = form.querySelector("#erreur-telephone");
      if (zone && zone.getAttribute("data-code") === "aucun") {
        zone.textContent = ""; zone.removeAttribute("data-code");
        form.elements.telephone.setAttribute("aria-invalid", "false");
      }
    }
    erreurGenerale(form, "");
    majRappel(form);
  }

  // Le refus qui remplace le contenu de la fenêtre (« Fermer » seul) ; le tableau est à jour derrière.
  function refuserDansLaFenetre(phrase) {
    fenetreVol.refus = phrase;
    fenetreVol.retour = null;
    rendre({ garderDefilement: true });
    dessinerFenetreVolontaire();
    curseurFenetreVolontaire();
  }

  function envoyerInscription(form) {
    var x = fenetreVol;
    if (!x || x.sorte !== "inscription") { return; }
    var e = evenementAffiche(x.evenement), c = e && L.trouverCreneau(e, x.creneau);
    if (!c) { refuserDansLaFenetre(MA("creneauIntrouvable")); return; }
    var ctx = contexteVolontaires(e);
    if (!ctx.actif) { fermerFenetreVolontaire(true); return; }
    var el = form.elements;
    var saisie = ctx.lien && ctx.memoire ? ctx.memoire
      : { prenom: el.prenom ? el.prenom.value : "", nom: el.nom ? el.nom.value : "", telephone: el.telephone ? el.telephone.value : "", email: el.email ? el.email.value : "" };
    var r = L.inscrire(ctx.groupe, e.id, c.id, saisie, { membre: ctx.lien ? null : ctx.moi, rappel: majRappel(form) });
    if (!r.ok && r.raison === "saisie") {
      montrerErreurs(form, ["prenom", "nom", "telephone", "email"], r.erreurs, {
        "prenom:vide": MA("msgLienErreurPrenom"), "prenom:long": MA("msgLienErreurPrenomLong"),
        "nom:vide": MA("erreurNomVolontaireVide"), "nom:sansLettre": MA("erreurNomVolontaireSansLettre"), "nom:long": MA("erreurNomVolontaireLong"),
        "telephone:aucun": MA("erreurContactVolontaire"), "telephone:invalide": MA("erreurTelephoneVolontaire"), "email:invalide": MA("erreurEmailVolontaire")
      });
      return;
    }
    if (!r.ok && r.raison === "deja") {
      // Une saisie qui est déjà celle d'un inscrit du créneau : le refus s'écrit au-dessus de « Je m'inscris », rien n'est vidé.
      if (el.prenom) { erreurGenerale(form, MA("refusDejaInscrit")); } else { refuserDansLaFenetre(MA("refusDejaInscrit")); }
      return;
    }
    if (!r.ok) { refuserDansLaFenetre(MA(r.raison === "complet" ? "refusPlacePrise" : "creneauIntrouvable")); return; }
    sauver();
    if (ctx.lien) {
      var v = r.volontaire;
      ecrireMemoireVolontaire({ prenom: v.prenom, nom: v.nom, telephone: v.telephone, email: v.email, jetons: (ctx.memoire ? ctx.memoire.jetons : []).concat([r.jeton]) });
    }
    noteVolontaire = { evenement: e.id, sorte: "notee", jeton: r.jeton, lien: ctx.lien, rappel: r.volontaire.rappel ? ligneRappel(e, c, r.volontaire.rappel) : "" };
    fermerFenetreVolontaire(false);
    rendre({ garderDefilement: true });
    curseurSurCreneau(c.id, r.jeton);
  }

  // « Ce n'est pas moi » : un toucher, sans confirmation. L'appareil oublie le prénom, le nom, le contact et les liens personnels.
  // Dans la fenêtre d'inscription, les quatre champs reviennent vides ; dans la fenêtre de retrait, elle se ferme et personne n'est retiré.
  function pasMoi() {
    var x = fenetreVol, m = memoireVolontaire();
    if (!x) { return; }
    ecrireMemoireVolontaire(null);
    if (x.sorte !== "inscription") {
      fermerFenetreVolontaire(false);
      rendre({ garderDefilement: true });
      curseurSurCreneau(x.creneau, x.jeton);
      return;
    }
    x.oublie = m ? sansPointFinal(L.nomPublic(m)) : "";
    x.retour = null;
    rendre({ garderDefilement: true });
    dessinerFenetreVolontaire();
    curseurFenetreVolontaire();
  }

  // Se retirer de sa propre case : depuis la fenêtre (« Je me retire ») ou depuis le message (« Annuler mon inscription », sans fenêtre).
  function retirerMaCase(evenementId, creneauId, jeton) {
    var e = evenementAffiche(evenementId);
    if (!e) { return; }
    var ctx = contexteVolontaires(e);
    var t = L.trouverInscription(ctx.groupe, jeton);
    if (t && t.evenement === e && ctx.actif && estAMoi(t.volontaire, ctx)) {
      creneauId = t.creneau.id;
      L.annuler(ctx.groupe, jeton);
      sauver();
      if (ctx.lien) { oublierJeton(jeton); }
      noteVolontaire = { evenement: e.id, sorte: "liberee" };
    } else { noteVolontaire = null; }
    rendre({ garderDefilement: true });
    curseurSurCreneau(creneauId);
  }
  function meRetirer() {
    var x = fenetreVol;
    if (!x || x.sorte !== "retrait") { return; }
    fermerFenetreVolontaire(false);
    retirerMaCase(x.evenement, x.creneau, x.jeton);
  }
  function annulerNote() {
    var n = noteVolontaire;
    if (!n || n.sorte !== "notee") { return; }
    retirerMaCase(n.evenement, "", n.jeton);
  }

  // « Retirer cet inscrit » (bureau seul, événement à venir) : la fiche se ferme, la fenêtre de confirmation de la 017 s'ouvre, rouge,
  // le curseur sur « Annuler ». Demande 020c (journal du 2026-12-02) : la personne serait prévenue, et le menu Démo le montre ; son
  // lien personnel dira « C'est annulé. ».
  function demanderRetraitInscrit() {
    var x = fenetreVol;
    if (!x || x.sorte !== "fiche") { return; }
    var e = evenementAffiche(x.evenement);
    var ctx = e ? contexteVolontaires(e) : null;
    var t = ctx ? L.trouverInscription(ctx.groupe, x.jeton) : null;
    fermerFenetreVolontaire(true);
    if (!t || !ctx.bureau || !ctx.actif) { return; }
    // Correction du 2026-12-03 : « Cette personne sera prévenue. » si elle a laissé un contact ; sinon « Karim B. n'a pas laissé de contact. ».
    var sans = L.aUnContact(t.volontaire, ctx.groupe) ? [] : [L.nomPublic(t.volontaire, ctx.groupe)];
    confirmer(MA("confirmerRetraitInscrit", { nom: L.nomEntier(t.volontaire, ctx.groupe), suite: suitePrevenir(1 - sans.length, sans) }), MA("fenetreRetirerInscrit"), function () {
      if (parLien || !gere()) { return; }
      // L'inscrit s'est retiré entre-temps : pas de phrase, la case est déjà « Libre ».
      var r = L.retirerInscrit(G(), x.jeton);
      if (r.ok) { sauver(); noteVolontaire = { evenement: x.evenement, sorte: "retiree", nom: r.nom }; }
      rendre({ garderDefilement: true });
      curseurSurCreneau(x.creneau);
    });
  }

  (function () {
    var f = fenetreVolontaire();
    if (!f) { return; }
    f.addEventListener("click", function (ev) {
      var b = ev.target.closest ? ev.target.closest("button") : null;
      if (!b || !fenetreVol) { return; } // un toucher sur le voile ne fait rien
      if (b.hasAttribute("data-fermer-volontaire")) { fermerFenetreVolontaire(true); }
      else if (b.hasAttribute("data-pas-moi")) { pasMoi(); }
      else if (b.hasAttribute("data-me-retirer")) { meRetirer(); }
      else if (b.hasAttribute("data-retirer-inscrit")) { demanderRetraitInscrit(); }
    });
    f.addEventListener("cancel", function (ev) { ev.preventDefault(); fermerFenetreVolontaire(true); });
    f.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); fermerFenetreVolontaire(true); return; }
      if (ev.key !== "Tab") { return; }
      // Le curseur reste dans la fenêtre : après le dernier élément, le premier, et dans l'autre sens.
      var tous = Array.prototype.filter.call(f.querySelectorAll("input, button, a[href]"), function (el) { return el.getClientRects().length > 0 && !el.disabled; });
      var i = tous.indexOf(document.activeElement);
      if (!tous.length) { return; }
      if (ev.shiftKey ? i <= 0 : i === tous.length - 1) { ev.preventDefault(); tous[ev.shiftKey ? tous.length - 1 : 0].focus(); }
    });
  })();

  // sorte : "text" (par défaut), "date" ou "time" (saisie de date ou d'heure du téléphone).
  // note : une phrase en .discret sous le champ, qui n'est pas une erreur (demande 009).
  function champ(nom, libelle, attributs, aide, sorte, erreur, note) {
    var idAide = aide ? "aide-" + nom : "";
    return '<div class="champ">' +
      '<label for="champ-' + nom + '">' + esc(libelle) + "</label>" +
      (aide ? '<p class="champ-aide" id="' + idAide + '">' + esc(aide) + "</p>" : "") +
      '<input id="champ-' + nom + '" name="' + nom + '" type="' + (sorte || "text") + '" ' + attributs +
      ' aria-describedby="' + (idAide ? idAide + " " : "") + (note ? "note-" + nom + " " : "") + "erreur-" + nom + '">' +
      (note ? '<p class="discret champ-note" id="note-' + nom + '">' + esc(note) + "</p>" : "") +
      '<p class="champ-erreur" id="erreur-' + nom + '">' + esc(erreur || "") + "</p></div>";
  }

  // ---------- Écran 8 : la page du lien personnel (#annuler/<jeton>, adresse inchangée) ----------
  // Sans menu. « Je me retire » (un toucher), « M'envoyer mon lien », « Ajouter à mon agenda », « Voir le tableau ».
  // L'adresse du lien n'est plus écrite à l'écran. Prénom et initiale seulement.

  function ajouterAgenda(jeton) {
    var t = inscriptionPartout(jeton);
    if (!t || t.volontaire.personneId) { return; }
    var ics = L.fichierAgenda(t.groupe, t.evenement, t.creneau, lienPersonnel(jeton), null, jeton);
    var url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    telecharger(MA("agendaFichierVolontaire", { id: esc(t.evenement.id) }), url);
    setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
  }

  // « C'est annulé. » : après son propre retrait (creneau connu), ou quand le bureau a retiré l'inscription (seul le jeton est gardé).
  // Essai 2 de la demande 021 : l'horaire, s'il est donné à part, ne se coupe pas (span.insecable) ; les mots ne changent pas.
  // Demande 020b (cinquième point d'apparence du 2026-12-01) : seules les heures restent insécables (« 13 h – 17 h ») ; un horaire
  // écrit (« Le matin, avant 9 h ») se coupe à ses espaces. heures : les heures du créneau, telles qu'elles s'écrivent.
  function heuresInsecables(horaire, heures) {
    var i = heures ? horaire.indexOf(heures) : -1;
    if (i < 0) { return esc(horaire); }
    return esc(horaire.slice(0, i)) + '<span class="insecable">' + esc(heures) + "</span>" + esc(horaire.slice(i + heures.length));
  }
  function pageAnnulee(evenementId, creneau, horaire, heures) {
    // Les textes de cette page sont ceux d'avant la 021, tels quels (parcours 021 : « la page actuelle « C'est annulé. » »).
    return {
      titre: "Inscription annulée", parent: true,
      html: '<section class="confirmation"><h1 tabindex="-1">C\'est annulé.</h1>' +
        (creneau ? "<p>Votre place au créneau <strong>" + esc(creneau) + (horaire ? ", " + heuresInsecables(horaire, heures) : "") + "</strong> est libérée. Merci de nous avoir prévenus.</p>" : "") +
        "<p class=\"discret\">Si vous l'aviez ajouté à votre agenda, pensez à l'en retirer.</p>" +
        '<a class="bouton bouton--secondaire" href="#volontaires/' + esc(evenementId) + '">Choisir un autre créneau</a></section>'
    };
  }

  function ecranAnnuler(jeton) {
    if (annulationFaite && annulationFaite.jeton === jeton) { return pageAnnulee(annulationFaite.evenementId, annulationFaite.creneau, annulationFaite.horaire, annulationFaite.heures); }
    var t = inscriptionPartout(jeton);
    // Un membre inscrit dans l'appli n'a pas de lien personnel : il se retire dans l'appli.
    if (!t || t.volontaire.personneId) {
      for (var i = 0; i < etat.groupes.length; i++) {
        var retire = etat.groupes[i].evenements ? L.evenementDuRetrait(etat.groupes[i], jeton) : null;
        if (retire) { return pageAnnulee(retire.id, ""); }
      }
      return lienSansInscription(jeton);
    }
    var v = t.volontaire, e = t.evenement, c = t.creneau;
    var inscritAuNom = MA("lienInscritAuNom").split("{nom}");
    // « M'envoyer mon lien » ouvre le SMS ou l'e-mail, le lien dans le message, sans destinataire (verdict du 2026-12-01) :
    // la personne se choisit elle-même. Aucun contact dans l'adresse du bouton. SMS si elle a donné un téléphone, e-mail sinon.
    var contacts = L.contactsDe(v, t.groupe);
    var corps = MA("messageLienPersonnel", {
      // Demande 020b : un créneau du second jour porte son jour ; la veille garde le jour de l'événement et son horaire écrit.
      nom: e.titre, creneau: minuscule(c.titre), date: fmtLong.format(c.jour > 0 ? L.jourCreneau(e, c) : L.dateEvenement(e)), horaire: c.horaire, lien: lienPersonnel(jeton)
    });
    var sujet = MA("lienPersonnelSujet", { nom: e.titre });
    var envoi = L.lienEnvoi(contacts.telephone, sujet, corps) || L.lienEnvoi(contacts.email, sujet, corps);
    var html = '<section class="confirmation">' +
      '<p class="surtitre">' + esc(t.groupe.nom) + "</p>" +
      '<h1 tabindex="-1">' + esc(MA("inscriptionVousEtesVolontaire")) + "</h1>" +
      '<p class="confirmation-quoi"><strong>' + esc(c.titre) + "</strong><br>" +
      esc(dateLongue(L.jourCreneau(e, c))) + " · " + esc(horaires(c.debut, c.fin)) + "<br>" + esc(e.titre) + "</p>" +
      // Demande 007d : un seul point, celui de l'initiale ; la phrase vient de mots.js.
      '<p id="inscrit-au-nom">' + esc(inscritAuNom[0]) + "<strong>" + esc(L.nomPublic(v, t.groupe)) + "</strong>" + esc(inscritAuNom[1] || "") + "</p>" +
      (v.rappel ? '<p id="rappel-demande">' + esc(ligneRappel(e, c, v.rappel)) + "</p>" : "") +
      '<button type="button" class="bouton bouton--principal" id="je-me-retire" data-annuler="' + esc(jeton) + '">' + esc(MA("jeMeRetire")) + "</button>" +
      (envoi ? '<a class="bouton bouton--secondaire" id="envoyer-lien" href="' + esc(envoi) + '">' + esc(MA("mEnvoyerMonLien")) + "</a>" : "") +
      '<button type="button" class="bouton bouton--secondaire" data-agenda="' + esc(jeton) + '">' + esc(MA("msgAjouterAgenda")) + "</button>" +
      '<a class="lien-suite" id="voir-le-tableau" href="#volontaires/' + esc(e.id) + '">' + esc(MA("voirLeTableau")) + "</a>" +
      "</section>";
    return { titre: MA("inscriptionJeSuisVolontaire"), parent: true, html: html };
  }

  function annulerInscription(jeton) {
    var t = inscriptionPartout(jeton);
    if (!t || t.volontaire.personneId) { return; }
    annulationFaite = { jeton: jeton, creneau: t.creneau.titre, horaire: t.creneau.horaire, heures: horaires(t.creneau.debut, t.creneau.fin), evenementId: t.evenement.id };
    L.annuler(t.groupe, jeton);
    sauver();
    // Sur l'appareil qui a servi à s'inscrire, ce lien personnel est oublié, pas le reste.
    oublierJeton(jeton);
    rendre();
  }

  function lienInconnu() {
    return {
      titre: "Lien inconnu", parent: true,
      html: '<section class="confirmation"><h1 tabindex="-1">Ce lien ne mène à aucune inscription.</h1>' +
        etatVide("chemin", "L'inscription a peut-être déjà été annulée.", esc(M("lienInconnuAide"))) + "</section>"
    };
  }

  // Lien personnel qui ne mène plus à une inscription : si c'est celui d'un inscrit d'un événement supprimé
  // (son jeton est gardé, et rien d'autre), la page le dit ; sinon, la page « Ce lien ne mène à aucune inscription. ».
  function lienSansInscription(jeton) {
    var supprime = etat.groupes.some(function (g) { return Ev.jetonSupprime(g, jeton); });
    return supprime ? lienEvenementSupprime() : lienInconnu();
  }

  // Deux phrases, aucun bouton ; ni le nom de l'événement ni celui de la personne (ils sont effacés).
  function lienEvenementSupprime() {
    return {
      titre: MA("lienEvenementSupprime"), parent: true,
      html: '<section class="confirmation"><h1 tabindex="-1">' + esc(MA("lienEvenementSupprime")) + "</h1>" +
        etatVide("chemin", MA("lienEvenementSupprimeAide"), "") + "</section>"
    };
  }

  // ---------- Demande 010 : répondre par lien, sans compte ----------
  // Trois pages ouvertes par lien, sans menu, sans « Aide », sans lien vers l'application : la réponse (#reponse/CODE),
  // le prénom (#reponse/CODE/oui ou /non), ma réponse (#ma-reponse/JETON, le lien personnel).
  // L'invité n'y lit aucun nom (décision du 2026-11-19) : le nom du groupe, la question, le compteur et sa propre réponse.
  // Tous leurs mots sont dans la liste commune de mots.js. Le prénom, la lettre, la question et le nom du groupe passent par esc().

  function contientJeton(liste, jeton) { return liste.indexOf(jeton) >= 0; }

  // La mémoire du téléphone de l'invité : pour chaque code de lien, les jetons des réponses envoyées d'ici.
  function memoireInvite() {
    try {
      var o = JSON.parse(window.localStorage.getItem(CLE_INVITE));
      return o && typeof o === "object" && !Array.isArray(o) ? o : {};
    } catch (err) { return {}; }
  }
  function jetonsGardes(code) {
    var o = memoireInvite();
    var l = Object.prototype.hasOwnProperty.call(o, code) ? o[code] : null;
    return Array.isArray(l) ? l.filter(function (x) { return typeof x === "string"; }) : [];
  }
  function garderJeton(code, jeton) {
    var o = memoireInvite();
    o[code] = jetonsGardes(code).filter(function (x) { return x !== jeton; }).concat([jeton]);
    try { window.localStorage.setItem(CLE_INVITE, JSON.stringify(o)); } catch (err) { /* la réponse est notée quand même */ }
  }
  // Ce que ce téléphone sait d'une question : le jeton d'une réponse retirée (elle ne revient pas d'ici), sinon la dernière
  // réponse envoyée d'ici qui compte encore.
  function souvenirInvite(code, m) {
    var gardes = jetonsGardes(code);
    var retire = gardes.filter(function (j) { return Msg.estRetiree(m, j); })[0] || "";
    var mienne = gardes.filter(function (j) { return Msg.reponsesLien(m).some(function (r) { return r.jeton === j; }); }).pop() || "";
    return { retire: retire, mienne: mienne };
  }

  // Le lien marche quel que soit le groupe ouvert dans la démo : on cherche dans tous les groupes.
  function questionPartout(code) {
    for (var i = 0; i < etat.groupes.length; i++) {
      var m = Msg.trouverParCode(etat.groupes[i], code);
      if (m) { return { groupe: etat.groupes[i], message: m, code: code }; }
    }
    return null;
  }
  function reponseLienPartout(jeton) {
    for (var i = 0; i < etat.groupes.length; i++) {
      var t = Msg.trouverReponseLien(etat.groupes[i], jeton);
      if (t) { t.groupe = etat.groupes[i]; return t; }
    }
    return null;
  }
  function retraitPartout(jeton) {
    for (var i = 0; i < etat.groupes.length; i++) {
      var m = Msg.trouverRetrait(etat.groupes[i], jeton);
      if (m) { return { groupe: etat.groupes[i], message: m }; }
    }
    return null;
  }

  function lienPublic(code) { return location.href.split("#")[0] + "#reponse/" + code; }
  function lienMaReponse(jeton) { return location.href.split("#")[0] + "#ma-reponse/" + jeton; }

  // Le code du lien, fabriqué et gardé la première fois qu'on en a besoin.
  function codeDuLien(groupe, m) {
    var neuf = !Msg.codeConnu(groupe, m);
    var code = Msg.codeLien(groupe, m);
    if (neuf) { sauver(); }
    return code;
  }

  // Ce que rend une page ouverte par lien. « Revenir à l'application » (bandeau du testeur) ramène au message si la personne
  // ouverte dans la démo le voit, sinon à l'accueil.
  function pageInvite(titre, html, trouve, plus) {
    var r = { titre: titre, parent: true, html: html };
    if (trouve) {
      r.groupe = trouve.groupe;
      r.retourDemo = trouve.groupe === G() && Msg.estVisible(G(), moi(), trouve.message) ? "#message/" + encodeURIComponent(trouve.message.id) : "#accueil";
    }
    Object.keys(plus || {}).forEach(function (k) { r[k] = plus[k]; });
    return r;
  }

  // Le haut des écrans 2 et 3 : le nom du groupe, seul, puis la question. Aucun prénom, pas même celui de l'auteur.
  function afficheInvite(trouve, avecDates) {
    var m = trouve.message, quand = quandRendezVous(m), avant = Msg.dateAvantLe(m);
    return '<header class="affiche"><p class="surtitre">' + esc(trouve.groupe.nom) + "</p>" +
      '<h1 tabindex="-1">' + esc(m.texte) + "</h1>" +
      (avecDates && quand ? '<p class="affiche-date">' + esc(M("msgRendezVous", { quand: quand })) + "</p>" : "") +
      (avecDates && avant ? '<p class="affiche-texte">' + esc(M("msgAvantLe", { date: fmtLong.format(avant) })) + "</p>" : "") +
      "</header>";
  }

  // Le compteur de la 007, sans aucune liste ni aucun nom. encore : la question est ouverte, on peut encore répondre.
  function compteurInvite(trouve, encore) {
    var c = Msg.decompte(trouve.groupe, trouve.message);
    return '<section class="section" id="compteur"><h2 class="section-titre"><span id="compteur-texte">' + esc(texteCompteur(c)) + "</span>" +
      (c.complet ? etiquetteComplet() : "") + "</h2>" + barreCompteur(c) +
      (c.complet && encore ? '<p class="discret" id="complet-aide">' + esc(M("msgLienCompletAide")) + "</p>" : "") + "</section>";
  }

  function lienQuestionInconnu() {
    return pageInvite(M("msgLienInconnu"), '<section class="confirmation"><h1 tabindex="-1">' + esc(M("msgLienInconnu")) + "</h1>" +
      etatVide("chemin", M("msgLienInconnuAide"), "") + "</section>");
  }
  function lienReponseInconnue() {
    return pageInvite(M("msgLienReponseInconnue"), '<section class="confirmation"><h1 tabindex="-1">' + esc(M("msgLienReponseInconnue")) + "</h1>" +
      etatVide("chemin", M("msgLienInconnuAide"), "") + "</section>");
  }

  // Écran 2 : la réponse. Écran 3 si l'adresse finit par « oui » ou « non ».
  // Rend null quand ce téléphone a déjà répondu : l'adresse est remplacée par celle de sa réponse (écran 4).
  function ecranReponse(code, sous, reste) {
    var trouve = questionPartout(code);
    if (!trouve || reste) { return lienQuestionInconnu(); }
    var m = trouve.message;
    var souvenir = souvenirInvite(code, m);
    // Une réponse retirée ne revient pas depuis le même téléphone ; sinon, le téléphone ramène à la réponse déjà envoyée,
    // sauf pour « Répondre pour une autre personne ».
    var deja = souvenir.retire || (autrePersonne === code ? "" : souvenir.mienne);
    if (deja) { location.replace("#ma-reponse/" + deja); return null; }
    if (Msg.estClose(m)) {
      return pageInvite(m.texte, afficheInvite(trouve, true) + '<p class="astuce" id="question-close">' + esc(M("msgLienClose")) + "</p>", trouve);
    }
    if (sous === "oui" || sous === "non") { return ecranPrenom(trouve, sous); }
    var lien = function (valeur) {
      return '<a class="bouton bouton--principal" id="repondre-' + valeur + '" href="#reponse/' + esc(code) + "/" + valeur + '">' + esc(motReponse(valeur)) + "</a>";
    };
    var html = afficheInvite(trouve, true) +
      '<div class="boutons-ligne paire-reponse" id="ma-reponse">' + lien("oui") + lien("non") + "</div>" +
      '<p class="discret" id="sans-compte">' + esc(M("msgLienSansCompte")) + "</p>" +
      compteurInvite(trouve, true);
    return pageInvite(m.texte, html, trouve);
  }

  // Écran 3 : le prénom et la première lettre du nom. Ni téléphone, ni e-mail, ni mot de passe.
  function ecranPrenom(trouve, valeur) {
    var m = trouve.message;
    var html = afficheInvite(trouve, false) +
      '<form class="form-invite" data-code="' + esc(trouve.code) + '" data-valeur="' + valeur + '" novalidate>' +
      '<p class="formulaire-titre" id="vous-repondez">' + esc(M("msgLienVousRepondez", { reponse: motReponse(valeur) })) + "</p>" +
      '<a class="retour" href="#reponse/' + esc(trouve.code) + '">' + esc(M("msgChangerDAvis")) + "</a>" +
      champ("prenom", M("msgLienChampPrenom"), 'autocomplete="given-name" autocapitalize="words" maxlength="' + Msg.LIMITES.prenomInvite + '"', "") +
      champ("initiale", M("msgLienChampInitiale"), 'autocomplete="off" autocapitalize="characters" maxlength="1" class="champ-court"', M("msgLienChampInitialeAide")) +
      '<p class="discret" id="lien-visible">' + esc(M("msgLienVisible")) + "</p>" +
      '<p class="erreur-generale" id="erreur-generale" role="alert"></p>' +
      '<button type="submit" class="bouton bouton--principal">' + esc(M("msgLienEnvoyer")) + "</button>" +
      "</form>";
    return pageInvite(m.texte, html, trouve, { champ: "prenom", curseur: true });
  }

  function envoyerInvite(form) {
    var valeur = form.getAttribute("data-valeur");
    var trouve = questionPartout(form.getAttribute("data-code"));
    if (!trouve) { rendre({ focus: true }); return; }
    var code = trouve.code, souvenir = souvenirInvite(code, trouve.message);
    // Ce téléphone a déjà répondu, ou sa réponse a été retirée : l'écran se redessine et mène à cette réponse.
    if (souvenir.retire || (souvenir.mienne && autrePersonne !== code)) { rendre({ focus: true }); return; }
    var r = Msg.repondreParLien(trouve.groupe, code, { reponse: valeur, prenom: form.elements.prenom.value, initiale: form.elements.initiale.value });
    if (r.ok) {
      sauver();
      garderJeton(code, r.jeton);
      autrePersonne = null;
      vientDeRepondre = r.jeton;
      location.hash = "#ma-reponse/" + r.jeton;
      return;
    }
    if (r.raison === "close") { erreurGenerale(form, M("msgLienErreurClose")); return; }
    if (r.raison !== "saisie") { rendre({ focus: true }); return; }
    montrerErreurs(form, ["prenom", "initiale"], r.erreurs, {
      "prenom:vide": M("msgLienErreurPrenom"), "prenom:long": M("msgLienErreurPrenomLong"), initiale: M("msgLienErreurInitiale")
    });
  }

  // Écran 4 : ma réponse. C'est le lien personnel : relire, changer d'avis, ajouter à l'agenda, garder son lien.
  function ecranMaReponse(jeton) {
    var t = reponseLienPartout(jeton);
    if (!t) {
      var retrait = retraitPartout(jeton);
      if (!retrait) { return lienReponseInconnue(); }
      // Réponse retirée : l'en-tête, la question et la phrase. Ni « Oui », ni « Non », ni compteur, ni agenda.
      return pageInvite(retrait.message.texte, '<section class="confirmation"><p class="surtitre">' + esc(retrait.groupe.nom) + "</p>" +
        '<h1 tabindex="-1">' + esc(retrait.message.texte) + "</h1>" +
        '<p class="astuce" id="reponse-retiree">' + esc(M("msgLienReponseRetiree")) + "</p></section>", retrait);
    }
    var m = t.message, r = t.reponse, code = Msg.codeConnu(t.groupe, m);
    var close = Msg.estClose(m), quand = quandRendezVous(m), rdv = Msg.dateRendezVous(m);
    var aVenir = !!rdv && L.joursJusqua(rdv) >= 0;
    var titre = vientDeRepondre === jeton ? M("msgLienNote", { prenom: r.prenom }) : M("msgLienMaReponse");
    var auNom = M("msgLienNomPublic").split("{nom}");
    var vousAvezRepondu = M("msgVotreReponse", { reponse: motReponse(r.reponse) });
    var html = '<section class="confirmation">' +
      '<p class="surtitre">' + esc(t.groupe.nom) + "</p>" +
      '<h1 tabindex="-1">' + esc(titre) + "</h1>" +
      '<p class="confirmation-quoi"><strong>' + esc(m.texte) + "</strong>" + (quand ? "<br>" + esc(M("msgRendezVous", { quand: quand })) : "") + "</p>";
    if (close) {
      html += '<p class="astuce" id="question-close">' + esc(M("msgCloseLe", { date: fmtJourMois.format(Msg.dateCloture(m)) }) + " " + vousAvezRepondu) + "</p>";
    } else {
      html += '<div id="ma-reponse">' + paireReponse("", r.reponse, false, function (valeur) {
        return ' data-lien-reponse="' + valeur + '" data-jeton="' + esc(r.jeton) + '"';
      }) + '<p class="message-ok" role="status">' + esc(vousAvezRepondu + " " + M("msgChangerAide")) + "</p></div>";
    }
    html += '<p id="note-au-nom">' + esc(auNom[0]) + "<strong>" + esc(Msg.nomPublicLien(r)) + "</strong>" + esc(auNom[1] || "") + "</p>";
    // « Ajouter à mon agenda » : seulement après un Oui, et si la question porte un jour de rendez-vous.
    if (aVenir && r.reponse === "oui") {
      html += '<button type="button" class="bouton bouton--secondaire" data-agenda-lien="' + esc(r.jeton) + '">' + esc(M("msgAjouterAgenda")) + "</button>" +
        '<p class="discret" id="agenda-aide">' + esc(M("msgLienAgendaAide")) + "</p>";
    } else if (aVenir && !close) {
      html += '<p class="discret" id="agenda-aide">' + esc(M("msgLienAgendaRetirer")) + "</p>";
    }
    if (!close) {
      html += '<div class="lien-perso" id="garder-lien"><h2>' + esc(M("msgLienGarderTitre")) + "</h2>" +
        '<p class="discret">' + esc(M("msgLienGarderTexte")) + "</p>" +
        '<p class="lien-adresse" id="lien-ma-reponse">' + esc(lienMaReponse(r.jeton)) + "</p>" +
        '<button type="button" class="bouton bouton--secondaire" data-copier-lien="lien-ma-reponse" data-etat="etat-lien-ma-reponse">' + esc(M("msgLienCopierLeMien")) + "</button>" +
        '<p class="copie-ok" id="etat-lien-ma-reponse" role="status"></p></div>';
    }
    html += compteurInvite(t, !close);
    // « Répondre pour une autre personne » : absent quand la question est close, et quand une réponse de ce téléphone a été retirée.
    if (!close && code && !souvenirInvite(code, m).retire) {
      html += '<a class="lien-suite" id="autre-personne" href="#reponse/' + esc(code) + '" data-autre-personne="' + esc(code) + '">' + esc(M("msgLienAutrePersonne")) + "</a>";
    }
    html += "</section>";
    return pageInvite(titre, html, t);
  }

  // Changer d'avis : la même ligne change de liste. Un toucher sur le bouton déjà choisi ne change rien.
  function changerReponseInvite(bouton) {
    var jeton = bouton.getAttribute("data-jeton"), valeur = bouton.getAttribute("data-lien-reponse");
    var t = reponseLienPartout(jeton);
    var change = !!t && Msg.changerReponseLien(t.groupe, jeton, valeur).ok;
    if (change) { sauver(); }
    rendre({ garderDefilement: true });
    if (change) { animer("#ma-reponse .bouton--choisi, #ma-reponse .message-ok"); }
    var suite = document.querySelector('#ma-reponse [data-lien-reponse="' + (valeur === "non" ? "non" : "oui") + '"]');
    if (suite && !champDeTexteActif()) { suite.focus({ preventScroll: true }); }
  }

  // L'agenda garde aussi le lien personnel.
  function ajouterAgendaInvite(jeton) {
    var t = reponseLienPartout(jeton);
    if (!t || t.reponse.reponse !== "oui") { return; }
    var ics = Msg.fichierAgenda(t.groupe, t.message, null, lienMaReponse(jeton));
    if (!ics) { return; }
    var url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    telecharger("rendez-vous.ics", url);
    setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
  }

  // « Copier le lien », « Copier mon lien » : une seule ligne d'état sous le bouton. L'adresse reste écrite au-dessus, en secours.
  function copierLien(bouton) {
    var texte = document.getElementById(bouton.getAttribute("data-copier-lien")).textContent;
    var zone = document.getElementById(bouton.getAttribute("data-etat"));
    function dire(reussi) { zone.textContent = M(reussi ? "msgLienCopie" : "msgLienCopieImpossible"); }
    function repli() {
      var copie = document.createElement("textarea");
      copie.value = texte; copie.setAttribute("readonly", "");
      copie.style.position = "fixed"; copie.style.opacity = "0";
      document.body.appendChild(copie); copie.select();
      var reussi = false;
      try { reussi = document.execCommand("copy"); } catch (err) { reussi = false; }
      copie.remove();
      dire(reussi);
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(texte).then(function () { dire(true); }, repli);
    } else { repli(); }
  }

  // Écran 1 : « Faire répondre par lien », sur le message, pour ceux qui gèrent une question ouverte. Trois boutons à contour.
  function sectionPartageLien(m) {
    var bouton = function (attribut, cle, plus) {
      return '<button type="button" class="bouton bouton--secondaire" ' + attribut + (plus || "") + ">" + esc(M(cle)) + "</button>";
    };
    return '<section class="section partage" id="partage-lien" aria-labelledby="titre-partage-lien">' +
      '<h2 id="titre-partage-lien">' + esc(M("msgLienTitre")) + "</h2>" +
      '<p class="discret">' + esc(M("msgLienTexte")) + "</p>" +
      '<p class="lien-adresse" id="lien-question">' + esc(lienPublic(codeDuLien(G(), m))) + "</p>" +
      bouton('data-copier-lien="lien-question" data-etat="etat-lien-question"', "msgLienCopier") +
      bouton("data-qr-lien", qrLienVisible ? "msgLienMasquerQr" : "msgLienAfficherQr", ' aria-expanded="' + qrLienVisible + '" aria-controls="qr-lien"') +
      bouton('data-partager-lien="' + esc(m.id) + '"', "msgLienPartager") +
      '<p class="copie-ok" id="etat-lien-question" role="status"></p>' +
      blocQrLien("qr-lien", !qrLienVisible) +
      "</section>";
  }
  // N15 : le QR code de la question, 200 px de large, seul sur sa ligne. Dans le prototype, c'est un dessin.
  function blocQrLien(id, cache) {
    return '<div class="qr qr--grand" id="' + id + '"' + (cache ? " hidden" : "") + '><div class="qr-image" aria-hidden="true"></div>' +
      "<p>" + esc(M("msgLienQrTexte")) + '</p><p class="discret">' + esc(M("msgLienQrPrototype")) + "</p></div>";
  }
  function basculerQrLien(bouton) {
    qrLienVisible = !qrLienVisible;
    document.getElementById("qr-lien").hidden = !qrLienVisible;
    bouton.setAttribute("aria-expanded", String(qrLienVisible));
    bouton.textContent = M(qrLienVisible ? "msgLienMasquerQr" : "msgLienAfficherQr");
  }
  // Le texte part de la messagerie de celui qui partage : il garde l'en-tête de la 007, avec le prénom de l'auteur.
  function textePartage(m) {
    return [M("msgNotifEntete", { groupe: G().nom, prenom: prenomAuteur(m) }), m.texte, M("msgLienPartageTexte", { lien: lienPublic(codeDuLien(G(), m)) })].join("\n");
  }
  // Le partage du téléphone. L'application n'envoie rien : rien n'est noté dans « Ce qui serait envoyé ».
  function partagerLien(id) {
    var g = G(), p = moi();
    var m = Msg.trouverVisible(g, p, id);
    if (!m || !Msg.peutPartager(g, p, m)) { rendre({ focus: true }); return; }
    var zone = document.getElementById("etat-lien-question");
    var impossible = function () { zone.textContent = M("msgLienPartageImpossible"); };
    if (typeof navigator.share !== "function") { impossible(); return; }
    zone.textContent = "";
    try {
      // La personne qui referme le partage sans rien envoyer n'a pas d'erreur à lire.
      navigator.share({ text: textePartage(m) }).catch(function (err) { if (!err || err.name !== "AbortError") { impossible(); } });
    } catch (err) { impossible(); }
  }

  // Écran 5 : la phrase dite une fois au-dessus des listes, après un retrait.
  function phraseRetrait(m) {
    if (!retraitFait || retraitFait.id !== m.id) { return ""; }
    var texte = retraitFait.texte;
    retraitFait = null;
    return '<p class="message-ok" id="retrait-fait" role="status">' + esc(texte) + "</p>";
  }
  // « Retirer cette réponse » : un toucher, puis la confirmation. Seules les réponses par lien se retirent.
  function retirerReponseLien(bouton) {
    var g = G(), p = moi(), id = bouton.getAttribute("data-question"), jeton = bouton.getAttribute("data-retirer-lien");
    var garder = { garderDefilement: true, garderReplis: true };
    var m = Msg.trouverVisible(g, p, id);
    if (!m || !Msg.peutGerer(g, p, m)) { rendre(garder); return; }
    var dejaRetiree = function () { retraitFait = { id: m.id, texte: M("msgLienDejaRetiree") }; rendre(garder); };
    if (Msg.estRetiree(m, jeton)) { dejaRetiree(); return; }
    var r = Msg.reponsesLien(m).filter(function (x) { return x.jeton === jeton; })[0];
    if (!r || Msg.estClose(m)) { rendre(garder); return; }
    confirmer(M("msgLienConfirmerRetrait", { nom: Msg.nomLien(g, m, r) }), M("msgLienFenetreRetirer"), function () {
      var fait = Msg.retirerReponseLien(g, p, id, jeton);
      if (fait.ok) { sauver(); retraitFait = { id: m.id, texte: M("msgLienRetiree", { nom: fait.nom }) }; }
      else if (fait.raison === "deja") { dejaRetiree(); return; }
      rendre(garder);
    });
  }

  // Écran 6 : Démo › « Voir en invité ». La question affichée si l'on est sur un message ouvert, sinon la question ouverte
  // la plus récente du groupe.
  function voirEnInvite() {
    var g = G(), morceaux = adresseActuelle().split("/").map(decodeURIComponent), m = null;
    if (morceaux[0] === "message") {
      var vue = Msg.trouverVisible(g, moi(), morceaux[1]);
      if (vue && Msg.sorte(vue) === "question" && !Msg.estClose(vue)) { m = vue; }
    }
    m = m || Msg.questionOuverteRecente(g);
    aller(m ? "#reponse/" + codeDuLien(g, m) : "#demo/invite");
  }
  // L'adresse #demo/invite : la page publique de la question ouverte la plus récente ; sans question ouverte, la phrase prévue.
  function ecranDemoInvite() {
    var m = Msg.questionOuverteRecente(G());
    if (m) { location.replace("#reponse/" + codeDuLien(G(), m)); return null; }
    return {
      titre: D("voirEnInvite"), onglet: null,
      html: retour("#accueil", M("ongletAccueil")) + entete(D("etiquette"), D("voirEnInvite")) +
        '<div id="invite-aucune">' + etatVide("chemin", M("msgLienDemoAucune"), esc(M("msgLienDemoAucuneAide"))) + "</div>"
    };
  }

  // Page Charte : le partage par lien (R1) avec le QR code de 200 px déplié (N15), puis la page ouverte par lien (R2). Tout est inerte.
  function exemplesLien() {
    var C = M("charteLien");
    var bouton = function (cle) { return '<button type="button" class="bouton bouton--secondaire" data-exemple>' + esc(M(cle)) + "</button>"; };
    return '<section class="section exemples-lien" id="charte-lien"><h2 class="section-titre">' + esc(C.titre) + "</h2>" +
      '<p class="discret">' + esc(C.partage) + "</p>" +
      '<div class="partage" id="exemple-partage-lien"><h2>' + esc(M("msgLienTitre")) + "</h2>" +
      '<p class="discret">' + esc(M("msgLienTexte")) + "</p>" +
      '<p class="lien-adresse">' + esc(C.lien) + "</p>" +
      bouton("msgLienCopier") + bouton("msgLienMasquerQr") + bouton("msgLienPartager") +
      '<p class="copie-ok">' + esc(M("msgLienCopie")) + "</p>" +
      blocQrLien("exemple-qr-lien", false) + "</div>" +
      '<p class="discret">' + esc(C.page) + "</p>" +
      '<div id="exemple-page-lien"><div class="affiche"><p class="surtitre">' + esc(C.groupe) + "</p>" +
      '<p class="affiche-titre">' + esc(C.question) + "</p></div>" +
      champ("exemple-prenom", M("msgLienChampPrenom"), 'autocomplete="off"', "") +
      '<div class="lien-perso"><h2>' + esc(M("msgLienGarderTitre")) + "</h2>" +
      '<p class="discret">' + esc(M("msgLienGarderTexte")) + "</p>" +
      '<p class="lien-adresse">' + esc(C.lienPersonnel) + "</p>" +
      bouton("msgLienCopierLeMien") + "</div></div></section>";
  }

  function introuvable() {
    return {
      titre: M("pageIntrouvable"), onglet: null,
      html: '<section class="confirmation"><h1 tabindex="-1">' + esc(M("pageIntrouvable")) + "</h1>" +
        etatVide("chemin", M("pageIntrouvableAide"), "", '<a class="lien-suite" href="#accueil">' + esc(M("revenirAccueil")) + "</a>") + "</section>"
    };
  }

  // ---------- Demande 017 : la fenêtre de confirmation de l'appli ----------
  // Une seule fenêtre (#fenetre, dans index.html) pour les neuf confirmations : plus aucune boîte de dialogue du navigateur.
  // La phrase seule, puis deux boutons : celui qui confirme (le verbe de la phrase et son objet), puis « Annuler ».
  // Rouge quand le geste efface ; à la couleur du groupe quand il ne détruit rien (clore). Le curseur va sur « Annuler » quand
  // le bouton est rouge, sur le bouton qui confirme sinon (ergonomie, « Curseur à l'ouverture »). Échap fait comme « Annuler » ;
  // Entrée appuie sur le bouton qui a le curseur ; la tabulation reste dans la fenêtre ; le fond ne réagit pas (fenêtre modale,
  // un toucher sur le voile ne fait rien). À la fermeture, le curseur revient où il était : sur le bouton qui a ouvert la fenêtre,
  // ou dans le champ où l'on écrivait (le texte en cours n'est jamais touché : Annuler ne redessine rien).
  // Tout passe par textContent : un nom saisi (personne, action, fichier) s'affiche comme du texte, jamais comme du HTML.
  var fenetreEnCours = null; // { retour : l'élément qui avait le curseur, oui : ce que fait le bouton qui confirme }

  // phrase : la phrase de mots.js, déjà remplie ; bouton : le mot du bouton qui confirme ; oui : le geste confirmé ;
  // sansDetruire : vrai pour clore (bouton à la couleur du groupe, curseur dessus).
  function confirmer(phrase, bouton, oui, sansDetruire) {
    var f = document.getElementById("fenetre");
    if (!f || fenetreEnCours) { return; }
    // Le nom de la fenêtre est la question, sa description la suite de la phrase (s'il y en a une).
    var m = /»[ \u00A0]\? /.exec(phrase), fin = m ? m.index + 3 : phrase.indexOf("? ") >= 0 ? phrase.indexOf("? ") + 1 : phrase.length;
    var detail = phrase.slice(fin).trim();
    document.getElementById("fenetre-nom").textContent = phrase.slice(0, fin);
    document.getElementById("fenetre-detail").textContent = detail;
    if (detail) { f.setAttribute("aria-describedby", "fenetre-detail"); } else { f.removeAttribute("aria-describedby"); }
    f.classList.remove("fenetre--parties");
    ouvrirFenetre(f, bouton, oui, sansDetruire);
  }
  // Les deux boutons, le curseur, puis l'ouverture : la même chose pour toutes les confirmations (demande 020c : confirmerPertes).
  function ouvrirFenetre(f, bouton, oui, sansDetruire) {
    var bOui = document.getElementById("fenetre-oui"), bNon = document.getElementById("fenetre-non");
    bOui.hidden = false;
    f.classList.remove("fenetre--info");
    bOui.textContent = bouton;
    bOui.className = "bouton " + (sansDetruire ? "bouton--principal" : "bouton--alerte");
    bNon.textContent = M("fenetreAnnuler");
    // Le curseur d'un champ où l'on écrivait est gardé à sa place (règle du texte en cours de frappe).
    var actif = document.activeElement, place = null;
    try { place = actif && (actif.tagName === "INPUT" || actif.tagName === "TEXTAREA") ? [actif.selectionStart, actif.selectionEnd, actif.scrollTop] : null; } catch (err) { place = null; }
    fenetreEnCours = { retour: actif, place: place, oui: oui };
    f.showModal();
    (sansDetruire ? bOui : bNon).focus();
  }

  // Demande 020b : la même fenêtre, pour dire une phrase sans rien demander (« Aucun inscrit pour le moment… ») : « Fermer » seul,
  // sur toute la largeur, avec le curseur ; Échap ferme, le curseur revient où il était.
  function informer(phrase) {
    var f = document.getElementById("fenetre");
    if (!f || fenetreEnCours) { return; }
    document.getElementById("fenetre-nom").textContent = phrase;
    document.getElementById("fenetre-detail").textContent = "";
    f.removeAttribute("aria-describedby");
    f.classList.remove("fenetre--parties");
    var bOui = document.getElementById("fenetre-oui"), bNon = document.getElementById("fenetre-non");
    bOui.hidden = true;
    f.classList.add("fenetre--info");
    bNon.textContent = M("fenetreFermer");
    fenetreEnCours = { retour: document.activeElement, place: null, oui: function () { /* rien à confirmer */ } };
    f.showModal();
    bNon.focus();
  }

  // confirme : vrai pour le bouton qui confirme ; faux pour « Annuler », Échap, ou un changement d'écran.
  // apresNavigation : l'écran a changé pendant que la fenêtre était ouverte (retour du navigateur) ; on ne rend pas le curseur.
  function fermerFenetre(confirme, apresNavigation) {
    var f = document.getElementById("fenetre"), x = fenetreEnCours;
    if (!x) { return; }
    fenetreEnCours = null;
    if (f.open) { f.close(); }
    var r = x.retour;
    if (!apresNavigation && r && r !== document.body && document.body.contains(r) && r.focus) {
      r.focus({ preventScroll: true });
      if (x.place && typeof x.place[0] === "number") { try { r.setSelectionRange(x.place[0], x.place[1]); r.scrollTop = x.place[2]; } catch (err) { /* champ sans curseur */ } }
    }
    if (confirme) { x.oui(); }
  }

  (function () {
    var f = document.getElementById("fenetre");
    if (!f) { return; }
    f.addEventListener("click", function (ev) {
      var b = ev.target.closest ? ev.target.closest("button") : null;
      if (!b || !fenetreEnCours) { return; } // un toucher sur le voile ne fait rien
      fermerFenetre(b.id === "fenetre-oui");
    });
    f.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); fermerFenetre(false); return; }
      if (ev.key !== "Tab") { return; }
      // Le curseur reste dans la fenêtre : après le dernier bouton, le premier, et dans l'autre sens.
      var boutons = [document.getElementById("fenetre-oui"), document.getElementById("fenetre-non")];
      var i = boutons.indexOf(document.activeElement);
      ev.preventDefault();
      // Demande 020c : quand les noms défilent, leur zone se parcourt au clavier ; elle entre dans le tour, avant les boutons.
      var noms = f.querySelector(".fenetre-noms--defile");
      if (noms) {
        var tour = [noms].concat(boutons), k = tour.indexOf(document.activeElement);
        tour[(k + (ev.shiftKey ? tour.length - 1 : 1)) % tour.length].focus();
        return;
      }
      boutons[i === 0 ? 1 : 0].focus(); // deux boutons : Tab et Maj + Tab passent à l'autre
    });
    // La touche « retour » d'Android et les autres demandes de fermeture du système : comme « Annuler ».
    f.addEventListener("cancel", function (ev) { ev.preventDefault(); fermerFenetre(false); });
  })();

  // Demande 017 : ce qui vient de changer après une réponse ou une clôture porte la classe « anime », pour un seul affichage
  // (la feuille de style le fait apparaître en 150 à 180 ms ; rien sous « réduire les animations »). Le prochain dessin l'efface.
  function animer(selecteurs) {
    Array.prototype.forEach.call(document.querySelectorAll(selecteurs), function (e) { e.classList.add("anime"); });
  }

  // Demande 020b (deuxième point d'apparence du 2026-12-01) : le chevron d'un lien « suite » suit son dernier mot, sur deux lignes
  // aussi, et ne passe jamais seul à la ligne. Après chaque dessin, le texte du lien est rangé dans un seul bloc (.lien-texte) et son
  // dernier mot dans .fin-libelle, qui porte le chevron (feuille de style). Rien n'est réécrit : les mots sont déplacés tels quels.
  function habillerLiens() {
    Array.prototype.forEach.call(document.querySelectorAll("#vue a.lien-suite, #liste a.lien-suite"), function (a) {
      if (a.querySelector(".lien-texte")) { return; }
      var bloc = document.createElement("span");
      bloc.className = "lien-texte";
      while (a.firstChild) { bloc.appendChild(a.firstChild); }
      a.appendChild(bloc);
      var marche = document.createTreeWalker(bloc, NodeFilter.SHOW_TEXT), dernier = null;
      for (var n = marche.nextNode(); n; n = marche.nextNode()) { if (/\S/.test(n.nodeValue)) { dernier = n; } }
      if (!dernier) { return; }
      var t = dernier.nodeValue.replace(/\s+$/, ""), i = t.search(/\S+$/);
      var fin = document.createElement("span");
      fin.className = "fin-libelle";
      fin.textContent = t.slice(i);
      dernier.nodeValue = t.slice(0, i);
      dernier.parentNode.insertBefore(fin, dernier.nextSibling);
    });
  }

  // ---------- Aiguillage ----------

  // Anciennes adresses (prototypes 001 et 002), gardées pour les liens déjà envoyés.
  function adresseActuelle() {
    var h = location.hash.replace(/^#/, "");
    var m;
    // Demande 025 : #reunions ouvre la liste des réunions pour le bureau ; pour les autres, l'accueil, comme depuis le 2026-11-15.
    if (!h || h === "aujourdhui" || (h === "reunions" && !Re.peutVoir(G(), moi()))) { return "accueil"; }
    if (h === "aujourdhui/toutes") { return "mes-actions/toutes"; }
    if (h === "asso") { return "association"; }
    if (h === "bilan/fete-juin") { return "evenement/fete-ecole/bilan"; }
    return h;
  }

  // Demande 021 (journal du 2026-11-29) : les adresses en « coups de main », l'ancienne page des parents et l'ancien écran « C'est noté »
  // mènent aux nouvelles adresses ; l'adresse est remplacée dans la barre du navigateur, sans page intermédiaire.
  function adresseRemplacee() {
    var h = location.hash.replace(/^#/, ""), m;
    if ((m = h.match(/^evenement\/([^/]+)\/coups-de-main$/))) { return "evenement/" + m[1] + "/volontaires"; }
    if ((m = h.match(/^(?:inscription|coups-de-main)\/([^/]+)(?:\/.*)?$/))) { return "volontaires/" + m[1]; }
    if ((m = h.match(/^merci\/(.+)$/))) { return "annuler/" + m[1]; }
    return "";
  }

  // Écrans propres aux associations : un groupe simple n'en a pas.
  var ECRANS_ASSOCIATION = ["mes-actions", "rappels", "creneaux-manquants", "appels", "evenements", "evenement", "reunions", "reunion"];

  function rendre(options) {
    var remplacee = adresseRemplacee();
    if (remplacee) { location.replace("#" + remplacee); return; }
    retenirRemarque();
    garderBrouillon();
    var saisie = options && options.neuf ? [] : garderSaisie();
    var morceaux = adresseActuelle().split("/").map(decodeURIComponent);
    var r;
    // Demande 021 : le tableau ouvert par lien ne tient pas compte du groupe ni de la personne choisis dans le menu Démo.
    parLien = morceaux[0] === "volontaires" && !morceaux[2] && !!evenementPartout(morceaux[1]);
    if (!estAsso() && ECRANS_ASSOCIATION.indexOf(morceaux[0]) >= 0) { morceaux = ["introuvable"]; }
    switch (morceaux[0]) {
      case "accueil": r = ecranAccueil(); break;
      case "mes-actions": r = ecranMesActions(morceaux[1] === "toutes"); break;
      // Décision du 2026-11-19 (soir) : l'adresse #rappels ouvre l'écran des créneaux en manque, sans écran
      // intermédiaire ; elle suit donc la même règle que lui, pour chacun.
      case "rappels": location.replace("#creneaux-manquants"); return;
      // Demande 007c : la liste des créneaux en manque, pour le bureau seul ; pour les autres, la page n'existe pas.
      case "creneaux-manquants": r = gere() && !morceaux[1] ? ecranCreneauxManquants() : introuvable(); break;
      // Demande 021b : la liste des appels à volontaires, pour les trois accès de l'association.
      case "appels": r = morceaux[1] ? introuvable() : ecranAppels(); break;
      case "messages":
        // Demande 009 : « Écrire un message » (le choix), puis l'un des trois formulaires.
        if (morceaux[1] === "nouveau") {
          r = !morceaux[2] ? ecranChoixMessage() : morceaux[2] === "question" ? ecranNouvelleQuestion(morceaux[3]) :
            (morceaux[2] === "idee" || morceaux[2] === "info") && !morceaux[3] ? ecranEcrire(morceaux[2]) : introuvable();
        } else { r = morceaux[1] ? introuvable() : ecranMessages(); }
        break;
      case "message": r = ecranMessage(morceaux[1], morceaux[2]); break;
      case "calendrier": r = estAsso() ? ecranEvenements() : ecranCalendrier(); break;
      case "evenements": r = ecranEvenements(); break;
      // Une adresse d'événement a quatre morceaux au plus : au-delà (anciens écrans retirés de la demande 009), la page n'existe pas.
      // Demande 018 : une seule en a cinq, « modifier » une action.
      case "evenement":
        r = morceaux.length > 4 && !(morceaux.length === 5 && morceaux[2] === "action" && morceaux[4] === "modifier")
          ? introuvable() : ecranEvenement(morceaux[1], morceaux[2], morceaux[3], morceaux[4]);
        break;
      // Demande 028 : la fiche de l'association, pour le bureau seul ; pour les autres, ces adresses ouvrent la même page qu'avant.
      case "association": r = ecranAssociation(morceaux[1], morceaux[2], morceaux[3]); break;
      case "groupe": r = ecranGroupe(); break;
      case "personnes": r = ecranPersonnes(); break;
      case "personne": r = ecranPersonne(morceaux[1]); break;
      // Demande 025 : les réunions, pour le bureau seul ; un compte rendu validé remplace l'adresse de ses formulaires par la sienne.
      case "reunions": r = morceaux[1] ? introuvable() : ecranReunions(); break;
      case "reunion": r = ecranReunion(morceaux[1], morceaux[2], morceaux[3]); if (!r) { return; } break;
      case "equipes": r = ecranEquipes(); break;
      case "equipe": r = ecranEquipe(morceaux[1]); break;
      case "charte": r = ecranCharte(); break;
      case "aide": r = ecranAide(); break;
      case "demo":
        r = morceaux[1] === "groupe" ? ecranCreerGroupe() : morceaux[1] === "enregistrer" ? ecranEnregistrer() :
          morceaux[1] === "ouvrir" ? ecranOuvrir() : morceaux[1] === "envois" && !morceaux[2] ? ecranEnvois() :
          morceaux[1] === "invite" && !morceaux[2] ? ecranDemoInvite() : introuvable();
        // Démo › « Voir en invité » avec une question ouverte : l'adresse est remplacée par celle de sa page publique.
        if (!r) { return; }
        break;
      // Demande 010 : les pages ouvertes par lien. Quand le téléphone a déjà répondu, l'adresse est remplacée par celle de sa réponse.
      case "reponse": r = ecranReponse(morceaux[1], morceaux[2], morceaux[3]); if (!r) { return; } break;
      case "ma-reponse": r = morceaux[2] ? lienReponseInconnue() : ecranMaReponse(morceaux[1]); break;
      case "volontaires": r = morceaux[2] ? lienInconnu() : ecranTableauLien(morceaux[1]); break;
      case "annuler": r = ecranAnnuler(morceaux[1]); break;
      default: r = introuvable();
    }
    var parent = !!r.parent;
    document.body.classList.toggle("espace-parent", parent);
    document.body.classList.toggle("espace-bureau", !parent);
    // Demande 007d : un écran qui porte la bande du bouton garde en bas de page une réserve de sa hauteur.
    document.body.classList.toggle("avec-bande", !!r.bande);
    // Demande 021 : le tableau ouvert par lien prend la largeur du tableau de l'appli (feuille de style).
    document.body.classList.toggle("tableau-lien", !!r.tableauLien);
    // Demande 020b : tant que le tableau est affiché, la page prend toute la largeur à l'ordinateur (feuille de style).
    document.body.classList.toggle("tableau-large", !!r.large);
    // Demande 016 : la disposition de l'écran à l'ordinateur (la feuille de style ne s'en sert qu'à partir de 1024 px).
    colonnes = !parent && r.liste ? r.liste : null;
    document.body.classList.toggle("deux-colonnes", !!colonnes);
    document.body.classList.toggle("liste-ici", !!colonnes && !!colonnes.ici);
    document.body.classList.toggle("ecran-accueil", !parent && !!r.accueil);
    // Habillage Grand vert : l'en-tête riche (accueil, fiche d'un événement, page ouverte par lien) ; l'en-tête simple se décide plus
    // bas, une fois l'écran écrit.
    SORTES_VERT.forEach(function (x) { document.body.classList.toggle("vert-" + x, r.vert === x); });
    var nomMenu = document.querySelector("#menu-groupe .menu-nom");
    if (nomMenu) { nomMenu.textContent = G().nom; }
    document.getElementById("onglets").hidden = parent;
    document.getElementById("demo-retour").hidden = !parent;
    // Demande 010 : depuis une page ouverte par lien, le retour du testeur ramène au message ; la page porte la couleur du groupe de la question.
    document.getElementById("demo-retour").setAttribute("href", r.retourDemo || "#accueil");
    appliquerCouleur(parent && r.groupe ? r.groupe : null);

    var vue = document.getElementById("vue");
    var defilement = window.scrollY;
    // Demande 020b : sous 1440 px, le tableau d'un jour peut avoir défilé de côté ; redessiné après un geste, il garde sa place.
    var cotes = options && options.garderDefilement
      ? Array.prototype.map.call(vue.querySelectorAll(".cadre-tableau"), function (k) { return k.scrollLeft; }) : [];
    // Après une réponse donnée sur l'écran du message, les listes ouvertes le restent.
    var ouverts = options && options.garderReplis
      ? Array.prototype.map.call(vue.querySelectorAll("details[open][id]"), function (d) { return d.id; }) : [];
    // Lien « Aide » en haut de chaque écran (sauf l'espace parent et la page d'aide elle-même).
    var aide = parent || r.aide ? "" : '<a class="lien-aide" id="lien-aide" href="#aide">' + esc(M("lienAide")) + "</a>";
    // À l'ordinateur, la liste seule va dans la colonne de gauche : la colonne de droite attend qu'on choisisse, elle n'ouvre rien d'elle-même.
    var liste = document.getElementById("liste");
    var aGauche = ORDI.matches && !!colonnes && !!colonnes.ici;
    vue.innerHTML = aide + (aGauche ? "" : r.html);
    // Demande 017 : un nouvel écran (au téléphone), ou un détail ouvert à droite (à l'ordinateur, la liste ne bouge pas), apparaît
    // en 180 ms. Jamais quand le même écran est redessiné après un geste. Rien sous « réduire les animations » (feuille de style).
    if (adresseAffichee !== location.hash) {
      vue.classList.remove("anime");
      void vue.offsetWidth; // le mouvement repart de zéro
      vue.classList.add("anime");
    }
    if (ORDI.matches && colonnes) {
      remplirListe(colonnes, aGauche ? r.html : undefined);
      if (aGauche) { poserRienChoisi(colonnes); }
    } else { viderListe(); }
    if (!aGauche) { rendreBrouillon(); }
    adresseAffichee = location.hash;
    rendreSaisie(saisie);
    ouverts.forEach(function (id) { var d = document.getElementById(id); if (d && d.tagName === "DETAILS") { d.open = true; } });
    poserBande();
    poserPastille();
    // Demande 020 : le tableau des volontaires se dessine à la largeur de la page ; l'aperçu de « Créer un poste » suit les champs.
    ajusterTableau();
    Array.prototype.forEach.call(vue.querySelectorAll(".cadre-tableau"), function (k, i) { if (cotes[i]) { k.scrollLeft = cotes[i]; suivreTableau(k); } });
    // Demande 020b : la feuille imprimée du tableau affiché ; la ligne « Jusqu'au… » du formulaire d'événement ; le chevron des liens.
    remplirFeuille(r.feuille || "");
    var formEvenement = document.querySelector("#vue .form-evenement");
    if (formEvenement && formEvenement.elements["deux-jours"]) { majDeuxJours(formEvenement); }
    habillerLiens();
    poserCraie();
    mesurerAppel();
    // L'en-tête simple : un écran qui s'ouvre par un retour, suivi de son en-tête (sauf la fiche d'une action, dont la case est dans
    // l'en-tête : aucun bouton ni case sur le vert). Au téléphone seulement (feuille de style et poserAplat).
    var tete = !r.vert && !aGauche ? vue.querySelector(":scope > .retour + header.entete:not(#fiche-action)") : null;
    document.body.classList.toggle("vert-simple", !!tete);
    ajusterPictosPostes();
    poserAplat();
    var formPoste = document.querySelector("#vue .form-poste");
    if (formPoste) { apercuPoste(formPoste); }
    document.title = r.titre + " — " + (parent ? "" : G().nom + " — ") + "prototype";
    Array.prototype.forEach.call(document.querySelectorAll("[data-onglet]"), function (a) {
      if (a.getAttribute("data-onglet") === r.onglet) { a.setAttribute("aria-current", "page"); }
      else { a.removeAttribute("aria-current"); }
    });
    if (options && options.garderDefilement) {
      window.scrollTo(0, defilement);
    } else {
      window.scrollTo(0, 0);
      var champ = r.champ && document.getElementById("champ-" + r.champ);
      var h1 = (aGauche ? liste : vue).querySelector("h1");
      // Après Échap : la sélection revient sur la ligne de l'élément qu'on vient de fermer.
      var repris = aReprendre && aGauche ? lienDeLaListe(liste, aReprendre) : null;
      // r.curseur (demande 010, écran du prénom) : le curseur est déjà dans le champ, même quand la page est ouverte par son adresse.
      if (champ && ((options && options.focus) || r.curseur)) { champ.focus({ preventScroll: true }); }
      else if (repris && options && options.focus) { repris.focus({ preventScroll: true }); }
      else if (h1 && options && options.focus) { h1.focus({ preventScroll: true }); }
    }
    aReprendre = null;
    if (r.apres) { r.apres(); }
  }

  // Demande 021b : à l'ordinateur, quand l'appel porte sur un autre événement que le prochain, « Prochain événement » vient 12 px
  // sous le bloc d'appel, dans la colonne de droite. La feuille de style le place ; ici, on lui donne la hauteur du bloc d'appel
  // (--haut-appel), tenue à jour quand le bloc change de taille. Au téléphone, la feuille de style ne s'en sert pas.
  var observateurAppel = null;
  function mesurerAppel() {
    if (observateurAppel) { observateurAppel.disconnect(); observateurAppel = null; }
    var vue = document.getElementById("vue"), appel = document.getElementById("bloc-appel");
    if (!appel || !document.getElementById("bloc-prochain")) { vue.style.removeProperty("--haut-appel"); return; }
    var poser = function () { vue.style.setProperty("--haut-appel", appel.getBoundingClientRect().height + "px"); };
    poser();
    if (window.ResizeObserver) { observateurAppel = new ResizeObserver(poser); observateurAppel.observe(appel); }
  }

  // ---------- Demande 016 : l'ordinateur ----------
  // À partir de 1024 px, Messages et Événements s'affichent en deux colonnes : la liste à gauche (#liste), le détail à droite (#vue).
  // La feuille de style fait toute la mise en page. Ici, on remplit seulement la colonne de gauche quand la fenêtre est assez large,
  // et on la vide quand elle ne l'est plus : rien n'est rechargé, l'écran de droite n'est pas redessiné.

  // Essai 4 (règle commune élargie du 2026-11-24) : « un texte en cours de frappe survit à toute action sur le même écran, au téléphone
  // comme à l'ordinateur. Il ne disparaît que s'il est envoyé ou effacé par la personne. »
  // Un champ où l'on écrit : une zone de plusieurs lignes, ou un champ de texte, de nombre, de date ou d'heure.
  function estChampDeTexte(c) {
    return !!c && (c.tagName === "TEXTAREA" || (c.tagName === "INPUT" && CHAMPS_DE_TEXTE.indexOf(c.type) >= 0));
  }
  // Le champ de l'écran où se trouve le curseur, s'il y en a un.
  function champDeTexteActif() {
    var c = document.activeElement;
    return estChampDeTexte(c) && document.getElementById("vue").contains(c) ? c : null;
  }
  // Avant de redessiner le même écran : ce qui est écrit dans ses champs (seulement ce que la personne a changé), et où est le curseur.
  // Rien n'est gardé ailleurs que dans cette variable, le temps de redessiner : rien n'est écrit dans le stockage du navigateur.
  function garderSaisie() {
    if (adresseAffichee === null || adresseAffichee !== location.hash) { return []; }
    var actif = document.activeElement, liste = [];
    Array.prototype.forEach.call(document.querySelectorAll("#vue textarea[id], #vue input[id]"), function (c) {
      if (!estChampDeTexte(c) || (c.value === c.defaultValue && c !== actif)) { return; }
      var x = { id: c.id, balise: c.tagName, texte: c.value, change: c.value !== c.defaultValue, actif: c === actif, haut: c.scrollTop };
      try { x.debut = c.selectionStart; x.fin = c.selectionEnd; } catch (e) { x.debut = null; }
      liste.push(x);
    });
    return liste;
  }
  // Après : le même champ (même identifiant) retrouve son texte, le curseur sa place ; le compteur du champ suit.
  function rendreSaisie(liste) {
    liste.forEach(function (x) {
      var c = document.getElementById(x.id);
      if (!c || c.tagName !== x.balise || !estChampDeTexte(c) || !document.getElementById("vue").contains(c)) { return; }
      if (x.change && c.value !== x.texte) {
        c.value = x.texte;
        c.dispatchEvent(new Event("input", { bubbles: true }));
      }
      if (x.actif) {
        c.focus({ preventScroll: true });
        c.scrollTop = x.haut;
        if (typeof x.debut === "number") { try { c.setSelectionRange(x.debut, x.fin); } catch (e) { /* champ de date ou de nombre : pas de curseur à poser */ } }
      }
    });
  }

  // Essai 3 · Les textes commencés dans un détail qu'on quitte (un autre élément choisi dans la liste, Échap, le menu…) sont gardés
  // avec son adresse et retrouvés quand on y revient. Seuls les champs de texte, de nombre, de date et d'heure dont le contenu a changé.
  // Rien n'est gardé quand l'écran est quitté parce que son formulaire vient d'être enregistré, ni au téléphone.
  var CHAMPS_DE_TEXTE = ["text", "search", "tel", "email", "url", "number", "date", "time"];
  function garderBrouillon() {
    var adresse = adresseAffichee;
    if (adresse === null || adresse === location.hash) { return; }
    if (quitteParEnvoi) { quitteParEnvoi = false; delete brouillons[adresse]; return; }
    // Demande 025 : un formulaire qui garde sa saisie (data-garde-saisie) la garde au téléphone aussi.
    if ((!ORDI.matches || !colonnes || colonnes.ici) && !document.querySelector("#vue form[data-garde-saisie]")) { return; }
    var textes = {}, n = 0;
    Array.prototype.forEach.call(document.querySelectorAll("#vue textarea[id], #vue input[id]"), function (c) {
      if (!estChampDeTexte(c) || c.hasAttribute("data-commentaire-action") || c.id === "champ-remarque") { return; } // déjà retenus (demandes 018 et 024b)
      if (c.value !== c.defaultValue) { textes[c.id] = c.value; n++; }
    });
    if (n) { brouillons[adresse] = textes; } else { delete brouillons[adresse]; }
  }
  function rendreBrouillon() {
    var adresse = location.hash, textes = brouillons[adresse];
    if (!textes || adresse === adresseAffichee) { return; }
    delete brouillons[adresse];
    Object.keys(textes).forEach(function (id) {
      var c = document.getElementById(id);
      if (!c || !document.getElementById("vue").contains(c) || (c.tagName !== "TEXTAREA" && c.tagName !== "INPUT")) { return; }
      c.value = textes[id];
      // Le compteur du champ et sa phrase d'erreur suivent, comme après une frappe.
      c.dispatchEvent(new Event("input", { bubbles: true }));
    });
  }

  function cleListe(l) { return l.sorte + (l.evenement ? ":" + l.evenement : ""); }

  // La colonne de gauche à côté d'un détail ouvert : le même écran que la liste seule.
  function htmlListe(l) {
    var garde = message; // une phrase de confirmation en attente appartient à l'écran de droite, pas à la liste
    message = null;
    var html = l.sorte === "messages" ? ecranMessages().html : l.sorte === "actions" ? ecranEvenement(l.evenement, "actions").html : ecranEvenements().html;
    message = garde;
    return html;
  }

  function lienDeLaListe(liste, href) {
    return Array.prototype.filter.call(liste.querySelectorAll("a.carte[href], a.action-texte--lien[href]"), function (a) { return a.getAttribute("href") === href; })[0] || null;
  }

  // Essai 2 (remarque de l'ergonomie) : à l'ordinateur, dans la colonne de gauche, « À venir » passe avant le calendrier, pour que
  // la liste se voie sans défiler ; le calendrier, ses boutons, sa légende et les rendez-vous du mois suivent, puis « Passés ».
  // Les éléments sont déplacés, pas redessinés : l'ordre de tabulation suit l'ordre affiché. Au téléphone (ordi faux), l'ordre d'avant.
  function ordonnerEvenements(conteneur, ordi) {
    var enfants = Array.prototype.slice.call(conteneur.children);
    var cal = enfants.filter(function (e) { return e.classList.contains("calendrier"); })[0];
    var avenir = enfants.filter(function (e) { return e.id === "evenements-a-venir" || e.classList.contains("vide"); })[0];
    var passes = enfants.filter(function (e) { return e.id === "evenements-passes"; })[0] || null;
    if (!cal || !avenir) { return; }
    conteneur.insertBefore(avenir, ordi ? cal : passes);
  }

  // html : l'écran de la liste, déjà calculé ; sans lui, la liste est calculée ici.
  // La même liste redessinée garde sa place : défilement, replis ouverts ou fermés, suites dépliées.
  function remplirListe(l, html) {
    var liste = document.getElementById("liste");
    var cle = cleListe(l), meme = liste.getAttribute("data-cle") === cle;
    var haut = meme ? liste.scrollTop : 0;
    // Demande 018b : un groupe d'actions est retrouvé par son titre (il peut changer de rang) ; « À prendre », tant qu'il reste du même côté de
    // ses cinq actions. Un groupe où un commentaire est en cours de frappe reste ouvert.
    var cleRepli = function (d) {
      var sorte = d.getAttribute("data-groupe");
      return !sorte ? d.id : sorte === "a-prendre" ? sorte + (d.querySelectorAll("li").length > A_PRENDRE_OUVERTES) : sorte + ":" + d.querySelector(".repli-titre").textContent;
    };
    var replis = {};
    if (meme) { Array.prototype.forEach.call(liste.querySelectorAll("details[id]"), function (d) { replis[cleRepli(d)] = d.open; }); }
    var suites = meme ? Array.prototype.map.call(liste.querySelectorAll("section[id] > .suite-liste:not([hidden])"), function (x) { return x.parentNode.id; }) : [];
    liste.innerHTML = html === undefined ? htmlListe(l) : html;
    liste.setAttribute("data-cle", cle);
    if (l.sorte === "evenements") { ordonnerEvenements(liste, true); }
    Array.prototype.forEach.call(liste.querySelectorAll("details[id]"), function (d) {
      var cle = cleRepli(d);
      if (Object.prototype.hasOwnProperty.call(replis, cle) && !(d.open && d.querySelector(".form-commentaire-action"))) { d.open = replis[cle]; }
    });
    suites.forEach(function (id) {
      var s = document.getElementById(id), b = s && liste.contains(s) ? s.querySelector("[data-voir-suite]") : null;
      if (b) { deplierSuite(b); }
    });
    if (!l.ici) { habillerListe(liste, l); }
    liste.scrollTop = haut;
    var choisi = liste.querySelector('a.carte[aria-current="true"], a.action-texte--lien[aria-current="true"]');
    if (choisi) {
      var r = choisi.getBoundingClientRect(), z = liste.getBoundingClientRect();
      if (r.top < z.top + 8) { liste.scrollTop -= z.top + 8 - r.top; }
      else if (r.bottom > z.bottom - 8) { liste.scrollTop += r.bottom - (z.bottom - 8); }
    }
  }

  // À côté d'un détail ouvert : la ligne de l'élément ouvert est marquée (et visible, même rangée dans une suite ou un repli) ;
  // le bouton principal de la liste devient secondaire, celui de l'écran de droite reste le seul ; le titre de la liste passe au second rang.
  function habillerListe(liste, l) {
    Array.prototype.forEach.call(liste.querySelectorAll(".bouton--principal"), function (b) {
      b.classList.remove("bouton--principal");
      b.classList.add("bouton--secondaire");
    });
    var h1 = liste.querySelector("h1");
    if (h1) { h1.setAttribute("aria-level", "2"); }
    var choisi = lienDeLaListe(liste, l.ouvert);
    if (!choisi) { return; }
    choisi.setAttribute("aria-current", "true");
    var suite = choisi.closest(".suite-liste");
    if (suite && suite.hidden && suite.nextElementSibling && suite.nextElementSibling.hasAttribute("data-voir-suite")) { deplierSuite(suite.nextElementSibling); }
    var repli = choisi.closest("details");
    if (repli) { repli.open = true; }
  }

  function viderListe() {
    var liste = document.getElementById("liste");
    liste.innerHTML = "";
    liste.removeAttribute("data-cle");
  }

  // Tant que rien n'est choisi, la colonne de droite dit quoi faire, en une phrase. Liste vide : rien à choisir, pas de phrase.
  function poserRienChoisi(l) {
    var rien = document.getElementById("rien-choisi");
    if (rien) { rien.remove(); }
    if (!document.querySelector("#liste a.carte")) { return; }
    document.getElementById("vue").insertAdjacentHTML("beforeend",
      '<div class="rien-choisi" id="rien-choisi"><p>' + esc(M(l.sorte === "messages" ? "ordiChoisirMessage" : "ordiChoisirEvenement")) + "</p></div>");
  }

  // La fenêtre passe le seuil de 1024 px, dans un sens ou dans l'autre : la liste change de colonne telle qu'elle est,
  // l'écran de droite n'est pas touché (un texte en cours de frappe reste), le curseur reste où il était.
  function disposer() {
    var vue = document.getElementById("vue"), liste = document.getElementById("liste");
    if (colonnes) {
      var actif = document.activeElement;
      if (ORDI.matches) {
        if (colonnes.ici) {
          liste.innerHTML = "";
          Array.prototype.slice.call(vue.childNodes).forEach(function (n) { if (n.id !== "lien-aide") { liste.appendChild(n); } });
          liste.setAttribute("data-cle", cleListe(colonnes));
          if (colonnes.sorte === "evenements") { ordonnerEvenements(liste, true); }
          poserRienChoisi(colonnes);
        } else { remplirListe(colonnes); }
      } else {
        if (colonnes.ici) {
          var rien = document.getElementById("rien-choisi");
          if (rien) { rien.remove(); }
          while (liste.firstChild) { vue.appendChild(liste.firstChild); }
          if (colonnes.sorte === "evenements") { ordonnerEvenements(vue, false); }
        }
        viderListe();
      }
      if (actif && actif !== document.activeElement && document.body.contains(actif) && actif.focus) { actif.focus({ preventScroll: true }); }
    }
    poserBande();
  }
  if (ORDI.addEventListener) { ORDI.addEventListener("change", disposer); } else if (ORDI.addListener) { ORDI.addListener(disposer); }
  // Demande 020c : l'écran du poste n'est pas le même au téléphone et à l'ordinateur ; il est redessiné quand la fenêtre passe le seuil
  // (ce qui est tapé et les lignes ajoutées restent).
  // Au téléphone, l'écran n'a aucun champ : ce qui était tapé dans le formulaire est gardé avec l'écran ouvert (posteOuvert.tape,
  // jamais enregistré) et retrouvé quand la fenêtre redevient assez large.
  function redessinerPoste() {
    if (!document.querySelector("#vue [data-ecran-poste]") || fenetreEnCours) { return; }
    var form = document.querySelector("#vue .form-le-poste");
    if (form && posteOuvert) {
      posteOuvert.tape = {};
      Array.prototype.forEach.call(form.querySelectorAll("input[id]"), function (c) { if (estChampDeTexte(c) && c.value !== c.defaultValue) { posteOuvert.tape[c.id] = c.value; } });
    }
    rendre({ garderDefilement: true });
    form = document.querySelector("#vue .form-le-poste");
    if (form && posteOuvert && posteOuvert.tape) {
      Object.keys(posteOuvert.tape).forEach(function (id) {
        var c = document.getElementById(id);
        if (c && form.contains(c) && c.value !== posteOuvert.tape[id]) { c.value = posteOuvert.tape[id]; c.dispatchEvent(new Event("input", { bubbles: true })); }
      });
      delete posteOuvert.tape;
    }
  }
  if (ORDI.addEventListener) { ORDI.addEventListener("change", redessinerPoste); } else if (ORDI.addListener) { ORDI.addListener(redessinerPoste); }

  // Clavier. Entrée valide un formulaire depuis un champ d'une ligne (le navigateur le fait seul) ; dans une zone de plusieurs lignes,
  // Entrée va à la ligne et Ctrl + Entrée (ou Cmd + Entrée) valide. Échap ferme, dans cet ordre : le menu Démo, le repli où se trouve
  // le curseur, puis, à l'ordinateur, le détail ouvert à droite (on revient à la liste seule).
  document.addEventListener("keydown", function (ev) {
    if (ev.defaultPrevented) { return; }
    var c = ev.target && ev.target.tagName ? ev.target : document.body;
    if (ev.key === "Enter" && (ev.ctrlKey || ev.metaKey) && c.tagName === "TEXTAREA" && c.form) {
      ev.preventDefault();
      if (c.form.requestSubmit) { c.form.requestSubmit(); } else { var b = c.form.querySelector('[type="submit"]'); if (b) { b.click(); } }
      return;
    }
    if (ev.key !== "Escape") { return; }
    // Sur une liste déroulante, Échap referme la liste (le navigateur le fait) : rien d'autre ne se ferme à ce moment-là.
    if (c.tagName === "SELECT") { return; }
    if (!document.getElementById("demo-menu").hidden) {
      basculerMenu(false);
      document.getElementById("demo-ouvrir").focus();
      return;
    }
    var repli = c.closest("details[open]");
    if (repli) {
      repli.open = false;
      var titre = repli.querySelector("summary");
      if (titre) { titre.focus(); }
      return;
    }
    // Un champ où l'on a écrit : Échap ne fait rien perdre.
    if ((c.tagName === "INPUT" || c.tagName === "TEXTAREA") && c.type !== "radio" && c.type !== "checkbox" && c.value) { return; }
    if (ORDI.matches && colonnes && !colonnes.ici) {
      ev.preventDefault();
      aReprendre = colonnes.ouvert;
      location.hash = colonnes.sorte === "messages" ? "#messages" : colonnes.sorte === "actions" ? "#evenement/" + colonnes.evenement + "/actions" : "#evenements";
    }
  });

  // Essais 3 et 4 · Pendant qu'on écrit dans un champ, un clic sur un bouton ou un repli de l'écran (répondre Oui, Non, Bonne idée, Vu,
  // ouvrir une liste, changer de mois, changer un état…) agit sans prendre le curseur : le champ reste actif, le curseur à sa place.
  // Pas les liens (ils ouvrent un autre écran), ni le bouton qui envoie le formulaire.
  document.addEventListener("mousedown", function (ev) {
    var champ = champDeTexteActif(), zone = zoneTexte(document.activeElement);
    // Seulement quand la personne a écrit dans le champ : un champ vide ou inchangé laisse partir le curseur, comme avant.
    // Demande 025 : le texte d'un compte rendu est enregistré à mesure ; son curseur reste toujours.
    if ((!zone && (!champ || champ.value === champ.defaultValue)) || !ev.target.closest) { return; }
    var cible = ev.target.closest("button, summary, input.case-action");
    if (cible && cible.type !== "submit" && cible.closest("#vue, #liste")) { ev.preventDefault(); }
  });

  // Impression : les replis fermés sont ouverts le temps d'imprimer, puis refermés.
  window.addEventListener("beforeprint", function () {
    Array.prototype.forEach.call(document.querySelectorAll("#vue details:not([open]), #liste details:not([open])"), function (d) {
      d.setAttribute("data-ouvert-pour-imprimer", "");
      d.open = true;
    });
  });
  window.addEventListener("afterprint", function () {
    Array.prototype.forEach.call(document.querySelectorAll("details[data-ouvert-pour-imprimer]"), function (d) {
      d.removeAttribute("data-ouvert-pour-imprimer");
      d.open = false;
    });
  });

  // La bande du bouton se pose juste au-dessus du menu, quelle que soit sa hauteur réelle (marge basse du téléphone comprise).
  function poserBande() {
    var menu = document.getElementById("onglets");
    // Demande 021 : la bande du message (N21) se pose comme la bande du bouton ; la page garde en bas une réserve de sa hauteur.
    var message = document.getElementById("bande-message");
    [document.getElementById("bande-action"), message].forEach(function (bande) {
      if (!bande) { return; }
      // Demande 016 : à l'ordinateur, le menu est sur le côté ; la bande est en bas de la fenêtre (feuille de style).
      if (!ORDI.matches && menu && !menu.hidden && menu.offsetHeight) { bande.style.bottom = menu.offsetHeight + "px"; } else { bande.style.bottom = ""; }
    });
    document.body.classList.toggle("avec-bande-message", !!message);
    document.documentElement.style.setProperty("--bande-message", (message ? message.offsetHeight : 0) + "px");
  }
  window.addEventListener("resize", poserBande);
  // Demande 020 : le tableau des volontaires suit la largeur (nombre de colonnes, cases ou résumé).
  window.addEventListener("resize", ajusterTableau);
  // Habillage Grand vert : l'aplat de l'en-tête suit la page (largeur de la fenêtre, police chargée, un repli ouvert, la fin d'un mouvement).
  window.addEventListener("resize", ajusterPictosPostes);
  window.addEventListener("resize", poserAplat);
  if (window.ResizeObserver) { new ResizeObserver(function () { poserAplat(); }).observe(document.getElementById("vue")); }
  document.getElementById("vue").addEventListener("animationend", poserAplat);
  if (document.fonts && document.fonts.ready) { document.fonts.ready.then(function () { ajusterPictosPostes(); poserAplat(); }); }
  // La police peut arriver après « fonts.ready » (elle n'est chargée qu'au premier texte qui la demande) : les mesures sont refaites.
  if (document.fonts && document.fonts.addEventListener) { document.fonts.addEventListener("loadingdone", function () { ajusterPictosPostes(); poserAplat(); }); }

  function copier(idSource) {
    var texte = document.getElementById(idSource).textContent;
    var ok = document.getElementById("copie-" + idSource);
    function repli() {
      var zone = document.createElement("textarea");
      zone.value = texte; zone.setAttribute("readonly", "");
      zone.style.position = "fixed"; zone.style.opacity = "0";
      document.body.appendChild(zone); zone.select();
      var reussi = false;
      try { reussi = document.execCommand("copy"); } catch (err) { reussi = false; }
      zone.remove();
      ok.textContent = reussi ? "Lien copié." : "Copie impossible ici : appuyez longuement sur le lien pour le copier.";
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(texte).then(function () { ok.textContent = "Lien copié."; }, repli);
    } else { repli(); }
  }

  // ---------- Menu du bas : Accueil · Messages · Événements · Association (groupe simple : Accueil · Messages · Groupe) ----------

  var ICONES = {
    accueil: '<path d="M3.5 10.5 12 4l8.5 6.5"/><path d="M5.5 9v11h13V9"/><path d="M10 20v-5.5h4V20"/>',
    messages: '<path d="M4.5 5.5h15a1.5 1.5 0 0 1 1.5 1.5v8.5a1.5 1.5 0 0 1-1.5 1.5H11l-4.5 3.5V17h-2A1.5 1.5 0 0 1 3 15.5V7a1.5 1.5 0 0 1 1.5-1.5z"/>',
    evenements: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    groupe: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3 19.5c.6-3.4 3-5.3 6-5.3s5.4 1.9 6 5.3"/><circle cx="17" cy="9.5" r="2.5"/><path d="M16.5 14.3c2.4.1 4.1 1.8 4.5 4.7"/>'
  };

  function remplirOnglets() {
    // Le groupe ou la démo change (autre groupe, essai ouvert, démo réinitialisée) : les textes commencés ailleurs sont oubliés.
    brouillons = {};
    ecrits = {};
    actionsCommencees = {};
    remarquesCommencees = {};
    noteAction = null;
    adresseAffichee = null;
    var entrees = [["accueil", "#accueil", M("ongletAccueil")], ["messages", "#messages", M("ongletMessages")]];
    if (estAsso()) { entrees.push(["evenements", "#evenements", M("ongletEvenements")]); }
    entrees.push(["groupe", hrefGroupe(), M("ongletGroupe")]);
    // Demande 016 : le nom et la couleur du groupe, en tête du menu de gauche (ordinateur seulement ; cachés sous 1024 px).
    document.getElementById("onglets").innerHTML = '<p class="menu-groupe" id="menu-groupe"><span class="menu-couleur" aria-hidden="true"></span>' +
      '<span class="menu-nom">' + esc(G().nom) + "</span></p>" +
      entrees.map(function (x) { return lienOnglet(x[0], x[1], x[2], 0); }).join("");
    poserPastille();
  }

  // Une entrée du menu. N9 (demande 008) : sur « Messages », le nombre de messages qui attendent ma réponse, posé sur l'icône ;
  // de 1 à 9, puis « 9+ ». Le nom lu de l'onglet donne le nombre exact. exemple : entrée inerte de la page Charte.
  // Le nombre est écrit par la feuille de style (attribut data-nombre) : le mot de l'onglet reste son seul texte, son nom lu dit le nombre.
  function nombreOnglet(n) { return '<span class="onglet-nombre" aria-hidden="true" data-nombre="' + esc(n > 9 ? M("msgPastilleMax") : n) + '"></span>'; }
  function lienOnglet(nom, href, libelle, n, exemple) {
    return '<a href="' + href + '"' + (exemple ? "" : ' data-onglet="' + nom + '"') + (n ? ' aria-label="' + esc(Mn("msgPastilleLecture", n)) + '"' : "") + ">" +
      '<span class="icone">' + (n ? nombreOnglet(n) : "") + '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONES[nom] + "</svg></span>" +
      '<span class="onglet-mot">' + esc(libelle) + "</span></a>";
  }

  // La pastille suit chaque écran dessiné : elle baisse ou disparaît dès la réponse donnée, sans recharger. À zéro, elle est absente.
  function poserPastille() {
    var lien = document.querySelector('#onglets [data-onglet="messages"]');
    if (!lien) { return; }
    var n = Msg.nombreARepondre(G(), moi());
    var icone = lien.querySelector(".icone"), pastille = icone.querySelector(".onglet-nombre");
    if (pastille) { pastille.remove(); }
    if (!n) { lien.removeAttribute("aria-label"); return; }
    icone.insertAdjacentHTML("afterbegin", nombreOnglet(n));
    lien.setAttribute("aria-label", Mn("msgPastilleLecture", n));
  }

  // ---------- Menu de démo (outil du testeur, ouvert à tous les rôles) ----------

  function remplirDemo() {
    var g = G(), p = moi();
    var vg = Gr.estAssociation(g) && L.trouverEvenement(g, "vide-grenier");
    document.getElementById("demo-etiquette").textContent = D("etiquette");
    document.getElementById("demo-ouvrir").textContent = D("bouton");
    document.getElementById("demo-retour").textContent = D("retourEspace");
    document.getElementById("demo-menu").innerHTML =
      '<label class="demo-ligne demo-ligne--liste" for="demo-groupe">' + esc(D("changerDeGroupe")) + ' <select id="demo-groupe">' +
      etat.groupes.map(function (x) {
        return '<option value="' + esc(x.id) + '"' + (x.id === g.id ? " selected" : "") + ">" + esc(x.nom) + "</option>";
      }).join("") + "</select></label>" +
      '<label class="demo-ligne demo-ligne--liste" for="demo-utilisateur">' + esc(D("changerDePersonne")) + ' <select id="demo-utilisateur">' +
      Gr.personnesTriees(g).map(function (x) {
        return '<option value="' + esc(x.id) + '"' + (x.id === p.id ? " selected" : "") + ">" +
          esc(Gr.nomComplet(x)) + " — " + esc(minuscule(nomRole(x.role))) + "</option>";
      }).join("") + "</select></label>" +
      '<a class="demo-ligne" href="#demo/groupe">' + esc(D("creerUnGroupe")) + "</a>" +
      // Demande 010 : la page publique d'une question ouverte, pour les deux sortes de groupe.
      '<a class="demo-ligne" href="#demo/invite" data-voir-invite>' + esc(D("voirEnInvite")) + "</a>" +
      (vg && vg.creneaux.length ? '<a class="demo-ligne" href="#volontaires/vide-grenier">' + esc(D("voirEspaceParent")) + "</a>" : "") +
      '<a class="demo-ligne" href="#demo/envois">' + esc(D("voirEnvois")) + "</a>" +
      '<a class="demo-ligne" href="#demo/enregistrer">' + esc(D("enregistrerMonEssai")) + "</a>" +
      '<a class="demo-ligne" href="#demo/ouvrir">' + esc(D("ouvrirUnEssai")) + "</a>" +
      '<button type="button" class="demo-ligne demo-reinit" data-reinitialiser>' + esc(M("reinitialiser")) + "</button>";
  }

  function basculerMenu(forcer) {
    var bouton = document.getElementById("demo-ouvrir");
    var menu = document.getElementById("demo-menu");
    var ouvrir = typeof forcer === "boolean" ? forcer : menu.hidden;
    menu.hidden = !ouvrir;
    bouton.setAttribute("aria-expanded", String(ouvrir));
  }

  // Après un changement de groupe ou de personne : l'écran du groupe le plus proche.
  function apresChangement() {
    basculerMenu(false);
    moisAffiche = null;
    reponseAccueil = null;
    appliquerCouleur();
    remplirOnglets();
    remplirDemo();
    var h = adresseActuelle().split("/")[0];
    var garder = ["accueil", "messages", "association", "groupe", "personnes", "equipes", "aide", "charte"];
    if (document.body.classList.contains("espace-parent") || garder.indexOf(h) < 0) { aller("#accueil"); }
    else if (h === "association" || h === "groupe") { aller(hrefGroupe()); }
    else { rendre(); }
  }

  // ---------- Gestes ----------

  document.addEventListener("click", function (ev) {
    if (ev.target.type === "radio" && (ev.target.name === "jour" || ev.target.name === "heure") && ev.target.form && ev.target.form.classList.contains("form-question")) {
      choisirJourOuHeure(ev.target);
      return;
    }
    // Demande 017 : les boutons de la fenêtre de confirmation ont leur propre écoute (plus haut).
    if (ev.target.closest && ev.target.closest("#fenetre")) { return; }
    // Demande 021 : la fenêtre d'inscription, de retrait et la fiche d'un inscrit ont leur propre écoute.
    if (ev.target.closest && ev.target.closest("#fenetre-volontaire")) { return; }
    // Demande 017 : un repli ouvert par la personne se déplie avec un mouvement court ; pas celui qu'un nouveau dessin rouvre.
    var titreRepli = ev.target.closest("summary");
    if (titreRepli && titreRepli.parentNode && titreRepli.parentNode.tagName === "DETAILS") { titreRepli.parentNode.classList.add("anime"); }
    var cible = ev.target.closest("button, a");
    if (noteAction && (cible || titreRepli)) { oublierNoteAction(); }
    if (!cible) { return; }
    if (gesteReunion(cible)) { return; }
    if (cible.hasAttribute("data-reglage")) { changerReglage(); return; }
    // Demande 010 : la réponse par lien.
    if (cible.hasAttribute("data-voir-invite")) { ev.preventDefault(); basculerMenu(false); voirEnInvite(); return; }
    if (cible.hasAttribute("data-lien-reponse")) { changerReponseInvite(cible); return; }
    if (cible.hasAttribute("data-agenda-lien")) { ajouterAgendaInvite(cible.getAttribute("data-agenda-lien")); return; }
    if (cible.hasAttribute("data-copier-lien")) { copierLien(cible); return; }
    if (cible.hasAttribute("data-qr-lien")) { basculerQrLien(cible); return; }
    if (cible.hasAttribute("data-partager-lien")) { partagerLien(cible.getAttribute("data-partager-lien")); return; }
    if (cible.hasAttribute("data-retirer-lien")) { retirerReponseLien(cible); return; }
    // « Répondre pour une autre personne » : le lien ouvre la page de réponse sans tenir compte de la mémoire du téléphone.
    if (cible.hasAttribute("data-autre-personne")) { autrePersonne = cible.getAttribute("data-autre-personne"); }
    if (cible.hasAttribute("data-reponse")) { repondreQuestion(cible); return; }
    // Demande 009 : « Bonne idée » (le bouton déjà coché ne fait rien : on retire sa réponse par le lien), « Vu », retenir, classer.
    if (cible.hasAttribute("data-bonne-idee")) { if (cible.getAttribute("aria-pressed") !== "true") { direBonneIdee(cible.getAttribute("data-bonne-idee"), true); } return; }
    if (cible.hasAttribute("data-retirer-idee")) { direBonneIdee(cible.getAttribute("data-retirer-idee"), false); return; }
    if (cible.hasAttribute("data-vu")) { marquerVu(cible.getAttribute("data-vu")); return; }
    if (cible.hasAttribute("data-decider")) { deciderIdee(cible); return; }
    if (cible.hasAttribute("data-clore")) { cloreQuestion(cible.getAttribute("data-clore")); return; }
    if (cible.hasAttribute("data-agenda-question")) { ajouterAgendaQuestion(cible.getAttribute("data-agenda-question")); return; }
    if (cible.hasAttribute("data-voir-suite")) { voirSuite(cible); return; }
    if (cible.hasAttribute("data-voir-anciens")) { voirAnciens(cible); return; }
    if (cible.hasAttribute("data-supprimer-commentaire")) { supprimerCommentaire(cible); return; }
    // « Relancer ceux qui n'ont pas répondu » : la relance est notée dans « Ce qui serait envoyé », puis le lien ouvre son écran.
    if (cible.hasAttribute("data-relancer")) {
      if (Msg.noterRelance(G(), moi(), cible.getAttribute("data-relancer")).ok) { sauver(); }
    }
    if (cible.hasAttribute("data-modifier-commentaire")) { modifierCommentaireAction(cible); return; }
    if (cible.hasAttribute("data-prendre")) { prendreAction(cible); return; }
    if (cible.hasAttribute("data-desister")) { seDesister(cible); return; }
    // Demande 021 : une case « Libre », sa propre case, la case d'un inscrit (bureau) ; « Annuler mon inscription » du message.
    if (cible.hasAttribute("data-inscrire")) { ouvrirFenetreVolontaire("inscription", cible); return; }
    if (cible.hasAttribute("data-ma-case")) { ouvrirFenetreVolontaire("retrait", cible); return; }
    if (cible.hasAttribute("data-inscrit")) { ouvrirFenetreVolontaire("fiche", cible); return; }
    if (cible.hasAttribute("data-annuler-note")) { annulerNote(); return; }
    if (cible.hasAttribute("data-copier")) { copier(cible.getAttribute("data-copier")); return; }
    if (cible.hasAttribute("data-agenda")) { ajouterAgenda(cible.getAttribute("data-agenda")); return; }
    if (cible.hasAttribute("data-annuler")) { annulerInscription(cible.getAttribute("data-annuler")); return; }
    if (cible.hasAttribute("data-image")) { enregistrerImage(cible.getAttribute("data-image")); return; }
    if (cible.hasAttribute("data-couleur")) { choisirCouleur(cible.getAttribute("data-couleur")); return; }
    if (cible.hasAttribute("data-exemple")) { return; }
    if (cible.hasAttribute("data-mois")) { changerMois(Number(cible.getAttribute("data-mois"))); return; }
    if (cible.hasAttribute("data-retirer")) { retirerPersonne(cible); return; }
    if (cible.hasAttribute("data-supprimer-equipe")) { supprimerEquipe(cible); return; }
    if (cible.hasAttribute("data-supprimer-action")) { supprimerAction(cible); return; }
    if (cible.hasAttribute("data-supprimer-remarque")) { supprimerRemarque(cible); return; }
    if (cible.hasAttribute("data-supprimer-ligne")) { supprimerLigneFiche(cible); return; }
    if (cible.hasAttribute("data-imprimer-dossier")) { window.print(); return; }
    if (cible.hasAttribute("data-supprimer-evenement")) { supprimerEvenement(cible); return; }
    if (cible.hasAttribute("data-enregistrer-essai")) { enregistrerEssai(); return; }
    if (cible.hasAttribute("data-envoyer-essai")) { envoyerEssai(); return; }
    // Demande 020 : partager le tableau, les pastilles du téléphone, le résumé d'un créneau à l'ordinateur.
    if (cible.hasAttribute("data-copier-tableau")) { copierTableau(cible); return; }
    if (cible.hasAttribute("data-places-libres")) { choisirPastille(cible); return; }
    if (cible.hasAttribute("data-resume")) { ouvrirCases(cible); return; }
    // Demande 020c : l'écran du poste.
    if (cible.hasAttribute("data-fermer-creneau")) { fermerCreneauPoste(cible); return; }
    if (cible.hasAttribute("data-rouvrir-creneau")) { rouvrirCreneauPoste(cible); return; }
    if (cible.hasAttribute("data-supprimer-creneau")) { supprimerCreneauPoste(cible); return; }
    if (cible.hasAttribute("data-supprimer-poste")) { supprimerLePoste(); return; }
    if (cible.hasAttribute("data-ajouter-creneau")) { ajouterLigneCreneau(); return; }
    if (cible.hasAttribute("data-retirer-ajout")) { retirerLigneAjoutee(cible); return; }
    // Demande 020b : les outils du bureau.
    if (cible.hasAttribute("data-imprimer-tableau")) { window.print(); return; }
    if (cible.hasAttribute("data-exporter")) { demanderExport(cible); return; }
    if (cible.id === "demo-ouvrir") { basculerMenu(); return; }
    if (cible.hasAttribute("data-reinitialiser")) {
      confirmer(M("confirmerReinitialiser"), M("reinitialiser"), function () {
        reinitialiser();
        remplirOnglets();
        remplirDemo();
        basculerMenu(false);
        aller("#accueil");
      });
      return;
    }
    if (cible.closest("#demo-menu") && cible.tagName === "A") { basculerMenu(false); }
  });

  document.addEventListener("change", function (ev) {
    var c = ev.target;
    if (c.classList.contains("case-action") && c.type === "checkbox") { cocherAction(c); return; }
    if (!contenuRefuse(c)) { effacerErreur(c); }
    // La phrase des 80 caractères n'est pas une erreur d'envoi : elle reste écrite tant que la limite est atteinte.
    if (c.id === "champ-question") { compterCaracteres(c); }
    if (c.form && c.form.classList.contains("form-ecrire") && (c.name === "idee" || c.name === "explication" || c.name === "info")) { compterChamp(c); }
    if (c.id === "demo-groupe") {
      etat.groupeActif = c.value;
      sauver();
      apresChangement();
    } else if (c.id === "demo-utilisateur") {
      etat.personneActive = etat.personneActive || {};
      etat.personneActive[G().id] = c.value;
      sauver();
      apresChangement();
    } else if (c.id === "fichier-essai" && c.files && c.files[0]) {
      ouvrirEssai(c.files[0]);
      c.value = "";
    } else if (c.type === "radio" && c.closest(".choix--replie")) {
      // Choix replié : le titre montre le nouveau choix, la liste se referme.
      var replie = c.closest(".choix--replie");
      replie.querySelector(".repli-titre").textContent = c.closest(".choix-option").querySelector(".choix-titre").textContent;
      replie.querySelector("details").open = false;
    } else if (c.type === "checkbox" && c.closest(".choix--plusieurs")) {
      suivreChoixPlusieurs(c.closest(".choix--plusieurs"), c);
    } else if (c.name === "echeance") {
      montrerChampsEcheance(c.form);
    } else if (c.form && c.form.classList.contains("form-question")) {
      if (c.name === "a-qui" || c.name === "jour" || c.name === "heure") { montrerZonesQuestion(c.form); }
      if (c.name === "personnes") { compterPersonnes(c.form); }
    } else if (c.form && c.form.classList.contains("form-poste")) {
      apercuPoste(c.form);
    } else if (c.form && c.form.classList.contains("form-le-poste")) {
      if (c.type === "radio") { majJourAjout(c); }
    } else if (c.form && c.form.classList.contains("form-evenement") && c.form.elements["deux-jours"]) {
      majDeuxJours(c.form);
    } else if (c.form && c.form.classList.contains("form-inscription")) {
      // Demande 021 : cocher le rappel ou changer de moyen ne redessine aucun champ.
      majRappel(c.form);
    } else if (c.form && c.form.classList.contains("form-ecrire")) {
      // Demande 009 : le même « À qui ? » sur « Nouvelle idée » et « Nouvelle info ».
      if (c.name === "a-qui") { c.form.querySelector("#zone-personnes").hidden = valeurRadio(c.form, "a-qui") !== "personnes"; }
      if (c.name === "personnes") { compterPersonnes(c.form); }
    }
    if (c.form && c.form.classList.contains("form-decision")) { retenirAction(c.form); } // demande 025
  });

  document.addEventListener("input", function (ev) {
    // D'abord la phrase d'erreur du champ, puis le compteur de la question, qui peut écrire la sienne (« … pas plus longue »).
    effacerErreur(ev.target);
    if (ev.target.id === "champ-question") { compterCaracteres(ev.target); }
    if (ev.target.id === "champ-commentaire") { compterCommentaire(ev.target); }
    if (ev.target.hasAttribute("data-commentaire-action")) { suivreCommentaireAction(ev.target); }
    if (ev.target.name === "referent-exterieur") { suivreChoixPlusieurs(ev.target.closest(".choix--plusieurs")); }
    if (ev.target.form && ev.target.form.classList.contains("form-poste")) { apercuPoste(ev.target.form); }
    if (ev.target.form && ev.target.form.classList.contains("form-evenement") && ev.target.form.elements["deux-jours"]) { majDeuxJours(ev.target.form); }
    if (ev.target.form && ev.target.form.classList.contains("form-inscription") && ev.target.type !== "checkbox" && ev.target.type !== "radio") { saisieInscription(ev.target); }
    if (ev.target.form && ev.target.form.classList.contains("form-ecrire") && ["idee", "explication", "info"].indexOf(ev.target.name) >= 0) { compterChamp(ev.target); }
    if ((ev.target.name === "autre-date" || ev.target.name === "autre-heure") && ev.target.form && ev.target.form.classList.contains("form-question")) {
      effacerErreursRendezVous(ev.target.form, ev.target.name);
    }
    // Demande 025 : le titre et le texte d'un chapitre ; l'action commencée.
    if (ev.target.hasAttribute("data-titre-chapitre")) { suivreChapitre(ev.target); }
    if (ev.target.classList.contains("texte-riche")) { suivreTexte(ev.target, ev); }
    if (ev.target.form && ev.target.form.classList.contains("form-decision")) { retenirAction(ev.target.form); }
  });

  document.addEventListener("submit", function (ev) {
    var f = ev.target;
    var envois = {
      "form-inscription": envoyerInscription, "form-personne": envoyerPersonne, "form-equipe": envoyerEquipe, "form-groupe": envoyerGroupe,
      "form-evenement": envoyerEvenement, "form-action": envoyerAction, "form-poste": envoyerPoste, "form-le-poste": envoyerLePoste,
      "form-question": envoyerQuestion, "form-commentaire": publierCommentaire, "form-ecrire": envoyerEcrit,
      "form-invite": envoyerInvite, "form-commentaire-action": enregistrerCommentaireAction,
      "form-reunion": envoyerReunion, "form-decision": envoyerDecision, "form-remarque": ajouterRemarque,
      "form-cadre": envoyerCadre, "form-ligne-fiche": envoyerLigneFiche
    };
    Object.keys(envois).forEach(function (classe) {
      if (f.classList.contains(classe)) { ev.preventDefault(); envois[classe](f); }
    });
    // Essai 3 : le formulaire est enregistré et l'écran quitté ; son texte n'est pas un brouillon à garder.
    if (adresseAffichee !== null && location.hash !== adresseAffichee) { quitteParEnvoi = true; }
  });

  window.addEventListener("hashchange", function () {
    // Demande 017 : l'écran change (retour du navigateur) pendant qu'une fenêtre de confirmation est ouverte : elle se ferme, sans rien faire.
    fermerFenetre(false, true);
    // Demande 021 : la fenêtre d'inscription, de retrait ou la fiche se ferme aussi ; le message d'après-inscription ne suit pas.
    fermerFenetreVolontaire(false);
    if (aEnregistrer) { sauver(); } // demande 025
    noteVolontaire = null;
    noteAction = null;
    fermerChampsIntacts(Object.keys(ecrits));
    annoncer("");
    fermerCases(false);
    posteGarde = null;
    posteOuvert = null;
    reponseAccueil = null;
    commentaireFait = null;
    anciensDeplies = null;
    qrLienVisible = false;
    retraitFait = null;
    // Demande 010 : « pour une autre personne » ne vaut que sur les écrans de réponse de ce lien ; « C'est noté » que sur l'écran de cette réponse.
    if (autrePersonne && location.hash.indexOf("#reponse/" + autrePersonne) !== 0) { autrePersonne = null; }
    if (vientDeRepondre && location.hash !== "#ma-reponse/" + vientDeRepondre) { vientDeRepondre = null; }
    rendre({ focus: true });
  });

  document.execCommand("defaultParagraphSeparator", false, "div"); // demande 025 : une ligne du texte enrichi est un bloc, dans tous les navigateurs
  document.querySelector('meta[name="theme-color"]').content = FOND; // Habillage v2 : index.html ne change pas
  appliquerCouleur();
  remplirOnglets();
  remplirDemo();
  rendre();
})();
