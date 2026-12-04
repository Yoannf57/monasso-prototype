/*
  Règles du prototype, sans rien d'affichage : dates, retards, places,
  inscriptions. Ce fichier est aussi chargé par les tests automatiques (Node).
*/
(function (racine) {
  "use strict";

  var JOUR = 24 * 60 * 60 * 1000;
  // Demande 018 (journal du 2026-11-29) : une action a deux états ; le retard se calcule, il ne se choisit pas.
  var STATUTS = ["a-faire", "fait"];
  var LIBELLES_STATUT = { "a-faire": "À faire", "fait": "Fait" };
  // Mise à jour V5 : les mots de l'agenda et du bilan viennent de mots.js (liste « association »).
  var MOTS = typeof module !== "undefined" ? require("../mots.js") : racine.MOTS;
  function motAsso(cle, valeurs) {
    return MOTS.association[cle].replace(/\{(\w+)\}/g, function (tout, k) { return valeurs && Object.prototype.hasOwnProperty.call(valeurs, k) ? valeurs[k] : tout; });
  }

  // ---------- Dates ----------

  function aujourdhui(reference) {
    var d = reference ? new Date(reference) : new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }

  function ajouterJours(date, n) {
    var d = new Date(date);
    d.setDate(d.getDate() + n);
    return d;
  }

  function dateEvenement(evenement, reference) {
    if (evenement.date) { return aujourdhui(evenement.date + "T00:00:00"); }
    var d = ajouterJours(aujourdhui(reference), evenement.dansJours);
    // Les événements de l'école ont lieu le samedi : on avance au samedi suivant.
    if (evenement.leSamedi) { d = ajouterJours(d, (6 - d.getDay() + 7) % 7); }
    return d;
  }

  function dateLimite(action, evenement, reference) {
    return ajouterJours(dateEvenement(evenement, reference), -action.joursAvant);
  }

  function joursJusqua(date, reference) {
    return Math.round((aujourdhui(date) - aujourdhui(reference)) / JOUR);
  }

  // ---------- Actions ----------

  // Demande 018b : une action sans date limite (sansDate) n'est jamais en retard, ni « de la semaine ».
  function estEnRetard(action, evenement, reference) {
    return action.statut !== "fait" && !action.sansDate && joursJusqua(dateLimite(action, evenement, reference), reference) < 0;
  }

  function estCetteSemaine(action, evenement, reference) {
    var j = joursJusqua(dateLimite(action, evenement, reference), reference);
    return action.statut !== "fait" && !action.sansDate && j >= 0 && j <= 7;
  }

  function aSurveiller(evenement, reference) {
    var enRetard = [], cetteSemaine = [];
    evenement.actions.forEach(function (a) {
      if (estEnRetard(a, evenement, reference)) { enRetard.push(a); }
      else if (estCetteSemaine(a, evenement, reference)) { cetteSemaine.push(a); }
    });
    return { enRetard: enRetard, cetteSemaine: cetteSemaine };
  }

  function prochaineAction(evenement, reference) {
    var restantes = evenement.actions.filter(function (a) { return a.statut !== "fait"; });
    restantes.sort(function (a, b) { return b.joursAvant - a.joursAvant; });
    return restantes[0] || null;
  }

  // Regroupe les actions par échéance, de la plus lointaine au jour J.
  // titre(action) donne le nom de l'échéance ; sans lui, c'est le texte noté sur l'action.
  function grouperParEcheance(evenement, titre) {
    var groupes = [];
    var parNom = Object.create(null);
    var nom = titre || function (a) { return a.echeance; };
    evenement.actions.forEach(function (a) {
      var cle = String(nom(a));
      var g = parNom[cle];
      if (!g) {
        g = { echeance: cle, joursAvant: a.joursAvant, actions: [] };
        parNom[cle] = g;
        groupes.push(g);
      }
      g.joursAvant = Math.max(g.joursAvant, a.joursAvant);
      g.actions.push(a);
    });
    groupes.sort(function (a, b) { return b.joursAvant - a.joursAvant; });
    groupes.forEach(function (g) {
      g.actions.sort(function (a, b) { return b.joursAvant - a.joursAvant; });
    });
    return groupes;
  }

  // Cocher, décocher : l'autre état.
  function statutSuivant(statut) { return statut === "fait" ? "a-faire" : "fait"; }

  function compterFaites(evenement) {
    return evenement.actions.filter(function (a) { return a.statut === "fait"; }).length;
  }

  // ---------- Coups de main ----------

  function placesRestantes(creneau) {
    return Math.max(0, creneau.places - creneau.inscrits.length);
  }

  function estComplet(creneau) {
    return placesRestantes(creneau) === 0;
  }

  // ---------- Demande 021 : qui est inscrit ----------
  // Une inscription par lien : { prenom, nom, telephone, email, jeton } ; l'initiale n'est plus saisie, elle est calculée.
  // L'inscription d'un membre : { personneId, jeton }, sans copie du nom ni du contact (ils sont lus dans sa fiche) ; s'il n'a pas de
  // nom dans sa fiche, celui qu'il tape est gardé avec cette inscription seulement (nom).
  // Un inscrit d'avant la 021 (essai enregistré, navigateur gardé) n'a que { prenom, initiale, contact } : il s'affiche comme avant.
  // rappel : "sms" ou "email" quand le rappel de la veille est demandé ; absent sinon.
  var LETTRE = /[A-Za-zÀ-ÖØ-öø-ÿ]/;
  var LIMITES_VOLONTAIRE = { prenom: 40, nom: 40 };

  // La première lettre du nom tel qu'il est tapé, en majuscule ; ce qui n'est pas une lettre est sauté (« de Almeida » donne « D »).
  function premiereLettre(nom) {
    var m = LETTRE.exec(String(nom == null ? "" : nom));
    return m ? m[0].toUpperCase() : "";
  }

  function personneDe(volontaire, groupe) {
    if (!volontaire || !volontaire.personneId || !groupe) { return null; }
    return (groupe.personnes || []).filter(function (p) { return p.id === volontaire.personneId; })[0] || null;
  }

  function prenomDe(volontaire, groupe) {
    var p = personneDe(volontaire, groupe);
    return String((p ? p.prenom : volontaire.prenom) || "").trim();
  }

  // Le nom entier : celui de la fiche pour un membre, sinon celui de l'inscription ; vide pour un inscrit d'avant la 021.
  function nomDe(volontaire, groupe) {
    var p = personneDe(volontaire, groupe);
    return String((p && p.nom) || volontaire.nom || "").trim();
  }

  function initialeDe(volontaire, groupe) {
    var nom = nomDe(volontaire, groupe);
    return nom ? premiereLettre(nom) : String(volontaire.initiale || "").trim().charAt(0).toUpperCase();
  }

  // Seul affichage public d'un volontaire : prénom + initiale. groupe : pour lire la fiche d'un membre inscrit.
  function nomPublic(volontaire, groupe) {
    return prenomDe(volontaire, groupe) + " " + initialeDe(volontaire, groupe) + ".";
  }

  // Demande 018 : une personne du groupe, en prénom et initiale (« Julien P. ») ; sans nom dans sa fiche, le prénom seul.
  function nomCourt(personne) {
    var lettre = premiereLettre(String(personne.nom || ""));
    return personne.prenom + (lettre ? " " + lettre + "." : "");
  }

  // Pour le bureau seul : prénom et nom ; un inscrit d'avant la 021 n'a que son prénom et son initiale.
  function nomEntier(volontaire, groupe) {
    var nom = nomDe(volontaire, groupe);
    return nom ? prenomDe(volontaire, groupe) + " " + nom : nomPublic(volontaire, groupe);
  }

  // Téléphone (verdict du 2026-12-01) : un numéro français de 10 chiffres, ou un numéro qui commence par + (de 8 à 15 chiffres) ;
  // les espaces, points, tirets et parenthèses sont permis et ne comptent pas.
  function analyserContact(texte) {
    var t = (texte || "").trim();
    if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(t)) { return { type: "email", valeur: t }; }
    var chiffres = t.replace(/[\s.\-()]/g, "");
    if (/^0\d{9}$/.test(chiffres) || /^\+\d{8,15}$/.test(chiffres)) { return { type: "tel", valeur: t }; }
    return null;
  }

  // Pour le bureau seul : le téléphone et l'e-mail d'un inscrit. Un membre : le contact de sa fiche. Un inscrit d'avant la 021 :
  // son seul contact, lu comme un e-mail s'il porte un « @ », comme un téléphone sinon.
  function contactsDe(volontaire, groupe) {
    var p = personneDe(volontaire, groupe);
    var seul = p ? p.contact : (volontaire.telephone === undefined && volontaire.email === undefined ? volontaire.contact : null);
    if (p || seul !== null) {
      var t = String(seul || "").trim();
      return t.indexOf("@") >= 0 ? { telephone: "", email: t } : { telephone: t, email: "" };
    }
    return { telephone: String(volontaire.telephone || "").trim(), email: String(volontaire.email || "").trim() };
  }

  // Les moyens de rappel possibles pour ces contacts : "sms" si le téléphone est bon, "email" si l'adresse est bonne.
  function moyensRappel(contacts) {
    var tel = analyserContact(contacts.telephone), mel = analyserContact(contacts.email), r = [];
    if (tel && tel.type === "tel") { r.push("sms"); }
    if (mel && mel.type === "email") { r.push("email"); }
    return r;
  }

  // membre : la personne du groupe qui s'inscrit dans l'appli (rien à saisir, sauf son nom s'il manque dans sa fiche).
  // Codes d'erreur (les phrases sont dans mots.js) : prenom « vide », « long » ; nom « vide », « sansLettre », « long » ;
  // telephone « aucun » (ni téléphone ni e-mail), « invalide » ; email « invalide ». Un champ rempli doit être bon, même si l'autre l'est.
  function validerInscription(saisie, membre) {
    saisie = saisie || {};
    var prenom = String(saisie.prenom || "").replace(/\s+/g, " ").trim();
    var nom = String(saisie.nom || "").replace(/\s+/g, " ").trim();
    var telephone = String(saisie.telephone || "").trim();
    var email = String(saisie.email || "").trim();
    var erreurs = {};
    function verifierNom() {
      if (!nom) { erreurs.nom = "vide"; }
      else if (!premiereLettre(nom)) { erreurs.nom = "sansLettre"; }
      else if (nom.length > LIMITES_VOLONTAIRE.nom) { erreurs.nom = "long"; }
    }
    if (membre) {
      if (!String(membre.nom || "").trim()) { verifierNom(); }
      return { ok: Object.keys(erreurs).length === 0, erreurs: erreurs, valeurs: { nom: String(membre.nom || "").trim() ? "" : nom } };
    }
    if (!prenom) { erreurs.prenom = "vide"; }
    else if (prenom.length > LIMITES_VOLONTAIRE.prenom) { erreurs.prenom = "long"; }
    verifierNom();
    var tel = analyserContact(telephone), mel = analyserContact(email);
    if (!telephone && !email) { erreurs.telephone = "aucun"; }
    else {
      if (telephone && !(tel && tel.type === "tel")) { erreurs.telephone = "invalide"; }
      if (email && !(mel && mel.type === "email")) { erreurs.email = "invalide"; }
    }
    return {
      ok: Object.keys(erreurs).length === 0,
      erreurs: erreurs,
      valeurs: { prenom: prenom, nom: nom, telephone: telephone, email: email }
    };
  }

  // Pour comparer deux personnes : sans majuscules ni espaces en trop ; un téléphone par ses chiffres.
  function cleTexte(t) { return String(t || "").replace(/\s+/g, " ").trim().toLowerCase(); }
  function cleTelephone(t) { return String(t || "").replace(/[\s.\-()]/g, ""); }

  // Chacun s'inscrit pour soi (réponse du 1er déc.) : cette saisie est-elle déjà celle d'un inscrit du créneau ?
  // Même prénom, même nom, et l'un des contacts en commun.
  function dejaInscrit(creneau, valeurs, groupe) {
    return creneau.inscrits.some(function (v) {
      if (cleTexte(prenomDe(v, groupe)) !== cleTexte(valeurs.prenom) || cleTexte(nomDe(v, groupe)) !== cleTexte(valeurs.nom)) { return false; }
      var c = contactsDe(v, groupe);
      return (!!valeurs.telephone && cleTelephone(c.telephone) === cleTelephone(valeurs.telephone)) ||
        (!!valeurs.email && cleTexte(c.email) === cleTexte(valeurs.email));
    });
  }

  // ---------- Demande 021 : le rappel de la veille ----------
  // Le jour du créneau (la veille de l'événement pour une installation), et le moment du rappel : la veille de ce jour, à 18 h.
  function jourCreneau(evenement, creneau, reference) {
    return ajouterJours(dateEvenement(evenement, reference), creneau.jour || 0);
  }
  function momentRappel(evenement, creneau, reference) {
    var d = ajouterJours(jourCreneau(evenement, creneau, reference), -1);
    d.setHours(18, 0, 0, 0);
    return d;
  }
  // Le rappel n'est proposé que si ce moment n'est pas passé.
  function rappelPossible(evenement, creneau, maintenant) {
    var m = maintenant ? new Date(maintenant) : new Date();
    return m.getTime() < momentRappel(evenement, creneau, m).getTime();
  }

  function trouverEvenement(etat, id) {
    return etat.evenements.filter(function (e) { return e.id === id; })[0] || null;
  }

  function trouverCreneau(evenement, id) {
    return evenement.creneaux.filter(function (c) { return c.id === id; })[0] || null;
  }

  function nouveauJeton() {
    var octets = new Uint8Array(12);
    racine.crypto.getRandomValues(octets);
    return Array.prototype.map.call(octets, function (o) { return ("0" + o.toString(16)).slice(-2); }).join("");
  }

  // options.membre : la personne du groupe qui s'inscrit dans l'appli ; options.rappel : "sms" ou "email" si le rappel est demandé ;
  // options.maintenant : pour les tests. Raisons de refus : « introuvable », « complet », « saisie », « deja » (une place par personne
  // et par créneau).
  function inscrire(etat, evenementId, creneauId, saisie, options) {
    var o = options || {};
    var evenement = trouverEvenement(etat, evenementId);
    var creneau = evenement && trouverCreneau(evenement, creneauId);
    if (!creneau) { return { ok: false, raison: "introuvable" }; }
    var membre = o.membre || null;
    if (membre && creneau.inscrits.some(function (x) { return x.personneId === membre.id; })) { return { ok: false, raison: "deja" }; }
    if (estComplet(creneau)) { return { ok: false, raison: "complet" }; }
    var v = validerInscription(saisie, membre);
    if (!v.ok) { return { ok: false, raison: "saisie", erreurs: v.erreurs }; }
    var volontaire;
    if (membre) {
      volontaire = { personneId: membre.id, jeton: nouveauJeton() };
      if (v.valeurs.nom) { volontaire.nom = v.valeurs.nom; }
    } else {
      if (dejaInscrit(creneau, v.valeurs, etat)) { return { ok: false, raison: "deja" }; }
      volontaire = { prenom: v.valeurs.prenom, nom: v.valeurs.nom, telephone: v.valeurs.telephone, email: v.valeurs.email, jeton: nouveauJeton() };
    }
    // Le rappel : seulement par un moyen que les contacts permettent, et tant que la veille à 18 h n'est pas passée.
    if (o.rappel && moyensRappel(contactsDe(volontaire, etat)).indexOf(o.rappel) >= 0 && rappelPossible(evenement, creneau, o.maintenant)) {
      volontaire.rappel = o.rappel;
    }
    creneau.inscrits.push(volontaire);
    return { ok: true, jeton: volontaire.jeton, volontaire: volontaire };
  }

  function trouverInscription(etat, jeton) {
    if (!jeton) { return null; }
    for (var i = 0; i < etat.evenements.length; i++) {
      var e = etat.evenements[i];
      for (var j = 0; j < e.creneaux.length; j++) {
        var c = e.creneaux[j];
        for (var k = 0; k < c.inscrits.length; k++) {
          if (c.inscrits[k].jeton === jeton) {
            return { evenement: e, creneau: c, volontaire: c.inscrits[k] };
          }
        }
      }
    }
    return null;
  }

  function annuler(etat, jeton) {
    var trouve = trouverInscription(etat, jeton);
    if (!trouve) { return false; }
    trouve.creneau.inscrits.splice(trouve.creneau.inscrits.indexOf(trouve.volontaire), 1);
    return true;
  }

  // Demande 021 : le bureau retire un inscrit (modération). L'inscription est effacée avec son prénom, son nom, ses contacts et son
  // rappel ; seul son jeton est gardé avec l'événement (retires), pour que son lien personnel dise « C'est annulé. ».
  // Demande 020c (journal du 2026-12-02, « Prévenir ») : la personne retirée serait prévenue ; le menu Démo le montre (noterAvis).
  function retirerInscrit(etat, jeton, reference) {
    var trouve = trouverInscription(etat, jeton);
    if (!trouve) { return { ok: false, raison: "introuvable" }; }
    var nom = nomPublic(trouve.volontaire, etat);
    noterAvis(etat, trouve.evenement, trouve.creneau, "inscription-retiree", [trouve.volontaire], null, reference);
    trouve.creneau.inscrits.splice(trouve.creneau.inscrits.indexOf(trouve.volontaire), 1);
    if (!trouve.volontaire.personneId) { trouve.evenement.retires = (trouve.evenement.retires || []).concat([jeton]); }
    return { ok: true, nom: nom, evenement: trouve.evenement, creneau: trouve.creneau };
  }
  // L'événement d'une inscription retirée par le bureau, ou null.
  function evenementDuRetrait(etat, jeton) {
    if (!jeton) { return null; }
    return (etat.evenements || []).filter(function (e) { return (e.retires || []).indexOf(jeton) >= 0; })[0] || null;
  }
  // Une personne quitte le groupe : ses inscriptions partent avec elle (elles ne tenaient qu'à sa fiche).
  function retirerInscriptionsDe(etat, personneId) {
    (etat.evenements || []).forEach(function (e) {
      (e.creneaux || []).forEach(function (c) { c.inscrits = c.inscrits.filter(function (v) { return v.personneId !== personneId; }); });
    });
  }
  // ---------- Demande 020c : ce qui serait envoyé aux personnes inscrites (journal du 2026-12-02, « Prévenir ») ----------
  // Dans la vraie appli, toute personne qui a donné un contact est prévenue quand le bureau supprime l'événement, supprime ou ferme son
  // créneau, la retire, ou change l'heure de son créneau. Ici, rien n'est envoyé : chaque geste note une entrée dans
  // groupe.avisVolontaires, que le menu Démo montre (« Voir ce qui serait envoyé »).
  // Une entrée : sa sorte (« place-annulee », « inscription-retiree », « heure-changee »), le jour et l'heure du geste, et, tels qu'ils
  // étaient au moment du geste : le nom du poste, celui de l'événement, le jour et les heures réelles du créneau (correction du
  // 2026-12-03 : jamais l'horaire écrit à la main), et le prénom et l'initiale de chaque personne prévenue (a). Jamais le nom complet,
  // le téléphone ni l'e-mail ; aucun lien avec le jeton de la personne.
  // Elle est gardée jusqu'à « Réinitialiser la démo », même après l'effacement de l'inscription : un message parti ne se rattrape pas.
  var SORTES_AVIS = ["place-annulee", "inscription-retiree", "heure-changee"];
  function ecrireJour(d) { return d.getFullYear() + "-" + deuxChiffres(d.getMonth() + 1) + "-" + deuxChiffres(d.getDate()); }
  function aUnContact(volontaire, groupe) {
    var c = contactsDe(volontaire, groupe);
    return !!(c.telephone || c.email);
  }
  // volontaires : les inscrits concernés ; seuls ceux qui ont un contact sont prévenus. Aucun : aucune entrée (rend null).
  // plus : pour un changement d'heure, { ancienDebut, ancienFin } (les heures d'avant).
  function noterAvis(groupe, evenement, creneau, sorte, volontaires, plus, reference) {
    var a = (volontaires || []).filter(function (v) { return aUnContact(v, groupe); }).map(function (v) { return nomPublic(v, groupe); });
    if (!a.length || SORTES_AVIS.indexOf(sorte) < 0) { return null; }
    var poste = (evenement.postes || []).filter(function (p) { return p.id === creneau.posteId; })[0];
    var m = reference ? new Date(reference) : new Date();
    var avis = {
      id: "av-" + nouveauJeton().slice(0, 12), sorte: sorte, le: ecrireJour(aujourdhui(reference)), heure: deuxChiffres(m.getHours()) + ":" + deuxChiffres(m.getMinutes()),
      a: a, poste: String(poste ? poste.nom : creneau.titre), evenement: String(evenement.titre),
      jour: ecrireJour(jourCreneau(evenement, creneau, reference)), debut: creneau.debut, fin: creneau.fin
    };
    if (plus && plus.ancienDebut) { avis.ancienDebut = plus.ancienDebut; avis.ancienFin = plus.ancienFin; }
    groupe.avisVolontaires = (groupe.avisVolontaires || []).concat([avis]);
    return avis;
  }
  // Demande 018b : une personne se désiste d'une action ; le bureau serait prévenu. L'entrée garde, tels qu'ils étaient au moment du geste :
  // son prénom et son initiale (qui), le libellé, l'événement, les référents qui restent (reste : des noms ; vide, l'action est de nouveau
  // « À prendre »), et le prénom et l'initiale des autres personnes du bureau (a). Jamais un nom complet ni un contact.
  function noterDesistement(groupe, evenement, action, personne, reste, reference) {
    var a = groupe.personnes.filter(function (p) { return p.role === "bureau" && p.id !== personne.id; }).map(nomCourt);
    if (!a.length) { return null; }
    var m = reference ? new Date(reference) : new Date();
    var avis = {
      id: "av-" + nouveauJeton().slice(0, 12), sorte: "desistement", le: ecrireJour(aujourdhui(reference)), heure: deuxChiffres(m.getHours()) + ":" + deuxChiffres(m.getMinutes()),
      a: a, qui: nomCourt(personne), libelle: String(action.libelle), evenement: String(evenement.titre), reste: reste
    };
    groupe.avisVolontaires = (groupe.avisVolontaires || []).concat([avis]);
    return avis;
  }
  // Les entrées du groupe, la plus récente d'abord ; au même instant, la dernière notée d'abord.
  function avisVolontaires(groupe) {
    return ((groupe && groupe.avisVolontaires) || []).map(function (a, i) { return { a: a, i: i }; })
      .sort(function (x, y) { return String(y.a.le).localeCompare(String(x.a.le)) || String(y.a.heure || "").localeCompare(String(x.a.heure || "")) || (y.i - x.i); })
      .map(function (x) { return x.a; });
  }

  // Les rappels demandés, pour le menu Démo : { evenement, creneau, volontaire }, dans l'ordre des événements et des créneaux.
  function rappelsDemandes(etat) {
    var liste = [];
    (etat.evenements || []).forEach(function (e) {
      (e.creneaux || []).forEach(function (c) {
        c.inscrits.forEach(function (v) { if (v.rappel) { liste.push({ evenement: e, creneau: c, volontaire: v }); } });
      });
    });
    return liste;
  }

  // ---------- Vue d'ensemble (espace bureau) ----------

  // Demande 020b : un événement de deux jours (deuxJours) finit le lendemain de sa date ; il est passé le lendemain de son second jour.
  function dernierJour(evenement, reference) {
    return ajouterJours(dateEvenement(evenement, reference), evenement.deuxJours ? 1 : 0);
  }
  function estPasse(evenement, reference) {
    return joursJusqua(dernierJour(evenement, reference), reference) < 0;
  }

  function evenementsAVenir(etat, reference) {
    return etat.evenements
      .filter(function (e) { return !estPasse(e, reference); })
      .sort(function (a, b) { return dateEvenement(a, reference) - dateEvenement(b, reference); });
  }

  function evenementsPasses(etat, reference) {
    return etat.evenements
      .filter(function (e) { return estPasse(e, reference); })
      .sort(function (a, b) { return dateEvenement(b, reference) - dateEvenement(a, reference); });
  }

  // À qui est une action ? « qui » est la personne (on compare alors les identifiants :
  // renommer quelqu'un ne change rien) ; un simple prénom reste accepté pour les anciens appels.
  // Une action confiée à une équipe (equipeId) est celle de chaque personne de l'équipe :
  // il faut alors le groupe, pour savoir qui en fait partie (« Le bureau » se forme d'office).
  // Un visiteur n'est jamais référent, même s'il est dans l'équipe (journal du 2026-12-03).
  // Demande 018b : une action peut avoir plusieurs référents ; un seul suffit pour qu'elle soit la sienne. « Tout le monde » n'en fait
  // l'action de personne. Une action réservée au bureau n'est jamais celle de quelqu'un d'autre.
  function estReferent(action, qui, groupe) {
    if (typeof qui === "string") { return referentsDe(action).some(function (r) { return !r.equipeId && r.referent === qui; }); }
    if (!qui || qui.role === "visiteur" || !voitAction(qui, action)) { return false; }
    return referentsDe(action).some(function (r) {
      if (r.equipeId) {
        if (!groupe) { return false; }
        if (r.equipeId === "bureau") { return groupe.sorte === "association" && qui.role === "bureau"; }
        var equipe = (groupe.equipes || []).filter(function (e) { return e.id === r.equipeId; })[0];
        return !!equipe && equipe.personnes.indexOf(qui.id) >= 0;
      }
      return !!r.referentId && r.referentId === qui.id;
    });
  }

  // ---------- Demande 018b : les référents d'une action ----------
  // Le premier référent est écrit sur l'action elle-même (referentId ou equipeId, et referent, le nom noté), comme avant la 018b ;
  // les suivants, de la même façon, dans autresReferents. Rend la liste, dans l'ordre ; vide si l'action n'en a pas.
  function referentsDe(action) {
    var premier = action.referentId || action.equipeId || action.referent ? [action] : [];
    return premier.concat(action.autresReferents || []).map(function (r) {
      var x = { referent: r.referent };
      if (r.equipeId) { x.equipeId = r.equipeId; } else if (r.referentId) { x.referentId = r.referentId; }
      return x;
    });
  }
  // Ni personne, ni équipe, ni « Tout le monde », ni nom libre : l'action est « À prendre ».
  function estAPrendre(action) { return !action.toutLeMonde && !action.exterieur && !referentsDe(action).length; }
  // Une action réservée au bureau n'existe pas pour les autres.
  function voitAction(personne, action) { return !action.reservee || (!!personne && personne.role === "bureau"); }

  // Cette personne a-t-elle au moins une action, faite ou à faire, à son nom ou par son équipe (demande 008) ?
  function aDesActions(etat, personne) {
    return ((etat && etat.evenements) || []).some(function (e) {
      return (e.actions || []).some(function (a) { return estReferent(a, personne, etat); });
    });
  }

  // Actions à surveiller sur tous les événements à venir ; referent = null pour « toutes ».
  function actionsASurveiller(etat, referent, reference) {
    var r = { enRetard: [], cetteSemaine: [] };
    evenementsAVenir(etat, reference).forEach(function (e) {
      e.actions.forEach(function (a) {
        if (referent && !estReferent(a, referent, etat)) { return; }
        if (estEnRetard(a, e, reference)) { r.enRetard.push({ action: a, evenement: e }); }
        else if (estCetteSemaine(a, e, reference)) { r.cetteSemaine.push({ action: a, evenement: e }); }
      });
    });
    var parDate = function (x, y) { return dateLimite(x.action, x.evenement, reference) - dateLimite(y.action, y.evenement, reference); };
    r.enRetard.sort(parDate);
    r.cetteSemaine.sort(parDate);
    return r;
  }

  // Créneaux à venir remplis à moins de la moitié.
  // Toutes les actions pas encore faites, pour la liste « Mes actions » :
  // en retard, cette semaine, puis plus tard.
  function actionsAFaire(etat, referent, reference) {
    var r = { enRetard: [], cetteSemaine: [], plusTard: [] };
    evenementsAVenir(etat, reference).forEach(function (e) {
      e.actions.forEach(function (a) {
        if (a.statut === "fait" || (referent && !estReferent(a, referent, etat))) { return; }
        var x = { action: a, evenement: e };
        if (estEnRetard(a, e, reference)) { r.enRetard.push(x); }
        else if (estCetteSemaine(a, e, reference)) { r.cetteSemaine.push(x); }
        else { r.plusTard.push(x); }
      });
    });
    // Demande 018b : les actions sans date limite viennent en dernier.
    var parDate = function (x, y) {
      return (x.action.sansDate ? 1 : 0) - (y.action.sansDate ? 1 : 0) || dateLimite(x.action, x.evenement, reference) - dateLimite(y.action, y.evenement, reference);
    };
    r.enRetard.sort(parDate);
    r.cetteSemaine.sort(parDate);
    r.plusTard.sort(parDate);
    r.total = r.enRetard.length + r.cetteSemaine.length + r.plusTard.length;
    return r;
  }

  // Où en est la préparation d'un événement (code couleur du calendrier) :
  // "retard" : au moins une action a dépassé sa date (rouge) ;
  // "en-cours" : rien en retard, mais des actions à faire dans les 7 jours (orange) ;
  // "a-jour" : rien en retard ni d'urgent (vert) ; "passe" : événement terminé (gris).
  var LIBELLES_PREPARATION = { retard: "En retard", "en-cours": "En cours", "a-jour": "À jour", passe: "Passé" };

  function etatPreparation(evenement, reference) {
    if (estPasse(evenement, reference)) { return "passe"; }
    var actions = evenement.actions;
    if (actions.some(function (a) { return estEnRetard(a, evenement, reference); })) { return "retard"; }
    if (actions.some(function (a) { return estCetteSemaine(a, evenement, reference); })) { return "en-cours"; }
    return "a-jour";
  }

  // Grille d'un mois, semaines du lundi au dimanche : null pour les cases hors du mois.
  function grilleMois(annee, mois) {
    var premier = new Date(annee, mois, 1);
    var decalage = (premier.getDay() + 6) % 7;
    var nbJours = new Date(annee, mois + 1, 0).getDate();
    var cases = [];
    for (var i = 0; i < decalage; i++) { cases.push(null); }
    for (var j = 1; j <= nbJours; j++) { cases.push(new Date(annee, mois, j)); }
    while (cases.length % 7) { cases.push(null); }
    var semaines = [];
    for (var k = 0; k < cases.length; k += 7) { semaines.push(cases.slice(k, k + 7)); }
    return semaines;
  }

  function memeJour(a, b) {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  }

  function evenementsDuMois(etat, annee, mois, reference) {
    return etat.evenements.filter(function (e) {
      var d = dateEvenement(e, reference);
      return d.getFullYear() === annee && d.getMonth() === mois;
    }).sort(function (a, b) { return dateEvenement(a, reference) - dateEvenement(b, reference); });
  }

  // ---------- Couleurs (charte) ----------
  // La couleur principale vient de la fiche association : on en déduit
  // la couleur du texte posé dessus et une teinte assez foncée pour écrire avec,
  // de façon à rester au niveau AA (contraste 4,5:1) quelle que soit la couleur choisie.

  var TEXTE_FONCE = "#2A211C";

  function versRgb(hex) {
    var h = String(hex).replace("#", "");
    if (h.length === 3) { h = h.replace(/(.)/g, "$1$1"); }
    if (!/^[0-9a-fA-F]{6}$/.test(h)) { return null; }
    return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16); });
  }

  function versHex(rgb) {
    return "#" + rgb.map(function (v) { return ("0" + Math.round(Math.max(0, Math.min(255, v))).toString(16)).slice(-2); }).join("").toUpperCase();
  }

  function luminance(hex) {
    var c = versRgb(hex).map(function (v) {
      v /= 255;
      return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }

  function contraste(a, b) {
    var la = luminance(a), lb = luminance(b);
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
  }

  function melanger(a, b, part) {
    var x = versRgb(a), y = versRgb(b);
    return versHex(x.map(function (v, i) { return v + (y[i] - v) * part; }));
  }

  // Texte foncé ou blanc : celui qui se lit le mieux sur ce fond.
  function texteSur(fond) {
    return contraste(fond, TEXTE_FONCE) >= contraste(fond, "#FFFFFF") ? TEXTE_FONCE : "#FFFFFF";
  }

  // Assombrit la couleur jusqu'à atteindre le contraste voulu sur le fond.
  function teinteLisible(couleur, fond, ratio) {
    var r = ratio || 4.5;
    for (var i = 0; i <= 20; i++) {
      var c = melanger(couleur, "#000000", i / 20);
      if (contraste(c, fond) >= r) { return c; }
    }
    return "#000000";
  }

  // Demande 017 : la teinte la plus claire qui reste lisible sur chacun des fonds donnés.
  function teinteLisiblePartout(couleur, fonds, ratio) {
    var r = ratio || 4.5;
    for (var i = 0; i <= 20; i++) {
      var c = melanger(couleur, "#000000", i / 20);
      if (fonds.every(function (f) { return contraste(c, f) >= r; })) { return c; }
    }
    return "#000000";
  }

  // Les fonds sur lesquels on écrit en couleur, en plus du fond de la page et de la teinte pâle (même valeurs que style.css) :
  // la surface des cartes (blanc) et celle des cartes « Terminés » (--surface-douce, demande 017, direction artistique, point 8).
  var SURFACE = "#FFFFFF";
  var SURFACE_DOUCE = "#F3E9DA";

  // principale : la couleur telle quelle (aplats, repères, illustrations) ;
  // principaleFond + surPrincipale : bouton principal lisible (texte foncé ou blanc) ;
  // principaleTexte : pour écrire en couleur sur le fond crème, la teinte pâle, le blanc des cartes et le fond des cartes terminées.
  function paletteAssociation(couleur, fond) {
    var principale = versRgb(couleur) ? versHex(versRgb(couleur)) : "#F2613F";
    var pale = melanger(principale, fond, 0.85);
    var fondBouton = principale;
    var sur = texteSur(principale);
    if (contraste(sur, principale) < 4.5) {
      fondBouton = teinteLisible(principale, "#FFFFFF");
      sur = "#FFFFFF";
    }
    return {
      principale: principale,
      principaleFond: fondBouton,
      surPrincipale: sur,
      principaleTexte: teinteLisiblePartout(principale, [pale, fond, SURFACE, SURFACE_DOUCE]),
      principalePale: pale
    };
  }


  function creneauxEnManque(etat, reference) {
    var liste = [];
    evenementsAVenir(etat, reference).forEach(function (e) {
      e.creneaux.forEach(function (c) {
        if (c.inscrits.length < c.places / 2) { liste.push({ creneau: c, evenement: e, manque: placesRestantes(c) }); }
      });
    });
    return liste;
  }

  function compterInscrits(evenement) {
    return evenement.creneaux.reduce(function (n, c) { return n + c.inscrits.length; }, 0);
  }

  function compterPlaces(evenement) {
    return evenement.creneaux.reduce(function (n, c) { return n + c.places; }, 0);
  }

  // Demande 020 : le compteur de l'onglet Volontaires compte des places, pas des personnes. C'est la somme, sur les créneaux
  // ouverts, de « places moins inscrits » ; un créneau fermé (0 place) compte pour 0.
  function compterPlacesLibres(evenement) {
    return evenement.creneaux.reduce(function (n, c) { return n + placesRestantes(c); }, 0);
  }

  // Demande 021b : les appels à volontaires, c'est-à-dire les événements à venir qui ont au moins une place libre, le plus proche
  // d'abord. « À venir » et « place libre » se comptent comme dans l'onglet Volontaires : un créneau fermé compte 0.
  function appelsAVolontaires(etat, reference) {
    return evenementsAVenir(etat, reference).filter(function (e) { return compterPlacesLibres(e) > 0; });
  }

  // ---------- Envoi du lien et agenda (espace parent) ----------

  // Verdict du 2026-12-01 : aucun contact dans une adresse. Le contact ne sert qu'à choisir le moyen (SMS pour un téléphone,
  // e-mail pour une adresse) ; le SMS ou l'e-mail s'ouvre sans destinataire, la personne se choisit elle-même.
  function lienEnvoi(contact, sujet, corps) {
    var c = analyserContact(contact);
    if (!c) { return null; }
    if (c.type === "email") {
      return "mailto:?subject=" + encodeURIComponent(sujet) + "&body=" + encodeURIComponent(corps);
    }
    // « ?&body= » est compris par iPhone et Android.
    return "sms:?&body=" + encodeURIComponent(corps);
  }

  function deuxChiffres(n) { return (n < 10 ? "0" : "") + n; }

  function horodatageLocal(date, hhmm) {
    var p = hhmm.split(":");
    return date.getFullYear() + deuxChiffres(date.getMonth() + 1) + deuxChiffres(date.getDate()) +
      "T" + p[0] + p[1] + "00";
  }

  function echapperIcs(t) {
    return String(t).replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");
  }

  // Les lignes d'un .ics ne doivent pas dépasser 75 octets : on les replie.
  function plierLigneIcs(ligne) {
    var morceaux = [];
    while (ligne.length > 60) { morceaux.push(ligne.slice(0, 60)); ligne = " " + ligne.slice(60); }
    morceaux.push(ligne);
    return morceaux.join("\r\n");
  }

  // Fichier .ics (agenda du téléphone) pour un coup de main.
  function fichierAgenda(association, evenement, creneau, lienAnnulation, maintenant, uid) {
    var jour = ajouterJours(dateEvenement(evenement, maintenant), creneau.jour || 0);
    var m = maintenant ? new Date(maintenant) : new Date();
    var stamp = m.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    return [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//MonAsso//Prototype//FR",
      "CALSCALE:GREGORIAN",
      "BEGIN:VEVENT",
      "UID:" + (uid || "coup-de-main") + "@monasso-prototype",
      "DTSTAMP:" + stamp,
      "DTSTART:" + horodatageLocal(jour, creneau.debut),
      "DTEND:" + horodatageLocal(jour, creneau.fin),
      "SUMMARY:" + echapperIcs(motAsso("agendaVolontaire", { creneau: creneau.titre, nom: evenement.titre })),
      "LOCATION:" + echapperIcs([evenement.lieu, association.ecole].filter(Boolean).join(", ")),
      "DESCRIPTION:" + echapperIcs(association.nom + ". Un empêchement ? Annulez avec votre lien : " + lienAnnulation),
      "BEGIN:VALARM",
      "TRIGGER:-P1D",
      "ACTION:DISPLAY",
      "DESCRIPTION:" + echapperIcs("Demain : " + creneau.titre),
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR"
    ].map(plierLigneIcs).join("\r\n") + "\r\n";
  }

  // ---------- Bilan ----------

  function texteBilan(association, evenement) {
    var b = evenement.bilan;
    return "Merci à tous pour la " + evenement.titre.toLowerCase() + " : " +
      b.benevoles + " " + motAsso("bilanParentsVolontaires") + ", " +
      b.heures + " heures en tout, " +
      formaterEuros(b.recetteBuvette) + " à la buvette et " +
      b.exposants + " " + b.exposantsLibelle + ". " +
      b.ceQueCaFinance + " — " + association.nom;
  }

  function formaterEuros(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u202F") + "\u00A0€";
  }

  var Logique = {
    STATUTS: STATUTS,
    LIBELLES_STATUT: LIBELLES_STATUT,
    aujourdhui: aujourdhui,
    ajouterJours: ajouterJours,
    dateEvenement: dateEvenement,
    dateLimite: dateLimite,
    joursJusqua: joursJusqua,
    estEnRetard: estEnRetard,
    estCetteSemaine: estCetteSemaine,
    aSurveiller: aSurveiller,
    prochaineAction: prochaineAction,
    grouperParEcheance: grouperParEcheance,
    statutSuivant: statutSuivant,
    compterFaites: compterFaites,
    placesRestantes: placesRestantes,
    estComplet: estComplet,
    nomPublic: nomPublic,
    nomCourt: nomCourt,
    premiereLettre: premiereLettre,
    personneDe: personneDe,
    nomEntier: nomEntier,
    contactsDe: contactsDe,
    moyensRappel: moyensRappel,
    dejaInscrit: dejaInscrit,
    jourCreneau: jourCreneau,
    momentRappel: momentRappel,
    rappelPossible: rappelPossible,
    retirerInscrit: retirerInscrit,
    evenementDuRetrait: evenementDuRetrait,
    retirerInscriptionsDe: retirerInscriptionsDe,
    rappelsDemandes: rappelsDemandes,
    SORTES_AVIS: SORTES_AVIS,
    aUnContact: aUnContact,
    noterAvis: noterAvis,
    noterDesistement: noterDesistement,
    avisVolontaires: avisVolontaires,
    LIMITES_VOLONTAIRE: LIMITES_VOLONTAIRE,
    analyserContact: analyserContact,
    validerInscription: validerInscription,
    trouverEvenement: trouverEvenement,
    trouverCreneau: trouverCreneau,
    inscrire: inscrire,
    trouverInscription: trouverInscription,
    annuler: annuler,
    estPasse: estPasse,
    dernierJour: dernierJour,
    nomDe: nomDe,
    prenomDe: prenomDe,
    initialeDe: initialeDe,
    evenementsAVenir: evenementsAVenir,
    evenementsPasses: evenementsPasses,
    estReferent: estReferent,
    referentsDe: referentsDe,
    estAPrendre: estAPrendre,
    voitAction: voitAction,
    actionsASurveiller: actionsASurveiller,
    actionsAFaire: actionsAFaire,
    aDesActions: aDesActions,
    LIBELLES_PREPARATION: LIBELLES_PREPARATION,
    etatPreparation: etatPreparation,
    grilleMois: grilleMois,
    memeJour: memeJour,
    evenementsDuMois: evenementsDuMois,
    TEXTE_FONCE: TEXTE_FONCE,
    contraste: contraste,
    melanger: melanger,
    texteSur: texteSur,
    teinteLisible: teinteLisible,
    paletteAssociation: paletteAssociation,
    SURFACE_DOUCE: SURFACE_DOUCE,
    creneauxEnManque: creneauxEnManque,
    compterInscrits: compterInscrits,
    compterPlaces: compterPlaces,
    compterPlacesLibres: compterPlacesLibres,
    appelsAVolontaires: appelsAVolontaires,
    lienEnvoi: lienEnvoi,
    echapperIcs: echapperIcs,
    plierLigneIcs: plierLigneIcs,
    fichierAgenda: fichierAgenda,
    texteBilan: texteBilan,
    formaterEuros: formaterEuros
  };

  racine.Logique = Logique;
  if (typeof module !== "undefined") { module.exports = Logique; }
})(typeof window !== "undefined" ? window : globalThis);
