/*
  Règles de la demande 028, sans rien d'affichage : la fiche de l'association et le dossier de passation.
  Chargé par la page et par les tests automatiques (Node).

  Association seulement, et le bureau seul : pour tous les autres, rien n'existe. Chaque geste reçoit la personne qui le fait et le refuse
  (raison "droits") si elle n'est pas du bureau.

  Trois rubriques, gardées avec le groupe ; absentes d'un essai d'avant la 028 :
  - cadre : regime ("loi1901", "droitlocal" ou vide), inscription, siret (14 chiffres, sans espaces), creation et derniereAG ("AAAA-MM-JJ") ;
  - contacts : des lignes { qui, pourquoi, joindre (téléphone ou e-mail), fin (la fin du contrat) } ;
  - acces : des lignes { quoi, ou, detenteur }. Jamais un mot de passe.
  Le premier champ d'une ligne la nomme ; lui seul est obligatoire.
*/
(function (racine) {
  "use strict";

  var L = typeof module !== "undefined" ? require("./logique.js") : racine.Logique;
  var Gr = typeof module !== "undefined" ? require("./groupes.js") : racine.Groupes;
  var Ev = typeof module !== "undefined" ? require("./evenements.js") : racine.Evenements;

  var REGIMES = ["loi1901", "droitlocal"];
  var CADRE = ["regime", "inscription", "siret", "creation", "derniereAG"];
  var LISTES = { contacts: ["qui", "pourquoi", "joindre", "fin"], acces: ["quoi", "ou", "detenteur"] };
  var LIMITE = 80;

  function nettoyer(t) { return String(t == null ? "" : t).replace(/\s+/g, " ").trim(); }
  function nouvelId(prefixe) {
    var octets = new Uint8Array(6);
    racine.crypto.getRandomValues(octets);
    return prefixe + "-" + Array.prototype.map.call(octets, function (o) { return ("0" + o.toString(16)).slice(-2); }).join("");
  }

  function peutVoir(groupe, personne) { return !!groupe && Gr.estAssociation(groupe) && Gr.peutGerer(groupe, personne); }
  function refus(groupe, personne) {
    if (!groupe || !Gr.estAssociation(groupe)) { return { ok: false, raison: "sorte" }; }
    return Gr.peutGerer(groupe, personne) ? null : { ok: false, raison: "droits" };
  }

  // ---------- Le cadre administratif ----------

  // Toujours les cinq champs, vides s'ils ne sont pas remplis, ou pour qui n'est pas du bureau.
  function cadre(groupe, personne) {
    var garde = (peutVoir(groupe, personne) && groupe.cadre) || {}, c = {};
    CADRE.forEach(function (k) { c[k] = garde[k] || ""; });
    return c;
  }

  // Une date facultative : "" si elle est vide, ou un code d'erreur. passee : une date à venir est refusée.
  function lireDate(texte, passee, reference) {
    var t = nettoyer(texte), d = Ev.lireDate(t);
    if (!t) { return { valeur: "" }; }
    if (!d) { return { valeur: "", erreur: "vide" }; }
    return passee && L.joursJusqua(d, reference) > 0 ? { valeur: "", erreur: "a-venir" } : { valeur: t };
  }

  function validerCadre(saisie, reference) {
    var v = { regime: REGIMES.indexOf(saisie.regime) < 0 ? "" : saisie.regime, inscription: nettoyer(saisie.inscription), siret: nettoyer(saisie.siret).replace(/ /g, "") }, erreurs = {};
    if (v.inscription.length > LIMITE) { erreurs.inscription = "long"; }
    if (v.siret && !/^\d{14}$/.test(v.siret)) { erreurs.siret = "invalide"; }
    ["creation", "derniereAG"].forEach(function (k) {
      var d = lireDate(saisie[k], true, reference);
      v[k] = d.valeur;
      if (d.erreur) { erreurs[k] = d.erreur; }
    });
    return { ok: !Object.keys(erreurs).length, erreurs: erreurs, valeurs: v };
  }

  // Le régime, une fois choisi, ne se vide plus.
  function enregistrerCadre(groupe, personne, saisie, reference) {
    var non = refus(groupe, personne);
    if (non) { return non; }
    var v = validerCadre(saisie, reference);
    if (!v.ok) { return { ok: false, raison: "saisie", erreurs: v.erreurs }; }
    v.valeurs.regime = v.valeurs.regime || cadre(groupe, personne).regime;
    groupe.cadre = v.valeurs;
    return { ok: true, cadre: groupe.cadre };
  }

  // ---------- Les deux listes : "contacts" et "acces" ----------

  function nom(liste, ligne) { return ligne[LISTES[liste][0]]; }

  // Par ordre alphabétique.
  function lignes(groupe, personne, liste) {
    if (!peutVoir(groupe, personne)) { return []; }
    return (groupe[liste] || []).slice().sort(function (a, b) { return nom(liste, a).localeCompare(nom(liste, b), "fr"); });
  }
  function trouver(groupe, personne, liste, id) {
    return lignes(groupe, personne, liste).filter(function (x) { return x.id === id; })[0] || null;
  }

  function validerLigne(liste, saisie) {
    var v = {}, erreurs = {};
    LISTES[liste].forEach(function (k, i) {
      if (k === "fin") {
        var d = lireDate(saisie.fin);
        v.fin = d.valeur;
        if (d.erreur) { erreurs.fin = d.erreur; }
        return;
      }
      v[k] = nettoyer(saisie[k]);
      if (!i && !v[k]) { erreurs[k] = "vide"; } else if (v[k].length > LIMITE) { erreurs[k] = "long"; }
      else if (k === "joindre" && v[k] && !Gr.contactValide(v[k])) { erreurs[k] = "invalide"; }
    });
    return { ok: !Object.keys(erreurs).length, erreurs: erreurs, valeurs: v };
  }

  // id vide : une nouvelle ligne.
  function enregistrerLigne(groupe, personne, liste, id, saisie) {
    var non = refus(groupe, personne), ligne = id && !non ? trouver(groupe, personne, liste, id) : null;
    if (non) { return non; }
    if (id && !ligne) { return { ok: false, raison: "introuvable" }; }
    var v = validerLigne(liste, saisie);
    if (!v.ok) { return { ok: false, raison: "saisie", erreurs: v.erreurs }; }
    if (!ligne) {
      ligne = { id: nouvelId("li") };
      groupe[liste] = (groupe[liste] || []).concat([ligne]);
    }
    LISTES[liste].forEach(function (k) { ligne[k] = v.valeurs[k]; });
    return { ok: true, ligne: ligne, nom: nom(liste, ligne) };
  }
  function supprimerLigne(groupe, personne, liste, id) {
    var non = refus(groupe, personne), ligne = non ? null : trouver(groupe, personne, liste, id);
    if (!ligne) { return non || { ok: false, raison: "introuvable" }; }
    groupe[liste].splice(groupe[liste].indexOf(ligne), 1);
    return { ok: true, nom: nom(liste, ligne) };
  }

  // ---------- Le dossier de passation ----------

  // Rien n'est recopié : il rassemble ce que le bureau lit déjà dans l'appli. Rien pour les autres.
  // evenements : les événements passés des 12 derniers mois, le plus récent d'abord. actions : pour chaque événement qui en a encore à faire (à venir,
  // le plus proche d'abord, puis passés), { evenement, actions }, les dates limites les plus proches d'abord, les sans date en dernier.
  function dossier(groupe, personne, reference) {
    if (!peutVoir(groupe, personne)) { return null; }
    var depuis = L.aujourdhui(reference);
    depuis.setFullYear(depuis.getFullYear() - 1);
    var passes = L.evenementsPasses(groupe, reference);
    return {
      cadre: cadre(groupe, personne),
      bureau: Gr.personnesTriees(groupe).filter(function (p) { return Gr.peutGerer(groupe, p); }),
      contacts: lignes(groupe, personne, "contacts"),
      acces: lignes(groupe, personne, "acces"),
      evenements: passes.filter(function (e) { return L.dernierJour(e, reference) >= depuis; }),
      actions: L.evenementsAVenir(groupe, reference).concat(passes).map(function (e) {
        var ouvertes = e.actions.filter(function (a) { return a.statut !== "fait"; }).map(function (a, i) { return { a: a, i: i }; });
        ouvertes.sort(function (x, y) {
          return (x.a.sansDate ? 1 : 0) - (y.a.sansDate ? 1 : 0) || (x.a.sansDate ? 0 : L.dateLimite(x.a, e, reference) - L.dateLimite(y.a, e, reference)) || x.i - y.i;
        });
        return { evenement: e, actions: ouvertes.map(function (x) { return x.a; }) };
      }).filter(function (x) { return x.actions.length; })
    };
  }

  // ---------- Au chargement ----------

  // Un essai d'avant la 028 n'a aucune rubrique. Des données changées à la main ne cassent aucun écran : un texte reste un texte.
  function reprendre(etat) {
    var texte = function (v) { return typeof v === "string" ? v : ""; };
    var date = function (o, k) { o[k] = Ev.lireDate(o[k]) ? o[k] : ""; };
    ((etat && etat.groupes) || []).forEach(function (g) {
      if (g.cadre !== undefined) {
        var c = g.cadre && typeof g.cadre === "object" ? g.cadre : {};
        g.cadre = { regime: REGIMES.indexOf(c.regime) < 0 ? "" : c.regime, inscription: texte(c.inscription), siret: texte(c.siret), creation: c.creation, derniereAG: c.derniereAG };
        date(g.cadre, "creation");
        date(g.cadre, "derniereAG");
      }
      Object.keys(LISTES).forEach(function (liste) {
        if (g[liste] === undefined) { return; }
        g[liste] = (Array.isArray(g[liste]) ? g[liste] : []).filter(function (x) { return !!x && typeof x === "object"; });
        g[liste].forEach(function (x) {
          LISTES[liste].forEach(function (k) { x[k] = texte(x[k]); });
          if (liste === "contacts") { date(x, "fin"); }
        });
      });
    });
    return etat;
  }

  var Passation = {
    REGIMES: REGIMES, LISTES: LISTES, peutVoir: peutVoir, cadre: cadre, enregistrerCadre: enregistrerCadre, nom: nom, lignes: lignes, trouver: trouver,
    enregistrerLigne: enregistrerLigne, supprimerLigne: supprimerLigne, dossier: dossier, reprendre: reprendre
  };
  racine.Passation = Passation;
  if (typeof module !== "undefined") { module.exports = Passation; }
})(typeof window !== "undefined" ? window : globalThis);
