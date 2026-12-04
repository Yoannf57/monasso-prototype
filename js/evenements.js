/*
  Règles des demandes 006 et 006b, sans rien d'affichage : créer un événement ; ajouter, modifier,
  supprimer une action ou un créneau (006) ; modifier, supprimer et refaire l'événement (006b).
  Chargé par la page et par les tests automatiques (Node).

  Association seulement, et le bureau seul : chaque geste reçoit la personne qui le fait
  et le refuse (raison "droits") si elle n'est pas du bureau. Un événement passé ne reçoit
  plus ni action ni créneau (raison "passe").
  Deux exceptions : l'état d'une action et son commentaire, que changent son référent (la personne, ou
  chaque personne de l'équipe référente) et le bureau, personne d'autre, dans un événement passé aussi ;
  « Je m'en occupe » et « Je ne peux plus m'en occuper » (demande 018b), pour soi-même seulement, dans un événement passé aussi.
  Les erreurs de saisie sont rendues sous forme de codes ; leurs textes sont dans mots.js.

  Un événement créé à la main : titre, date ("AAAA-MM-JJ"), debut et fin ("HH:MM" ou vide), lieu (ou vide).
  Une action : libelle, statut, joursAvant (nombre de jours avant l'événement), et
  - referentId (une personne) ou equipeId (une équipe), jamais les deux ;
  - referent : le nom noté ce jour-là, affiché si la personne ou l'équipe n'existe plus ;
  - dateLimite ("AAAA-MM-JJ") seulement pour une échéance « à une date précise » ;
  - demande 018b : autresReferents (les référents après le premier, écrits de la même façon) ; toutLeMonde (le bureau et les membres, sans
    autre référent) ; exterieur (un nom libre, 40 lettres) ; rien de tout cela : l'action est « À prendre ». sansDate : pas de date
    limite (joursAvant vaut alors 0 et ne sert pas) ; reservee : réservée au bureau, elle n'existe pas pour les autres ;
  - demande 018 : creeeLe (le jour de sa création) ; quand elle est faite, faitPar, faitParNom (prénom et initiale) et faitLe ;
    commentaire (un seul texte, 300 caractères) et commentaireLe. Jamais l'heure, jamais l'auteur du commentaire.
  Un créneau : titre, debut, fin, horaire (le texte affiché), places, inscrits ; il a lieu le jour de l'événement.

  Demande 020 : un événement a des postes (un stand ou une mission : Buvette, Caisse), chacun un identifiant et un nom.
  Chaque créneau appartient à un poste (posteId) et porte son nom (titre). Créer un poste fabrique ses créneaux d'un coup,
  de l'heure de début à l'heure de fin, par la durée choisie ; le dernier s'arrête à l'heure de fin, plus court s'il le faut.
  Les créneaux saisis à la main avant la 020 sont repris en postes par leur nom (reprendrePostes) : rien n'est perdu.
  Un créneau à 0 place est fermé (données d'exemple seulement, jusqu'à la 020c).

  Demande 020b : un événement peut durer deux jours (deuxJours) : son second jour est le lendemain de sa date.
  Le jour d'un créneau se compte depuis la date de l'événement : -1 la veille, 0 le jour même, 1 le second jour.
  « Créer un poste » choisit ce jour ; un poste peut avoir des créneaux sur plusieurs jours.
  L'export des inscrits (exporterInscrits) est réservé au bureau, pour un événement à venir : un fichier CSV, et rien pour les autres.

  Demande 020c : le bureau ajuste un poste et ses créneaux, pour un événement à venir : changer le nom, les heures et les places,
  ajouter, fermer, rouvrir et supprimer un créneau, supprimer le poste. Un créneau fermé a 0 place ; il garde le nombre d'avant
  (placesAvant), que « rouvrir » lui rend. Fermer ou supprimer un créneau qui a des inscrits efface leurs inscriptions : seuls leurs
  jetons sont gardés avec l'événement (retires), pour que leur lien personnel dise « C'est annulé. ». Ce qui serait envoyé aux
  personnes est noté par Logique.noterAvis (prénom et initiale seulement).

  Demande 006b : le bureau seul modifie, supprime et refait un événement, à venir ou passé.
  Après une suppression, rien n'est gardé des inscrits (ni prénom, ni initiale, ni contact) : seuls leurs
  jetons le sont, dans groupe.jetonsSupprimes, pour dire « Cet événement n'existe plus. » sur leur lien personnel.

  Demande 024b : les retours d'un événement (retours : [{ id, texte }], ni auteur ni date), pour le bureau seul, à venir ou passé.
  Une copie garde l'identifiant de l'événement dont elle vient (origineId), et chacune de ses actions celui de l'ancienne action : les remarques
  et les notes « de la dernière fois » se lisent là où elles sont, elles ne sont jamais recopiées. Événement ou action supprimés : rien à lire.
*/
(function (racine) {
  "use strict";

  var L = typeof module !== "undefined" ? require("./logique.js") : racine.Logique;
  var Gr = typeof module !== "undefined" ? require("./groupes.js") : racine.Groupes;

  var DATE = /^\d{4}-\d\d-\d\d$/;
  var HEURE = /^([01]\d|2[0-3]):[0-5]\d$/;
  var NOMBRE = /^\d{1,4}$/;
  var LIMITES = { titre: 60, lieu: 60, libelle: 80, intitule: 40, joursMin: 2, joursMax: 365, placesMin: 1, placesMax: 30 };
  // Demande 018 : le commentaire d'une action.
  var LIMITE_COMMENTAIRE = 300;
  // Demande 018b : le nom libre d'un référent extérieur.
  var LIMITE_EXTERIEUR = 40;
  // Demande 024b : une remarque des retours.
  var LIMITE_REMARQUE = 140;
  // Demande 020 : le nom d'un poste, la durée d'un créneau (en minutes) et le nombre de créneaux d'un poste.
  var LIMITES_POSTE = { nom: 40, dureeMin: 15, dureeMax: 480, creneauxMax: 48 };
  // Demande 020 : les durées proposées d'un toucher, en minutes ; « autre » ouvre le champ « Durée, en minutes ».
  var DUREES = [30, 60, 90, 120];

  function nettoyer(t) { return String(t == null ? "" : t).replace(/\s+/g, " ").trim(); }

  function nouvelId(prefixe) {
    var octets = new Uint8Array(6);
    racine.crypto.getRandomValues(octets);
    return prefixe + "-" + Array.prototype.map.call(octets, function (o) { return ("0" + o.toString(16)).slice(-2); }).join("");
  }

  // "2026-11-27" → la date (à minuit), ou null si ce n'est pas un vrai jour.
  function lireDate(texte) {
    if (typeof texte !== "string" || !DATE.test(texte)) { return null; }
    var p = texte.split("-").map(Number);
    var d = new Date(p[0], p[1] - 1, p[2]);
    return d.getFullYear() === p[0] && d.getMonth() === p[1] - 1 && d.getDate() === p[2] ? d : null;
  }

  function ecrireDate(d) {
    var deux = function (n) { return (n < 10 ? "0" : "") + n; };
    return d.getFullYear() + "-" + deux(d.getMonth() + 1) + "-" + deux(d.getDate());
  }

  function heure(texte) {
    var t = String(texte == null ? "" : texte).trim();
    return HEURE.test(t) ? t : "";
  }

  // ---------- Droits ----------

  function refus(groupe, personne) {
    if (!groupe || !Gr.estAssociation(groupe)) { return { ok: false, raison: "sorte" }; }
    if (!Gr.peutGerer(groupe, personne)) { return { ok: false, raison: "droits" }; }
    return null;
  }

  // L'événement où le bureau peut encore ajouter ou modifier, ou la raison du refus.
  function evenementOuvert(groupe, personne, evenementId, reference) {
    var r = refus(groupe, personne);
    if (r) { return r; }
    var e = L.trouverEvenement(groupe, evenementId);
    if (!e) { return { ok: false, raison: "introuvable" }; }
    if (L.estPasse(e, reference)) { return { ok: false, raison: "passe" }; }
    return { ok: true, evenement: e };
  }

  function jourNote(reference) { return ecrireDate(L.aujourdhui(reference)); }

  function trouverAction(evenement, id) {
    return evenement.actions.filter(function (a) { return a.id === id; })[0] || null;
  }

  // ---------- Événement ----------

  function validerEvenement(saisie, reference) {
    var titre = nettoyer(saisie.titre);
    var lieu = nettoyer(saisie.lieu);
    var date = lireDate(String(saisie.date == null ? "" : saisie.date).trim());
    var debut = heure(saisie.debut), fin = heure(saisie.fin);
    // Demande 020b : sur deux jours, l'événement finit le lendemain ; l'heure de fin peut être avant l'heure de début.
    var deuxJours = saisie.deuxJours === true;
    var erreurs = {};
    if (!titre) { erreurs.titre = "vide"; } else if (titre.length > LIMITES.titre) { erreurs.titre = "long"; }
    if (!date) { erreurs.date = "vide"; } else if (L.joursJusqua(date, reference) < 0) { erreurs.date = "passee"; }
    if (fin && !debut) { erreurs.fin = "sans-debut"; } else if (fin && fin <= debut && !deuxJours) { erreurs.fin = "avant"; }
    if (lieu.length > LIMITES.lieu) { erreurs.lieu = "long"; }
    return {
      ok: Object.keys(erreurs).length === 0, erreurs: erreurs,
      valeurs: { titre: titre, date: date ? ecrireDate(date) : "", debut: debut, fin: fin, lieu: lieu, deuxJours: deuxJours }
    };
  }

  function creerEvenement(groupe, personne, saisie, reference) {
    var r = refus(groupe, personne);
    if (r) { return r; }
    var v = validerEvenement(saisie, reference);
    if (!v.ok) { return { ok: false, raison: "saisie", erreurs: v.erreurs }; }
    var e = {
      id: nouvelId("ev"), titre: v.valeurs.titre, date: v.valeurs.date,
      debut: v.valeurs.debut, fin: v.valeurs.fin, lieu: v.valeurs.lieu,
      actions: [], postes: [], creneaux: []
    };
    if (v.valeurs.deuxJours) { e.deuxJours = true; }
    groupe.evenements.push(e);
    return { ok: true, evenement: e };
  }

  // ---------- Demande 006b : modifier, supprimer, refaire l'événement ----------

  // L'événement que le bureau peut modifier, supprimer ou refaire : à venir ou passé.
  function evenementDuBureau(groupe, personne, evenementId) {
    var r = refus(groupe, personne);
    if (r) { return r; }
    var e = L.trouverEvenement(groupe, evenementId);
    return e ? { ok: true, evenement: e } : { ok: false, raison: "introuvable" };
  }

  // Le formulaire est celui de la création. La date n'est contrôlée que si on la change :
  // laissée telle quelle, elle est acceptée même passée.
  // Changer la date déplace les échéances « N jours avant » (elles se comptent depuis l'événement) ;
  // une échéance à date précise ne bouge pas. Si elle tombait après le nouvel événement, elle est ramenée à son jour.
  function modifierEvenement(groupe, personne, evenementId, saisie, reference) {
    var o = evenementDuBureau(groupe, personne, evenementId);
    if (!o.ok) { return o; }
    var e = o.evenement;
    var actuelle = ecrireDate(L.dateEvenement(e, reference));
    // Demande 020b : sans réponse sur « Sur deux jours » (anciens appels), l'événement garde sa durée.
    var saisieComplete = {};
    Object.keys(saisie || {}).forEach(function (k) { saisieComplete[k] = saisie[k]; });
    if (saisieComplete.deuxJours === undefined) { saisieComplete.deuxJours = e.deuxJours === true; }
    var v = validerEvenement(saisieComplete, reference);
    if (v.erreurs.date === "passee" && v.valeurs.date === actuelle) { delete v.erreurs.date; }
    // Revenir à un seul jour est refusé tant que le second jour a des créneaux (on les supprime d'abord, par l'écran du poste).
    if (e.deuxJours && !v.valeurs.deuxJours && e.creneaux.some(function (c) { return c.jour === 1; })) { v.erreurs.deuxJours = "creneaux"; }
    if (Object.keys(v.erreurs).length) { return { ok: false, raison: "saisie", erreurs: v.erreurs }; }
    if (v.valeurs.deuxJours) { e.deuxJours = true; } else { delete e.deuxJours; }
    e.titre = v.valeurs.titre;
    e.debut = v.valeurs.debut;
    e.fin = v.valeurs.fin;
    e.lieu = v.valeurs.lieu;
    var dateChangee = v.valeurs.date !== actuelle;
    if (dateChangee) {
      // Un événement des données d'exemple est placé « dans N jours » : il prend une vraie date.
      e.date = v.valeurs.date;
      delete e.dansJours;
      delete e.leSamedi;
      var jour = L.dateEvenement(e, reference);
      e.actions.forEach(function (a) {
        if (!a.dateLimite) { return; }
        var ecart = L.joursJusqua(jour, lireDate(a.dateLimite));
        if (ecart < 0) { ecart = 0; a.dateLimite = e.date; }
        a.joursAvant = ecart;
      });
    }
    return { ok: true, evenement: e, dateChangee: dateChangee };
  }

  // Ce qui sera effacé avec l'événement : pour l'écran de confirmation.
  function compterPertes(evenement) {
    return { actions: evenement.actions.length, creneaux: evenement.creneaux.length, inscrits: L.compterInscrits(evenement) };
  }

  // Supprimer est permis avec des inscrits. L'événement part avec ses actions, ses créneaux et ses inscrits :
  // de ces derniers, seuls les jetons sont gardés (identifiants au hasard, sans nom ni contact).
  // Demande 020c (journal du 2026-12-02, « Prévenir ») : les personnes inscrites seraient prévenues ; une entrée « place annulée »
  // par créneau qui avait des inscrits est notée pour le menu Démo, avec leur prénom et leur initiale, et rien d'autre.
  function supprimerEvenement(groupe, personne, evenementId, reference) {
    var o = evenementDuBureau(groupe, personne, evenementId);
    if (!o.ok) { return o; }
    var e = o.evenement;
    var jetons = [];
    e.creneaux.forEach(function (c) {
      if (c.inscrits.length) { L.noterAvis(groupe, e, c, "place-annulee", c.inscrits, null, reference); }
      c.inscrits.forEach(function (v) { if (v.jeton) { jetons.push(v.jeton); } });
    });
    groupe.evenements.splice(groupe.evenements.indexOf(e), 1);
    if (jetons.length) { groupe.jetonsSupprimes = (groupe.jetonsSupprimes || []).concat(jetons); }
    // Une question qui citait cet événement ne le cite plus ; une idée devenue cet événement peut de nouveau en devenir un (demande 009).
    (groupe.messages || []).forEach(function (m) { if (m.evenementId === e.id) { delete m.evenementId; } });
    return { ok: true, titre: e.titre, pertes: { actions: e.actions.length, creneaux: e.creneaux.length, inscrits: jetons.length } };
  }

  // Le jeton d'une personne qui était inscrite à un événement supprimé depuis.
  function jetonSupprime(groupe, jeton) {
    return !!jeton && !!groupe && (groupe.jetonsSupprimes || []).indexOf(jeton) >= 0;
  }

  function validerNouvelleDate(saisie, reference) {
    var date = lireDate(String(saisie && saisie.date != null ? saisie.date : "").trim());
    var erreurs = {};
    if (!date) { erreurs.date = "vide"; } else if (L.joursJusqua(date, reference) < 0) { erreurs.date = "passee"; }
    return { ok: Object.keys(erreurs).length === 0, erreurs: erreurs, valeurs: { date: date ? ecrireDate(date) : "" } };
  }

  // La copie : même nom, mêmes horaires, même lieu ; les actions (toutes « À faire », référents recopiés)
  // et les créneaux (sans inscrit) ; pas le bilan. Les échéances « N jours avant » suivent la nouvelle date ;
  // une échéance à date précise est décalée du même écart que l'événement. L'original ne change pas.
  function refaireEvenement(groupe, personne, evenementId, saisie, reference) {
    var o = evenementDuBureau(groupe, personne, evenementId);
    if (!o.ok) { return o; }
    var v = validerNouvelleDate(saisie, reference);
    if (!v.ok) { return { ok: false, raison: "saisie", erreurs: v.erreurs }; }
    // Les postes sont lus sur une copie reprise : l'original ne change pas, même s'il n'a pas encore été repris (demande 020).
    var e = reprendrePostes(JSON.parse(JSON.stringify(o.evenement)));
    var jour = lireDate(v.valeurs.date);
    // Demande 020 : les postes sont recopiés, chacun avec un nouvel identifiant ; leurs créneaux suivent.
    var nouveauxPostes = {};
    var postesCopies = e.postes.map(function (p) { var q = { id: nouvelId("poste"), nom: p.nom }; nouveauxPostes[p.id] = q.id; return q; });
    var copie = {
      id: nouvelId("ev"), origineId: e.id, titre: e.titre, date: v.valeurs.date,
      debut: e.debut || "", fin: e.fin || "", lieu: e.lieu || "",
      // Demande 020b : la copie d'un événement de deux jours dure deux jours.
      deuxJours: e.deuxJours === true || undefined,
      actions: e.actions.map(function (a) {
        // Demande 018 : ni qui a fait, ni quand, ni commentaire ; l'action est créée le jour de la copie.
        var b = { id: nouvelId("a"), libelle: a.libelle, statut: "a-faire", joursAvant: a.joursAvant, creeeLe: jourNote(reference) };
        // Demande 018b : tous les référents, le nom libre, la réserve au bureau et l'absence de date limite sont recopiés.
        CHAMPS_RECOPIES.forEach(function (k) { if (a[k] !== undefined) { b[k] = JSON.parse(JSON.stringify(a[k])); } });
        if (a.echeance) { b.echeance = a.echeance; }
        if (a.dateLimite) { b.dateLimite = ecrireDate(L.ajouterJours(jour, -a.joursAvant)); }
        // Demande 024b : où lire la note de la dernière fois. Réservée au bureau ce jour-là, elle le reste.
        b.origineId = a.id;
        if (a.reservee) { b.origineReservee = true; }
        return b;
      }),
      postes: postesCopies,
      creneaux: e.creneaux.map(function (c) {
        var k = { id: nouvelId("c"), posteId: nouveauxPostes[c.posteId], jour: c.jour || 0, debut: c.debut, fin: c.fin, titre: c.titre, horaire: c.horaire, places: c.places, inscrits: [] };
        // Demande 020c : un créneau fermé reste fermé dans la copie, et garde le nombre de places que « rouvrir » lui rendra.
        if (c.places === 0 && c.placesAvant) { k.placesAvant = c.placesAvant; }
        return k;
      })
    };
    if (!copie.deuxJours) { delete copie.deuxJours; }
    groupe.evenements.push(copie);
    return { ok: true, evenement: copie, original: o.evenement };
  }

  // ---------- Demande 024b : les retours, et ce qui se lit de la dernière fois ----------

  // Les remarques d'un événement, la dernière ajoutée en premier ; aucune pour qui n'est pas du bureau.
  function remarques(groupe, personne, evenement) {
    if (!evenement || refus(groupe, personne)) { return []; }
    return (Array.isArray(evenement.retours) ? evenement.retours : []).filter(function (x) { return !!x && typeof x.texte === "string"; }).reverse();
  }
  function ajouterRemarque(groupe, personne, evenementId, texte) {
    var o = evenementDuBureau(groupe, personne, evenementId), t = nettoyer(texte);
    if (!o.ok) { return o; }
    if (!t || t.length > LIMITE_REMARQUE) { return { ok: false, raison: "saisie", erreur: t ? "long" : "vide" }; }
    o.remarque = { id: nouvelId("rq"), texte: t };
    o.evenement.retours = (Array.isArray(o.evenement.retours) ? o.evenement.retours : []).concat([o.remarque]);
    return o;
  }
  function supprimerRemarque(groupe, personne, evenementId, remarqueId) {
    var o = evenementDuBureau(groupe, personne, evenementId);
    if (!o.ok) { return o; }
    o.remarque = remarques(groupe, personne, o.evenement).filter(function (x) { return x.id === remarqueId; })[0];
    if (!o.remarque) { return { ok: false, raison: "introuvable" }; }
    o.evenement.retours.splice(o.evenement.retours.indexOf(o.remarque), 1);
    return o;
  }

  // L'événement dont celui-ci est la copie, tant qu'il existe. Jamais plus loin : une copie de copie ne montre que l'événement dont elle vient.
  function origine(groupe, evenement) { return evenement.origineId ? L.trouverEvenement(groupe, evenement.origineId) : null; }
  function ancienneAction(groupe, evenement, action) {
    var e = action.origineId ? origine(groupe, evenement) : null;
    return e ? trouverAction(e, action.origineId) : null;
  }
  // Le commentaire de l'ancienne action, pour qui ouvre la fiche de la nouvelle ; réservée au bureau, pour le bureau seul.
  function noteDerniereFois(groupe, personne, evenement, action) {
    var a = peutChangerEtat(groupe, personne, action) ? ancienneAction(groupe, evenement, action) : null;
    return !a || ((a.reservee || action.origineReservee) && !Gr.peutGerer(groupe, personne)) ? "" : a.commentaire || "";
  }
  // Une copie de cet événement montre-t-elle une de ses notes ? Elles partiraient avec lui.
  function notesLuesAilleurs(groupe, evenement) {
    return groupe.evenements.some(function (e) {
      return e.origineId === evenement.id && e.actions.some(function (a) { return !!(ancienneAction(groupe, e, a) || {}).commentaire; });
    });
  }

  // ---------- Actions ----------

  // Qui peut s'occuper d'une action : les équipes, puis les personnes du bureau et les membres
  // par ordre alphabétique (pas les visiteurs).
  function referentsPossibles(groupe) {
    return {
      equipes: Gr.equipes(groupe),
      personnes: groupe.personnes.filter(function (p) { return p.role !== "visiteur"; }).sort(function (a, b) {
        return a.prenom.localeCompare(b.prenom, "fr") || (a.nom || "").localeCompare(b.nom || "", "fr");
      })
    };
  }

  // Le choix « Qui s'en occupe ? » s'écrit "p:identifiant" (une personne) ou "e:identifiant" (une équipe).
  function lireReferent(groupe, valeur) {
    var m = /^([pe]):(.+)$/.exec(String(valeur || ""));
    if (!m) { return null; }
    if (m[1] === "p") {
      var p = Gr.trouverPersonne(groupe, m[2]);
      return p && p.role !== "visiteur" ? { referentId: p.id, referent: p.prenom } : null;
    }
    var e = Gr.trouverEquipe(groupe, m[2]);
    return e ? { equipeId: e.id, referent: e.bureau ? "" : e.nom } : null;
  }

  function choixReferent(action) {
    if (action.equipeId) { return "e:" + action.equipeId; }
    return action.referentId ? "p:" + action.referentId : "";
  }

  // Demande 018b : « Qui s'en occupe ? » accepte zéro, un ou plusieurs choix (saisie.referents), et un nom libre (saisie.exterieur).
  // Aux deux formes ci-dessus s'ajoutent "tous" (« Tout le monde ») et, en modification, "garder:N" : le référent numéro N de l'action, quand la
  // liste ne le propose plus (personne partie, équipe supprimée). L'ancien appel, à un seul choix (saisie.referent), reste lu ; "garder" y
  // garde tous les référents. Rend ce qui est choisi, dans l'ordre d'affichage (personnes, puis équipes), chacun une fois ; ok est faux si
  // un choix est inconnu, ou si « Tout le monde » n'est pas seul.
  var CHAMPS_REFERENT = ["referentId", "equipeId", "referent", "autresReferents", "toutLeMonde", "exterieur"];
  var CHAMPS_RECOPIES = CHAMPS_REFERENT.concat(["reservee", "sansDate"]);
  function lireReferents(groupe, saisie, action) {
    var choix = Array.isArray(saisie.referents) ? saisie.referents : saisie.referent ? [saisie.referent] : [];
    var actuels = action ? L.referentsDe(action) : [], possibles = referentsPossibles(groupe);
    var r = { ok: true, liste: [], toutLeMonde: false, exterieur: nettoyer(saisie.exterieur === undefined && action ? action.exterieur : saisie.exterieur) }, vus = {};
    choix.forEach(function (valeur) {
      var v = String(valeur), garde = /^garder(?::(\d+))?$/.exec(v);
      if (v === "tous") { r.toutLeMonde = true; return; }
      var lus = garde ? actuels.filter(function (x, i) { return garde[1] === undefined || i === Number(garde[1]); }) : [lireReferent(groupe, v)].filter(Boolean);
      if (!lus.length) { r.ok = false; }
      lus.forEach(function (x) {
        var cle = x.equipeId ? "e:" + x.equipeId : x.referentId ? "p:" + x.referentId : "n:" + x.referent;
        if (!vus[cle]) { vus[cle] = true; r.liste.push(x); }
      });
    });
    if (r.toutLeMonde && saisie.exterieur === undefined) { r.exterieur = ""; }
    if (r.toutLeMonde && (r.liste.length || r.exterieur)) { r.ok = false; }
    var rang = function (x) {
      var liste = x.equipeId ? possibles.equipes : possibles.personnes, id = x.equipeId || x.referentId;
      var i = liste.map(function (y) { return y.id; }).indexOf(id);
      return (x.equipeId ? 10000 : 0) + (i < 0 ? 9999 : i);
    };
    r.liste = r.liste.map(function (x, i) { return { x: x, i: i }; }).sort(function (a, b) { return rang(a.x) - rang(b.x) || a.i - b.i; }).map(function (y) { return y.x; });
    return r;
  }

  // Une action réservée au bureau n'a que des référents du bureau : des personnes du bureau, l'équipe « Le bureau », ou personne.
  function duBureauSeul(groupe, r) {
    return !r.toutLeMonde && !r.exterieur && r.liste.every(function (x) {
      return x.equipeId ? x.equipeId === Gr.ID_EQUIPE_BUREAU : Gr.peutGerer(groupe, x.referentId ? Gr.trouverPersonne(groupe, x.referentId) : null);
    });
  }

  // Les cinq choix de « Pour quand ? ».
  function sorteEcheance(action) {
    if (action.sansDate) { return "sans"; }
    if (action.dateLimite) { return "date"; }
    if (action.joursAvant === 0) { return "jour-j"; }
    if (action.joursAvant === 1) { return "veille"; }
    return "jours";
  }

  // action : celle qu'on modifie, ou rien. Demande 018b : sans référent et sans date limite (« sans »), ce n'est pas une erreur.
  function validerAction(groupe, evenement, saisie, reference, action) {
    var libelle = nettoyer(saisie.libelle);
    var erreurs = {};
    var valeurs = { libelle: libelle, joursAvant: 0, dateLimite: "" };
    if (!libelle) { erreurs.libelle = "vide"; } else if (libelle.length > LIMITES.libelle) { erreurs.libelle = "long"; }

    valeurs.referents = lireReferents(groupe, saisie, action);
    valeurs.reservee = saisie.reservee === undefined ? !!action && action.reservee === true : saisie.reservee === true;
    valeurs.sansDate = saisie.echeance === "sans";
    if (!valeurs.referents.ok) { erreurs.referent = "invalide"; }
    if (valeurs.referents.exterieur.length > LIMITE_EXTERIEUR) { erreurs.exterieur = "long"; }
    if (valeurs.reservee && !duBureauSeul(groupe, valeurs.referents)) { erreurs.reservee = "hors-bureau"; }

    if (saisie.echeance === "jour-j") { valeurs.joursAvant = 0; }
    else if (saisie.echeance === "veille") { valeurs.joursAvant = 1; }
    else if (valeurs.sansDate) { valeurs.joursAvant = 0; }
    else if (saisie.echeance === "jours") {
      var t = String(saisie.jours == null ? "" : saisie.jours).trim();
      var n = NOMBRE.test(t) ? Number(t) : NaN;
      if (!(n >= LIMITES.joursMin && n <= LIMITES.joursMax)) { erreurs.jours = "invalide"; } else { valeurs.joursAvant = n; }
    } else if (saisie.echeance === "date") {
      var d = lireDate(String(saisie.date == null ? "" : saisie.date).trim());
      var ecart = d ? L.joursJusqua(L.dateEvenement(evenement, reference), d) : 0;
      if (!d) { erreurs.date = "vide"; }
      else if (ecart < 0) { erreurs.date = "apres"; }
      else { valeurs.joursAvant = ecart; valeurs.dateLimite = ecrireDate(d); }
    } else { erreurs.echeance = "invalide"; }
    return { ok: Object.keys(erreurs).length === 0, erreurs: erreurs, valeurs: valeurs };
  }

  // r : { liste, toutLeMonde, exterieur }, déjà contrôlé.
  function poserReferents(action, r) {
    CHAMPS_REFERENT.forEach(function (k) { delete action[k]; });
    if (r.liste.length) { Object.keys(r.liste[0]).forEach(function (k) { action[k] = r.liste[0][k]; }); }
    if (r.liste.length > 1) { action.autresReferents = r.liste.slice(1); }
    if (r.toutLeMonde) { action.toutLeMonde = true; }
    if (r.exterieur) { action.exterieur = r.exterieur; }
  }
  function poserOuRetirer(action, cle, vrai) { if (vrai) { action[cle] = true; } else { delete action[cle]; } }

  function ajouterAction(groupe, personne, evenementId, saisie, reference) {
    var o = evenementOuvert(groupe, personne, evenementId, reference);
    if (!o.ok) { return o; }
    var v = validerAction(groupe, o.evenement, saisie, reference);
    if (!v.ok) { return { ok: false, raison: "saisie", erreurs: v.erreurs }; }
    var a = { id: nouvelId("a"), libelle: v.valeurs.libelle, statut: "a-faire", joursAvant: v.valeurs.joursAvant, creeeLe: jourNote(reference) };
    if (v.valeurs.dateLimite) { a.dateLimite = v.valeurs.dateLimite; }
    poserReferents(a, v.valeurs.referents);
    poserOuRetirer(a, "sansDate", v.valeurs.sansDate);
    poserOuRetirer(a, "reservee", v.valeurs.reservee);
    o.evenement.actions.push(a);
    return { ok: true, action: a, evenement: o.evenement };
  }

  function modifierAction(groupe, personne, evenementId, actionId, saisie, reference) {
    var o = evenementOuvert(groupe, personne, evenementId, reference);
    if (!o.ok) { return o; }
    var a = trouverAction(o.evenement, actionId);
    if (!a) { return { ok: false, raison: "introuvable" }; }
    var v = validerAction(groupe, o.evenement, saisie, reference, a);
    if (!v.ok) { return { ok: false, raison: "saisie", erreurs: v.erreurs }; }
    a.libelle = v.valeurs.libelle;
    poserReferents(a, v.valeurs.referents);
    poserOuRetirer(a, "reservee", v.valeurs.reservee);
    // L'ancien texte d'échéance (« 6 semaines avant ») ne reste que si l'échéance n'a pas bougé.
    if (v.valeurs.joursAvant !== a.joursAvant || v.valeurs.dateLimite || v.valeurs.sansDate !== !!a.sansDate) { delete a.echeance; }
    poserOuRetirer(a, "sansDate", v.valeurs.sansDate);
    a.joursAvant = v.valeurs.joursAvant;
    if (v.valeurs.dateLimite) { a.dateLimite = v.valeurs.dateLimite; } else { delete a.dateLimite; }
    return { ok: true, action: a, evenement: o.evenement };
  }

  function supprimerAction(groupe, personne, evenementId, actionId, reference) {
    var o = evenementOuvert(groupe, personne, evenementId, reference);
    if (!o.ok) { return o; }
    var a = trouverAction(o.evenement, actionId);
    if (!a) { return { ok: false, raison: "introuvable" }; }
    o.evenement.actions.splice(o.evenement.actions.indexOf(a), 1);
    return { ok: true, action: a, evenement: o.evenement };
  }

  // ---------- État d'une action ----------

  // Qui peut changer l'état d'une action : son référent (la personne, ou chaque personne de
  // l'équipe référente) et le bureau. Une action sans référent : le bureau seul.
  // Demande 018b : une action confiée à « Tout le monde », le bureau et chaque membre, jamais un visiteur ; une action réservée, le bureau.
  function peutChangerEtat(groupe, personne, action) {
    if (!groupe || !personne || !action || !Gr.estAssociation(groupe) || !L.voitAction(personne, action)) { return false; }
    return Gr.peutGerer(groupe, personne) || L.estReferent(action, personne, groupe) || (action.toutLeMonde === true && personne.role !== "visiteur");
  }

  // ---------- Demande 018b : « Je m'en occupe », « Je ne peux plus m'en occuper » ----------

  function actionVue(groupe, personne, evenementId, actionId) {
    if (!groupe || !Gr.estAssociation(groupe)) { return { ok: false, raison: "sorte" }; }
    var e = L.trouverEvenement(groupe, evenementId), a = e && trouverAction(e, actionId);
    return a && L.voitAction(personne, a) ? { ok: true, action: a, evenement: e } : { ok: false, raison: "introuvable" };
  }

  // Le bureau et les membres, jamais un visiteur, tant que l'action est « À prendre » et à faire.
  function peutPrendre(groupe, personne, action) {
    return !!personne && personne.role !== "visiteur" && Gr.estAssociation(groupe) && L.voitAction(personne, action) && action.statut !== "fait" && L.estAPrendre(action);
  }
  // La personne devient le référent de l'action, comme si le bureau l'avait choisie ; rien n'est gardé de ce geste.
  function prendreAction(groupe, personne, evenementId, actionId) {
    var o = actionVue(groupe, personne, evenementId, actionId);
    if (!o.ok) { return o; }
    if (!peutPrendre(groupe, personne, o.action)) { return { ok: false, raison: "droits" }; }
    poserReferents(o.action, { liste: [{ referentId: personne.id, referent: personne.prenom }] });
    return o;
  }

  // Toute personne référente à son nom, pour elle-même, tant que l'action est à faire. Être référent par son équipe ou par « Tout le monde »
  // ne suffit pas.
  function peutSeDesister(groupe, personne, action) {
    return !!personne && personne.role !== "visiteur" && Gr.estAssociation(groupe) && L.voitAction(personne, action) && action.statut !== "fait" &&
      L.referentsDe(action).some(function (r) { return r.referentId === personne.id; });
  }
  function sansPersonne(action, personne) {
    return { liste: L.referentsDe(action).filter(function (r) { return r.referentId !== personne.id; }), exterieur: action.exterieur };
  }
  // Après son désistement, la personne aurait-elle encore la case (par son équipe, ou parce qu'elle est du bureau) ?
  function gardeLaCase(groupe, personne, action) {
    var essai = JSON.parse(JSON.stringify(action));
    poserReferents(essai, sansPersonne(action, personne));
    return peutChangerEtat(groupe, personne, essai);
  }
  // Le commentaire et tout le reste de l'action ne bougent pas. Le bureau serait prévenu (menu Démo) : L.noterDesistement.
  // noms(action) : les noms des référents qui restent, tels que l'écran les écrit (leurs mots sont dans mots.js).
  function seDesister(groupe, personne, evenementId, actionId, noms, reference) {
    var o = actionVue(groupe, personne, evenementId, actionId);
    if (!o.ok) { return o; }
    if (!peutSeDesister(groupe, personne, o.action)) { return { ok: false, raison: "droits" }; }
    poserReferents(o.action, sansPersonne(o.action, personne));
    o.aPrendre = L.estAPrendre(o.action);
    L.noterDesistement(groupe, o.evenement, o.action, personne, o.aPrendre ? [] : noms(o.action).map(String), reference);
    return o;
  }

  // L'action que cette personne peut cocher et commenter, événement à venir ou passé, ou la raison du refus.
  function actionOuverte(groupe, personne, evenementId, actionId) {
    if (!groupe || !Gr.estAssociation(groupe)) { return { ok: false, raison: "sorte" }; }
    var e = L.trouverEvenement(groupe, evenementId);
    var a = e && trouverAction(e, actionId);
    if (!a) { return { ok: false, raison: "introuvable" }; }
    if (!peutChangerEtat(groupe, personne, a)) { return { ok: false, raison: "droits" }; }
    return { ok: true, action: a, evenement: e };
  }

  // Coche l'action (fait : vrai) ou la rouvre (fait : faux) ; sans « fait », passe à l'autre état. Refusé (raison "droits") pour les autres.
  // Cocher note qui et quel jour ; rouvrir l'efface, rien n'en est gardé. Le commentaire ne bouge pas.
  function changerEtatAction(groupe, personne, evenementId, actionId, fait, reference) {
    var o = actionOuverte(groupe, personne, evenementId, actionId);
    if (!o.ok) { return o; }
    var a = o.action, voulu = fait === undefined ? L.statutSuivant(a.statut) : fait ? "fait" : "a-faire";
    if (voulu === a.statut) { return o; }
    a.statut = voulu;
    if (voulu === "fait") {
      a.faitPar = personne.id;
      a.faitParNom = L.nomCourt(personne);
      a.faitLe = jourNote(reference);
    } else {
      delete a.faitPar;
      delete a.faitParNom;
      delete a.faitLe;
    }
    return o;
  }

  // Le commentaire d'une action : un seul texte, que chacun de ceux qui ont la case peut modifier ou vider. L'état ne change pas.
  // On garde le jour de la dernière modification, jamais l'auteur. Rend quoi : "enregistre", "efface", ou "" si rien n'a changé.
  function commenterAction(groupe, personne, evenementId, actionId, texte, reference) {
    var o = actionOuverte(groupe, personne, evenementId, actionId);
    if (!o.ok) { return o; }
    var a = o.action, t = String(texte == null ? "" : texte).replace(/\r\n?/g, "\n").trim();
    if (t.length > LIMITE_COMMENTAIRE) { return { ok: false, raison: "saisie", erreur: "long" }; }
    if (t === (a.commentaire || "")) { o.quoi = t ? "enregistre" : ""; return o; }
    o.quoi = t ? "enregistre" : "efface";
    if (t) { a.commentaire = t; a.commentaireLe = jourNote(reference); } else { delete a.commentaire; delete a.commentaireLe; }
    return o;
  }

  // Qui a coché, en prénom et initiale : le nom d'aujourd'hui ; si la personne a quitté le groupe, le nom noté ce jour-là.
  function quiAFait(groupe, action) {
    var p = action.faitPar ? Gr.trouverPersonne(groupe, action.faitPar) : null;
    return p ? L.nomCourt(p) : action.faitParNom || "";
  }

  // ---------- Créneaux ----------

  // inscrits : nombre de personnes déjà inscrites (0 pour un nouveau créneau).
  function validerCreneau(saisie, inscrits) {
    var titre = nettoyer(saisie.titre);
    var debut = heure(saisie.debut), fin = heure(saisie.fin);
    var t = String(saisie.places == null ? "" : saisie.places).trim();
    var places = NOMBRE.test(t) ? Number(t) : NaN;
    var erreurs = {};
    if (!titre) { erreurs.titre = "vide"; } else if (titre.length > LIMITES.intitule) { erreurs.titre = "long"; }
    if (!debut) { erreurs.debut = "vide"; }
    if (!fin) { erreurs.fin = "vide"; } else if (debut && fin <= debut) { erreurs.fin = "avant"; }
    if (!(places >= LIMITES.placesMin && places <= LIMITES.placesMax)) { erreurs.places = "invalide"; }
    else if (places < (inscrits || 0)) { erreurs.places = "inscrits"; }
    return { ok: Object.keys(erreurs).length === 0, erreurs: erreurs, valeurs: { titre: titre, debut: debut, fin: fin, places: places } };
  }

  // horaire(debut, fin) rend le texte affiché (« 16 h – 18 h ») : ses mots sont dans mots.js.
  function ajouterCreneau(groupe, personne, evenementId, saisie, horaire, reference) {
    var o = evenementOuvert(groupe, personne, evenementId, reference);
    if (!o.ok) { return o; }
    var v = validerCreneau(saisie, 0);
    if (!v.ok) { return { ok: false, raison: "saisie", erreurs: v.erreurs }; }
    var c = {
      id: nouvelId("c"), jour: 0, debut: v.valeurs.debut, fin: v.valeurs.fin, titre: v.valeurs.titre,
      horaire: String(horaire(v.valeurs.debut, v.valeurs.fin)), places: v.valeurs.places, inscrits: []
    };
    o.evenement.creneaux.push(c);
    return { ok: true, creneau: c, evenement: o.evenement };
  }

  // Les inscrits d'un créneau modifié restent inscrits.
  function modifierCreneau(groupe, personne, evenementId, creneauId, saisie, horaire, reference) {
    var o = evenementOuvert(groupe, personne, evenementId, reference);
    if (!o.ok) { return o; }
    var c = L.trouverCreneau(o.evenement, creneauId);
    if (!c) { return { ok: false, raison: "introuvable" }; }
    var v = validerCreneau(saisie, c.inscrits.length);
    if (!v.ok) { return { ok: false, raison: "saisie", erreurs: v.erreurs, inscrits: c.inscrits.length }; }
    c.titre = v.valeurs.titre;
    if (c.debut !== v.valeurs.debut || c.fin !== v.valeurs.fin) {
      c.debut = v.valeurs.debut;
      c.fin = v.valeurs.fin;
      c.jour = 0;
      c.horaire = String(horaire(c.debut, c.fin));
    }
    c.places = v.valeurs.places;
    return { ok: true, creneau: c, evenement: o.evenement };
  }

  function supprimerCreneau(groupe, personne, evenementId, creneauId, reference) {
    var o = evenementOuvert(groupe, personne, evenementId, reference);
    if (!o.ok) { return o; }
    var c = L.trouverCreneau(o.evenement, creneauId);
    if (!c) { return { ok: false, raison: "introuvable" }; }
    o.evenement.creneaux.splice(o.evenement.creneaux.indexOf(c), 1);
    return { ok: true, creneau: c, evenement: o.evenement };
  }

  // ---------- Demande 020 : les postes ----------

  // Deux postes d'un même événement ne portent pas le même nom : la comparaison ignore les majuscules et les espaces au bord.
  function cleNom(nom) { return nettoyer(nom).toLocaleLowerCase("fr"); }
  function enMinutes(hhmm) { var p = String(hhmm).split(":"); return Number(p[0]) * 60 + Number(p[1]); }
  function enHeure(minutes) {
    var deux = function (n) { return (n < 10 ? "0" : "") + n; };
    return deux(Math.floor(minutes / 60)) + ":" + deux(minutes % 60);
  }
  function dureeCreneau(c) { return enMinutes(c.fin) - enMinutes(c.debut); }

  function postesDe(evenement) { return evenement.postes || []; }
  function trouverPoste(evenement, id) { return postesDe(evenement).filter(function (p) { return p.id === id; })[0] || null; }
  function creneauxDuPoste(evenement, poste) { return evenement.creneaux.filter(function (c) { return c.posteId === poste.id; }); }

  // Les créneaux de « debut » à « fin », par « duree » minutes, sans trou ; le dernier s'arrête à l'heure de fin.
  function fabriquerCreneaux(debut, fin, duree) {
    var d = enMinutes(debut), f = enMinutes(fin), liste = [];
    for (var t = d; t < f; t += duree) { liste.push({ debut: enHeure(t), fin: enHeure(Math.min(t + duree, f)) }); }
    return liste;
  }

  // Demande 020b : les jours où un poste peut avoir des créneaux : la veille (-1), le jour de l'événement (0) et,
  // pour un événement de deux jours, le second jour (1).
  function joursPoste(evenement) { return evenement && evenement.deuxJours ? [-1, 0, 1] : [-1, 0]; }

  // saisie : nom, jour (-1, 0 ou 1 ; 0 sans réponse), debut, fin ("HH:MM"), duree ("30", "60", "90", "120" ou "autre"),
  // dureeAutre (minutes, si « autre »), places.
  // Erreurs par champ (nom, jour, debut, fin, duree, dureeAutre, places), puis, quand la période et la durée sont bonnes,
  // celle de l'ensemble (periode : "duree-longue" si un créneau dépasse la période, "trop" au-delà de 48 créneaux).
  // Demande 020b : le même nom sur un autre jour est accepté, et ses créneaux rejoignent le poste qui existe (existant) ;
  // le même nom le même jour est refusé ("double" le jour d'un événement d'un seul jour, "double-jour" sinon).
  function validerPoste(evenement, saisie) {
    var nom = nettoyer(saisie.nom);
    var debut = heure(saisie.debut), fin = heure(saisie.fin);
    var t = String(saisie.places == null ? "" : saisie.places).trim();
    var places = NOMBRE.test(t) ? Number(t) : NaN;
    var jour = saisie.jour === undefined || saisie.jour === null || saisie.jour === "" ? 0 : Number(saisie.jour);
    var erreurs = {};
    var existant = null;
    if (joursPoste(evenement).indexOf(jour) < 0) { erreurs.jour = "invalide"; jour = 0; }
    if (!nom) { erreurs.nom = "vide"; }
    else if (nom.length > LIMITES_POSTE.nom) { erreurs.nom = "long"; }
    else {
      existant = postesDe(evenement).filter(function (p) { return cleNom(p.nom) === cleNom(nom); })[0] || null;
      if (existant) {
        var siens = creneauxDuPoste(evenement, existant);
        if (!siens.length || siens.some(function (c) { return (c.jour || 0) === jour; })) {
          erreurs.nom = jour === 0 && !evenement.deuxJours ? "double" : "double-jour";
        }
      }
    }
    if (!debut) { erreurs.debut = "vide"; }
    if (!fin) { erreurs.fin = "vide"; } else if (debut && fin <= debut) { erreurs.fin = "avant"; }
    var duree = NaN;
    if (String(saisie.duree) === "autre") {
      var a = String(saisie.dureeAutre == null ? "" : saisie.dureeAutre).trim();
      duree = NOMBRE.test(a) ? Number(a) : NaN;
      if (!(duree >= LIMITES_POSTE.dureeMin && duree <= LIMITES_POSTE.dureeMax)) { erreurs.dureeAutre = "invalide"; }
    } else {
      duree = Number(saisie.duree);
      if (DUREES.indexOf(duree) < 0) { erreurs.duree = "invalide"; }
    }
    if (!(places >= LIMITES.placesMin && places <= LIMITES.placesMax)) { erreurs.places = "invalide"; }
    var creneaux = [];
    if (!erreurs.debut && !erreurs.fin && !erreurs.duree && !erreurs.dureeAutre) {
      var periode = enMinutes(fin) - enMinutes(debut);
      if (duree > periode) { erreurs.periode = "duree-longue"; }
      else if (Math.ceil(periode / duree) > LIMITES_POSTE.creneauxMax) { erreurs.periode = "trop"; }
      else { creneaux = fabriquerCreneaux(debut, fin, duree); }
    }
    return {
      ok: Object.keys(erreurs).length === 0, erreurs: erreurs, creneaux: creneaux, existant: existant,
      valeurs: { nom: nom, jour: jour, debut: debut, fin: fin, duree: duree, places: places }
    };
  }

  // Le bureau seul, événement à venir. horaire(debut, fin, jour) rend le texte affiché (« 9 h 30 – 10 h 30 », ou
  // « La veille, 18 h – 20 h » pour un créneau de la veille) : ses mots sont dans mots.js.
  // complete : vrai quand les créneaux ont rejoint un poste qui existait (même nom, autre jour).
  function creerPoste(groupe, personne, evenementId, saisie, horaire, reference) {
    var o = evenementOuvert(groupe, personne, evenementId, reference);
    if (!o.ok) { return o; }
    var e = o.evenement;
    reprendrePostes(e);
    var v = validerPoste(e, saisie);
    if (!v.ok) { return { ok: false, raison: "saisie", erreurs: v.erreurs }; }
    var poste = v.existant;
    if (!poste) {
      poste = { id: nouvelId("poste"), nom: v.valeurs.nom };
      e.postes.push(poste);
    }
    var creneaux = v.creneaux.map(function (x) {
      return {
        id: nouvelId("c"), posteId: poste.id, jour: v.valeurs.jour, debut: x.debut, fin: x.fin, titre: poste.nom,
        horaire: String(horaire(x.debut, x.fin, v.valeurs.jour)), places: v.valeurs.places, inscrits: []
      };
    });
    Array.prototype.push.apply(e.creneaux, creneaux);
    return { ok: true, poste: poste, creneaux: creneaux, evenement: e, complete: !!v.existant, jour: v.valeurs.jour };
  }

  // Reprise des créneaux saisis à la main avant la 020 : chacun rejoint le poste qui porte son nom (même comparaison que
  // pour les doublons), créé s'il n'existe pas. Il garde tout : horaires, places, inscrits et leurs jetons.
  // Les postes repris viennent dans l'ordre de leur premier créneau (la veille d'abord, puis l'heure de début).
  // Sans effet sur un événement déjà repris : on peut l'appeler à chaque chargement.
  function reprendrePostes(evenement) {
    if (!Array.isArray(evenement.postes)) { evenement.postes = []; }
    var aReprendre = evenement.creneaux.filter(function (c) { return !c.posteId || !trouverPoste(evenement, c.posteId); });
    if (!aReprendre.length) { return evenement; }
    var rang = function (c) { return (c.jour || 0) * 1440 + enMinutes(c.debut || "00:00"); };
    aReprendre.map(function (c, i) { return { c: c, i: i }; })
      .sort(function (a, b) { return rang(a.c) - rang(b.c) || a.i - b.i; })
      .forEach(function (x) {
        var c = x.c, nom = nettoyer(c.titre);
        var poste = evenement.postes.filter(function (p) { return cleNom(p.nom) === cleNom(nom); })[0];
        if (!poste) {
          var n = evenement.postes.length + 1, id;
          do { id = evenement.id + "-poste-" + n; n++; } while (trouverPoste(evenement, id));
          poste = { id: id, nom: nom };
          evenement.postes.push(poste);
        }
        c.posteId = poste.id;
      });
    return evenement;
  }

  // Tous les événements de tous les groupes (au chargement, à l'ouverture d'un essai).
  function reprendreTout(etat) {
    ((etat && etat.groupes) || []).forEach(function (g) {
      (g.evenements || []).forEach(function (e) {
        reprendrePostes(e);
        // Demande 018 : deux états. Une action « En cours » d'un essai enregistré avant est « À faire ».
        (e.actions || []).forEach(function (a) { if (a.statut === "en-cours") { a.statut = "a-faire"; } });
      });
    });
    return etat;
  }

  // ---------- Demande 020c : ajuster un poste et ses créneaux ----------
  // Le bureau seul, événement à venir : chaque geste passe par evenementOuvert (raisons "droits", "sorte", "introuvable", "passe").

  var PLACES_AJUSTEES = { min: 0, max: 30, defaut: 2 };

  // Les créneaux d'un poste dans l'ordre du tableau : le jour, l'heure de début, puis l'ordre de saisie.
  function creneauxTries(evenement, poste) {
    return creneauxDuPoste(evenement, poste).map(function (c, i) { return { c: c, i: i }; })
      .sort(function (a, b) { return (a.c.jour || 0) - (b.c.jour || 0) || enMinutes(a.c.debut) - enMinutes(b.c.debut) || a.i - b.i; })
      .map(function (x) { return x.c; });
  }

  // Le prénom et l'initiale de chaque inscrit d'un créneau, un nom par case prise, dans l'ordre des cases.
  function nomsInscrits(groupe, creneau) {
    return creneau.inscrits.map(function (v) { return L.nomPublic(v, groupe); });
  }
  // Correction du 2026-12-03 (verdict de Yoann) : « sera prévenue » ne s'écrit que pour une personne qui a laissé un contact. Les autres
  // inscrits d'un créneau, en prénom et initiale : l'écran dira « Karim B. n'a pas laissé de contact. ».
  // Sur une suite de créneaux : noms, les inscrits sans contact, dans l'ordre (un membre inscrit à plusieurs de ces créneaux n'est nommé
  // qu'une fois) ; places, le nombre de leurs inscriptions (une par créneau).
  function sansContactDe(groupe, creneaux) {
    var vus = {}, noms = [], places = 0;
    creneaux.forEach(function (c) {
      c.inscrits.forEach(function (v) {
        if (L.aUnContact(v, groupe)) { return; }
        places += 1;
        if (v.personneId) { if (vus[v.personneId]) { return; } vus[v.personneId] = true; }
        noms.push(L.nomPublic(v, groupe));
      });
    });
    return { noms: noms, places: places };
  }
  function nomsSansContact(groupe, creneau) { return sansContactDe(groupe, [creneau]).noms; }
  // Retouche du 2026-12-03 (journal : « Yasmine K. et Hugo P. seront prévenus. Camille D. n'a pas laissé de contact. ») : sur une suite
  // de créneaux, les inscrits qui ont laissé un contact, en prénom et initiale, dans l'ordre du tableau, un nom par place.
  function nomsAvecContact(groupe, creneaux) {
    return creneaux.reduce(function (l, c) {
      return l.concat(c.inscrits.filter(function (v) { return L.aUnContact(v, groupe); }).map(function (v) { return L.nomPublic(v, groupe); }));
    }, []);
  }
  // Tout un événement (pour l'écran « Supprimer cet événement ») : { noms, places }.
  function inscritsSansContact(groupe, evenement) { return sansContactDe(groupe, evenement.creneaux); }
  // Ce que perdrait le poste s'il était supprimé : son nombre de créneaux, et les personnes inscrites, dans l'ordre du tableau ;
  // sansContact : celles d'entre elles qui n'ont laissé aucun contact ; prevenues : le nombre de places dont la personne serait prévenue.
  function pertesPoste(groupe, evenement, poste) {
    var siens = creneauxTries(evenement, poste), noms = siens.reduce(function (l, c) { return l.concat(nomsInscrits(groupe, c)); }, []);
    var sans = sansContactDe(groupe, siens);
    return { creneaux: siens.length, noms: noms, sansContact: sans.noms, prevenues: noms.length - sans.places, avecContact: nomsAvecContact(groupe, siens) };
  }

  // Les inscriptions d'un créneau sont effacées (prénom, nom, initiale, téléphone, e-mail, rappel). De chaque personne venue par lien,
  // seul le jeton est gardé avec l'événement, pour la page « C'est annulé. » ; un membre inscrit n'a pas de lien personnel.
  // L'entrée « place annulée » du menu Démo est notée avant. Rend les noms (prénom et initiale) des personnes qui perdent leur place.
  function effacerInscrits(groupe, evenement, creneau, reference) {
    var noms = nomsInscrits(groupe, creneau);
    if (!noms.length) { return noms; }
    L.noterAvis(groupe, evenement, creneau, "place-annulee", creneau.inscrits, null, reference);
    var jetons = creneau.inscrits.filter(function (v) { return !v.personneId && !!v.jeton; }).map(function (v) { return v.jeton; });
    if (jetons.length) { evenement.retires = (evenement.retires || []).concat(jetons); }
    creneau.inscrits = [];
    return noms;
  }

  function creneauOuvert(groupe, personne, evenementId, creneauId, reference) {
    var o = evenementOuvert(groupe, personne, evenementId, reference);
    if (!o.ok) { return o; }
    var c = L.trouverCreneau(o.evenement, creneauId);
    return c ? { ok: true, evenement: o.evenement, creneau: c } : { ok: false, raison: "introuvable" };
  }

  // Fermer : le créneau passe à 0 place et garde ses heures ; ses inscrits perdent leur place (réponse 1 du 2 déc. : c'est permis,
  // l'écran les nomme d'abord dans une fenêtre). noms : les personnes qui ont perdu leur place. Un créneau déjà fermé ne change pas.
  function fermerCreneau(groupe, personne, evenementId, creneauId, reference) {
    var o = creneauOuvert(groupe, personne, evenementId, creneauId, reference);
    if (!o.ok) { return o; }
    var c = o.creneau;
    if (c.places === 0) { return { ok: true, creneau: c, evenement: o.evenement, noms: [], deja: true }; }
    var noms = effacerInscrits(groupe, o.evenement, c, reference);
    c.placesAvant = c.places;
    c.places = 0;
    return { ok: true, creneau: c, evenement: o.evenement, noms: noms };
  }

  // Rouvrir rend au créneau ses places d'avant, pas ses inscrits (réponse 5 du 2 déc.) ; sans nombre connu, 2 places.
  function rouvrirCreneau(groupe, personne, evenementId, creneauId, reference) {
    var o = creneauOuvert(groupe, personne, evenementId, creneauId, reference);
    if (!o.ok) { return o; }
    var c = o.creneau;
    if (c.places > 0) { return { ok: true, creneau: c, evenement: o.evenement, deja: true }; }
    c.places = c.placesAvant >= 1 && c.placesAvant <= LIMITES.placesMax ? c.placesAvant : PLACES_AJUSTEES.defaut;
    delete c.placesAvant;
    return { ok: true, creneau: c, evenement: o.evenement };
  }

  // Supprimer un créneau d'un poste. Le seul créneau d'un poste ne se supprime pas seul (raison "dernier") : on supprime le poste.
  function retirerCreneau(groupe, personne, evenementId, creneauId, reference) {
    var o = creneauOuvert(groupe, personne, evenementId, creneauId, reference);
    if (!o.ok) { return o; }
    var e = o.evenement, c = o.creneau;
    var p = trouverPoste(e, c.posteId);
    if (p && creneauxDuPoste(e, p).length <= 1) { return { ok: false, raison: "dernier" }; }
    var noms = effacerInscrits(groupe, e, c, reference);
    e.creneaux.splice(e.creneaux.indexOf(c), 1);
    return { ok: true, creneau: c, poste: p, evenement: e, noms: noms };
  }

  // Supprimer le poste : il part avec tous ses créneaux ; les personnes inscrites perdent leur place.
  function supprimerPoste(groupe, personne, evenementId, posteId, reference) {
    var o = evenementOuvert(groupe, personne, evenementId, reference);
    if (!o.ok) { return o; }
    var e = o.evenement;
    var p = trouverPoste(e, posteId);
    if (!p) { return { ok: false, raison: "introuvable" }; }
    var siens = creneauxTries(e, p), noms = [];
    siens.forEach(function (c) {
      noms = noms.concat(effacerInscrits(groupe, e, c, reference));
      e.creneaux.splice(e.creneaux.indexOf(c), 1);
    });
    e.postes.splice(e.postes.indexOf(p), 1);
    return { ok: true, poste: p, evenement: e, noms: noms, creneaux: siens.length };
  }

  function lirePlacesAjustees(valeur) {
    var t = String(valeur == null ? "" : valeur).trim();
    var n = NOMBRE.test(t) ? Number(t) : NaN;
    return n >= PLACES_AJUSTEES.min && n <= PLACES_AJUSTEES.max ? n : NaN;
  }

  // Le formulaire du poste, contrôlé d'un coup. saisie : { nom, creneaux: { <id du créneau> : { debut, fin, places } },
  // ajouts: [{ jour, debut, fin, places }] }. Un créneau absent de la saisie ne change pas.
  // Erreurs : nom ("vide", "long", "double" : le nom d'un autre poste de l'événement) ; par créneau (creneaux[id]) et par ligne
  // ajoutée (ajouts[i]) : debut ("vide"), fin ("vide", "avant", "chevauche"), places ("invalide" : de 0 à 30 ; "inscrits" : entre 1
  // et le nombre d'inscrits moins un), jour ("invalide"), et chevauche (les heures du premier créneau chevauché) ; trop (plus de 48 créneaux).
  // 0 place n'est pas une erreur : c'est fermer le créneau.
  // Deux créneaux du poste, le même jour, ne se chevauchent pas ; ils peuvent se suivre sans trou. Le contrôle porte sur l'état final.
  // La phrase va sous la ligne modifiée ou ajoutée ; si les deux lignes en cause le sont, sous celle qui commence le plus tard.
  function validerAjustement(evenement, poste, saisie) {
    saisie = saisie || {};
    var erreurs = { creneaux: {}, ajouts: [] }, n = 0;
    var nom = nettoyer(saisie.nom === undefined ? poste.nom : saisie.nom);
    if (!nom) { erreurs.nom = "vide"; n++; }
    else if (nom.length > LIMITES_POSTE.nom) { erreurs.nom = "long"; n++; }
    else if (postesDe(evenement).some(function (q) { return q !== poste && cleNom(q.nom) === cleNom(nom); })) { erreurs.nom = "double"; n++; }

    function lire(l, s, inscrits) {
      l.debut = heure(s.debut); l.fin = heure(s.fin); l.places = lirePlacesAjustees(s.places);
      if (!l.debut) { l.e.debut = "vide"; }
      if (!l.fin) { l.e.fin = "vide"; } else if (l.debut && l.fin <= l.debut) { l.e.fin = "avant"; }
      if (isNaN(l.places)) { l.e.places = "invalide"; }
      else if (l.places > 0 && l.places < inscrits) { l.e.places = "inscrits"; }
    }
    var lignes = [];
    creneauxTries(evenement, poste).forEach(function (c) {
      var s = saisie.creneaux && Object.prototype.hasOwnProperty.call(saisie.creneaux, c.id) ? saisie.creneaux[c.id] : null;
      var l = { c: c, jour: c.jour || 0, debut: c.debut, fin: c.fin, places: c.places, change: false, e: {} };
      if (s) { lire(l, s, c.inscrits.length); l.change = l.debut !== c.debut || l.fin !== c.fin; }
      lignes.push(l);
    });
    var existants = lignes.length;
    (saisie.ajouts || []).forEach(function (s) {
      var jour = s.jour === undefined || s.jour === null || s.jour === "" ? 0 : Number(s.jour);
      var l = { c: null, jour: jour, change: true, e: {} };
      if (joursPoste(evenement).indexOf(jour) < 0) { l.e.jour = "invalide"; }
      lire(l, s, 0);
      lignes.push(l);
    });
    if (lignes.length > LIMITES_POSTE.creneauxMax && lignes.length > existants) { erreurs.trop = true; n++; }
    // Les chevauchements, sur l'état final, entre les lignes dont les deux heures sont bonnes.
    var bonnes = lignes.filter(function (l) { return !l.e.debut && !l.e.fin && !l.e.jour; });
    bonnes.forEach(function (l, rang) {
      if (!l.change) { return; }
      var autres = bonnes.filter(function (m, r) {
        if (m === l || m.jour !== l.jour || !(m.debut < l.fin && l.debut < m.fin)) { return false; }
        return !m.change || l.debut > m.debut || (l.debut === m.debut && rang > r);
      }).sort(function (a, b) { return enMinutes(a.debut) - enMinutes(b.debut); });
      if (autres.length) { l.e.fin = "chevauche"; l.e.chevauche = { debut: autres[0].debut, fin: autres[0].fin }; }
    });
    lignes.forEach(function (l) {
      if (!Object.keys(l.e).length) { if (!l.c) { erreurs.ajouts.push(null); } return; }
      n++;
      if (l.c) { erreurs.creneaux[l.c.id] = l.e; } else { erreurs.ajouts.push(l.e); }
    });
    return { ok: n === 0, erreurs: erreurs, nom: nom, lignes: lignes };
  }

  // « Enregistrer le poste » : le nom, les heures et les places de tous les créneaux, et les créneaux ajoutés. À la moindre erreur,
  // rien n'est enregistré (raison "saisie"). Si un créneau qui a des inscrits passe à 0 place, il faut l'avoir confirmé
  // (options.fermer) : sinon rien n'est enregistré non plus (raison "confirmer", avec les créneaux et les noms, pour la fenêtre).
  // Changer l'heure d'un créneau qui a des inscrits ne retire personne ; prevenus : le nombre de personnes qui seraient prévenues ;
  // sansContact : les autres, qui n'ont laissé aucun contact.
  // horaire(debut, fin, jour) rend le texte affiché. Un horaire écrit à la main reste tant que les heures ne changent pas.
  function enregistrerPoste(groupe, personne, evenementId, posteId, saisie, horaire, options, reference) {
    var o = evenementOuvert(groupe, personne, evenementId, reference);
    if (!o.ok) { return o; }
    var e = o.evenement;
    var p = trouverPoste(e, posteId);
    if (!p) { return { ok: false, raison: "introuvable" }; }
    var v = validerAjustement(e, p, saisie);
    if (!v.ok) { return { ok: false, raison: "saisie", erreurs: v.erreurs }; }
    var aFermer = v.lignes.filter(function (l) { return !!l.c && l.places === 0 && l.c.places > 0 && l.c.inscrits.length > 0; });
    if (aFermer.length && !(options && options.fermer)) {
      var perdus = aFermer.reduce(function (liste, l) { return liste.concat(nomsInscrits(groupe, l.c)); }, []);
      var sans = sansContactDe(groupe, aFermer.map(function (l) { return l.c; }));
      return {
        ok: false, raison: "confirmer", creneaux: aFermer.map(function (l) { return l.c; }), noms: perdus, sansContact: sans.noms, prevenues: perdus.length - sans.places,
        avecContact: nomsAvecContact(groupe, aFermer.map(function (l) { return l.c; }))
      };
    }
    // Les fermetures d'abord, sous le nom et aux heures que les personnes connaissaient.
    var fermes = [];
    v.lignes.forEach(function (l) {
      if (!l.c) { return; }
      if (l.places === 0 && l.c.places > 0) { fermes = fermes.concat(effacerInscrits(groupe, e, l.c, reference)); l.c.placesAvant = l.c.places; }
      else if (l.places > 0) { delete l.c.placesAvant; }
    });
    p.nom = v.nom;
    var prevenus = 0, ajoutes = 0, deplaces = [];
    v.lignes.forEach(function (l) {
      var c = l.c;
      if (!c) {
        e.creneaux.push({
          id: nouvelId("c"), posteId: p.id, jour: l.jour, debut: l.debut, fin: l.fin, titre: p.nom,
          horaire: String(horaire(l.debut, l.fin, l.jour)), places: l.places, inscrits: []
        });
        ajoutes++;
        return;
      }
      c.titre = p.nom;
      if (l.change) {
        var anciens = { ancienDebut: c.debut, ancienFin: c.fin };
        c.debut = l.debut;
        c.fin = l.fin;
        c.horaire = String(horaire(c.debut, c.fin, c.jour || 0));
        var avis = c.inscrits.length ? L.noterAvis(groupe, e, c, "heure-changee", c.inscrits, anciens, reference) : null;
        if (avis) { prevenus += avis.a.length; }
        deplaces.push(c);
      }
      c.places = l.places;
    });
    // Les créneaux du poste reprennent l'ordre des heures, aux places qu'ils occupaient parmi ceux des autres postes.
    var tries = creneauxTries(e, p), k = 0;
    e.creneaux = e.creneaux.map(function (c) { return c.posteId === p.id ? tries[k++] : c; });
    // sansContact : les inscrits des créneaux dont l'heure a changé qui n'ont laissé aucun contact (ils ne seraient pas prévenus).
    return { ok: true, poste: p, evenement: e, prevenus: prevenus, sansContact: sansContactDe(groupe, deplaces).noms, fermes: fermes, ajoutes: ajoutes };
  }

  // ---------- Demande 020b : le tableau en lignes, la feuille et l'export ----------

  function sansEspaces(t) { return String(t == null ? "" : t).replace(/[\s\u00A0\u202F]+/g, " ").trim(); }

  // Un créneau « a ses heures » quand son horaire écrit est celui de ses heures, tel quel (« 9 h – 12 h ») ou la veille
  // (« La veille, 18 h – 20 h ») ; « Le matin, avant 9 h » ne les a pas. horaire(debut, fin, jour) rend le texte écrit.
  function aSesHeures(creneau, horaire) {
    if (!HEURE.test(String(creneau.debut || "")) || !HEURE.test(String(creneau.fin || "")) || creneau.fin <= creneau.debut) { return false; }
    var ecrit = sansEspaces(creneau.horaire);
    return ecrit === sansEspaces(horaire(creneau.debut, creneau.fin, 0)) || ecrit === sansEspaces(horaire(creneau.debut, creneau.fin, -1));
  }

  // À l'ordinateur et sur le papier, un créneau prend place dans la grille de son jour s'il a ses heures et dure 30 minutes
  // au moins ; les autres vont dans « Autres créneaux ». Un créneau du second jour d'un événement d'un seul jour n'existe pas.
  var DUREE_MIN_GRILLE = 30;
  function dansLaGrille(evenement, creneau, horaire) {
    var jour = creneau.jour || 0;
    return joursPoste(evenement).indexOf(jour) >= 0 && aSesHeures(creneau, horaire) && dureeCreneau(creneau) >= DUREE_MIN_GRILLE;
  }

  // Les jours de la grille, dans l'ordre : pour chacun, son premier début, sa dernière fin (en minutes), et ses postes
  // (dans l'ordre du tableau) avec leurs créneaux de ce jour, par heure de début. Un jour sans créneau à heures n'y est pas.
  function joursDeLaGrille(evenement, horaire) {
    var jours = [];
    joursPoste(evenement).forEach(function (j) {
      var lignes = [];
      postesDe(evenement).forEach(function (p) {
        var siens = creneauxDuPoste(evenement, p).filter(function (c) { return (c.jour || 0) === j && dansLaGrille(evenement, c, horaire); })
          .map(function (c, i) { return { c: c, i: i }; })
          .sort(function (a, b) { return enMinutes(a.c.debut) - enMinutes(b.c.debut) || a.i - b.i; })
          .map(function (x) { return x.c; });
        if (siens.length) { lignes.push({ poste: p, creneaux: siens }); }
      });
      if (!lignes.length) { return; }
      var tous = lignes.reduce(function (l, x) { return l.concat(x.creneaux); }, []);
      jours.push({
        jour: j, lignes: lignes,
        debut: Math.min.apply(null, tous.map(function (c) { return enMinutes(c.debut); })),
        fin: Math.max.apply(null, tous.map(function (c) { return enMinutes(c.fin); }))
      });
    });
    return jours;
  }

  // Retouche du 2026-12-03 (journal, « Export, sécurité ») : dans un tableur, un texte qui commence par « = », « + », « - », « @ », une
  // tabulation ou un retour à la ligne pourrait être exécuté comme une formule (« =1+1 » serait calculé). Une apostrophe en tête le
  // garde comme du texte ; elle remplace la tabulation d'avant. Le début se regarde sur le champ tel qu'il est écrit dans les données,
  // avant que les retours à la ligne deviennent des espaces.
  function champCsv(valeur) {
    var brut = String(valeur == null ? "" : valeur), t = brut.replace(/[\r\n]+/g, " ");
    if (/^[=+\-@\t\r\n]/.test(brut)) { t = "'" + t; }
    return '"' + t.replace(/"/g, '""') + '"';
  }

  // Le téléphone fait exception (même décision) : dans l'export seulement, le « + » du début devient « 00 » (« +32 470 12 34 56 »
  // s'écrit « 0032 470 12 34 56 ») ; les espaces restent tels qu'ils ont été tapés (l'inscription et la fiche les gardent).
  // Un numéro tapé sans aucun espace ni signe (« 0612345678 ») serait lu comme un nombre et perdrait ses zéros : il reçoit l'apostrophe
  // des autres champs. Ce qui n'est pas un numéro de téléphone (L.analyserContact) suit la règle des autres champs.
  function telephoneExport(valeur) {
    var t = String(valeur == null ? "" : valeur).trim();
    var c = L.analyserContact(t);
    if (c && c.type === "tel") { t = t.replace(/^\+/, "00"); }
    return /^\d+$/.test(t) ? "'" + t : t;
  }

  // Le fichier : UTF-8 avec BOM, séparateur point-virgule, une ligne de titres puis une ligne par inscription.
  // La colonne 7 est le téléphone.
  function ecrireCsv(titres, lignes) {
    var ligne = function (champs) { return champs.map(function (x, i) { return champCsv(i === 6 ? telephoneExport(x) : x); }).join(";"); };
    return "\uFEFF" + titres.map(function (x) { return champCsv(x); }).join(";") + "\r\n" + lignes.map(ligne).join("\r\n") + (lignes.length ? "\r\n" : "");
  }

  // L'export des inscrits : le bureau seul, pour un événement à venir (raisons "droits", "sorte", "introuvable", "passe").
  // Une ligne par place prise : poste, jour, début, fin, prénom, nom, téléphone, e-mail ; rien d'autre (ni enfant, ni rappel,
  // ni lien personnel). Lignes par jour, puis par heure de début, puis par poste.
  // format : { colonnes (les 8 titres), jour(date) (« samedi 13 juin 2026 »), heure("HH:MM") (« 9 h 30 »), horaire(debut, fin, jour) }.
  // Un créneau sans heure lisible : son horaire écrit dans « Début », « Fin » vide. Un inscrit d'avant la 021 : son initiale dans « Nom ».
  function exporterInscrits(groupe, personne, evenementId, format, reference) {
    var o = evenementOuvert(groupe, personne, evenementId, reference);
    if (!o.ok) { return o; }
    var e = o.evenement;
    var rangs = [];
    e.creneaux.forEach(function (c, i) {
      var p = trouverPoste(e, c.posteId);
      var heures = aSesHeures(c, format.horaire);
      c.inscrits.forEach(function (v, k) {
        var contacts = L.contactsDe(v, groupe);
        var nom = L.nomDe(v, groupe), initiale = L.initialeDe(v, groupe);
        rangs.push({
          jour: c.jour || 0, debut: enMinutes(c.debut || "00:00"), poste: p ? postesDe(e).indexOf(p) : 9999, i: i, k: k,
          champs: [
            p ? p.nom : c.titre, format.jour(L.jourCreneau(e, c, reference)),
            heures ? format.heure(c.debut) : c.horaire, heures ? format.heure(c.fin) : "",
            L.prenomDe(v, groupe), nom || (initiale ? initiale + "." : ""),
            contacts.telephone, contacts.email
          ]
        });
      });
    });
    rangs.sort(function (a, b) { return a.jour - b.jour || a.debut - b.debut || a.poste - b.poste || a.i - b.i || a.k - b.k; });
    var lignes = rangs.map(function (r) { return r.champs; });
    return { ok: true, evenement: e, n: lignes.length, lignes: lignes, csv: ecrireCsv(format.colonnes, lignes) };
  }

  var Evenements = {
    LIMITES: LIMITES,
    LIMITE_COMMENTAIRE: LIMITE_COMMENTAIRE,
    LIMITE_EXTERIEUR: LIMITE_EXTERIEUR,
    LIMITE_REMARQUE: LIMITE_REMARQUE,
    remarques: remarques,
    ajouterRemarque: ajouterRemarque,
    supprimerRemarque: supprimerRemarque,
    origine: origine,
    noteDerniereFois: noteDerniereFois,
    notesLuesAilleurs: notesLuesAilleurs,
    LIMITES_POSTE: LIMITES_POSTE,
    DUREES: DUREES,
    enMinutes: enMinutes,
    dureeCreneau: dureeCreneau,
    trouverPoste: trouverPoste,
    creneauxDuPoste: creneauxDuPoste,
    fabriquerCreneaux: fabriquerCreneaux,
    validerPoste: validerPoste,
    creerPoste: creerPoste,
    reprendrePostes: reprendrePostes,
    reprendreTout: reprendreTout,
    joursPoste: joursPoste,
    PLACES_AJUSTEES: PLACES_AJUSTEES,
    creneauxTries: creneauxTries,
    nomsInscrits: nomsInscrits,
    nomsSansContact: nomsSansContact,
    nomsAvecContact: nomsAvecContact,
    inscritsSansContact: inscritsSansContact,
    pertesPoste: pertesPoste,
    fermerCreneau: fermerCreneau,
    rouvrirCreneau: rouvrirCreneau,
    retirerCreneau: retirerCreneau,
    supprimerPoste: supprimerPoste,
    validerAjustement: validerAjustement,
    enregistrerPoste: enregistrerPoste,
    aSesHeures: aSesHeures,
    dansLaGrille: dansLaGrille,
    joursDeLaGrille: joursDeLaGrille,
    champCsv: champCsv,
    telephoneExport: telephoneExport,
    ecrireCsv: ecrireCsv,
    exporterInscrits: exporterInscrits,
    lireDate: lireDate,
    ecrireDate: ecrireDate,
    validerEvenement: validerEvenement,
    creerEvenement: creerEvenement,
    modifierEvenement: modifierEvenement,
    compterPertes: compterPertes,
    supprimerEvenement: supprimerEvenement,
    jetonSupprime: jetonSupprime,
    validerNouvelleDate: validerNouvelleDate,
    refaireEvenement: refaireEvenement,
    trouverAction: trouverAction,
    referentsPossibles: referentsPossibles,
    choixReferent: choixReferent,
    sorteEcheance: sorteEcheance,
    validerAction: validerAction,
    ajouterAction: ajouterAction,
    modifierAction: modifierAction,
    supprimerAction: supprimerAction,
    peutChangerEtat: peutChangerEtat,
    peutPrendre: peutPrendre,
    prendreAction: prendreAction,
    peutSeDesister: peutSeDesister,
    gardeLaCase: gardeLaCase,
    seDesister: seDesister,
    changerEtatAction: changerEtatAction,
    commenterAction: commenterAction,
    quiAFait: quiAFait,
    validerCreneau: validerCreneau,
    ajouterCreneau: ajouterCreneau,
    modifierCreneau: modifierCreneau,
    supprimerCreneau: supprimerCreneau
  };

  racine.Evenements = Evenements;
  if (typeof module !== "undefined") { module.exports = Evenements; }
})(typeof window !== "undefined" ? window : globalThis);
