/*
  Données fictives du prototype : deux groupes d'exemple.
  - « APE Les Coquelicots » : une association (bureau, membres, visiteurs), avec ses événements ;
  - « Foot du jeudi » : un groupe simple (organisateurs, membres), 30 joueurs fictifs.
  Ce fichier se modifie à la main : textes entre guillemets, nombres sans guillemets.
  Les mots de l'interface ne sont pas ici mais dans mots.js.

  Personnes : prénom, nom, contact (téléphone ou e-mail, facultatif, toujours fictif),
  rôle ("bureau", "membre" ou "visiteur" dans une association ; "organisateur" ou "membre"
  dans un groupe simple) et, pour le bureau, une fonction facultative.
  Équipes : un nom et la liste des personnes (par leur identifiant). Dans une association,
  l'équipe « Le bureau » n'est pas écrite ici : elle est formée d'office des personnes du bureau.

  Dates : pour que la démo reste fraîche, les événements à venir sont placés
  « dans N jours » à partir du jour où on ouvre le prototype (dansJours).
  Chaque action indique combien de jours AVANT l'événement elle doit être faite
  (joursAvant : 0 = le jour J, 1 = la veille…).
  leSamedi: true place l'événement au premier samedi à partir de cette date.

  Créneaux : jour (0 = le jour J, -1 = la veille), debut et fin ("HH:MM") servent
  à l'ajout dans l'agenda ; horaire est le texte affiché.
  Postes (demande 020) : ils ne sont pas écrits ici. À l'ouverture, chaque créneau rejoint le poste qui porte son nom
  (titre), créé s'il n'existe pas (js/evenements.js, reprendrePostes). places: 0 fait un créneau fermé.
  Heures : dans « 9 h » ou « 9 h 30 », l'espace est celle qui ne se coupe pas (elle ressemble à une espace ordinaire),
  pour qu'une heure tienne d'un seul morceau en fin de ligne (décision du 2026-11-19, soir). En recopier une existante.
  Un événement passé a une date fixe (date: "AAAA-MM-JJ") et peut avoir un bilan.

  Inscrits (demande 021) : un prénom et un nom inventés (le tableau ne montre que le prénom et la première lettre du nom ; le bureau
  seul lit le nom entier), l'initiale et le contact tels qu'ils étaient saisis avant la 021. Aucun nom réel.
  Un membre qui s'inscrit dans l'appli est noté par l'identifiant de sa fiche (personneId), sans copie de son nom ni de son contact.
  « jeton » est le lien personnel de la personne. C'est un identifiant d'allure aléatoire (24 caractères,
  de 0 à 9 et de a à f), comme ceux que fabrique le prototype : il ne porte ni prénom, ni initiale, ni contact,
  parce qu'il est gardé seul après la suppression de l'événement (décision du 2026-11-19).

  États d'une action (demande 018) : "a-faire" ou "fait". Chaque action porte le jour de sa création (creeeLe, "AAAA-MM-JJ") ;
  une action faite, en plus : qui l'a faite (faitPar, et son nom noté ce jour-là : faitParNom), le jour (faitLe), un commentaire et le
  jour de sa dernière modification (commentaireLe). Ces dates sont d'avant le jour des tests (tests/horloge.js).

  Actions : « referent » est le prénom d'une personne du groupe, tel qu'on l'écrit ici.
  À l'ouverture, chaque action est rattachée à cette personne par son identifiant (referentId) :
  si on la renomme ensuite dans le prototype, elle garde ses actions.
  Une action confiée à une équipe porte « equipeId » (l'identifiant de l'équipe), et le nom de l'équipe dans « referent ».
  Demande 018b : les référents après le premier sont dans « autresReferents », écrits de la même façon ; « exterieur » est un nom libre (la
  mairie, le traiteur, jamais le nom d'une vraie personne) ; sans rien de tout cela, l'action est « À prendre ». « sansDate » : pas de date
  limite ; « reservee » : réservée au bureau.

  Messages (demande 007) : des questions « Qui est partant ? » à différents états, toutes fictives.
  « a » dit à qui la question a été posée ("tous", "gestion" : le bureau ou les organisateurs,
  "equipe", "personnes") ; « destinataires » est la liste des personnes, « oui » et « non » celles
  qui ont répondu. Les dates sont écrites « dans N jours » (un nombre négatif : il y a N jours) :
  creeDansJours, closeDansJours (question close à la main), jourDansJours (rendez-vous),
  avantLeDansJours (réponse avant le). jourSemaine: 4 avance le rendez-vous au jeudi ;
  avantLeJoursAvant: 1 place la date limite la veille du rendez-vous.
  Une question se clôt d'elle-même après sa date limite, à défaut après son rendez-vous.

  Commentaires (demande 008) : sous une question, « commentaires » ; chacun a un numéro d'ordre (n), son auteur, son texte
  (300 caractères au plus), le jour (dansJours) et l'heure. « vus » note, par personne, le numéro du dernier commentaire lu.
  Ce qui serait envoyé (demande 008) : « envois », dans le groupe ; une entrée par notification simulée (nouvelle question,
  relance, commentaire), avec les personnes qui la recevraient (a). Rien n'est envoyé.

  Après une modification, changez le numéro de « version » ci-dessous :
  les téléphones qui ont déjà ouvert la démo repartiront des nouvelles données.
*/
var DONNEES = {
  version: 7,

  // Groupe ouvert au démarrage (changeable dans le menu de démo).
  groupeParDefaut: "coquelicots",

  groupes: [
    {
      id: "coquelicots",
      sorte: "association",
      nom: "APE Les Coquelicots",
      ecole: "École élémentaire des Tilleuls",
      ville: "Saint-Aubin-sur-Loire",
      // Couleur principale (code couleur). Le texte posé dessus
      // et les teintes de lecture sont calculés pour rester lisibles.
      couleur: "#F2613F",
      // Personne simulée au démarrage (changeable dans le menu de démo).
      personneParDefaut: "p-claire",
      personnes: [
        { id: "p-claire", prenom: "Claire", nom: "Morel", contact: "06 00 00 01 01", role: "bureau", fonction: "Présidente" },
        { id: "p-malik", prenom: "Malik", nom: "Benali", contact: "06 00 00 01 02", role: "bureau", fonction: "Trésorier" },
        { id: "p-sophie", prenom: "Sophie", nom: "Lambert", contact: "sophie.demo@exemple.fr", role: "bureau", fonction: "Secrétaire" },
        { id: "p-thomas", prenom: "Thomas", nom: "Girard", contact: "06 00 00 01 04", role: "bureau", fonction: "Vice-président" },
        { id: "p-nadia", prenom: "Nadia", nom: "Haddad", contact: "06 00 00 01 05", role: "bureau" },
        { id: "p-julien", prenom: "Julien", nom: "Petit", contact: "julien.demo@exemple.fr", role: "bureau" },
        { id: "p-karim", prenom: "Karim", nom: "Bouzid", contact: "06 00 00 01 07", role: "membre" },
        { id: "p-elodie", prenom: "Élodie", nom: "Roux", contact: "elodie.demo@exemple.fr", role: "membre" },
        { id: "p-paul", prenom: "Paul", nom: "Tessier", contact: "", role: "membre" },
        { id: "p-aurelie", prenom: "Aurélie", nom: "Fontaine", contact: "06 00 00 01 10", role: "membre" },
        { id: "p-yasmine", prenom: "Yasmine", nom: "Kaci", contact: "06 00 00 01 11", role: "membre" },
        { id: "p-hugo", prenom: "Hugo", nom: "Perrin", contact: "", role: "membre" },
        { id: "p-helene", prenom: "Hélène", nom: "Marchand", contact: "helene.demo@exemple.fr", role: "visiteur" },
        { id: "p-bastien", prenom: "Bastien", nom: "Leroy", contact: "", role: "visiteur" }
      ],
      equipes: [
        { id: "e-buvette", nom: "Buvette", personnes: ["p-malik", "p-nadia", "p-karim", "p-yasmine"] },
        { id: "e-communication", nom: "Communication", personnes: ["p-sophie", "p-julien", "p-elodie"] }
      ],

      // Demande 028 : la fiche de l'association, pour le bureau seul. Tout est inventé, numéros compris.
      cadre: { regime: "loi1901", inscription: "W000000000", siret: "00000000000000", creation: "2009-09-12", derniereAG: "2026-10-02" },
      contacts: [
        { id: "li-mairie", qui: "La mairie", pourquoi: "Prêt de la salle et des tables", joindre: "mairie.demo@exemple.fr", fin: "" },
        { id: "li-assureur", qui: "L'assureur", pourquoi: "", joindre: "01 99 00 00 90", fin: "2027-08-31" }
      ],
      acces: [
        { id: "li-statuts", quoi: "Les statuts signés", ou: "Classeur bleu, au local", detenteur: "Claire Morel" },
        { id: "li-boite", quoi: "La boîte e-mail de l'association", ou: "Carnet du secrétariat", detenteur: "Sophie Lambert" }
      ],

      // Réglage « Les membres peuvent écrire à tout le groupe » : éteint par défaut.
      reglages: { membresToutLeGroupe: false },

      messages: [
        {
          id: "q-ape-lots", sorte: "question", texte: "Qui vient préparer les lots de la tombola ?",
          auteurId: "p-thomas", auteur: "Thomas Girard", creeDansJours: -2,
          a: { sorte: "tous" }, destinataires: ["p-claire", "p-malik", "p-sophie", "p-thomas", "p-nadia", "p-julien", "p-karim", "p-elodie", "p-paul", "p-aurelie", "p-yasmine", "p-hugo", "p-helene", "p-bastien"],
          jourDansJours: 5, heure: "18:30", attendus: 6, avantLeDansJours: 3, evenementId: "marche-noel",
          oui: ["p-thomas", "p-nadia", "p-elodie"], non: ["p-julien", "p-hugo"]
        },
        {
          id: "q-ape-cle", sorte: "question", texte: "Qui peut me prêter la clé du local ?",
          auteurId: "p-karim", auteur: "Karim Bouzid", creeDansJours: -1,
          a: { sorte: "gestion" }, destinataires: ["p-claire", "p-malik", "p-sophie", "p-thomas", "p-nadia", "p-julien"],
          oui: [], non: ["p-julien"]
        },
        {
          id: "q-ape-reunion", sorte: "question", texte: "Qui est partant pour une réunion la semaine prochaine ?",
          auteurId: "p-claire", auteur: "Claire Morel", creeDansJours: -3,
          a: { sorte: "gestion" }, destinataires: ["p-claire", "p-malik", "p-sophie", "p-thomas", "p-nadia", "p-julien"],
          jourDansJours: 8, heure: "20:30", attendus: 4,
          oui: ["p-claire", "p-malik", "p-sophie"], non: ["p-julien"]
        },
        {
          id: "q-ape-buvette", sorte: "question", texte: "Qui peut tenir la buvette le matin ?",
          auteurId: "p-malik", auteur: "Malik Benali", creeDansJours: -1,
          a: { sorte: "equipe", equipeId: "e-buvette", nom: "Buvette" }, destinataires: ["p-malik", "p-nadia", "p-karim", "p-yasmine"],
          attendus: 2, evenementId: "vide-grenier",
          oui: ["p-nadia", "p-yasmine"], non: []
        },
        {
          id: "q-ape-photos", sorte: "question", texte: "Qui a gardé des photos de la fête de l'école ?",
          auteurId: "p-sophie", auteur: "Sophie Lambert", creeDansJours: -20, closeDansJours: -3,
          a: { sorte: "tous" }, destinataires: ["p-claire", "p-malik", "p-sophie", "p-thomas", "p-nadia", "p-julien", "p-karim", "p-elodie", "p-paul", "p-aurelie", "p-yasmine", "p-hugo", "p-helene", "p-bastien"],
          oui: ["p-sophie", "p-karim", "p-aurelie", "p-helene"], non: ["p-claire", "p-thomas", "p-paul"]
        }
      ],

      evenements: [
        {
          id: "vide-grenier",
          titre: "Vide-grenier de l'école",
          dansJours: 21, leSamedi: true,
          lieu: "Salle polyvalente",
          actions: [
            { id: "vg-salle", libelle: "Réserver la salle polyvalente", referent: "Claire", echeance: "6 semaines avant", joursAvant: 42, statut: "fait", creeeLe: "2026-09-28",
              faitPar: "p-claire", faitParNom: "Claire M.", faitLe: "2026-10-14", commentaire: "Clé à retirer au secrétariat la veille, avec un chèque de caution.", commentaireLe: "2026-10-14" },
            { id: "vg-arrete", libelle: "Demander l'arrêté en mairie", referent: "Claire", echeance: "6 semaines avant", joursAvant: 42, statut: "a-faire", creeeLe: "2026-09-28" },
            { id: "vg-directrice", libelle: "Prévenir la directrice et le conseil d'école", referent: "Claire", echeance: "6 semaines avant", joursAvant: 42, statut: "fait", creeeLe: "2026-09-28",
              faitPar: "p-claire", faitParNom: "Claire M.", faitLe: "2026-10-20", commentaire: "D'accord pour la cour et le préau.", commentaireLe: "2026-10-20" },

            { id: "vg-reservations", libelle: "Ouvrir les réservations exposants", referent: "Sophie", echeance: "4 semaines avant", joursAvant: 28, statut: "fait", creeeLe: "2026-09-28",
              faitPar: "p-sophie", faitParNom: "Sophie L.", faitLe: "2026-11-09", commentaire: "18 emplacements.", commentaireLe: "2026-11-09" },
            { id: "vg-tableau", libelle: "Préparer le tableau des volontaires", referent: "Nadia", echeance: "4 semaines avant", joursAvant: 28, statut: "fait", creeeLe: "2026-09-28",
              faitPar: "p-nadia", faitParNom: "Nadia H.", faitLe: "2026-11-12", commentaire: "Repris de l'an dernier.", commentaireLe: "2026-11-12" },
            { id: "vg-affiches", libelle: "Imprimer les affiches", referent: "Julien", echeance: "4 semaines avant", joursAvant: 28, statut: "a-faire", creeeLe: "2026-09-28" },
            { id: "vg-assurance", libelle: "Vérifier l'assurance de l'association", referent: "Malik", echeance: "4 semaines avant", joursAvant: 28, statut: "a-faire", creeeLe: "2026-09-28" },

            { id: "vg-annonce", libelle: "Annoncer le vide-grenier dans le cahier de liaison", referent: "Sophie", echeance: "3 semaines avant", joursAvant: 21, statut: "a-faire", creeeLe: "2026-10-19" },
            { id: "vg-commercants", libelle: "Déposer les affiches chez les commerçants", referent: "Julien", echeance: "3 semaines avant", joursAvant: 17, statut: "a-faire", creeeLe: "2026-10-19" },

            { id: "vg-page", libelle: "Annoncer le vide-grenier sur la page de l'école", equipeId: "e-communication", referent: "Communication", joursAvant: 10, statut: "a-faire", creeeLe: "2026-11-02" },

            { id: "vg-relance", libelle: "Relancer les exposants qui n'ont pas payé", referent: "Sophie", echeance: "2 semaines avant", joursAvant: 14, statut: "a-faire", creeeLe: "2026-09-28" },
            { id: "vg-tables", libelle: "Réserver tables et grilles auprès de la mairie", referent: "Thomas", echeance: "2 semaines avant", joursAvant: 14, statut: "a-faire", creeeLe: "2026-09-28" },
            { id: "vg-plan", libelle: "Faire le plan des emplacements", referent: "Nadia", echeance: "2 semaines avant", joursAvant: 14, statut: "a-faire", creeeLe: "2026-09-28" },

            { id: "vg-boissons", libelle: "Acheter les boissons et les gobelets", referent: "Malik", echeance: "La semaine d'avant", joursAvant: 7, statut: "a-faire", creeeLe: "2026-09-28" },
            { id: "vg-caisse", libelle: "Préparer la caisse et le fond de caisse", referent: "Malik", echeance: "La semaine d'avant", joursAvant: 5, statut: "a-faire", creeeLe: "2026-09-28" },
            { id: "vg-registre", libelle: "Imprimer le registre des exposants", referent: "Sophie", echeance: "La semaine d'avant", joursAvant: 5, statut: "a-faire", creeeLe: "2026-10-19" },

            { id: "vg-cles", libelle: "Récupérer les clés de la salle", referent: "Claire", echeance: "La veille", joursAvant: 1, statut: "a-faire", creeeLe: "2026-09-28" },
            { id: "vg-signaletique", libelle: "Poser le fléchage dans la rue", referent: "Julien", echeance: "La veille", joursAvant: 1, statut: "a-faire", creeeLe: "2026-10-19" },
            { id: "vg-frais", libelle: "Mettre les boissons au frais", referent: "Nadia", echeance: "La veille", joursAvant: 1, statut: "a-faire", creeeLe: "2026-11-02" },
            // Demande 018 : une action confiée à l'équipe Buvette (equipeId), dont Karim, membre, fait partie.
            { id: "vg-buvette", libelle: "Installer la buvette", equipeId: "e-buvette", referent: "Buvette", echeance: "La veille", joursAvant: 1, statut: "a-faire", creeeLe: "2026-11-02" },

            { id: "vg-pliantes", libelle: "Prêter deux tables pliantes", joursAvant: 1, statut: "a-faire", creeeLe: "2026-11-02" },
            { id: "vg-barrieres", libelle: "Prêter les barrières", exterieur: "la mairie", joursAvant: 1, statut: "a-faire", creeeLe: "2026-11-02" },
            { id: "vg-fonds", libelle: "Préparer le fonds de caisse", referent: "Claire", reservee: true, joursAvant: 1, statut: "a-faire", creeeLe: "2026-11-02" },

            { id: "vg-accueil", libelle: "Accueillir les exposants à 7 h", referent: "Thomas", echeance: "Le jour J", joursAvant: 0, statut: "a-faire", creeeLe: "2026-09-28" },
            { id: "vg-signatures", libelle: "Faire signer le registre", referent: "Sophie", echeance: "Le jour J", joursAvant: 0, statut: "a-faire", creeeLe: "2026-09-28" },
            { id: "vg-comptage", libelle: "Compter la caisse à deux", referent: "Malik", echeance: "Le jour J", joursAvant: 0, statut: "a-faire", creeeLe: "2026-09-28" },
            { id: "vg-rendre", libelle: "Ranger et rendre la salle", referent: "Claire", echeance: "Le jour J", joursAvant: 0, statut: "a-faire", creeeLe: "2026-09-28" },
            { id: "vg-centrale", libelle: "Tenir la caisse centrale", referent: "Malik", autresReferents: [{ referent: "Nadia" }], joursAvant: 0, statut: "a-faire", creeeLe: "2026-11-02" },

            { id: "vg-local", libelle: "Faire le point sur le matériel du local", referent: "Sophie", sansDate: true, joursAvant: 0, statut: "a-faire", creeeLe: "2026-11-02" }
          ],
          creneaux: [
            { id: "vg-installation", jour: -1, debut: "18:00", fin: "20:00", titre: "Installation de la salle", horaire: "La veille, 18 h – 20 h", places: 6, inscrits: [
              { prenom: "Karim", nom: "Benali", initiale: "B", contact: "06 00 00 00 01", jeton: "ab0045b9747d6f750fb92f39" },
              { prenom: "Élodie", nom: "Roux", initiale: "R", contact: "elodie.demo@exemple.fr", jeton: "7a1c0c4de505d47c9dadde24" },
              { prenom: "Paul", nom: "Tessier", initiale: "T", contact: "06 00 00 00 02", jeton: "d4f7e329e02854f7ba5000e0" },
              { prenom: "Inès", nom: "Marchetti", initiale: "M", contact: "06 00 00 00 03", jeton: "681df3cd669e0983e3c79024" },
              { prenom: "Marc", nom: "Lefort", initiale: "L", contact: "marc.demo@exemple.fr", jeton: "29071d208c1e9d2a19253ce9" },
              { prenom: "Aurélie", nom: "Fontaine", initiale: "F", contact: "06 00 00 00 04", jeton: "9ec8dc23191c595ce9d8ba23" }
            ] },
            { id: "vg-accueil-exposants", jour: 0, debut: "07:00", fin: "09:00", titre: "Accueil des exposants", horaire: "7 h – 9 h", places: 4, inscrits: [
              { prenom: "Yasmine", nom: "Kaci", initiale: "K", contact: "06 00 00 00 05", jeton: "cb31c931990d8bc1e642df14" },
              { prenom: "Hugo", nom: "Perrin", initiale: "P", contact: "hugo.demo@exemple.fr", jeton: "f58c6794d1a4529bfb90e950" },
              { prenom: "Camille", nom: "Dumas", initiale: "D", contact: "06 00 00 00 06", jeton: "5d73af17b34f9a659f8ace13" }
            ] },
            { id: "vg-buvette-matin", jour: 0, debut: "09:00", fin: "12:00", titre: "Buvette", horaire: "9 h – 12 h", places: 3, inscrits: [
              { prenom: "Fatou", nom: "Sarr", initiale: "S", contact: "06 00 00 00 07", jeton: "33a741d058a66489ecc0cdbb" }
            ] },
            { id: "vg-buvette-midi", jour: 0, debut: "12:00", fin: "15:00", titre: "Buvette", horaire: "12 h – 15 h", places: 3, inscrits: [] },
            // Demande 020 : un créneau fermé (0 place), seulement dans les données d'exemple jusqu'à la 020b : la buvette s'arrête pendant la tombola.
            { id: "vg-buvette-fermee", jour: 0, debut: "15:00", fin: "17:00", titre: "Buvette", horaire: "15 h – 17 h", places: 0, inscrits: [] },
            { id: "vg-gateaux-matin", jour: 0, debut: "09:00", fin: "13:00", titre: "Stand gâteaux", horaire: "9 h – 13 h", places: 2, inscrits: [
              { prenom: "Léonie", nom: "Garnier", initiale: "G", contact: "06 00 00 00 08", jeton: "4ea32513bd2a37227d607ffd" },
              { prenom: "Romain", nom: "Vasseur", initiale: "V", contact: "romain.demo@exemple.fr", jeton: "dfbf7af060446603dc5095b3" }
            ] },
            { id: "vg-gateaux-aprem", jour: 0, debut: "13:00", fin: "17:00", titre: "Stand gâteaux", horaire: "13 h – 17 h", places: 2, inscrits: [] },
            { id: "vg-rangement", jour: 0, debut: "17:00", fin: "19:00", titre: "Rangement", horaire: "17 h – 19 h", places: 6, inscrits: [
              { prenom: "Damien", nom: "Colas", initiale: "C", contact: "06 00 00 00 09", jeton: "0fd3e924961983f672e31dac" }
            ] },
            { id: "vg-gateau-maison", jour: 0, debut: "07:30", fin: "09:00", titre: "Apporter un gâteau maison", horaire: "Le matin, avant 9 h", places: 10, inscrits: [
              { prenom: "Sarah", nom: "Nicolas", initiale: "N", contact: "06 00 00 00 10", jeton: "599a6056014790c8bbce5320" },
              { prenom: "Lucas", nom: "Aubert", initiale: "A", contact: "06 00 00 00 11", jeton: "1e429ea5384637c739dcd9f5" },
              { prenom: "Manon", nom: "Jacquet", initiale: "J", contact: "manon.demo@exemple.fr", jeton: "89ccf79c3d37574b12be5816" },
              { prenom: "Olivier", nom: "Hamon", initiale: "H", contact: "06 00 00 00 12", jeton: "16ccc0f2d88269155a2cf3ac" }
            ] }
          ]
        },

        {
          id: "marche-noel",
          titre: "Marché de Noël",
          dansJours: 33, leSamedi: true,
          lieu: "Préau de l'école",
          actions: [
            { id: "mn-preau", libelle: "Réserver le préau auprès de la directrice", referent: "Claire", echeance: "6 semaines avant", joursAvant: 42, statut: "fait", creeeLe: "2026-10-05",
              faitPar: "p-claire", faitParNom: "Claire M.", faitLe: "2026-11-03", commentaire: "Préau libre dès le début de l'après-midi.", commentaireLe: "2026-11-03" },
            { id: "mn-sapins", libelle: "Commander les sapins", referent: "Thomas", echeance: "6 semaines avant", joursAvant: 42, statut: "fait", creeeLe: "2026-10-05",
              faitPar: "p-thomas", faitParNom: "Thomas G.", faitLe: "2026-11-10", commentaire: "40 sapins, livrés la veille.", commentaireLe: "2026-11-10" },
            { id: "mn-bricoleurs", libelle: "Lancer l'appel aux parents bricoleurs", referent: "Nadia", echeance: "4 semaines avant", joursAvant: 32, statut: "a-faire", creeeLe: "2026-10-05" },
            { id: "mn-createurs", libelle: "Recenser les créateurs du quartier", referent: "Sophie", echeance: "3 semaines avant", joursAvant: 21, statut: "a-faire", creeeLe: "2026-10-05" },
            { id: "mn-vin", libelle: "Acheter le jus de pomme chaud et les gobelets", referent: "Malik", echeance: "La semaine d'avant", joursAvant: 7, statut: "a-faire", creeeLe: "2026-10-05" }
          ],
          creneaux: []
        },

        {
          id: "kermesse",
          titre: "Kermesse",
          dansJours: 215, leSamedi: true,
          lieu: "Cour de l'école",
          actions: [
            { id: "km-date", libelle: "Caler la date avec l'équipe enseignante", referent: "Claire", echeance: "4 mois avant", joursAvant: 120, statut: "a-faire", creeeLe: "2026-10-12" },
            { id: "km-lots", libelle: "Demander des lots aux commerçants", referent: "Julien", echeance: "2 mois avant", joursAvant: 60, statut: "a-faire", creeeLe: "2026-10-12" }
          ],
          creneaux: []
        },

        {
          id: "fete-ecole",
          titre: "Fête de l'école",
          date: "2026-06-20",
          lieu: "Cour de l'école",
          actions: [
            { id: "fe-stands", libelle: "Répartir les stands entre les classes", referent: "Nadia", echeance: "1 mois avant", joursAvant: 30, statut: "fait", creeeLe: "2026-04-27",
              faitPar: "p-nadia", faitParNom: "Nadia H.", faitLe: "2026-05-18", commentaire: "12 stands, un par classe et deux pour l'association.", commentaireLe: "2026-05-18" },
            { id: "fe-lots", libelle: "Collecter les lots de la tombola", referent: "Julien", echeance: "2 semaines avant", joursAvant: 14, statut: "fait", creeeLe: "2026-04-27",
              faitPar: "p-julien", faitParNom: "Julien P.", faitLe: "2026-06-04", commentaire: "Penser à remercier la boulangerie et le fleuriste.", commentaireLe: "2026-06-04" },
            { id: "fe-buvette", libelle: "Acheter les boissons de la buvette", referent: "Malik", echeance: "La semaine d'avant", joursAvant: 5, statut: "fait", creeeLe: "2026-04-27",
              faitPar: "p-malik", faitParNom: "Malik B.", faitLe: "2026-06-15", commentaire: "Prévoir plus d'eau l'an prochain.", commentaireLe: "2026-06-15" },
            { id: "fe-caisse", libelle: "Compter la caisse à deux", referent: "Malik", echeance: "Le jour J", joursAvant: 0, statut: "fait", creeeLe: "2026-04-27",
              faitPar: "p-malik", faitParNom: "Malik B.", faitLe: "2026-06-20", commentaire: "À deux, en vingt minutes.", commentaireLe: "2026-06-20" }
          ],
          creneaux: [],
          bilan: {
            benevoles: 34,
            heures: 96,
            recetteBuvette: 1248,
            exposants: 18,
            exposantsLibelle: "exposants au troc des enfants",
            ceQueCaFinance: "Grâce à vous, la sortie au planétarium des CM1-CM2 est payée."
          }
        }
      ]
    },

    {
      id: "foot-jeudi",
      sorte: "simple",
      nom: "Foot du jeudi",
      couleur: "#16A34A",
      personneParDefaut: "j-samir-ouali",
      personnes: [
        { id: "j-samir-ouali", prenom: "Samir", nom: "Ouali", contact: "06 00 00 02 01", role: "organisateur" },
        { id: "j-lucie-bernard", prenom: "Lucie", nom: "Bernard", contact: "lucie.demo@exemple.fr", role: "organisateur" },
        { id: "j-antoine-robin", prenom: "Antoine", nom: "Robin", contact: "", role: "membre" },
        { id: "j-mehdi-saidi", prenom: "Mehdi", nom: "Saïdi", contact: "06 00 00 02 04", role: "membre" },
        { id: "j-kevin-lefevre", prenom: "Kevin", nom: "Lefèvre", contact: "kevin.demo@exemple.fr", role: "membre" },
        { id: "j-sebastien-gauthier", prenom: "Sébastien", nom: "Gauthier", contact: "", role: "membre" },
        { id: "j-nicolas-faure", prenom: "Nicolas", nom: "Faure", contact: "06 00 00 02 07", role: "membre" },
        { id: "j-rachid-amrani", prenom: "Rachid", nom: "Amrani", contact: "rachid.demo@exemple.fr", role: "membre" },
        { id: "j-damien-colin", prenom: "Damien", nom: "Colin", contact: "", role: "membre" },
        { id: "j-jeremy-vidal", prenom: "Jérémy", nom: "Vidal", contact: "06 00 00 02 10", role: "membre" },
        { id: "j-alexandre-roche", prenom: "Alexandre", nom: "Roche", contact: "alexandre.demo@exemple.fr", role: "membre" },
        { id: "j-mamadou-diallo", prenom: "Mamadou", nom: "Diallo", contact: "", role: "membre" },
        { id: "j-florian-marie", prenom: "Florian", nom: "Marie", contact: "06 00 00 02 13", role: "membre" },
        { id: "j-youssef-cherif", prenom: "Youssef", nom: "Chérif", contact: "youssef.demo@exemple.fr", role: "membre" },
        { id: "j-maxime-brun", prenom: "Maxime", nom: "Brun", contact: "", role: "membre" },
        { id: "j-vincent-perret", prenom: "Vincent", nom: "Perret", contact: "06 00 00 02 16", role: "membre" },
        { id: "j-ibrahim-toure", prenom: "Ibrahim", nom: "Touré", contact: "ibrahim.demo@exemple.fr", role: "membre" },
        { id: "j-cedric-blanc", prenom: "Cédric", nom: "Blanc", contact: "", role: "membre" },
        { id: "j-julie-mercier", prenom: "Julie", nom: "Mercier", contact: "06 00 00 02 19", role: "membre" },
        { id: "j-romain-dupuis", prenom: "Romain", nom: "Dupuis", contact: "romain.demo@exemple.fr", role: "membre" },
        { id: "j-anthony-lopez", prenom: "Anthony", nom: "Lopez", contact: "", role: "membre" },
        { id: "j-bruno-guerin", prenom: "Bruno", nom: "Guérin", contact: "06 00 00 02 22", role: "membre" },
        { id: "j-thibault-muller", prenom: "Thibault", nom: "Muller", contact: "thibault.demo@exemple.fr", role: "membre" },
        { id: "j-karim-mansouri", prenom: "Karim", nom: "Mansouri", contact: "", role: "membre" },
        { id: "j-laurent-barbier", prenom: "Laurent", nom: "Barbier", contact: "06 00 00 02 25", role: "membre" },
        { id: "j-hamza-belkacem", prenom: "Hamza", nom: "Belkacem", contact: "hamza.demo@exemple.fr", role: "membre" },
        { id: "j-olivier-renaud", prenom: "Olivier", nom: "Renaud", contact: "", role: "membre" },
        { id: "j-pierre-arnaud", prenom: "Pierre", nom: "Arnaud", contact: "06 00 00 02 28", role: "membre" },
        { id: "j-david-meunier", prenom: "David", nom: "Meunier", contact: "david.demo@exemple.fr", role: "membre" },
        { id: "j-aissa-ndiaye", prenom: "Aïssa", nom: "Ndiaye", contact: "", role: "membre" }
      ],
      equipes: [
        { id: "e-jaunes", nom: "Chasubles jaunes", personnes: ["j-samir-ouali", "j-antoine-robin", "j-kevin-lefevre", "j-nicolas-faure", "j-damien-colin", "j-alexandre-roche", "j-florian-marie", "j-maxime-brun", "j-ibrahim-toure", "j-julie-mercier"] },
        { id: "e-bleues", nom: "Chasubles bleues", personnes: ["j-lucie-bernard", "j-mehdi-saidi", "j-sebastien-gauthier", "j-rachid-amrani", "j-jeremy-vidal", "j-mamadou-diallo", "j-youssef-cherif", "j-vincent-perret", "j-cedric-blanc", "j-romain-dupuis"] }
      ],

      // Réglage « Les membres peuvent écrire à tout le groupe » : éteint par défaut.
      reglages: { membresToutLeGroupe: false },

      messages: [
        {
          id: "q-foot-jeudi", sorte: "question", texte: "Qui pour jouer jeudi 20 h ?",
          auteurId: "j-lucie-bernard", auteur: "Lucie Bernard", creeDansJours: -1,
          a: { sorte: "tous" }, destinataires: ["j-samir-ouali", "j-lucie-bernard", "j-antoine-robin", "j-mehdi-saidi", "j-kevin-lefevre", "j-sebastien-gauthier", "j-nicolas-faure", "j-rachid-amrani", "j-damien-colin", "j-jeremy-vidal", "j-alexandre-roche", "j-mamadou-diallo", "j-florian-marie", "j-youssef-cherif", "j-maxime-brun", "j-vincent-perret", "j-ibrahim-toure", "j-cedric-blanc", "j-julie-mercier", "j-romain-dupuis", "j-anthony-lopez", "j-bruno-guerin", "j-thibault-muller", "j-karim-mansouri", "j-laurent-barbier", "j-hamza-belkacem", "j-olivier-renaud", "j-pierre-arnaud", "j-david-meunier", "j-aissa-ndiaye"],
          jourDansJours: 1, jourSemaine: 4, heure: "20:00", attendus: 10, avantLeJoursAvant: 1,
          oui: ["j-lucie-bernard", "j-antoine-robin", "j-mehdi-saidi", "j-kevin-lefevre", "j-nicolas-faure", "j-rachid-amrani", "j-julie-mercier", "j-hamza-belkacem"],
          non: ["j-damien-colin", "j-florian-marie", "j-olivier-renaud"],
          commentaires: [
            { id: "c-foot-retard", n: 1, auteurId: "j-mehdi-saidi", auteur: "Mehdi Saïdi", texte: "Je viens mais j'arrive à 20 h 15.", dansJours: -1, heure: "18:40" },
            { id: "c-foot-chasubles", n: 2, auteurId: "j-antoine-robin", auteur: "Antoine Robin", texte: "Qui amène les chasubles ?", dansJours: -1, heure: "19:05" }
          ],
          dernierCommentaire: 2,
          // Lucie, qui a posé la question, a déjà lu le premier commentaire.
          vus: { "j-lucie-bernard": 1, "j-mehdi-saidi": 1, "j-antoine-robin": 2 }
        },
        {
          id: "q-foot-tournoi", sorte: "question", texte: "Qui est partant pour inscrire le groupe au tournoi du printemps ?",
          auteurId: "j-antoine-robin", auteur: "Antoine Robin", creeDansJours: -2,
          a: { sorte: "gestion" }, destinataires: ["j-samir-ouali", "j-lucie-bernard"],
          oui: [], non: []
        },
        {
          id: "q-foot-chasubles", sorte: "question", texte: "Qui peut laver les chasubles ce mois-ci ?",
          auteurId: "j-samir-ouali", auteur: "Samir Ouali", creeDansJours: -4,
          a: { sorte: "equipe", equipeId: "e-jaunes", nom: "Chasubles jaunes" }, destinataires: ["j-samir-ouali", "j-antoine-robin", "j-kevin-lefevre", "j-nicolas-faure", "j-damien-colin", "j-alexandre-roche", "j-florian-marie", "j-maxime-brun", "j-ibrahim-toure", "j-julie-mercier"],
          attendus: 2,
          oui: ["j-antoine-robin"], non: ["j-samir-ouali", "j-maxime-brun"]
        },
        {
          id: "q-foot-repas", sorte: "question", texte: "Qui vient au repas de fin d'année ?",
          auteurId: "j-samir-ouali", auteur: "Samir Ouali", creeDansJours: -5,
          a: { sorte: "equipe", equipeId: "e-bleues", nom: "Chasubles bleues" }, destinataires: ["j-lucie-bernard", "j-mehdi-saidi", "j-sebastien-gauthier", "j-rachid-amrani", "j-jeremy-vidal", "j-mamadou-diallo", "j-youssef-cherif", "j-vincent-perret", "j-cedric-blanc", "j-romain-dupuis"],
          jourDansJours: 12, heure: "19:30", attendus: 5,
          oui: ["j-lucie-bernard", "j-mehdi-saidi", "j-rachid-amrani", "j-jeremy-vidal", "j-cedric-blanc"], non: ["j-romain-dupuis"]
        },
        {
          id: "q-foot-retour", sorte: "question", texte: "Qui peut me ramener après le match ?",
          auteurId: "j-lucie-bernard", auteur: "Lucie Bernard", creeDansJours: -1,
          a: { sorte: "personnes" }, destinataires: ["j-mehdi-saidi", "j-rachid-amrani", "j-youssef-cherif"],
          oui: ["j-mehdi-saidi"], non: []
        },
        {
          id: "q-foot-dernier", sorte: "question", texte: "Qui jouait jeudi dernier ?",
          auteurId: "j-samir-ouali", auteur: "Samir Ouali", creeDansJours: -9,
          a: { sorte: "tous" }, destinataires: ["j-samir-ouali", "j-lucie-bernard", "j-antoine-robin", "j-mehdi-saidi", "j-kevin-lefevre", "j-sebastien-gauthier", "j-nicolas-faure", "j-rachid-amrani", "j-damien-colin", "j-jeremy-vidal", "j-alexandre-roche", "j-mamadou-diallo", "j-florian-marie", "j-youssef-cherif", "j-maxime-brun", "j-vincent-perret", "j-ibrahim-toure", "j-cedric-blanc", "j-julie-mercier", "j-romain-dupuis", "j-anthony-lopez", "j-bruno-guerin", "j-thibault-muller", "j-karim-mansouri", "j-laurent-barbier", "j-hamza-belkacem", "j-olivier-renaud", "j-pierre-arnaud", "j-david-meunier", "j-aissa-ndiaye"],
          // « Jeudi dernier » : le dernier jeudi avant aujourd'hui, quel que soit le jour où l'on ouvre la démo
          // (il y a sept jours, avancé jusqu'au jeudi : de sept jours à un jour avant aujourd'hui).
          jourDansJours: -7, jourSemaine: 4, heure: "20:00", attendus: 10,
          oui: ["j-samir-ouali", "j-lucie-bernard", "j-antoine-robin", "j-mehdi-saidi", "j-kevin-lefevre", "j-sebastien-gauthier", "j-nicolas-faure", "j-rachid-amrani", "j-jeremy-vidal", "j-julie-mercier"],
          non: ["j-damien-colin", "j-mamadou-diallo", "j-bruno-guerin", "j-pierre-arnaud"]
        }
      ],

      // Ce qui serait envoyé (demande 008) : rien n'est envoyé, le menu Démo montre ces notifications simulées.
      envois: [
        { id: "n-foot-repas", sorte: "question", messageId: "q-foot-repas", de: "Samir", dansJours: -5, heure: "12:15",
          a: ["j-lucie-bernard", "j-mehdi-saidi", "j-sebastien-gauthier", "j-rachid-amrani", "j-jeremy-vidal", "j-mamadou-diallo", "j-youssef-cherif", "j-vincent-perret", "j-cedric-blanc", "j-romain-dupuis"] },
        { id: "n-foot-jeudi", sorte: "question", messageId: "q-foot-jeudi", de: "Lucie", dansJours: -1, heure: "18:02",
          a: ["j-samir-ouali", "j-antoine-robin", "j-mehdi-saidi", "j-kevin-lefevre", "j-sebastien-gauthier", "j-nicolas-faure", "j-rachid-amrani", "j-damien-colin", "j-jeremy-vidal", "j-alexandre-roche", "j-mamadou-diallo", "j-florian-marie", "j-youssef-cherif", "j-maxime-brun", "j-vincent-perret", "j-ibrahim-toure", "j-cedric-blanc", "j-julie-mercier", "j-romain-dupuis", "j-anthony-lopez", "j-bruno-guerin", "j-thibault-muller", "j-karim-mansouri", "j-laurent-barbier", "j-hamza-belkacem", "j-olivier-renaud", "j-pierre-arnaud", "j-david-meunier", "j-aissa-ndiaye"] },
        { id: "n-foot-retard", sorte: "commentaire", messageId: "q-foot-jeudi", de: "Mehdi", dansJours: -1, heure: "18:40",
          a: ["j-lucie-bernard"], commentaireId: "c-foot-retard", commentaire: "Je viens mais j'arrive à 20 h 15." },
        { id: "n-foot-chasubles", sorte: "commentaire", messageId: "q-foot-jeudi", de: "Antoine", dansJours: -1, heure: "19:05",
          a: ["j-lucie-bernard"], commentaireId: "c-foot-chasubles", commentaire: "Qui amène les chasubles ?" },
        { id: "n-foot-relance", sorte: "relance", messageId: "q-foot-jeudi", de: "Lucie", dansJours: -1, heure: "21:30",
          a: ["j-samir-ouali", "j-sebastien-gauthier", "j-jeremy-vidal", "j-alexandre-roche", "j-mamadou-diallo", "j-youssef-cherif", "j-maxime-brun", "j-vincent-perret", "j-ibrahim-toure", "j-cedric-blanc", "j-romain-dupuis", "j-anthony-lopez", "j-bruno-guerin", "j-thibault-muller", "j-karim-mansouri", "j-laurent-barbier", "j-pierre-arnaud", "j-david-meunier", "j-aissa-ndiaye"] }
      ]
    },

    // Grand vert, 2ᵉ passe (demande du 6 déc.) : la kermesse de la maquette (Design/explorations/05-grand-vert.html), dans une troisième
    // association d'exemple, celle de la maquette. Elle n'est pas dans l'APE Les Coquelicots : les règles de logique.js lisent la liste
    // des événements à venir de cette APE (logique.test.js, « événements à venir et passés »), et ces tests ne se modifient pas.
    // Au jour des tests, la kermesse est le samedi 19 juin 2027, de 14 h à 18 h : 7 postes, 14 places prises sur 22. recettesPrevues :
    // les recettes prévues de chaque poste, par son nom, lues du bureau seul. Tout est inventé.
    {
      id: "tilleuls",
      sorte: "association",
      nom: "APE de l'école des Tilleuls",
      ville: "Saint-Aubin-sur-Loire",
      couleur: "#2563EB",
      personneParDefaut: "t-claire",
      personnes: [
        { id: "t-claire", prenom: "Claire", nom: "Dubois", contact: "06 00 00 02 01", role: "bureau", fonction: "Présidente" },
        { id: "t-sophie", prenom: "Sophie", nom: "Martin", contact: "sophie.tilleuls@exemple.fr", role: "bureau", fonction: "Secrétaire" },
        { id: "t-remi", prenom: "Rémi", nom: "Caron", contact: "06 00 00 02 03", role: "membre" },
        { id: "t-louise", prenom: "Louise", nom: "Petit", contact: "", role: "visiteur" }
      ],
      equipes: [],
      reglages: { membresToutLeGroupe: false },
      // Quelques questions, comme dans les deux autres groupes : deux attendent Claire, une est complète, une ne lui est pas adressée,
      // une est terminée.
      messages: [
        {
          id: "t-q-barnums", sorte: "question", texte: "Qui est partant pour monter les barnums ?",
          auteurId: "t-sophie", auteur: "Sophie Martin", creeDansJours: -2,
          a: { sorte: "tous" }, destinataires: ["t-claire", "t-sophie", "t-remi", "t-louise"],
          jourDansJours: 5, heure: "18:30", attendus: 3, avantLeDansJours: 3, evenementId: "kermesse-juin",
          oui: ["t-sophie"], non: []
        },
        {
          id: "t-q-caisse", sorte: "question", texte: "Qui peut garder la caisse de la tombola ?",
          auteurId: "t-remi", auteur: "Rémi Caron", creeDansJours: -1,
          a: { sorte: "gestion" }, destinataires: ["t-claire", "t-sophie"],
          oui: [], non: []
        },
        {
          id: "t-q-reunion", sorte: "question", texte: "Qui est partant pour une réunion la semaine prochaine ?",
          auteurId: "t-claire", auteur: "Claire Dubois", creeDansJours: -3,
          a: { sorte: "gestion" }, destinataires: ["t-claire", "t-sophie"],
          jourDansJours: 8, heure: "20:30", attendus: 2,
          oui: ["t-claire", "t-sophie"], non: []
        },
        {
          id: "t-q-frites", sorte: "question", texte: "Qui peut tenir les frites ?",
          auteurId: "t-sophie", auteur: "Sophie Martin", creeDansJours: -1,
          a: { sorte: "personnes" }, destinataires: ["t-sophie", "t-remi"],
          oui: ["t-remi"], non: []
        },
        {
          id: "t-q-photos", sorte: "question", texte: "Qui a gardé des photos de la dernière kermesse ?",
          auteurId: "t-sophie", auteur: "Sophie Martin", creeDansJours: -20, closeDansJours: -3,
          a: { sorte: "tous" }, destinataires: ["t-claire", "t-sophie", "t-remi", "t-louise"],
          oui: ["t-sophie", "t-remi"], non: ["t-claire"]
        }
      ],
      evenements: [
        {
          id: "kermesse-juin",
          titre: "Kermesse",
          dansJours: 208, leSamedi: true,
          debut: "14:00", fin: "18:00",
          lieu: "Cour de l'école",
          recettesPrevues: { "Crêpes": 220, "Buvette": 320, "Frites": 260, "Sandwichs": 150, "Chamboule-tout": 60, "Tombola": 150, "Gâteaux": 80 },
          actions: [
            { id: "kt-devis", libelle: "Valider le devis du château gonflable", referent: "Claire", echeance: "3 semaines avant", joursAvant: 22, statut: "a-faire", creeeLe: "2026-10-15" },
            { id: "kt-lots", libelle: "Commander les lots de la tombola", referent: "Claire", echeance: "1 mois avant", joursAvant: 30, statut: "a-faire", creeeLe: "2026-10-15" },
            { id: "kt-barnums", libelle: "Réserver les barnums auprès de la mairie", referent: "Sophie", echeance: "1 mois avant", joursAvant: 30, statut: "a-faire", creeeLe: "2026-10-15" }
          ],
          creneaux: [
            { id: "km-crepes-1", jour: 0, debut: "14:00", fin: "16:00", titre: "Crêpes", horaire: "14 h – 16 h", places: 2, inscrits: [
              { prenom: "Chloé", nom: "Morin", initiale: "M", contact: "06 00 00 00 13", jeton: "63855ca3fa6d3606193204de" },
              { prenom: "Gabriel", nom: "Leroux", initiale: "L", contact: "gabriel.demo@exemple.fr", jeton: "8eb9a676f62ec50d4dd3c2f8" }
            ] },
            { id: "km-crepes-2", jour: 0, debut: "16:00", fin: "18:00", titre: "Crêpes", horaire: "16 h – 18 h", places: 2, inscrits: [
              { prenom: "Amina", nom: "Benoit", initiale: "B", contact: "06 00 00 00 14", jeton: "66ee08437a430ca3dca23cc9" },
              { prenom: "Théo", nom: "Garcia", initiale: "G", contact: "06 00 00 00 15", jeton: "a7a563db3120ef71f13f3db3" }
            ] },
            { id: "km-buvette-1", jour: 0, debut: "14:00", fin: "16:00", titre: "Buvette", horaire: "14 h – 16 h", places: 2, inscrits: [
              { prenom: "Lina", nom: "Moreau", initiale: "M", contact: "06 00 00 00 16", jeton: "0e3b84be106f0b1d90867002" }
            ] },
            { id: "km-buvette-2", jour: 0, debut: "16:00", fin: "18:00", titre: "Buvette", horaire: "16 h – 18 h", places: 2, inscrits: [
              { prenom: "Yanis", nom: "Faure", initiale: "F", contact: "yanis.demo@exemple.fr", jeton: "ddc819384adac2d3cbac624a" }
            ] },
            { id: "km-frites-1", jour: 0, debut: "14:00", fin: "16:00", titre: "Frites", horaire: "14 h – 16 h", places: 2, inscrits: [
              { prenom: "Julie", nom: "Blanc", initiale: "B", contact: "06 00 00 00 17", jeton: "126c247dc33e87d871acd4af" },
              { prenom: "Mehdi", nom: "Roussel", initiale: "R", contact: "06 00 00 00 18", jeton: "0d8f5ec2b29b5974c7665acb" }
            ] },
            { id: "km-frites-2", jour: 0, debut: "16:00", fin: "18:00", titre: "Frites", horaire: "16 h – 18 h", places: 2, inscrits: [
              { prenom: "Zoé", nom: "Lambin", initiale: "L", contact: "06 00 00 00 19", jeton: "c4a238752b119e8b9d9878ff" }
            ] },
            { id: "km-sandwichs-1", jour: 0, debut: "14:00", fin: "16:00", titre: "Sandwichs", horaire: "14 h – 16 h", places: 1, inscrits: [
              { prenom: "Nora", nom: "Picard", initiale: "P", contact: "nora.demo@exemple.fr", jeton: "fd02799f993866d30f8cd61e" }
            ] },
            { id: "km-sandwichs-2", jour: 0, debut: "16:00", fin: "18:00", titre: "Sandwichs", horaire: "16 h – 18 h", places: 1, inscrits: [
              { prenom: "Simon", nom: "Hervé", initiale: "H", contact: "06 00 00 00 20", jeton: "15d8892ca638226507d8898e" }
            ] },
            { id: "km-chamboule", jour: 0, debut: "14:00", fin: "16:00", titre: "Chamboule-tout", horaire: "14 h – 16 h", places: 2, inscrits: [
              { prenom: "Clara", nom: "Vidal", initiale: "V", contact: "06 00 00 00 21", jeton: "5926865efdd31d4d38d48bda" }
            ] },
            { id: "km-tombola-1", jour: 0, debut: "14:00", fin: "16:00", titre: "Tombola", horaire: "14 h – 16 h", places: 2, inscrits: [
              { prenom: "Adam", nom: "Meunier", initiale: "M", contact: "06 00 00 00 22", jeton: "1d76e270a60576456b55596f" }
            ] },
            { id: "km-tombola-2", jour: 0, debut: "16:00", fin: "18:00", titre: "Tombola", horaire: "16 h – 18 h", places: 2, inscrits: [] },
            { id: "km-gateaux", jour: 0, debut: "14:00", fin: "16:00", titre: "Gâteaux", horaire: "14 h – 16 h", places: 2, inscrits: [
              { prenom: "Emma", nom: "Royer", initiale: "R", contact: "emma.demo@exemple.fr", jeton: "a16f8e30c2fbddd3aee5e318" }
            ] }
          ]
        }
      ]
    }
  ]
};

if (typeof module !== "undefined") { module.exports = DONNEES; }
