/*
  Règles de la demande 025, sans rien d'affichage : les réunions et leurs comptes rendus.
  Chargé par la page et par les tests automatiques (Node).

  Association seulement, et le bureau seul : pour tous les autres, une réunion n'existe pas. Chaque geste reçoit la personne qui le fait et le
  refuse (raison "droits") si elle n'est pas du bureau. Un compte rendu validé ne se modifie plus sans être rouvert (raison "valide").

  Une réunion (liste reunions du groupe ; absente d'un essai d'avant la 025) : sorte ("bureau" ou "ag"), date ("AAAA-MM-JJ"), heure ("HH:MM"
  ou vide), lieu (ou vide), etat ("brouillon" ou "valide"), et ses chapitres, au moins un. Leur numéro se calcule, il n'est jamais gardé.
  Un chapitre : titre (texte libre), lignes (voir texte-riche.js), decisions.
  Une action décidée crée une vraie action dans un événement à venir (Evenements.ajouterAction, les règles des 018 et 018b), et laisse dans le
  chapitre ce qui a été décidé ce jour-là : libelle, evenement (son titre), referents (les noms écrits), date (la date limite, ou vide) ;
  actionId et evenementId mènent à l'action tant qu'elle existe. Cocher, modifier ou supprimer l'action n'y change rien, et l'inverse non plus.
*/
(function (racine) {
  "use strict";

  var L = typeof module !== "undefined" ? require("./logique.js") : racine.Logique;
  var Gr = typeof module !== "undefined" ? require("./groupes.js") : racine.Groupes;
  var Ev = typeof module !== "undefined" ? require("./evenements.js") : racine.Evenements;
  var T = typeof module !== "undefined" ? require("./texte-riche.js") : racine.TexteRiche;

  var SORTES = ["bureau", "ag"];

  function nettoyer(t) { return String(t == null ? "" : t).replace(/\s+/g, " ").trim(); }
  function nouvelId(prefixe) {
    var octets = new Uint8Array(6);
    racine.crypto.getRandomValues(octets);
    return prefixe + "-" + Array.prototype.map.call(octets, function (o) { return ("0" + o.toString(16)).slice(-2); }).join("");
  }

  // ---------- Lire ----------

  function peutVoir(groupe, personne) { return !!groupe && Gr.estAssociation(groupe) && Gr.peutGerer(groupe, personne); }

  // La plus récente d'abord ; le même jour, la plus tardive, puis la dernière créée.
  function reunions(groupe, personne) {
    if (!peutVoir(groupe, personne)) { return []; }
    return (groupe.reunions || []).map(function (r, i) { return { r: r, i: i }; }).sort(function (a, b) {
      return String(b.r.date).localeCompare(String(a.r.date)) || String(b.r.heure || "").localeCompare(String(a.r.heure || "")) || b.i - a.i;
    }).map(function (x) { return x.r; });
  }
  function trouver(groupe, personne, id) {
    return reunions(groupe, personne).filter(function (r) { return r.id === id; })[0] || null;
  }
  function trouverChapitre(reunion, id) { return reunion.chapitres.filter(function (c) { return c.id === id; })[0] || null; }

  // La réunion où cette action a été décidée, tant que le compte rendu en parle.
  function reunionDeLAction(groupe, personne, actionId) {
    return reunions(groupe, personne).filter(function (r) {
      return r.chapitres.some(function (c) { return c.decisions.some(function (d) { return d.actionId === actionId; }); });
    })[0] || null;
  }

  // ---------- Créer, modifier ----------

  // Deux réponses obligatoires : la sorte et la date (passée ou à venir).
  function validerReunion(saisie) {
    var date = Ev.lireDate(String(saisie.date == null ? "" : saisie.date).trim()), heure = String(saisie.heure == null ? "" : saisie.heure).trim();
    var v = { sorte: saisie.sorte, date: date ? Ev.ecrireDate(date) : "", heure: /^([01]\d|2[0-3]):[0-5]\d$/.test(heure) ? heure : "", lieu: nettoyer(saisie.lieu) };
    var erreurs = {};
    if (SORTES.indexOf(v.sorte) < 0) { erreurs.sorte = "vide"; }
    if (!date) { erreurs.date = "vide"; }
    if (v.lieu.length > Ev.LIMITES.lieu) { erreurs.lieu = "long"; }
    return { ok: !Object.keys(erreurs).length, erreurs: erreurs, valeurs: v };
  }

  function refus(groupe, personne) {
    if (!groupe || !Gr.estAssociation(groupe)) { return { ok: false, raison: "sorte" }; }
    return Gr.peutGerer(groupe, personne) ? null : { ok: false, raison: "droits" };
  }
  function nouveauChapitre(titre) { return { id: nouvelId("ch"), titre: titre || "", lignes: [], decisions: [] }; }

  // titres : les chapitres posés d'avance pour chaque sorte, { bureau: […], ag: […] } (leurs mots sont dans mots.js).
  function creer(groupe, personne, saisie, titres) {
    var non = refus(groupe, personne);
    if (non) { return non; }
    var v = validerReunion(saisie);
    if (!v.ok) { return { ok: false, raison: "saisie", erreurs: v.erreurs }; }
    var r = { id: nouvelId("re"), sorte: v.valeurs.sorte, date: v.valeurs.date, heure: v.valeurs.heure, lieu: v.valeurs.lieu, etat: "brouillon",
      chapitres: titres[v.valeurs.sorte].map(nouveauChapitre) };
    groupe.reunions = (groupe.reunions || []).concat([r]);
    return { ok: true, reunion: r };
  }

  // Le compte rendu que cette personne peut modifier, ou la raison du refus.
  function brouillon(groupe, personne, id) {
    var non = refus(groupe, personne);
    if (non) { return non; }
    var r = trouver(groupe, personne, id);
    if (!r) { return { ok: false, raison: "introuvable" }; }
    return r.etat === "valide" ? { ok: false, raison: "valide" } : { ok: true, reunion: r };
  }

  // Changer la sorte ne touche pas aux chapitres.
  function modifier(groupe, personne, id, saisie) {
    var o = brouillon(groupe, personne, id);
    if (!o.ok) { return o; }
    var v = validerReunion(saisie);
    if (!v.ok) { return { ok: false, raison: "saisie", erreurs: v.erreurs }; }
    ["sorte", "date", "heure", "lieu"].forEach(function (k) { o.reunion[k] = v.valeurs[k]; });
    return o;
  }

  // ---------- Les chapitres ----------

  function ajouterChapitre(groupe, personne, id) {
    var o = brouillon(groupe, personne, id);
    if (!o.ok) { return o; }
    o.chapitre = nouveauChapitre("");
    o.reunion.chapitres.push(o.chapitre);
    return o;
  }
  function chapitreOuvert(groupe, personne, id, chapitreId) {
    var o = brouillon(groupe, personne, id);
    if (!o.ok) { return o; }
    o.chapitre = trouverChapitre(o.reunion, chapitreId);
    return o.chapitre ? o : { ok: false, raison: "introuvable" };
  }
  // ecrit : { titre } ou { lignes }, tel que c'est tapé.
  function ecrire(groupe, personne, id, chapitreId, ecrit) {
    var o = chapitreOuvert(groupe, personne, id, chapitreId);
    if (!o.ok) { return o; }
    if (ecrit.titre !== undefined) { o.chapitre.titre = String(ecrit.titre); }
    if (ecrit.lignes !== undefined) { o.chapitre.lignes = T.nettoyer(ecrit.lignes); }
    return o;
  }
  // Il reste toujours un chapitre.
  function supprimerChapitre(groupe, personne, id, chapitreId) {
    var o = chapitreOuvert(groupe, personne, id, chapitreId);
    if (!o.ok) { return o; }
    if (o.reunion.chapitres.length < 2) { return { ok: false, raison: "dernier" }; }
    o.reunion.chapitres.splice(o.reunion.chapitres.indexOf(o.chapitre), 1);
    return o;
  }

  // ---------- Les actions décidées ----------

  function evenementOuvert(groupe, id, reference) {
    var e = id ? L.trouverEvenement(groupe, id) : null;
    return e && !L.estPasse(e, reference) ? e : null;
  }

  // saisie : { libelle, evenement, referents, exterieur, date }. Sans date : « Pas de date limite ». noms(action) : les noms des référents, tels
  // que l'écran les écrit (leurs mots sont dans mots.js). Un chapitre supprimé entre-temps : le premier.
  function decider(groupe, personne, id, chapitreId, saisie, noms, reference) {
    var o = brouillon(groupe, personne, id);
    if (!o.ok) { return o; }
    var e = evenementOuvert(groupe, saisie.evenement, reference);
    var action = { libelle: saisie.libelle, referents: saisie.referents, exterieur: saisie.exterieur, echeance: saisie.date ? "date" : "sans", date: saisie.date };
    var v = Ev.validerAction(groupe, e || { date: "9999-12-31" }, action, reference);
    if (!e) { v.erreurs.evenement = "vide"; }
    if (Object.keys(v.erreurs).length) { return { ok: false, raison: "saisie", erreurs: v.erreurs }; }
    var r = Ev.ajouterAction(groupe, personne, e.id, action, reference);
    if (!r.ok) { return r; }
    o.chapitre = trouverChapitre(o.reunion, chapitreId) || o.reunion.chapitres[0];
    o.evenement = e;
    o.action = r.action;
    o.decision = { id: nouvelId("de"), actionId: r.action.id, evenementId: e.id, libelle: r.action.libelle, evenement: e.titre, referents: noms(r.action).map(String), date: r.action.dateLimite || "" };
    o.chapitre.decisions.push(o.decision);
    return o;
  }
  // Retirer une action du compte rendu ne la supprime pas de son événement.
  function retirerDecision(groupe, personne, id, chapitreId, decisionId) {
    var o = chapitreOuvert(groupe, personne, id, chapitreId);
    if (!o.ok) { return o; }
    o.decision = o.chapitre.decisions.filter(function (d) { return d.id === decisionId; })[0];
    if (!o.decision) { return { ok: false, raison: "introuvable" }; }
    o.chapitre.decisions.splice(o.chapitre.decisions.indexOf(o.decision), 1);
    return o;
  }

  // ---------- Valider, rouvrir ----------

  function valider(groupe, personne, id) {
    var o = brouillon(groupe, personne, id);
    if (o.ok) { o.reunion.etat = "valide"; }
    return o;
  }
  function rouvrir(groupe, personne, id) {
    var r = trouver(groupe, personne, id);
    if (!r) { return refus(groupe, personne) || { ok: false, raison: "introuvable" }; }
    r.etat = "brouillon";
    return { ok: true, reunion: r };
  }

  // ---------- Au chargement ----------

  // Un essai d'avant la 025 n'a pas de réunion. Des données changées à la main ne cassent aucun écran : ce qui manque est remis à sa place, et un
  // texte reste un texte.
  function reprendre(etat) {
    ((etat && etat.groupes) || []).forEach(function (g) {
      if (g.reunions === undefined) { return; }
      var objets = function (v) { return (Array.isArray(v) ? v : []).filter(function (x) { return !!x && typeof x === "object"; }); };
      var texte = function (v) { return typeof v === "string" ? v : ""; };
      g.reunions = objets(g.reunions);
      g.reunions.forEach(function (r) {
        r.sorte = SORTES.indexOf(r.sorte) < 0 ? SORTES[0] : r.sorte;
        r.etat = r.etat === "valide" ? "valide" : "brouillon";
        r.date = Ev.lireDate(r.date) ? r.date : Ev.ecrireDate(L.aujourdhui());
        r.heure = /^\d\d:\d\d$/.test(texte(r.heure)) ? r.heure : "";
        r.lieu = texte(r.lieu);
        r.chapitres = objets(r.chapitres);
        if (!r.chapitres.length) { r.chapitres = [nouveauChapitre("")]; }
        r.chapitres.forEach(function (c) {
          c.titre = texte(c.titre);
          c.lignes = T.nettoyer(c.lignes);
          c.decisions = objets(c.decisions);
          c.decisions.forEach(function (d) {
            ["libelle", "evenement"].forEach(function (k) { d[k] = texte(d[k]); });
            d.referents = (Array.isArray(d.referents) ? d.referents : []).map(String);
            d.date = Ev.lireDate(d.date) ? d.date : "";
          });
        });
      });
    });
    return etat;
  }

  var Reunions = {
    SORTES: SORTES, peutVoir: peutVoir, reunions: reunions, trouver: trouver, trouverChapitre: trouverChapitre, reunionDeLAction: reunionDeLAction,
    validerReunion: validerReunion, creer: creer, brouillon: brouillon, modifier: modifier,
    ajouterChapitre: ajouterChapitre, ecrire: ecrire, supprimerChapitre: supprimerChapitre,
    decider: decider, retirerDecision: retirerDecision, valider: valider, rouvrir: rouvrir, reprendre: reprendre
  };
  racine.Reunions = Reunions;
  if (typeof module !== "undefined") { module.exports = Reunions; }
})(typeof window !== "undefined" ? window : globalThis);
