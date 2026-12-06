/*
  Les mots de l'interface, en un seul endroit (décision du 2026-11-18) :
  pour changer un mot, on change une ligne ici, rien d'autre.

  Trois listes :
  - commun : les mêmes mots pour toutes les sortes de groupe ;
  - simple : un groupe simple (organisateurs, membres). Ne jamais y écrire
    les mots du bureau, des événements ni des volontaires ;
  - association : une association (bureau, membres, visiteurs).
  Un mot cherché dans « simple » ou « association » est pris dans « commun » s'il n'y est pas.
  {nom}, {n}… sont remplacés au moment de l'affichage.

  Demande 005 : seuls les nouveaux écrans (groupes, personnes, équipes, démo) et les mots
  qui changent selon la sorte de groupe sont ici. Les autres textes des écrans d'événements
  restent pour l'instant dans js/app.js (liste dans docs/recette/005-groupes-personnes-equipes.md).
  Demande 006 : tous les mots de la création d'un événement, de ses actions et de ses créneaux
  sont dans la liste « association ».
  Demande 006b : les mots pour modifier, supprimer et refaire un événement sont dans la liste « association ».
  Demande 007 : tous les mots des messages commencent par « msg » ; ils sont dans la liste commune,
  sauf ceux qui nomment le bureau, les organisateurs ou un événement.
  Demande 008 : les mots des commentaires (msgCom…), de leur notification (msgNotifCom…), de la pastille du menu
  (msgPastille…) et de l'écran Démo « Ce qui serait envoyé » (msgDemo…) sont dans la liste commune ;
  « Prochains rendez-vous » (msgAccueilRendezVous) est dans la liste du groupe simple.
  Demande 009 : les mots de l'idée et de l'info sont dans la liste commune ; ceux qui nomment le bureau ou les organisateurs
  (msgIdeeAussiGestion, msgAEtGestion), les exemples (msgChampIdeeAide, msgChampInfoAide) et tout ce qui touche à l'événement
  né d'une idée (msgIdeeEnEvenement, msgIdeeDevenueEvenement, msgEvenementVientIdee…) sont dans la liste de chaque sorte de groupe.
  Demande 010 : les mots de la réponse par lien (msgLien…) sont tous dans la liste commune ; aucun ne nomme le bureau, un événement
  ni un coup de main. Les tournures de la page des parents y sont reprises mot pour mot, sous des clés neuves : les écrans des
  coups de main gardent leurs textes.
  Demande 016 : deux phrases pour l'ordinateur (ordi…), celle des messages dans la liste commune, celle des événements dans la liste
  « association ».
  Demande 017 : les boutons de la fenêtre de confirmation (fenetre…, msgComFenetre…, msgLienFenetre…), dans la liste commune sauf
  ceux des actions et des créneaux ; les ajouts de la page Charte (charteFinition) ; les quatre textes du bloc « Mes actions à faire »
  de l'accueil (accueil…), dans la liste « association ».
*/
var MOTS = {
  commun: {
    // Menu et haut d'écran
    ongletAccueil: "Accueil",
    ongletMessages: "Messages",
    ongletEvenements: "Événements",
    lienAide: "Aide",
    bonjour: "Bonjour {prenom}",
    vous: "(vous)",
    revenirAccueil: "Revenir à l'accueil",

    // Rôles : leur nom, et comment on les compte (un, plusieurs)
    roles: {
      organisateur: { nom: "Organisateur", compte: ["{n} organisateur", "{n} organisateurs"] },
      bureau: { nom: "Bureau", compte: ["{n} au bureau", "{n} au bureau"] },
      membre: { nom: "Membre", compte: ["{n} membre", "{n} membres"] },
      visiteur: { nom: "Visiteur", compte: ["{n} visiteur", "{n} visiteurs"] }
    },

    // Personnes
    personnes: "Personnes",
    nPersonnes: ["{n} personne", "{n} personnes"],
    ajouterUnePersonne: "Ajouter une personne",
    ajouterLaPersonne: "Ajouter la personne",
    enregistrerLesChangements: "Enregistrer les changements",
    retirerLaPersonne: "Retirer cette personne",
    // Demande 017 (ergonomie, ligne 6) : la phrase ne dit plus « la perdront », faux pour Thomas.
    confirmerRetrait: "Retirer {nom} de la liste ? Cette personne quittera aussi ses équipes.",
    personneAjoutee: "{nom} est dans la liste. Ajoutez la suivante, ou revenez à la liste.",
    personneModifiee: "Changements enregistrés pour {nom}.",
    personneRetiree: "{nom} ne fait plus partie du groupe.",
    voirLaListe: "Revenir à la liste",
    champPrenom: "Prénom",
    champNom: "Nom (facultatif)",
    champContact: "Téléphone ou e-mail (facultatif)",
    champRole: "Rôle",
    erreurPrenomVide: "Indiquez le prénom.",
    erreurTropLong: "C'est un peu long : 40 lettres au plus.",
    // Demande 020b (journal du 2026-12-02) : le téléphone d'une personne du groupe accepte aussi un numéro en +.
    erreurContact: "Indiquez un numéro de téléphone (10 chiffres, ou + pour un numéro étranger) ou une adresse e-mail, ou laissez vide.",
    erreurRole: "Choisissez un rôle.",
    equipesDeLaPersonne: "Équipes : {liste}",
    aucuneEquipePersonne: "Aucune équipe",
    personneIntrouvable: "Cette personne n'est plus dans la liste.",

    // Équipes
    equipes: "Équipes",
    nEquipes: ["{n} équipe", "{n} équipes"],
    creerUneEquipe: "Créer une équipe",
    creerLEquipe: "Créer l'équipe",
    enregistrerLEquipe: "Enregistrer l'équipe",
    supprimerLEquipe: "Supprimer cette équipe",
    confirmerSuppressionEquipe: "Supprimer l'équipe « {nom} » ? Les personnes restent dans la liste.",
    equipeCreee: "L'équipe « {nom} » est créée.",
    equipeModifiee: "L'équipe « {nom} » est enregistrée.",
    equipeSupprimee: "L'équipe « {nom} » est supprimée.",
    champNomEquipe: "Nom de l'équipe",
    champMembresEquipe: "Qui en fait partie ?",
    erreurNomEquipeVide: "Indiquez le nom de l'équipe.",
    aucuneEquipe: "Aucune équipe pour l'instant.",
    aucuneEquipeAide: "Une équipe, c'est un nom et quelques personnes.",
    equipeVide: "Personne dans cette équipe pour l'instant.",
    equipeIntrouvable: "Cette équipe n'existe plus.",
    etAutres: "et {n} autres",

    // Accueil d'un groupe sans événements
    accueilMesEquipes: "Mes équipes",
    accueilAucuneEquipe: "Vous n'êtes dans aucune équipe.",
    accueilPersonnes: "Personnes",

    // ---------- Demande 007 : demander qui est partant ----------

    // Écran « Messages »
    msgTitre: "Messages",
    msgListeARepondre: "À répondre",
    msgListeEnCours: "En cours",
    msgListeTermines: "Terminés",
    msgVoirAutres: ["Voir {n} autre message", "Voir les {n} autres messages"],
    msgDemander: "Demander qui est partant",
    msgDe: "De {prenom}",
    msgDeVous: "De vous",
    msgVide: "Aucun message pour l'instant.",
    msgVideAide: "Posez une question : chacun répond Oui ou Non.",
    msgRienARepondre: "Rien à répondre.",
    msgRienEnCours: "Aucun message en cours.",
    msgRienTermine: "Aucun message terminé.",

    // Nouvelle question
    msgChampQuestion: "Votre question",
    msgCompteCaracteres: "{n} sur 80",
    msgChampAQui: "À qui ?",
    msgAToutLeGroupe: "Tout le groupe",
    msgAPersonnes: "Des personnes choisies",
    msgAMemesPersonnes: "Les mêmes personnes",
    msgAvecCompte: "{nom} · {compte}",
    msgPersonnesCompte: "{n} sur 10",
    // Demande 007d : « Quand ? » est le seul titre affiché au-dessus du jour et de l'heure, hors du repli.
    msgQuand: "Quand ?",
    msgOptions: "Ajouter une date ou un nombre de Oui",
    // Depuis la 007d, « Jour du rendez-vous » et « Heure » nomment la grille et la ligne pour les lecteurs d'écran, sans être affichés.
    msgChampJour: "Jour du rendez-vous",
    // Demande 007d : la grille des jours commence par « Aujourd'hui » et « Demain », puis cinq jours nommés.
    msgJourAujourdhui: "Aujourd'hui",
    msgJourDemain: "Demain",
    // Demande 007b : les sept prochains jours, nommés (« jeudi 26 »), puis « Autre date » ; les heures courantes, puis « Autre heure ».
    // Entre le jour et son numéro, comme dans une heure, l'espace est celle qui ne se coupe pas en fin de ligne.
    msgJourNomme: "{jour} {numero}",
    msgJourAutre: "Autre date",
    msgChampHeure: "Heure",
    msgHeuresCourantes: ["18:00", "19:00", "20:00", "21:00"],
    msgHeureAutre: "Autre heure",
    msgChampAttendus: "Nombre de Oui attendus",
    msgChampAvantLe: "Réponse avant le",
    msgEnvoyer: "Envoyer la question",
    msgErreurQuestionVide: "Écrivez votre question.",
    msgErreurQuestionLongue: "La question tient en 80 caractères au plus.",
    msgErreurAQui: "Choisissez à qui poser la question.",
    msgErreurPersonneAucune: "Cochez au moins une personne.",
    msgErreurDixPersonnes: "Dix personnes au plus.",
    msgErreurHeureSansJour: "Indiquez aussi le jour du rendez-vous.",
    msgErreurDatePassee: "Cette date est déjà passée.",
    msgErreurAvantLe: "La réponse doit arriver avant le rendez-vous.",
    msgErreurAttendus: "Indiquez un nombre, 1 au moins.",
    msgErreurAttendusTrop: "C'est plus de Oui qu'il n'y a de personnes ({n}).",

    // Ce qui serait envoyé, ce qui serait relancé (le prototype n'envoie rien)
    msgEnvoiTitre: "Ce qui serait envoyé",
    msgEnvoiTexte: ["Ce prototype n'envoie rien. {n} personne recevrait ce message :", "Ce prototype n'envoie rien. {n} personnes recevraient ce message :"],
    msgRelanceTitre: "Ce qui serait relancé",
    msgRelanceTexte: [
      "Ce prototype n'envoie rien. {n} personne n'a pas encore répondu et recevrait ce message :",
      "Ce prototype n'envoie rien. {n} personnes n'ont pas encore répondu et recevraient ce message :"
    ],
    msgNotifEntete: "{groupe} · {prenom} demande :",
    msgNotifRelanceEntete: "{groupe} · Rappel de {prenom} :",
    msgNotifAvantLe: "Réponse attendue avant le {date}",
    msgNotifFin: "Répondez Oui ou Non dans MonAsso.",
    msgNotifRelanceFin: "Vous n'avez pas encore répondu. Répondez Oui ou Non dans MonAsso.",
    msgVoirLaQuestion: "Voir la question",

    // Le message
    msgRetourMessages: "Messages",
    msgDeLe: "De {nom} · le {date}",
    msgA: "À : {destinataires}",
    msgRendezVous: "Rendez-vous : {quand}",
    msgDateHeure: "{date} à {heure}",
    msgAvantLe: "Réponse avant le {date}",
    msgOui: "Oui",
    msgNon: "Non",
    msgVotreReponse: "Vous avez répondu {reponse}.",
    msgChangerAide: "Touchez l'autre bouton pour changer d'avis.",
    msgSansReponse: "Vous n'avez pas répondu.",
    msgCompteurAttendus: ["{oui} Oui sur {n} attendu", "{oui} Oui sur {n} attendus"],
    msgCompteur: "{oui} Oui",
    msgComplet: "Complet",
    msgListePasRepondu: "Pas encore répondu",
    msgListeOuiVide: "Personne n'a encore dit Oui.",
    msgListeNonVide: "Personne n'a dit Non.",
    msgListePasReponduVide: "Tout le monde a répondu.",
    msgAjouterAgenda: "Ajouter à mon agenda",
    msgRelancer: "Relancer ceux qui n'ont pas répondu",
    msgClore: "Clore la question",
    msgConfirmerClore: "Clore la question ? Plus personne ne pourra répondre ni changer d'avis.",
    msgRefaire: "Refaire cette question",
    msgClose: "Close",
    msgCloseLe: "Question close le {date}. Les réponses ne changent plus.",
    msgIntrouvable: "Ce message n'existe pas, ou ne vous est pas adressé.",

    // Accueil : le bloc « À répondre »
    msgReponseEnregistree: "Vous avez répondu {reponse} à « {question} ».",
    msgChangerDAvis: "Changer d'avis",
    // Demande 009 : le bloc peut montrer une idée ou une info ; le texte change, pas la clé.
    msgAccueilAutres: ["et {n} autre message", "et {n} autres messages"],

    // Calendrier
    msgVoirCalendrier: "Voir le calendrier",
    msgCalendrierTitre: "Calendrier",
    msgRendezVousTitre: "Rendez-vous",
    msgLegendeRendezVous: "une question avec une date",
    msgAucunRendezVous: "Aucun rendez-vous à venir.",
    msgAucunRendezVousAide: "Ajoutez une date à une question : elle apparaîtra ici.",

    // ---------- Demande 008 : commentaires, pastille du menu, ce qui serait envoyé ----------

    // Les commentaires, sous le message. Couples : un, plusieurs.
    msgComTitre: "Commentaires",
    msgComVoirAnciens: ["Voir {n} commentaire plus ancien", "Voir les {n} commentaires plus anciens"],
    msgComSigne: "{nom} · le {quand}",
    msgComChamp: "Votre commentaire",
    // Le compteur d'un texte de 300 caractères : la même clé sert à la demande 009 (décision du 2026-11-19).
    msgCompteCaracteres300: "{n} sur 300",
    msgComPublier: "Publier le commentaire",
    msgComPublie: "Commentaire publié.",
    msgComSupprimer: "Supprimer ce commentaire",
    msgComSupprimerLecture: "Supprimer le commentaire de {nom}, du {quand}",
    msgComConfirmerSupprimer: "Supprimer ce commentaire ? Il disparaîtra pour tout le monde.",
    msgComSupprime: "Commentaire supprimé.",
    msgComNouveaux: ["{n} nouveau commentaire", "{n} nouveaux commentaires"],
    msgComVide: "Aucun commentaire pour l'instant.",
    msgComErreurVide: "Écrivez votre commentaire.",
    msgComErreurLong: "Un commentaire tient en 300 caractères au plus.",
    // Essai 5 de la demande 016 (journal du 2026-11-25) : clore, retenir ou classer est refusé tant qu'un commentaire est en cours de frappe
    msgComPublierDAbord: "Publiez ou effacez d'abord votre commentaire.",
    msgComClos: "Ce message est clos : on ne peut plus commenter.",
    msgComErreurSupprimer: "Vous ne pouvez supprimer que vos commentaires.",

    // La pastille sur l'entrée « Messages » du menu : un nombre de 1 à 9, puis « 9+ » ; le nom lu de l'onglet.
    msgPastilleLecture: ["Messages, {n} message à répondre", "Messages, {n} messages à répondre"],
    msgPastilleMax: "9+",

    // Démo › « Voir ce qui serait envoyé » (le titre de l'écran est msgEnvoiTitre)
    msgDemoEnvoisTexte: "Ce prototype n'envoie rien. Voici ce qui serait parti dans ce groupe, le plus récent d'abord.",
    msgDemoSorteQuestion: "Nouvelle question",
    msgDemoSorteRelance: "Relance",
    msgDemoSorteCommentaire: "Commentaire",
    msgDemoQuand: "le {quand}",
    msgDemoVoirAnciennes: ["Voir {n} notification plus ancienne", "Voir les {n} notifications plus anciennes"],
    msgDemoComSupprime: "Commentaire supprimé depuis.",
    // Correction du 2026-12-03 (verdict de Yoann) : l'écran vide ne parle plus des seules questions (un créneau fermé y écrit aussi une
    // entrée) ; la phrase d'aide msgDemoVideAide est retirée.
    msgDemoVide: "Rien n'a encore été envoyé.",

    // La notification d'un commentaire, pour l'auteur du message seul
    msgNotifComEntete: "{groupe} · {prenom} a commenté votre message :",
    msgNotifComCitation: "« {commentaire} »",
    msgNotifComFin: "Lisez les commentaires dans MonAsso.",

    // ---------- Demande 009 : lancer une idée, donner une info ----------
    // Le choix « Écrire un message » : trois entrées, pas une de plus.
    msgEcrire: "Écrire un message",
    msgChoixTitre: "Écrire un message",
    msgLancerIdee: "Lancer une idée",
    msgDonnerInfo: "Donner une info",
    msgChoixQuestionAide: "Chacun répond Oui ou Non.",
    msgChoixIdeeAide: "Chacun peut dire Bonne idée.",
    msgChoixInfoAide: "Chacun répond Vu.",
    // Le mot de sorte, écrit sur chaque ligne et au-dessus du titre du message
    msgSorteQuestion: "Question",
    msgSorteIdee: "Idée",
    msgSorteInfo: "Info",
    // Nouvelle idée
    msgChampIdee: "Votre idée",
    msgIdeeExplication: "Ajouter une explication",
    msgChampExplication: "Explication (facultatif)",
    msgEnvoyerIdee: "Envoyer l'idée",
    msgVoirLIdee: "Voir l'idée",
    msgNotifIdeeEntete: "{groupe} · {prenom} lance une idée :",
    msgNotifIdeeFin: "Dites « Bonne idée » dans MonAsso.",
    // L'idée
    msgBonneIdee: "Bonne idée",
    msgIdeeVotreReponse: "Vous avez dit Bonne idée.",
    msgIdeeRetirer: "Retirer ma réponse",
    msgIdeeCompteur: "{n} Bonne idée",
    msgIdeeCompteurZero: "Personne n'a encore dit Bonne idée.",
    msgListeDestinataires: "Destinataires",
    msgIdeeRetenir: "Retenir l'idée",
    msgIdeeClasser: "Classer l'idée",
    msgIdeeRetenue: "Retenue",
    msgIdeeClassee: "Classée",
    msgIdeeRetenueLe: "Idée retenue le {date}.",
    msgIdeeClasseeLe: "Idée classée le {date}. Elle reste lisible dans « Terminés ».",
    msgNotifIdeeRetenueEntete: "{groupe} · {prenom} a retenu votre idée :",
    msgNotifIdeeClasseeEntete: "{groupe} · {prenom} a classé votre idée :",
    msgNotifIdeeDecisionFin: "Retrouvez-la dans « Terminés », dans MonAsso.",
    msgDemoSorteIdee: "Nouvelle idée",
    msgDemoSorteInfo: "Nouvelle info",
    msgDemoSorteIdeeRetenue: "Idée retenue",
    msgDemoSorteIdeeClassee: "Idée classée",
    // Nouvelle info
    msgChampInfo: "Votre info",
    msgEnvoyerInfo: "Envoyer l'info",
    msgVoirLInfo: "Voir l'info",
    msgNotifInfoEntete: "{groupe} · Info de {prenom} :",
    msgNotifInfoFin: "Touchez « Vu » dans MonAsso.",
    msgNotifInfoRelanceFin: "Vous n'avez pas encore vu cette info. Touchez « Vu » dans MonAsso.",
    // L'info
    msgVu: "Vu",
    msgInfoVotreReponse: "Vous avez vu cette info.",
    msgInfoCompteur: ["{n} sur {total} a vu", "{n} sur {total} ont vu"],
    msgInfoCompteurZero: "Personne n'a encore vu, sur {total}.",
    msgInfoToutVu: "Tout le monde a vu.",
    msgInfoListeVu: "Ont vu",
    msgInfoListePasVu: "N'ont pas encore vu",
    msgInfoListeVuVide: "Personne n'a encore vu.",
    msgInfoRelancer: "Relancer ceux qui n'ont pas vu",
    msgInfoRelanceTexte: [
      "Ce prototype n'envoie rien. {n} personne n'a pas encore vu cette info et recevrait ce message :",
      "Ce prototype n'envoie rien. {n} personnes n'ont pas encore vu cette info et recevraient ce message :"
    ],
    msgInfoClore: "Clore l'info",
    msgInfoConfirmerClore: "Clore l'info ? Elle passera dans « Terminés » et ne sera plus relancée.",
    msgInfoCloseLe: "Info close le {date}.",
    // Erreurs des écrans « Nouvelle idée » et « Nouvelle info »
    msgErreurIdeeVide: "Écrivez votre idée.",
    msgErreurIdeeLongue: "L'idée tient en 80 caractères au plus.",
    msgErreur300: "300 caractères au plus.",
    msgErreurInfoVide: "Écrivez votre info.",
    msgErreurAQuiEnvoyer: "Choisissez à qui l'envoyer.",

    // Page Charte : les exemples de la demande 009 (tous inertes)
    charteIdeeInfo: {
      titre: "Idée et info : le bouton de réponse seul, le texte sur plusieurs lignes",
      avant: "Avant la réponse",
      apres: "Après « Bonne idée »",
      ligne: "Une ligne de liste : le mot de sorte, puis l'état",
      idee: "Un goûter après le match ?",
      ideeClassee: "Changer de terrain en hiver ?",
      de: "Lucie",
      compte: 3,
      texte: "Un texte saisi sur plusieurs lignes",
      explication: "On partage les frais.\nChacun amène un gâteau ou une boisson.",
      info: "Jeudi, on joue sur le terrain du haut.\nRendez-vous à 19\u00A0h\u00A045 devant le portail."
    },

    // Page Charte : les exemples de la demande 008 (zone de saisie, lien sous un commentaire, pastille du menu, lignes d'un bloc)
    charteCommentaires: {
      titre: "Commentaires",
      commentaire: "Je viens mais j'arrive à 20\u00A0h\u00A015.",
      nom: "Mehdi Saïdi",
      quand: "17 novembre à 18\u00A0h\u00A040",
      saisie: "Qui amène les chasubles ?",
      pastille: "Pastille du menu",
      pastilleNombres: [2, 12],
      lignes: "Lignes dans un bloc",
      lignesTitre: "Prochains rendez-vous",
      rendezVous: [
        ["jeudi 19 novembre à 20\u00A0h", "Qui pour jouer jeudi 20\u00A0h ?", "8 Oui sur 10 attendus"],
        ["mardi 1 décembre à 19\u00A0h\u00A030", "Qui vient au repas de fin d'année ?", "5 Oui sur 5 attendus"]
      ]
    },

    // Réglage, sur la page du groupe
    msgReglageTitre: "Messages",
    msgReglageToutLeGroupe: "Les membres peuvent écrire à tout le groupe",
    msgReglageAllume: "Allumé",
    msgReglageEteint: "Éteint",
    msgReglageEnregistre: "Réglage enregistré.",

    // Page Charte : la paire de réponse, seule exception à « un seul bouton principal »
    // Demande 018 (journal du 2026-12-03) : ce qui se touche, ce qui se lit.
    charteRegleToucher: "Ce qui se touche porte un trait, un soulignement ou un chevron, et fait 44\u00A0px au moins\u00A0; une étiquette n'en porte aucun.",
    charteReglePaire: "Seule exception : la paire « Oui » / « Non » d'un message. Aucun autre bouton principal sur le même écran.",
    chartePaire: {
      titre: "Paire de réponse",
      avant: "Avant la réponse",
      apresOui: "Après « Oui »",
      apresNon: "Après « Non »",
      bloc: "Bloc « À répondre » de l'accueil",
      question: "Qui pour jouer jeudi 20 h ?",
      de: "Samir",
      rendezVous: "jeudi à 20 h",
      autres: 2
    },

    // ---------- Demande 010 : répondre par lien, sans compte ----------

    // Sur le message, pour ceux qui gèrent la question
    msgLienTitre: "Faire répondre par lien",
    msgLienTexte: "Pour les personnes qui n'ont pas MonAsso : elles répondent Oui ou Non avec ce lien, sans créer de compte.",
    msgLienCopier: "Copier le lien",
    msgLienCopie: "Lien copié.",
    msgLienCopieImpossible: "Copie impossible ici : appuyez longuement sur le lien pour le copier.",
    msgLienAfficherQr: "Afficher le QR code",
    msgLienMasquerQr: "Masquer le QR code",
    msgLienQrTexte: "Faites scanner ce QR code : il ouvre la page de réponse.",
    // \u00A0 est une espace insécable : les deux-points ne passent jamais seuls à la ligne (corrections du 1er déc. 2026, demande 020).
    msgLienQrPrototype: "Dans ce prototype, le QR code est un dessin\u00A0: il ne se scanne pas.",
    msgLienPartager: "Partager le lien",
    msgLienPartageTexte: "Répondez Oui ou Non ici, sans créer de compte : {lien}",
    msgLienPartageImpossible: "Partage impossible ici : copiez le lien.",

    // La page ouverte par le lien : la réponse, puis le prénom
    msgLienSansCompte: "Pas besoin de compte.",
    msgLienCompletAide: "Le nombre de Oui attendus est atteint. Vous pouvez encore répondre.",
    msgLienVousRepondez: "Vous répondez {reponse}.",
    msgLienChampPrenom: "Votre prénom",
    msgLienChampInitiale: "Première lettre de votre nom",
    msgLienChampInitialeAide: "Par exemple D pour Dupont.",
    msgLienVisible: "Votre prénom et cette lettre ne sont montrés qu'aux personnes qui s'occupent de cette question. Aucun téléphone ni e-mail n'est demandé.",
    msgLienEnvoyer: "Envoyer ma réponse",
    msgLienErreurPrenom: "Indiquez votre prénom.",
    msgLienErreurPrenomLong: "Ce prénom est un peu long : 40 lettres au plus.",
    msgLienErreurInitiale: "Indiquez la première lettre de votre nom.",
    msgLienErreurClose: "Cette question vient d'être close. Votre réponse n'a pas été enregistrée.",
    msgLienInconnu: "Ce lien ne mène à aucune question.",
    msgLienInconnuAide: "Vérifiez le lien, ou redemandez-le à la personne qui vous l'a envoyé.",
    msgLienClose: "Cette question est close. On ne peut plus répondre.",

    // Ma réponse : le lien personnel
    msgLienNote: "C'est noté, {prenom}.",
    msgLienMaReponse: "Votre réponse",
    msgLienNomPublic: "Votre réponse est notée au nom de « {nom} ».",
    msgLienAgendaAide: "L'agenda garde aussi votre lien pour changer d'avis.",
    msgLienAgendaRetirer: "Si vous l'aviez ajouté à votre agenda, pensez à l'en retirer.",
    msgLienGarderTitre: "Pour changer d'avis plus tard",
    msgLienGarderTexte: "Rouvrez le lien reçu sur ce téléphone : votre réponse sera là. Ou gardez votre lien personnel.",
    msgLienCopierLeMien: "Copier mon lien",
    msgLienAutrePersonne: "Répondre pour une autre personne",
    msgLienReponseInconnue: "Ce lien ne mène à aucune réponse.",
    msgLienReponseRetiree: "Votre réponse a été retirée. Elle ne compte plus. Pour en savoir plus, demandez à la personne qui vous a envoyé le lien.",

    // Dans les listes « Oui » et « Non » du message. Entre le nom et le point, l'espace est celle qui ne se coupe pas :
    // le point n'est jamais seul en début de ligne.
    msgLienParLien: "{nom}\u00A0· par lien",
    msgLienNombreParLien: ["{n} réponse par lien", "{n} réponses par lien"],
    msgLienRetirer: "Retirer cette réponse",
    msgLienConfirmerRetrait: "Retirer la réponse de {nom} ? Elle ne comptera plus, et ne pourra pas revenir depuis le même téléphone.",
    msgLienRetiree: "La réponse de {nom} est retirée.",
    msgLienDejaRetiree: "Cette réponse a déjà été retirée.",

    // Démo › « Voir en invité », sans question ouverte
    msgLienDemoAucune: "Aucune question ouverte dans ce groupe.",
    msgLienDemoAucuneAide: "Posez-en une dans « Messages », puis revenez ici.",

    // Page Charte : le partage par lien (R1), le QR code de 200 px (N15), la page ouverte par lien (R2)
    charteLien: {
      titre: "Réponse par lien",
      partage: "Partage par lien. Sur l'écran d'un message, les trois boutons sont à contour : « Copier le lien » n'est plein que si l'écran n'a aucun autre bouton principal.",
      lien: "https://exemple.fr/#reponse/3f9a…",
      page: "Page ouverte par lien : ni menu du bas, ni « Aide », ni retour vers l'application.",
      groupe: "Les amis du jeudi",
      question: "Qui vient jeudi ?",
      lienPersonnel: "https://exemple.fr/#ma-reponse/7c2e…"
    },

    // Page du groupe
    apparence: "Apparence",
    apparenceTexte: "Couleurs, tailles de texte et composants de l'application.",
    voirLaCharte: "Voir la charte graphique",
    demonstration: "Démonstration",
    demonstrationTexte: "Efface ce qui a été saisi pendant les essais et remet les données d'origine.",
    reinitialiser: "Réinitialiser la démo",
    confirmerReinitialiser: "Remettre la démo comme au départ ? Les groupes créés et ce qui a été saisi seront effacés.",

    // Aide
    aideTitre: "Aide",
    aideSousTitre: "Les questions les plus fréquentes",
    aideAutre: "Une autre question ?",

    // Menu de démonstration (outil du testeur, ouvert à tous les rôles)
    demo: {
      etiquette: "Prototype de test",
      bouton: "Démo",
      changerDeGroupe: "Changer de groupe",
      changerDePersonne: "Changer de personne",
      creerUnGroupe: "Créer un groupe",
      // Demande 010 : la page publique d'une question ouverte
      voirEnInvite: "Voir en invité",
      voirEspaceParent: "Voir l'espace parent (vide-grenier)",
      // Demande 008 : les notifications simulées, avec leur texte
      voirEnvois: "Voir ce qui serait envoyé",
      enregistrerMonEssai: "Enregistrer mon essai",
      ouvrirUnEssai: "Ouvrir un essai",
      retourEspace: "Revenir à l'application"
    },
    avertissementPrototype: "Prototype de test : n'entrez pas de vraies coordonnées.",

    // Démo › Créer un groupe
    creerGroupeTitre: "Créer un groupe",
    creerGroupeSousTitre: "Pour essayer votre propre cas",
    champNomGroupe: "Nom du groupe",
    champNomGroupeAide: "Par exemple : APE de l'école Jules-Verne, Foot du mardi.",
    champSorte: "Sorte de groupe",
    sortes: {
      simple: ["Groupe simple", "Des organisateurs et des membres. Par exemple une équipe de sport."],
      association: ["Association", "Un groupe avec des modules en plus. Par exemple une APE."]
    },
    champCouleur: "Couleur",
    champVotrePrenom: "Votre prénom",
    champVotrePrenomAide: "Vous pourrez ensuite ajouter les autres personnes.",
    creerLeGroupe: "Créer le groupe",
    erreurNomGroupeVide: "Indiquez le nom du groupe.",
    erreurNomGroupeLong: "C'est un peu long : 60 lettres au plus.",
    groupeCree: "Le groupe « {nom} » est créé. Ajoutez maintenant les personnes.",
    // Les huit couleurs proposées (nom affiché, code couleur).
    couleurs: [
      ["Corail", "#F2613F"], ["Bleu", "#2563EB"], ["Vert", "#16A34A"], ["Violet", "#7C3AED"],
      ["Jaune", "#FACC15"], ["Rose", "#DB2777"], ["Turquoise", "#0891B2"], ["Ardoise", "#475569"]
    ],

    // Démo › Enregistrer mon essai
    enregistrerTitre: "Enregistrer mon essai",
    enregistrerTexte: "Un fichier garde tous vos groupes, personnes et équipes. Envoyez-le-vous par e-mail ou par message, puis ouvrez-le sur un autre téléphone avec « Ouvrir un essai ».",
    enregistrerContenu: "Ce téléphone contient {groupes} et {personnes}.",
    nGroupes: ["{n} groupe", "{n} groupes"],
    enregistrerBouton: "Enregistrer mon essai",
    envoyerBouton: "Envoyer mon essai",
    essaiEnregistre: "Fichier « {nom} » enregistré dans vos téléchargements.",
    essaiEnvoiImpossible: "Envoi impossible ici : enregistrez le fichier, puis joignez-le à un message.",

    // Démo › Ouvrir un essai
    ouvrirTitre: "Ouvrir un essai",
    ouvrirTexte: "Choisissez le fichier reçu. Il remplace tout ce qui est sur ce téléphone.",
    choisirFichier: "Choisir le fichier de l'essai",
    // Demande 017 (ergonomie, ligne 8) : la phrase dit ce qui sera effacé, et comment l'éviter.
    confirmerOuvrir: "Ouvrir l'essai « {nom} » ? Les groupes et tout ce qui a été saisi sur ce téléphone seront effacés. Pour les garder, annulez et enregistrez d'abord votre essai.",
    essaiOuvert: "Essai ouvert : {groupes}, {personnes}.",
    essaiIllisible: "Ce fichier n'est pas un essai MonAsso. Choisissez le fichier enregistré avec « Enregistrer mon essai ».",
    // Demande 007c (journal du 2026-11-19) : la phrase de Yoann, mot pour mot.
    essaiAncien: "Cet essai vient d'une version précédente et ne peut plus être ouvert.",

    // Charte (page interne)
    charteExempleSecondaire: "Inviter un membre",
    // Exemples de formulaire de la page Charte : les mêmes pour toutes les sortes de groupe.
    charteFormulaire: {
      champ: "Nom de l'équipe",
      champAide: "Par exemple : Les verts.",
      date: "Date",
      heure: "Heure de début",
      court: "Combien de personnes ?",
      erreurChamp: "Prénom",
      erreur: "Indiquez le prénom.",
      choix: "Pour quand ?",
      choixOptions: ["Le jour même", "La veille"],
      replie: "Qui s'en occupe ?",
      replieOptions: ["Vous (Claire)", "Malik", "Sophie"],
      messageOk: "L'équipe « Les verts » est créée.",
      lienBouton: "Revenir à la liste",
      lienBoutonAlerte: "Supprimer cette équipe",
      // La ligne grise de cet exemple (charteLigneOuvre) est propre à chaque sorte de groupe.
      actionLibelle: "Acheter les serviettes en papier"
    },

    // Exemples de la page Charte ajoutés par la demande 006b : confirmation d'une suppression, état qui se lit sans se toucher (son libellé,
    // charteEtatLecture, est propre à chaque sorte de groupe).
    charteSuppression: {
      quoi: "Vous allez supprimer l'équipe «\u00A0Les verts\u00A0».",
      definitif: "On ne peut pas revenir en arrière.",
      bouton: "Supprimer l'équipe",
      actionLectureMeta: "Une étiquette\u00A0: elle ne se touche pas"
    },

    // Pages d'erreur
    pageIntrouvable: "Cette page n'existe pas.",
    pageIntrouvableAide: "Le lien est peut-être incomplet.",

    // Demande 016, à l'ordinateur : la colonne de droite tant qu'aucun message n'est choisi dans la liste
    ordiChoisirMessage: "Choisissez un message dans la liste.",

    // Demande 017 : la fenêtre de confirmation de l'appli (ergonomie, « Fenêtre de confirmation »). La phrase de chaque fenêtre
    // garde sa clé (confirmer…) ; le bouton qui confirme reprend le verbe de la phrase et nomme l'objet ; « Annuler » pour toutes.
    // Trois boutons reprennent un mot existant : msgClore, msgInfoClore, reinitialiser. Ceux des actions et des créneaux sont dans
    // la liste « association ».
    fenetreAnnuler: "Annuler",
    msgComFenetreSupprimer: "Supprimer le commentaire",
    fenetreRetirerPersonne: "Retirer la personne",
    fenetreSupprimerEquipe: "Supprimer l'équipe",
    fenetreOuvrirEssai: "Ouvrir l'essai",
    msgLienFenetreRetirer: "Retirer la réponse",
    // Demande 020 : le bouton seul de la fenêtre des cases d'un créneau ; le partage du tableau des volontaires.
    fenetreFermer: "Fermer",
    envoyerSurWhatsapp: "Envoyer sur WhatsApp",

    // Demande 017 : ce que la page Charte ajoute (direction artistique, point 9). Les mêmes pour toutes les sortes de groupe.
    charteFinition: {
      regleSouligne: "Souligné : un lien posé dans une phrase. Chevron : ce qui s'ouvre, vers la droite pour un autre écran, vers le bas sur place.",
      regleMouvements: "Mouvements courts, de 150 à 200 ms, à l'ouverture d'un détail, à la réponse et à la clôture. Aucun quand le téléphone demande de réduire les animations.",
      principaleTexte: "Liens et mot de sorte des cartes : {blanc} sur blanc, {fond} sur le fond, {pale} sur la teinte pâle, {douce} sur une carte terminée",
      contour: "Contour",
      contourDetail: "Champs, boutons secondaires, cases : {blanc} sur blanc, {fond} sur le fond, {douce} sur une carte terminée",
      voile: "Voile",
      voileDetail: "Derrière la fenêtre de confirmation. La fenêtre blanche sur le voile : {ratio}",
      textes: [
        ["Titre de page", "32 px, 700"],
        ["Titre de section", "20 px, 600"],
        ["Titre de carte", "17 px, 600"],
        ["Texte courant : phrases simples, mots du quotidien.", "17 px, 400"],
        ["Texte secondaire", "16 px, 400, le minimum"]
      ],
      contoursTitre: "Contours et ombres",
      contoursPrincipal: "Le bouton principal : une ombre douce, le seul bouton qui en a une.",
      contoursSecondaire: "Le bouton secondaire : un contour gris fin.",
      contoursCarte: "Une carte : un bord clair et une ombre légère.",
      carteExemple: "Un résumé posé sur une carte",
      champRepos: "Champ au repos",
      champActif: "Champ actif",
      champErreur: "Champ en erreur",
      champErreurPhrase: "Indiquez le prénom.",
      chevronsTitre: "Chevrons",
      chevronCarte: "Vers la droite : ouvre un autre écran.",
      chevronCarteTitre: "Une carte qui s'ouvre",
      chevronRepli: "Vers le bas : déplie sur place ; vers le haut : replie.",
      repliFerme: "Un repli fermé",
      repliOuvert: "Un repli ouvert",
      repliCorps: "Ce qui était replié.",
      chevronRetour: "Vers la gauche : revient en arrière. Le lien de suite garde la couleur du groupe.",
      retour: "Messages",
      lienSuite: "Voir le détail",
      fenetreTitre: "Fenêtre de confirmation",
      fenetreTexte: "Au téléphone, collée en bas de l'écran ; à l'ordinateur, au centre. La phrase, puis le bouton qui confirme, puis « Annuler ». Rouge quand le geste efface, à la couleur du groupe sinon.",
      fenetreEquipe: "Les verts",
      carteDenseTitre: "Carte d'un message",
      // Essai 2 (direction artistique, B1) : la phrase dit aussi l'écart propre à la liste des messages. Mots à valider par l'ergonomie.
      carteDenseTexte: "La sorte et l'auteur, le titre, la date du rendez-vous, le compteur : quatre messages tiennent sur un écran de téléphone. Dans la liste des messages, les sections sont plus serrées : 12\u00A0px au-dessus du titre, 4\u00A0px dessous, 8\u00A0px en haut et en bas des cartes.",
      carteDenseAuteur: "Thomas",
      carteDenseQuestion: "Qui vient préparer les lots de la tombola ?",
      carteDenseDate: "lundi 23 novembre à 18\u00A0h\u00A030",
      carteDenseOui: 3,
      carteDenseAttendus: 6,
      mouvementsTitre: "Mouvements",
      mouvementsEntetes: ["Moment", "Durée", "Courbe", "Réduire les animations"],
      mouvements: [
        // \u00A0 : le nombre et « ms » ne se séparent pas en fin de ligne.
        ["Ouverture d'un détail", "180\u00A0ms"],
        ["Repli qui s'ouvre, suite d'une liste", "150\u00A0ms"],
        ["Réponse, changement d'avis", "150 à 180\u00A0ms"],
        ["Clôture", "180\u00A0ms"],
        ["Fenêtre de confirmation", "150 à 200\u00A0ms"],
        ["Survol et appui", "150\u00A0ms"]
      ],
      courbe: "Départ vif, arrivée douce",
      coupe: "Coupé"
    }
  },

  simple: {
    ongletGroupe: "Groupe",
    surtitreGroupe: "Groupe",
    roleGestion: "organisateur",
    champContactAide: "Pour la joindre. Seuls les organisateurs le voient.",
    reserveGestion: "Seuls les organisateurs peuvent modifier cette liste.",
    contactsReserves: "Téléphones et e-mails ne sont visibles que des organisateurs.",
    dernierGestionnaire: "Il faut garder au moins un organisateur dans le groupe.",
    rolesAide: {
      organisateur: "Ajoute des personnes et crée les équipes.",
      membre: "Voit le groupe et ses équipes."
    },
    msgChampQuestionAide: "Par exemple : Qui pour jouer jeudi 20 h ?",
    msgAGestion: "Les organisateurs",
    // Demande 009 : une idée est toujours adressée aussi aux organisateurs ; les exemples des champs.
    msgChampIdeeAide: "Par exemple : Un tournoi en juin ?",
    msgIdeeAussiGestion: "Les organisateurs la reçoivent aussi : ils peuvent la retenir.",
    msgAEtGestion: "{destinataires} et les organisateurs",
    msgChampInfoAide: "Par exemple : Jeudi, on joue sur le terrain du haut.",
    // Demande 007b : la phrase d'aide du réglage suit l'état du bouton.
    msgReglageAideEteint: "Seuls les organisateurs écrivent à tout le groupe.",
    msgReglageAideAllume: "Les organisateurs et les membres écrivent à tout le groupe.",
    // Demande 008 : le second bloc de l'accueil d'un groupe simple.
    msgAccueilRendezVous: "Prochains rendez-vous",
    aideQuestions: [
      ["Comment ajouter une personne ?",
        "Ouvrez « Groupe », puis « Personnes », et touchez « Ajouter une personne ». Seul le prénom est obligatoire."],
      ["Comment faire des équipes ?",
        "Ouvrez « Groupe », puis « Équipes », et touchez « Créer une équipe ». Donnez-lui un nom et cochez les personnes."],
      ["Qui voit les téléphones et les e-mails ?",
        "Seulement les organisateurs. Les autres voient le prénom, le nom, le rôle et les équipes."],
      ["Pourquoi je ne peux pas modifier la liste ?",
        "Seuls les organisateurs ajoutent, modifient ou retirent des personnes. Il en reste toujours au moins un."],
      ["Comment demander qui est partant ?",
        "Ouvrez « Messages », touchez « Écrire un message », puis « Demander qui est partant ». Écrivez la question, choisissez à qui, envoyez. Chacun répond Oui ou Non."],
      ["Comment ajouter une précision à ma réponse ?",
        "Ouvrez le message et écrivez sous « Commentaires », tout en bas. 300 caractères au plus."],
      ["Comment lancer une idée ?",
        "Ouvrez « Messages », touchez « Écrire un message », puis « Lancer une idée ». Écrivez-la en une ligne, choisissez à qui, envoyez. Chacun peut dire Bonne idée."],
      ["Comment savoir qui a vu mon info ?",
        "Ouvrez votre info dans « Messages » : le nombre de personnes qui l'ont vue est écrit sous le texte. Touchez « N'ont pas encore vu » pour lire les noms."],
      ["Comment faire répondre ceux qui n'ont pas MonAsso ?",
        "Ouvrez la question et touchez « Copier le lien ». Envoyez-le : chacun répond Oui ou Non, sans créer de compte."]
    ],
    aideAutreTexte: "Demandez à un organisateur du groupe.",
    lienInconnuAide: "Un organisateur du groupe peut vous aider.",
    charteCouleurReservee: "Seuls les organisateurs peuvent changer la couleur du groupe.",
    charteCouleurTitre: "Couleur du groupe",
    charteCouleurTexte: "Essayez une autre couleur principale : tout l'affichage suit, en restant lisible.",
    charteCouleurDetail: "Aplats, repères, illustrations. Remplaçable par celle du groupe.",
    charteExemplePrincipal: "Créer une équipe",
    // Demande 018, essai 2 : les deux exemples de ligne, sans le mot « action » (critère 37).
    charteEtatLecture: "État en lecture seule",
    charteLigneOuvre: "Le libellé ouvre le détail, le chevron le montre",
    charteRegleVocabulaire: ""
  },

  association: {
    // Demande 016, à l'ordinateur : la colonne de droite tant qu'aucun événement n'est choisi dans la liste
    ordiChoisirEvenement: "Choisissez un événement dans la liste.",

    // Demande 017 (journal du 2026-11-26) : le bloc « Mes actions à faire » de l'accueil, textes écrits jusque-là dans js/app.js, sans changer de mots.
    accueilMesActions: "Mes actions à faire",
    accueilDontEnRetard: "dont {n} en retard",
    accueilRienEnRetard: "rien en retard",
    accueilToutEstFait: "tout est fait",

    // Demande 021b : le bloc « Prochain événement » de l'accueil, textes écrits jusque-là dans js/app.js, sans changer de mots.
    // Il ne dit plus rien des volontaires (journal du 2026-11-30 : une seule place pour les places à prendre, le bloc d'appel).
    accueilProchainEvenement: "Prochain événement",
    accueilActionsEnRetard: ["{n} action en retard", "{n} actions en retard"],

    // ---------- Demande 021b : l'appel à volontaires à l'accueil ----------
    // Le bouton du bloc reprend « jeMInscris » (demande 021). \u00A0 : espace insécable avant les deux-points.
    appelTitre: "Appel à volontaires",
    appelJeMInscrisLu: "Je m'inscris comme volontaire\u00A0: {evenement}",
    appelAutres: ["+ {n} autre appel", "+ {n} autres appels"],
    // L'écran « Appels à volontaires », ouvert par « + 1 autre appel »
    appelsTitre: "Appels à volontaires",
    appelsVide: "Aucun appel à volontaires en ce moment.",
    // La page Charte : le bloc d'appel (N19), association seulement.
    charteAppel: {
      titre: "Bloc d'appel",
      regle: "Un trait foncé tout autour\u00A0: il reste des places.",
      principal: "«\u00A0Je m'inscris\u00A0» est le bouton principal de l'accueil.",
      secondaire: "Quand «\u00A0À répondre\u00A0» montre «\u00A0Oui\u00A0» et «\u00A0Non\u00A0», ou «\u00A0Vu\u00A0»\u00A0: le même bouton, secondaire, à la même place et à la même taille.",
      evenement: "Vide-grenier de l'école",
      quand: "samedi 13 juin · Salle polyvalente",
      retards: 3,
      libres: 19,
      places: 36,
      creneaux: 5,
      autres: 1
    },

    // Mise à jour V5 (journal du 2026-11-29 : « volontaires » remplace « coups de main ») : textes écrits jusque-là dans js/app.js et js/logique.js.
    // Le nom de l'onglet de l'événement (aussi dans le titre de la page).
    ongletVolontaires: "Volontaires",
    // Le bilan : à l'écran et dans le texte partagé, après le nombre ; dans l'image, sur deux lignes à droite du nombre.
    bilanParentsVolontaires: "parents volontaires",
    bilanImageLignes: ["parents", "volontaires"],
    // Les pages des parents : titre du tableau, sujet du message avec le lien personnel, page pour annuler, agenda.
    tableauVolontairesTitre: "Volontaires — {nom}",
    lienPersonnelSujet: "Je suis volontaire — {nom}",
    inscriptionVousEtesVolontaire: "Vous êtes volontaire",
    inscriptionJeSuisVolontaire: "Je suis volontaire",
    agendaVolontaire: "Volontaire : {creneau} ({nom})",
    // Le nom du fichier d'agenda que le parent télécharge ({id} : l'identifiant de l'événement).
    agendaFichierVolontaire: "volontaire-{id}.ics",

    // Demande 017 : les boutons de la fenêtre de confirmation qui nomment une action ou un créneau (liste « association » seulement).
    fenetreSupprimerAction: "Supprimer l'action",
    fenetreSupprimerCreneau: "Supprimer le créneau",
    ongletGroupe: "Association",
    surtitreGroupe: "Association",
    roleGestion: "bureau",
    champContactAide: "Pour la joindre. Seul le bureau le voit.",
    reserveGestion: "Seul le bureau peut modifier cette liste.",
    contactsReserves: "Téléphones et e-mails ne sont visibles que du bureau.",
    dernierGestionnaire: "Il faut garder au moins une personne au bureau.",
    rolesAide: {
      bureau: "Gère l'association, ses personnes et ses équipes.",
      membre: "Fait partie de l'association.",
      visiteur: "Suit l'association sans en être membre (par exemple la directrice)."
    },
    equipeBureau: "Le bureau",
    equipeBureauNote: "Formée d'office des personnes du bureau. Pour y ajouter quelqu'un, changez son rôle dans « Personnes ».",

    // ---------- Demande 006 : créer un événement, ses actions, ses créneaux ----------

    // Liste des événements
    creerUnEvenement: "Créer un événement",
    aucunEvenementAVenir: "Aucun événement à venir.",
    aucunEvenementAide: "Touchez « Créer un événement » pour poser le prochain.",

    // Créer un événement
    champNomEvenement: "Nom de l'événement",
    champNomEvenementAide: "Par exemple : Vente de gâteaux.",
    champDateEvenement: "Date",
    champDebutEvenement: "Heure de début (facultatif)",
    champFinEvenement: "Heure de fin (facultatif)",
    champLieuEvenement: "Lieu (facultatif)",
    creerLEvenement: "Créer l'événement",
    evenementCree: "« {nom} » est créé. Ajoutez maintenant ses actions.",
    erreurNomEvenementVide: "Indiquez le nom de l'événement.",
    erreurDateVide: "Indiquez la date.",
    erreurDatePassee: "Cette date est déjà passée. Choisissez aujourd'hui ou un jour à venir.",
    erreurFinSansDebut: "Indiquez aussi l'heure de début, ou videz l'heure de fin.",
    erreurFinAvantDebut: "L'heure de fin doit venir après l'heure de début.",

    // Horaires : « 16 h », « 16 h 30 », « 16 h – 18 h », « à partir de 16 h »
    // Demande 007b : dans une heure, les espaces sont celles qui ne se coupent pas (une heure tient d'un seul morceau en fin de ligne).
    heureRonde: "{h} h",
    heureMinutes: "{h} h {min}",
    horaireDeA: "{debut} – {fin}",
    horaireAPartirDe: "à partir de {debut}",

    // Actions d'un événement
    ajouterUneAction: "Ajouter une action",
    aucuneAction: "Aucune action pour cet événement.",
    aucuneActionAide: "Une action, c'est une chose à faire. Qui s'en occupe, et pour quand\u00A0: vous pouvez le dire plus tard.",
    champLibelleAction: "Que faut-il faire ?",
    champLibelleActionAide: "Par exemple : Acheter les serviettes en papier.",
    champReferent: "Qui s'en occupe ?",
    referentVous: "Vous ({prenom})",
    champEcheance: "Pour quand ?",
    echeanceJourJ: "Le jour J",
    echeanceVeille: "La veille",
    echeancePlusieursJours: "Plusieurs jours avant",
    echeanceDatePrecise: "À une date précise",
    echeanceNJoursAvant: "{n} jours avant",
    champJoursAvant: "Combien de jours avant ?",
    champDateEcheance: "Date limite",
    ajouterLAction: "Ajouter l'action",
    actionAjoutee: "« {libelle} » est ajoutée. Ajoutez la suivante, ou revenez à l'événement.",
    revenirALEvenement: "Revenir à l'événement",
    modifierLAction: "Modifier l'action",
    enregistrerLAction: "Enregistrer l'action",
    actionModifiee: "« {libelle} » est enregistrée.",
    supprimerCetteAction: "Supprimer cette action",
    confirmerSuppressionAction: "Supprimer l'action « {libelle} » ?",
    actionSupprimee: "« {libelle} » est supprimée.",
    noteActionsLecture: "Touchez une échéance pour voir ses actions.",
    erreurLibelleVide: "Indiquez ce qu'il faut faire.",
    erreurLibelleLong: "C'est un peu long : 80 lettres au plus.",
    erreurJoursAvant: "Indiquez un nombre de jours, de 2 à 365.",
    erreurDateEcheanceVide: "Indiquez la date limite.",
    erreurDateEcheanceApres: "La date limite doit tomber le jour de l'événement ou avant.",
    actionIntrouvable: "Cette action n'existe plus.",

    // Demande 018 : dire que c'est fait, la fiche d'une action, son commentaire. {jour} : « 3 déc. » ; {nom} : « Julien P. ».
    actionFaiteLe: "Fait le\u00A0{jour}",
    actionFaiteParLe: "Fait par {nom} le\u00A0{jour}",
    actionFaite: "Fait",
    actionCaseLu: "Fait\u00A0: {libelle}",
    actionCocheeLu: "Fait. Un commentaire est proposé dessous.",
    actionCommentaire: "Commentaire",
    actionCommentaireAide: "Par exemple\u00A0: 40 affiches A3.",
    enregistrerLeCommentaire: "Enregistrer le commentaire",
    actionCommentaireEnregistre: "Commentaire enregistré.",
    actionCommentaireEfface: "Commentaire effacé.",
    // Essai 2 (critère 8) : supprimer l'action est refusé tant que son commentaire est en cours de frappe.
    actionCommentaireDAbord: "Enregistrez ou effacez d'abord le commentaire de cette action.",
    // Essai 3 (critère 8) : le même refus depuis un autre écran, où le champ n'est pas affiché (supprimer l'événement, quitter le bureau ou
    // l'association). {libelle} : l'action concernée ; le lien « Modifier le commentaire » mène à sa fiche.
    actionCommentaireDAbordDe: "Enregistrez ou effacez d'abord le commentaire de l'action «\u00A0{libelle}\u00A0».",
    actionCommentaireJour: "Mis à jour le {jour}",
    modifierLeCommentaire: "Modifier le commentaire",
    actionFicheEvenement: "Événement",
    actionCreeeLe: "Créée le {jour}",

    // Demande 018b : les référents d'une action, « À prendre », « Je m'en occupe », sans date limite, « Réservée au bureau ».
    champReferentAide: "Ne cochez personne si vous ne savez pas encore\u00A0: l'action sera «\u00A0À prendre\u00A0».",
    referentAucun: "Personne pour l'instant",
    referentToutLeMonde: "Tout le monde",
    champReferentExterieur: "Quelqu'un d'extérieur",
    champReferentExterieurAide: "Par exemple\u00A0: la mairie, le traiteur. 40 lettres au plus.",
    referentsEtAutres: ["{noms} et {n}\u00A0autre", "{noms} et {n}\u00A0autres"],
    actionAPrendre: "À prendre",
    jeMenOccupe: "Je m'en occupe",
    jeMenOccupeLu: "Je m'en occupe\u00A0: {libelle}",
    actionPrise: "C'est noté. Vous la retrouvez dans «\u00A0Mes actions\u00A0».",
    jeNePeuxPlus: "Je ne peux plus m'en occuper",
    actionRendue: "C'est noté, le bureau est prévenu. L'action est de nouveau «\u00A0À prendre\u00A0».",
    actionQuittee: "C'est noté, le bureau est prévenu. Vous ne vous en occupez plus.",
    // Menu Démo, « Voir ce qui serait envoyé ». {nom} : « Karim B. » ; {noms} : les référents qui restent ; seconde forme à partir de deux.
    demoSorteDesistement: "Désistement",
    desistementTexte: "{groupe} · {nom} ne peut plus s'occuper de «\u00A0{libelle}\u00A0» ({evenement}). L'action est de nouveau «\u00A0À prendre\u00A0».",
    desistementTexteReste: ["{groupe} · {nom} ne peut plus s'occuper de «\u00A0{libelle}\u00A0» ({evenement}). {noms} s'en occupe toujours.", "{groupe} · {nom} ne peut plus s'occuper de «\u00A0{libelle}\u00A0» ({evenement}). {noms} s'en occupent toujours."],
    echeanceSansDate: "Pas de date limite",
    groupeSansDate: "Sans date limite",
    actionReserveeBureau: "Réservée au bureau",
    champReserveeBureauAide: "Les membres et les visiteurs ne la voient pas.",
    erreurReserveeHorsBureau: "Une action réservée au bureau se confie au bureau. Gardez seulement des personnes du bureau, ou décochez «\u00A0Réservée au bureau\u00A0».",

    // Demande 025 : les réunions et leurs comptes rendus, pour le bureau seul. {date} : « 3 décembre 2026 » ; {sorte} : reunionBureau ou reunionAG.
    reunions: "Réunions",
    nReunions: ["{n} réunion", "{n} réunions"],
    aucuneReunion: "Aucune réunion pour l'instant.",
    aucuneReunionAide: "Créez la première\u00A0: ses chapitres seront déjà posés.",
    creerUneReunion: "Créer une réunion",
    creerLaReunion: "Créer la réunion",
    modifierLaReunion: "Modifier la réunion",
    enregistrerLaReunion: "Enregistrer la réunion",
    champSorteReunion: "Quelle réunion\u00A0?",
    reunionBureau: "Réunion de bureau",
    reunionAG: "Assemblée générale",
    reunionDu: "{sorte} du {date}",
    erreurSorteReunion: "Choisissez la sorte de réunion.",
    // Les chapitres posés d'avance, dans l'ordre ; leur numéro se calcule.
    chapitresBureau: ["Présents", "Points abordés", "Décisions", "Prochaine réunion"],
    chapitresAG: ["Présents", "Bilan de l'année", "Comptes", "Élection du bureau", "Questions diverses"],
    compteRenduBrouillon: "Brouillon",
    compteRenduValide: "Validé",
    compteRenduEnCours: "Enregistrement…",
    compteRenduEnregistre: "Enregistré.",
    compteRenduPasEnregistre: "Ce navigateur n'enregistre pas. Gardez cette page ouverte et copiez votre texte ailleurs.",
    // Un chapitre : « 1. Présents ».
    chapitreNumerote: "{n}. {titre}",
    chapitreSansTitre: "Sans titre",
    champTitreChapitre: "Titre du chapitre",
    champTexteChapitre: "Texte du chapitre",
    mettreEnGras: "Mettre en gras",
    faireUneListe: "Faire une liste",
    ajouterUnChapitre: "Ajouter un chapitre",
    supprimerCeChapitre: "Supprimer ce chapitre",
    confirmerSuppressionChapitre: "Supprimer le chapitre «\u00A0{titre}\u00A0»\u00A0? Son texte sera effacé.",
    confirmerSuppressionChapitreActions: "Supprimer le chapitre «\u00A0{titre}\u00A0»\u00A0? Son texte sera effacé. Ses actions restent dans leurs événements.",
    fenetreSupprimerChapitre: "Supprimer le chapitre",
    validerLeCompteRendu: "Valider le compte rendu",
    rouvrirLeCompteRendu: "Rouvrir le compte rendu",
    imprimerLeCompteRendu: "Imprimer le compte rendu",
    // Une action décidée. {jour} : « 12 déc. 2026 ».
    champDateLimiteFacultatif: "Date limite (facultatif)",
    actionDecidee: "Action décidée",
    actionDecideePourLe: "pour le {jour}",
    actionAjouteeReunion: "«\u00A0{libelle}\u00A0» est ajoutée à «\u00A0{evenement}\u00A0».",
    actionCommenceeDAbord: "Ajoutez ou effacez d'abord l'action commencée.",
    aucunEvenementPourAction: "Aucun événement à venir. Écrivez la décision dans le texte du chapitre.",
    erreurEvenementAction: "Choisissez l'événement.",
    voirLAction: "Voir l'action",
    reprendreLAction: "Reprendre l'action",
    retirerDuCompteRendu: "Retirer cette action du compte rendu",
    confirmerRetraitCompteRendu: "Retirer «\u00A0{libelle}\u00A0» du compte rendu\u00A0? L'action elle-même n'est pas supprimée.",
    fenetreRetirerAction: "Retirer l'action",
    voirLaReunion: "Voir la réunion du {date}",

    // Créneaux pour les volontaires
    // Demande 020c : ces mots de la 006 servent à l'écran du poste. Ceux du formulaire de créneau de la 006, qui ne servaient plus à
    // aucun écran depuis la 020, sont retirés (parcours 020c, « Mots de la 006 qui ne servent plus à aucun écran »).
    // Dans les phrases « … perd sa place. » : {nom} est le poste et l'horaire (« Buvette, 9 h – 12 h ») ; la première forme sert pour
    // une personne, la seconde à partir de deux ; {noms} : le prénom et l'initiale de chacun, virgules et « et ».
    // Correction du 2026-12-03 (verdict de Yoann) : « sera prévenue » ne s'écrit que pour une personne qui a laissé un contact. {suite}
    // est composée de trois mots : prevenirTous (tout le monde a laissé un contact), sinon prevenirCertaines ({n} : celles qui en ont
    // laissé un ; rien si aucune) suivi de sansContact ({noms} : les autres, en prénom et initiale).
    //   « Fatou S. perd sa place. Cette personne sera prévenue. » · « Paul T. perd sa place. Paul T. n'a pas laissé de contact. »
    //   « 3 personnes perdent leur place : Damien C., Karim B. et Paul T. 2 personnes seront prévenues. Paul T. n'a pas laissé de contact. »
    prevenirTous: ["Cette personne sera prévenue.", "Elles seront prévenues."],
    prevenirCertaines: ["{n} personne sera prévenue.", "{n} personnes seront prévenues."],
    // Retouche du 2026-12-03 (journal : « Yasmine K. et Hugo P. seront prévenus. Camille D. n'a pas laissé de contact. ») : quand plusieurs
    // personnes perdent leur place et que certaines seulement ont laissé un contact, la fenêtre les nomme en deux phrases, prevenirNommes
    // puis sansContact, à la place de la liste. Pour une seule personne, une forme qui ne dit pas son genre.
    prevenirNommes: ["{noms} recevra un message.", "{noms} seront prévenus."],
    sansContact: ["{noms} n'a pas laissé de contact.", "{noms} n'ont pas laissé de contact."],
    ajouterUnCreneau: "Ajouter un créneau",
    champDebutCreneau: "Heure de début",
    champFinCreneau: "Heure de fin",
    supprimerCeCreneau: "Supprimer ce créneau",
    confirmerSuppressionCreneau: "Supprimer le créneau « {nom} » ?",
    confirmerSuppressionCreneauInscrits: [
      "Supprimer le créneau «\u00A0{nom}\u00A0»\u00A0? {noms} perd sa place. {suite}",
      "Supprimer le créneau «\u00A0{nom}\u00A0»\u00A0? {n} personnes perdent leur place\u00A0: {noms}. {suite}"
    ],
    creneauSupprime: "Le créneau « {nom} » est supprimé.",
    erreurDebutVide: "Indiquez l'heure de début.",
    erreurFinVide: "Indiquez l'heure de fin.",
    // La seconde forme sert seule : avec un seul inscrit, 0 ferme le créneau et rien n'est refusé.
    erreurPlacesInscrits: [
      "{n} personne est inscrite sur ce créneau\u00A0: gardez au moins {n} place, ou retirez-la d'abord.",
      "{n} personnes sont inscrites sur ce créneau\u00A0: gardez au moins {n} places, ou retirez d'abord quelqu'un."
    ],
    creneauIntrouvable: "Ce créneau n'existe plus.",

    // ---------- Demande 020 : postes et créneaux, le tableau des volontaires ----------

    // Créer un poste
    creerUnPoste: "Créer un poste",
    creerLePoste: "Créer le poste",
    champNomPoste: "Nom du poste",
    champNomPosteAide: "Par exemple : Buvette.",
    champDureeCreneaux: "Durée de chaque créneau",
    dureeMinutes: "{min} min",
    dureeAutre: "Autre durée",
    champDureeAutre: "Durée, en minutes",
    champDureeAutreAide: "Par exemple 45, ou 150 pour 2 h 30.",
    champPlacesPoste: "Places par créneau",
    apercuCreneaux: ["Cela fait {n} créneau de {duree}, de {debut} à {fin}.", "Cela fait {n} créneaux de {duree}, de {debut} à {fin}."],
    apercuDernierPlusCourt: "Le dernier, {horaire}, dure {duree}.",
    posteCree: [
      "Le poste « {nom} » est créé, avec {n} créneau. Créez le suivant, ou revenez à l'événement.",
      "Le poste « {nom} » est créé, avec {n} créneaux. Créez le suivant, ou revenez à l'événement."
    ],
    erreurNomPosteVide: "Indiquez le nom du poste.",
    erreurNomPosteDouble: "Un poste porte déjà ce nom dans cet événement.",
    erreurDureeAutre: "Indiquez une durée de 15 à 480 minutes.",
    erreurDureeTropLongue: "Un créneau durerait plus que la période : raccourcissez la durée, ou allongez la période.",
    erreurTropDeCreneaux: "Cela ferait plus de 48 créneaux : allongez la durée, ou raccourcissez la période.",
    erreurPlacesPoste: "Indiquez un nombre de places, de 1 à 30.",

    // L'onglet Volontaires : le compteur (des places, pas des personnes), les pastilles du téléphone, les cases
    compteurPlacesLibres: ["{n} place libre sur {total}", "{n} places libres sur {total}"],
    compteurComplet: "Toutes les places sont prises.",
    posteNPlacesLibres: ["{n} place libre", "{n} places libres"],
    pastilleTous: "Tous",
    pastillePlacesLibres: "Places libres",
    pastillesTitre: "Choisir un poste",
    caseLibre: "Libre",
    creneauFerme: "Fermé",
    caseLibreLue: "{poste}, {horaire} : libre. Toucher pour s'inscrire.",
    // Événement passé : la case ne réagit plus, elle n'invite pas à toucher (corrections du 1er déc. 2026).
    caseLibreLuePassee: "{poste}, {horaire} : libre",
    casePriseLue: "{poste}, {horaire} : {nom}",
    creneauFermeLu: "{poste}, {horaire} : fermé",
    // Un créneau dont les cases ne tiennent pas dans sa hauteur, à l'ordinateur (0 libre : « Complet », msgComplet).
    creneauResumeLibres: ["{n} libre sur {total}", "{n} libres sur {total}"],
    creneauResumeLu: [
      "{poste}, {horaire} : {n} place libre sur {total}. Toucher pour voir les places.",
      "{poste}, {horaire} : {n} places libres sur {total}. Toucher pour voir les places."
    ],
    creneauResumeCompletLu: "{poste}, {horaire} : complet. Toucher pour voir les places.",
    fenetreCasesTitre: "{poste}, {horaire}",
    autresCreneaux: "Autres créneaux",
    aucunPoste: "Aucun poste pour les volontaires de cet événement.",
    aucunPosteAide: "Un poste, c'est un stand ou une mission : Buvette, Caisse, Stand crêpes.",
    aucunPosteAideMembre: "Le bureau n'a pas encore préparé le tableau.",
    placesLibresVidePoste: "Plus aucune place libre pour ce poste.",

    // Partager le tableau (le lien n'est jamais écrit à l'écran)
    partagerLeTableau: "Partager le tableau",
    partageTitre: "Partager le tableau des volontaires",
    partageTexte: "Les parents s'inscrivent avec ce lien, sans créer de compte.",
    partageQrTexte: "Faites scanner ce QR code : il ouvre le tableau des volontaires.",
    partageCopieImpossible: "Copie impossible ici : envoyez le lien sur WhatsApp, ou faites scanner le QR code.",
    voirCeQueVoientParents: "Voir ce que voient les parents",

    // ---------- Demande 021 : s'inscrire comme volontaire ----------
    //   : espace insécable, avant « ? » et « : », dans les guillemets et dans « 18 h ».
    // La fenêtre d'inscription : {jour} s'écrit « samedi 13 juin », {horaire} « 10 h – 11 h ».
    inscriptionQuestion: "{poste} · {jour}, {horaire}. Vous vous inscrivez ?",
    jeMInscris: "Je m'inscris",
    champNomVolontaire: "Votre nom",
    champNomVolontaireAide: "Le tableau montre votre prénom et la première lettre de votre nom.",
    champTelephoneVolontaire: "Téléphone",
    champEmailVolontaire: "E-mail",
    champContactVolontaireAide: "Seul le bureau le voit, pour vous joindre. Cet appareil s'en souviendra pour la prochaine fois.",
    vousEtes: "Vous êtes {nom} ?",
    ceNEstPasMoi: "Ce n'est pas moi",
    appareilOublie: "Cet appareil a oublié {nom}.",
    // Le rappel de la veille : la case, la ligne ({moyen} : rappelParSms ou rappelParEmail), le choix quand les deux contacts sont donnés.
    rappelCase: "Me rappeler la veille",
    rappelLigne: "Rappel {moyen} le {jour} à 18 h.",
    rappelLigneSansMoyen: "Rappel le {jour} à 18 h.",
    rappelParSms: "par SMS",
    rappelParEmail: "par e-mail",
    rappelChoixSms: "Par SMS",
    rappelChoixEmail: "Par e-mail",
    rappelChoixTitre: "Moyen du rappel",
    // Le texte entier du rappel, lu au menu Démo seulement ; une inscription par lien y ajoute rappelTexteLien.
    rappelTexte: "{groupe} · Rappel : demain, {poste}, {horaire} ({evenement}).",
    rappelTexteLien: "Pour vous retirer : {lien}",
    demoSorteRappel: "Rappel de la veille",
    // Le message d'après-inscription (la bande fixe en bas de l'écran)
    inscriptionNotee: "C'est noté.",
    annulerMonInscription: "Annuler mon inscription",
    garderMonLien: "Garder mon lien personnel",
    placeLiberee: "Votre place est libérée.",
    // Se retirer : la fenêtre, et la page du lien personnel
    retraitQuestion: "{poste} · {jour}, {horaire}. Vous vous retirez ?",
    jeMeRetire: "Je me retire",
    mEnvoyerMonLien: "M'envoyer mon lien",
    voirLeTableau: "Voir le tableau",
    // La fiche d'un inscrit (bureau seul) et son retrait : {nom} est le nom complet dans la phrase de confirmation,
    // le prénom et l'initiale dans le message.
    retirerCetInscrit: "Retirer cet inscrit",
    // Demande 020c (journal du 2026-12-02, « Prévenir ») : la personne retirée sera prévenue. Correction du 2026-12-03 : {suite} est
    // « Cette personne sera prévenue. » (prevenirTous) si elle a laissé un contact, sinon « Karim B. n'a pas laissé de contact. » (sansContact).
    confirmerRetraitInscrit: "Retirer {nom} de ce créneau ? {suite}",
    fenetreRetirerInscrit: "Retirer l'inscrit",
    inscriptionRetiree: "L'inscription de {nom} est retirée. La place est libre.",
    inscritSansContact: "Pas de contact dans sa fiche.",
    // Les cases, lues par le lecteur d'écran
    caseAMoiLue: "{poste}, {horaire} : vous, {nom}. Toucher pour vous retirer.",
    caseAMoiLuePassee: "{poste}, {horaire} : vous, {nom}",
    casePriseLueBureau: "{poste}, {horaire} : {nom}. Toucher pour voir son nom et son contact.",
    // Le tableau ouvert par lien
    tableauLienTexte: "Touchez une case « Libre » pour vous inscrire. Pas besoin de compte.",
    lienTableauPasse: "Cet événement est passé. On ne s'inscrit plus.",
    lienTableauInconnu: "Ce lien ne mène à aucun tableau des volontaires.",
    // Les refus de la fenêtre d'inscription
    erreurNomVolontaireVide: "Indiquez votre nom.",
    erreurNomVolontaireSansLettre: "Écrivez votre nom avec des lettres.",
    erreurNomVolontaireLong: "Ce nom est un peu long : 40 lettres au plus.",
    // Demande 020b : la phrase ne dit plus « 10 chiffres » sans dire « + ».
    erreurContactVolontaire: "Indiquez un numéro de téléphone ou une adresse e-mail.",
    // Verdict du 2026-12-01 : 10 chiffres, ou un numéro étranger qui commence par +.
    erreurTelephoneVolontaire: "Ce numéro doit avoir 10 chiffres, ou commencer par + pour un numéro étranger.",
    erreurEmailVolontaire: "Cette adresse e-mail n'est pas complète.",
    refusDejaInscrit: "Vous avez déjà une place sur ce créneau. Chacun s'inscrit pour soi.",
    refusPlacePrise: "Cette place vient d'être prise. Choisissez-en une autre.",

    // ---------- Demande 020b : le tableau à l'ordinateur, les deux jours, l'impression et l'export ----------
    // \u00A0 : espace insécable, avant « : » et « ? », dans les guillemets et dans les heures. {jour} s'écrit « dimanche 14 juin ».
    // Les outils du bureau, à l'ordinateur
    imprimerLeTableau: "Imprimer le tableau",
    exporterLesInscrits: "Exporter les inscrits",
    exportQuestion: [
      "Le fichier liste {n} inscription, avec le nom, le téléphone et l'e-mail de la personne. Gardez-le pour le bureau, et supprimez-le après l'événement.",
      "Le fichier liste les {n} inscriptions, avec le nom, le téléphone et l'e-mail de chacun. Gardez-le pour le bureau, et supprimez-le après l'événement."
    ],
    telechargerLeFichier: "Télécharger le fichier",
    exportVide: "Aucun inscrit pour le moment\u00A0: le fichier serait vide.",
    exportFichier: "volontaires-{id}.csv",
    exportColonnes: ["Poste", "Jour", "Début", "Fin", "Prénom", "Nom", "Téléphone", "E-mail"],
    // La feuille imprimée (A4 paysage)
    feuilleEnTete: "{evenement} · {jour}",
    feuilleCreneauxCourts: "Créneaux courts",
    feuilleCreneauCourt: "{poste} · {horaire}",
    // Le résumé d'un créneau trop étroit : le nombre, puis ce mot (« libre » pour 0 et pour 1, « libres » à partir de 2)
    creneauResumeMot: ["libre", "libres"],
    // Un événement sur deux jours
    champDeuxJours: "Sur deux jours",
    champDeuxJoursDetail: "Jusqu'au {jour}.",
    erreurDeuxJoursCreneaux: "Des créneaux sont prévus le {jour}\u00A0: l'événement reste sur deux jours.",
    evenementDeuxJours: "{premier} et {second}",
    // Le jour d'un poste : « La veille, vendredi 12 juin », et l'horaire écrit d'un créneau créé la veille
    champJourPoste: "Jour",
    jourPosteVeille: "La veille, {jour}",
    horaireVeille: "La veille, {horaire}",
    apercuCreneauxJour: ["Cela fait {n} créneau de {duree}, {jour}, de {debut} à {fin}.", "Cela fait {n} créneaux de {duree}, {jour}, de {debut} à {fin}."],
    posteComplete: [
      "Le poste «\u00A0{nom}\u00A0» a {n} créneau de plus, {jour}. Créez le suivant, ou revenez à l'événement.",
      "Le poste «\u00A0{nom}\u00A0» a {n} créneaux de plus, {jour}. Créez le suivant, ou revenez à l'événement."
    ],
    erreurNomPosteDoubleJour: "Ce poste a déjà des créneaux ce jour-là.",
    creneauJourHoraire: "{jour} · {horaire}",
    fenetreCasesTitreJour: "{poste} · {jour}, {horaire}",

    // ---------- Demande 020c : ajuster les postes et les créneaux ----------
    // \u00A0 : espace insécable, avant « : » et « ? » et dans les guillemets. {horaire} s'écrit « 11 h 30 – 12 h 30 ».
    // Le nom d'un poste s'ouvre (bureau, événement à venir) : son nom lu.
    modifierLePosteLu: "Modifier le poste {nom}",
    // L'écran du poste
    posteCreneauxTitre: "Créneaux",
    champPlaces: "Places",
    champPlacesAide: "0 ferme le créneau.",
    champCreneauLu: "{champ}, créneau {horaire}",
    champNouveauCreneauLu: "{champ}, nouveau créneau",
    nPlaces: ["{n} place", "{n} places"],
    creneauPlacesInscrits: "{places} · {inscrits}",
    fermerCeCreneau: "Fermer ce créneau",
    fermerCeCreneauLu: "Fermer le créneau {horaire}",
    rouvrirCeCreneau: "Rouvrir ce créneau",
    rouvrirCeCreneauLu: "Rouvrir le créneau {horaire}",
    supprimerCeCreneauLu: "Supprimer le créneau {horaire}",
    creneauFermeMessage: "Le créneau {horaire} est fermé. On ne peut plus s'y inscrire.",
    creneauRouvert: ["Le créneau {horaire} est rouvert, avec {n} place.", "Le créneau {horaire} est rouvert, avec {n} places."],
    // Fermer un créneau qui a des inscrits : la fenêtre les nomme (la première forme pour une personne, la seconde à partir de deux).
    confirmerFermetureCreneau: [
      "Fermer le créneau «\u00A0{nom}\u00A0»\u00A0? {noms} perd sa place. {suite}",
      "Fermer le créneau «\u00A0{nom}\u00A0»\u00A0? {n} personnes perdent leur place\u00A0: {noms}. {suite}"
    ],
    fenetreFermerCreneau: "Fermer le créneau",
    // Plusieurs créneaux passés à 0 dans le même enregistrement : {creneaux} est leur nombre (2 ou plus), {nom} le poste.
    confirmerFermetureCreneaux: [
      "Fermer {creneaux} créneaux du poste «\u00A0{nom}\u00A0»\u00A0? {noms} perd sa place. {suite}",
      "Fermer {creneaux} créneaux du poste «\u00A0{nom}\u00A0»\u00A0? {n} personnes perdent leur place\u00A0: {noms}. {suite}"
    ],
    fenetreFermerCreneaux: "Fermer les créneaux",
    enregistrerLePoste: "Enregistrer le poste",
    posteEnregistre: "Le poste «\u00A0{nom}\u00A0» est enregistré.",
    posteHeureChangeeInscrits: ["{n} personne inscrite sera prévenue du changement d'heure.", "{n} personnes inscrites seront prévenues du changement d'heure."],
    erreurPlacesCreneau: "Indiquez un nombre de places, de 0 à 30.",
    erreurCreneauChevauche: "Ce poste a déjà un créneau à ces heures\u00A0: {horaire}.",
    supprimerCePoste: "Supprimer ce poste",
    confirmerSuppressionPoste: [
      "Supprimer le poste «\u00A0{nom}\u00A0» et son créneau\u00A0? Personne n'y est inscrit.",
      "Supprimer le poste «\u00A0{nom}\u00A0» et ses {n} créneaux\u00A0? Personne n'y est inscrit."
    ],
    confirmerSuppressionPosteInscrits: [
      "Supprimer le poste «\u00A0{nom}\u00A0»\u00A0? {noms} perd sa place. {suite}",
      "Supprimer le poste «\u00A0{nom}\u00A0»\u00A0? {n} personnes perdent leur place\u00A0: {noms}. {suite}"
    ],
    creneauPasEnregistre: "Pas encore enregistré",
    fenetreSupprimerPoste: "Supprimer le poste",
    posteSupprime: "Le poste «\u00A0{nom}\u00A0» est supprimé.",
    posteATelephone: "Pour changer le nom, les heures ou les places, ou pour supprimer, ouvrez ce poste à l'ordinateur.",
    // Le menu Démo, « Voir ce qui serait envoyé » : trois sortes d'entrée. {jour} s'écrit « samedi 13 juin ».
    demoSortePlaceAnnulee: "Place annulée",
    placeAnnuleeTexte: "{groupe} · Annulation\u00A0: {poste}, {jour}, {horaire} ({evenement}). Votre inscription est retirée.",
    demoSorteInscriptionRetiree: "Inscription retirée",
    inscriptionRetireeTexte: "{groupe} · Votre inscription est retirée\u00A0: {poste}, {jour}, {horaire} ({evenement}).",
    demoSorteHeureChangee: "Heure changée",
    heureChangeeTexte: "{groupe} · Changement d'heure\u00A0: {poste}, {jour}, {horaire} au lieu de {ancien} ({evenement}). Si vous ne pouvez plus venir, retirez-vous avec votre lien personnel.",

    // La page Charte (direction artistique, parcours 020 : « Ce qu'il faudra ajouter à la page Charte »), association seulement.
    charteVolontaires: {
      titre: "Tableau des volontaires",
      regleCouleur: "Une couleur n'est jamais seule : une case libre a un trait foncé et un texte gras, une case prise est un aplat gris sans trait, votre case porte en plus une barre foncée et un nom en gras, un créneau fermé est rayé ; les résumés reprennent les deux premières formes.",
      regleTailles: "Les cases font 44 px de haut partout, tableau de l'ordinateur compris, sans exception.",
      // Précision de la règle « verbe et objet » (verdict de Yoann du 2026-12-01). \u00A0 : espace insécable.
      regleFermer: "«\u00A0{fermer}\u00A0» reste tel quel\u00A0: c'est le mot attendu pour fermer une fenêtre.",
      regleCasesFiltres: "Les résumés («\u00A0{resume}\u00A0», «\u00A0{complet}\u00A0») et les pastilles («\u00A0{tous}\u00A0», un poste) sont des cases et des filtres, pas des boutons d'action\u00A0: la règle «\u00A0verbe + objet\u00A0» ne s'y applique pas.",
      cases: "Les trois cases. Libre : {libre} sur le fond pâle. Prise : {prise} sur le gris. 44 px de haut.",
      tableau: "Le tableau de l'ordinateur\u00A0: une ligne par poste, les heures de gauche à droite. Un créneau d'1\u00A0h montre ses cases\u00A0; un créneau trop étroit, son résumé\u00A0; un créneau fermé est rayé.",
      resumes: "Les deux résumés d'un créneau trop petit pour ses cases : il reste des places, ou c'est complet. Un clic ouvre ses cases dans une fenêtre.",
      // Demande 020b : le résumé étroit, le créneau fermé étroit, les outils du bureau, la feuille imprimée.
      resumesEtroits: "Dans un créneau trop étroit pour ses cases, le résumé s'écrit sur deux lignes\u00A0: le nombre de places libres, puis «\u00A0libres\u00A0». Si le mot ne tient pas, le nombre seul\u00A0: c'est un écart à la règle «\u00A0toujours un mot et une forme\u00A0». La phrase entière reste lue.",
      fermeEtroit: "Un créneau fermé étroit\u00A0: le mot «\u00A0Fermé\u00A0» seul, sans cadre, sur les rayures. S'il ne tient pas à 16\u00A0px, les rayures seules\u00A0: c'est un endroit où le mot n'est pas écrit, et il reste lu.",
      // Demande 020c : le nom de poste qui s'ouvre (N24), les lignes de créneaux (N25), l'écran du poste au téléphone, la fenêtre qui nomme.
      nomPoste: "Pour le bureau, le nom d'un poste s'ouvre\u00A0: un chevron le suit. Pour les autres, c'est un texte.",
      lignesCreneaux: "L'écran d'un poste, à l'ordinateur\u00A0: les noms des champs, puis une ligne par créneau\u00A0: ouverte, fermée, en erreur.",
      cartePoste: "L'écran d'un poste, au téléphone\u00A0: un créneau ouvert, puis fermé, avec son bouton.",
      fenetreNoms: "La fenêtre qui nomme\u00A0: la question, puis les personnes qui perdent leur place. Au-delà de huit lignes, les noms défilent\u00A0; les boutons restent.",
      regleSupprimer: "Un «\u00A0Supprimer\u00A0» répété dans une liste est gris\u00A0; le rouge, un seul par écran.",
      exemplePertes: ["Yasmine K.", "Hugo P.", "Camille D."],
      exemplePoste: "Accueil des exposants",
      papier: "Sur le papier\u00A0: 12 points, un cadre pour une place libre, aucune case marquée comme la vôtre. Un créneau trop étroit pour un prénom s'imprime en liste, sous son jour.",
      exempleEvenement: "Kermesse",
      fenetre: "La fenêtre des cases : le titre, les cases, puis « Fermer », seul, sur toute la largeur.",
      pastilles: "Au téléphone : l'interrupteur « Places libres », éteint puis allumé, et les pastilles des postes.",
      compteur: "Le compteur, en tête de l'onglet : il compte des places, pas des personnes.",
      champs: "Deux champs sur une ligne, à partir de 640 px ; l'un sous l'autre en dessous.",
      // Demande 021 : sa propre case (N20), la section « Inscription d'un volontaire ». La ligne sur l'horaire d'un résumé est retirée (journal du 2026-12-02).
      caseMoi: "Une barre foncée en bas et le nom en gras : c'est votre case.",
      inscriptionTitre: "Inscription d'un volontaire",
      inscriptionFenetre: "La fenêtre du parent : la phrase, quatre champs l'un sous l'autre, la case du rappel cochée avec sa ligne, puis les deux boutons.",
      // Essai 2 de la demande 021 (direction artistique) : les marges serrées de cette fenêtre seule, et le choix du moyen du rappel.
      inscriptionMarges: "Dans cette fenêtre seule\u00A0: 8\u00A0px entre deux champs, aides en 16\u00A0px, 12\u00A0px sous la phrase\u00A0; au téléphone, elle monte jusqu'à 16\u00A0px du haut de l'écran. Nulle part ailleurs.",
      inscriptionChoixMoyen: "Le choix du moyen, quand les deux contacts sont donnés\u00A0: «\u00A0Par SMS\u00A0» et «\u00A0Par e-mail\u00A0», deux options de 44\u00A0px côte à côte.",
      inscriptionVousEtes: "L'appareil qui se souvient : le prénom et l'initiale, jamais le nom complet ni le contact.",
      inscriptionFiche: "La fiche d'un inscrit, pour le bureau seul : le nom complet, le poste et l'horaire, le contact, puis deux boutons secondaires.",
      inscriptionBande: "La bande du message (N21) : fixe en bas de l'écran après une inscription, avec ses deux liens. Aucun bouton.",
      exempleJour: "samedi 13 juin",
      exempleVeille: "vendredi 12 juin",
      exempleHoraire: "10 h – 11 h",
      exempleNomComplet: "Karim Bouzid",
      exempleTelephone: "06 00 00 01 07",
      exempleEmail: "karim.essai@exemple.fr",
      postes: ["Buvette", "Caisse"],
      prises: ["Karim B.", "Léa D."],
      horaires: ["9 h – 10 h", "10 h – 10 h 30", "10 h 30 – 11 h"]
    },

    // ---------- Demande 028 : la fiche de l'association et le dossier de passation, pour le bureau seul ----------
    // {nom} : le premier champ de la ligne ; {date} : « 31 août 2027 ».
    cadreTitre: "Cadre administratif",
    cadreCarte: "SIRET, dernière assemblée générale",
    cadreVide: "Rien n'est encore rempli.",
    modifierLeCadre: "Modifier le cadre administratif",
    enregistrerLeCadre: "Enregistrer le cadre administratif",
    cadreEnregistre: "Le cadre administratif est enregistré.",
    champRegime: "Régime",
    regimeLoi1901: "Loi 1901",
    regimeDroitLocal: "Droit local d'Alsace-Moselle",
    champNumeroInscription: "Numéro d'inscription",
    champSiret: "SIRET",
    champCreation: "Date de création",
    champDerniereAG: "Dernière assemblée générale",
    erreurSiret: "Un SIRET a 14 chiffres.",
    erreurDateAVenir: "Cette date n'est pas encore passée.",
    contactsTitre: "Contacts et contrats",
    contactsCarte: "La mairie, l'assurance, les fournisseurs",
    contactsVide: "Aucun contact pour l'instant.",
    ajouterUnContact: "Ajouter un contact",
    ajouterLeContact: "Ajouter le contact",
    enregistrerLeContact: "Enregistrer le contact",
    champContactQui: "Qui\u00A0?",
    champContactQuiAide: "Par exemple\u00A0: la mairie, l'assureur.",
    champContactPourquoi: "Pour quoi\u00A0? (facultatif)",
    champContactEcheance: "Fin du contrat (facultatif)",
    contactEcheance: "Contrat jusqu'au {date}",
    erreurContactQui: "Indiquez qui joindre.",
    accesTitre: "Accès et documents",
    accesCarte: "Les statuts, les clés, les comptes en ligne",
    accesAide: "N'écrivez jamais de mot de passe\u00A0: ce dossier s'imprime et passe de main en main.",
    accesVide: "Aucun accès ni document pour l'instant.",
    ajouterUnAcces: "Ajouter un accès ou un document",
    ajouterCetteLigne: "Ajouter cette ligne",
    enregistrerCetteLigne: "Enregistrer cette ligne",
    champAccesQuoi: "Quoi\u00A0?",
    champAccesQuoiAide: "Par exemple\u00A0: les statuts, la boîte e-mail.",
    champAccesOu: "Où ça se trouve\u00A0? (facultatif)",
    champAccesQui: "Qui le détient\u00A0? (facultatif)",
    accesDetenuPar: "Détenu par {nom}",
    erreurAccesQuoi: "Indiquez de quoi il s'agit.",
    ligneAjoutee: "«\u00A0{nom}\u00A0» est dans la liste.",
    ligneEnregistree: "Changements enregistrés pour «\u00A0{nom}\u00A0».",
    ligneSupprimee: "«\u00A0{nom}\u00A0» n'est plus dans la liste.",
    ligneIntrouvable: "Cette ligne n'existe plus.",
    supprimerCetteLigne: "Supprimer cette ligne",
    confirmerSuppressionLigne: "Supprimer «\u00A0{nom}\u00A0»\u00A0? On ne peut pas revenir en arrière.",
    fenetreSupprimerLigne: "Supprimer la ligne",
    preparerLaPassation: "Préparer la passation",
    passationTitre: "Dossier de passation",
    imprimerLeDossier: "Imprimer le dossier",
    passationAvertissement: "Ce dossier nomme des personnes\u00A0: remettez-le au nouveau bureau seulement.",
    passationEvenements: "Événements des 12 derniers mois",
    passationActions: "Actions à faire",

    // ---------- Demande 024b : les retours, et ce qui se lit de la dernière fois ----------
    retoursTitre: "Retours",
    noterLesRetours: "Noter les retours",
    lireLesRetours: "Lire les retours",
    noterLesRetoursDe: "Noter les retours de «\u00A0{nom}\u00A0»",
    retoursCetteFois: "Cette fois",
    retoursDerniereFois: "La dernière fois",
    retoursOrigine: "{nom}, {date}",
    champRemarque: "Votre remarque",
    champRemarqueAide: "Par exemple\u00A0: Trop de pâte à crêpes. Seul le bureau la lit.",
    ajouterLaRemarque: "Ajouter la remarque",
    remarqueAjoutee: "Remarque ajoutée.",
    remarqueSupprimee: "Remarque supprimée.",
    supprimerCetteRemarque: "Supprimer cette remarque",
    confirmerSuppressionRemarque: "Supprimer cette remarque\u00A0? Elle disparaîtra pour tout le bureau.",
    fenetreSupprimerRemarque: "Supprimer la remarque",
    erreurRemarqueVide: "Écrivez votre remarque.",
    erreurRemarqueLongue: "C'est un peu long\u00A0: 140 lettres au plus.",
    // Le refus de supprimer l'événement, ou de quitter soi-même le bureau ou l'association, tant qu'une remarque est commencée.
    remarqueDAbord: "Ajoutez ou effacez d'abord votre remarque sur «\u00A0{nom}\u00A0».",
    reprendreLaRemarque: "Reprendre la remarque",
    // Sur la fiche d'une action, dans un événement refait.
    noteDerniereFois: "Note de la dernière fois",
    // Sur l'écran « Supprimer cet événement ».
    nRemarques: ["{n} remarque", "{n} remarques"],
    supprimerEvenementNotes: "Ses notes ne se liront plus dans l'événement refait.",

    // ---------- Demande 006b : modifier, supprimer et refaire un événement ----------
    // \u00A0 est une espace insécable : après « et avant », avant ? et :, pour qu'aucun de ces signes ne passe seul à la ligne.

    // Modifier l'événement (le formulaire est celui de la création)
    modifierLEvenement: "Modifier l'événement",
    enregistrerLEvenement: "Enregistrer l'événement",
    evenementModifie: "«\u00A0{nom}\u00A0» est enregistré.",

    // Supprimer l'événement : un écran entier, rien à taper
    supprimerCetEvenement: "Supprimer cet événement",
    supprimerEvenementTitre: "Supprimer cet événement\u00A0?",
    supprimerEvenementQuoi: "Vous allez supprimer «\u00A0{nom}\u00A0», prévu le {date}.",
    supprimerEvenementPerte: "Seront effacés avec lui\u00A0: {liste}.",
    // Demande 020c (journal du 2026-12-02, « Prévenir ») : les personnes inscrites seront prévenues. Correction du 2026-12-03 : cette phrase
    // ne s'écrit que si toutes ont laissé un contact ; sinon prevenirCertaines et sansContact, comme dans les fenêtres.
    supprimerEvenementInscrits: "Les personnes inscrites seront prévenues.",
    supprimerEvenementDefinitif: "On ne peut pas revenir en arrière.",
    supprimerLEvenement: "Supprimer l'événement",
    garderLEvenement: "Garder l'événement",
    evenementSupprime: "«\u00A0{nom}\u00A0» est supprimé.",
    nActions: ["{n} action", "{n} actions"],
    nCreneaux: ["{n} créneau", "{n} créneaux"],
    nInscrits: ["{n} personne inscrite", "{n} personnes inscrites"],
    // {liste} : on ne cite que ce qui existe, avec des virgules, et « et » avant le dernier.
    listeVirgule: ", ",
    listeEt: "{debut} et {dernier}",

    // Refaire cet événement
    refaireCetEvenement: "Refaire cet événement",
    refaireTexte: "La copie reprend {liste}. Les actions repartent à «\u00A0À faire\u00A0» et personne n'est inscrit. «\u00A0{nom}\u00A0» ne change pas.",
    refaireTexteVide: "La copie reprend le nom, les horaires et le lieu. «\u00A0{nom}\u00A0» ne change pas.",
    champNouvelleDate: "Nouvelle date",
    creerLaCopie: "Créer la copie",
    evenementRefait: "«\u00A0{nom}\u00A0» est recopié au {date}. Vérifiez ses actions et ses créneaux.",

    // Lien personnel d'un parent, après la suppression de l'événement
    // Demande 007d : la phrase n'a pas de point final, {nom} finit déjà par le point de l'initiale (« Olivier H. »).
    lienInscritAuNom: "Inscrit au nom de {nom}",
    lienEvenementSupprime: "Cet événement n'existe plus.",
    lienEvenementSupprimeAide: "Le bureau de l'association peut vous renseigner.",

    // Messages à envoyer : le nom de l'événement entre guillemets, jamais précédé de « le » ou « la »
    messageCoupsDeMain: "Bonjour, on cherche des parents pour « {nom} », {date}. Même une heure aide beaucoup, sans créer de compte : {lien}",
    messageLienPersonnel: "Je suis volontaire pour « {nom} » : {creneau}, {date}, {horaire}. Pour annuler : {lien}",

    // ---------- Demande 007 : les mots des messages propres à une association ----------
    msgChampQuestionAide: "Par exemple : Qui peut tenir la buvette samedi ?",
    msgAGestion: "Le bureau",
    // Demande 009 : une idée est toujours adressée aussi au bureau ; les exemples des champs ; l'événement né d'une idée.
    msgChampIdeeAide: "Par exemple : Une tombola à la kermesse ?",
    msgIdeeAussiGestion: "Le bureau la reçoit aussi : il peut la retenir.",
    msgAEtGestion: "{destinataires} et le bureau",
    msgChampInfoAide: "Par exemple : La réunion de jeudi est décalée à mardi, 20\u00A0h\u00A030.",
    msgIdeeEnEvenement: "En faire un événement",
    msgIdeeNomRaccourci: "Le titre de l'idée a été raccourci à 60 lettres. Vérifiez le nom.",
    msgIdeeDevenueEvenement: "Devenue l'événement « {nom} »",
    msgEvenementVientIdee: "Vient de l'idée « {titre} »",
    msgErreurVisiteurEcrire: "Vous pouvez répondre aux messages, pas en écrire.",
    msgChampEvenement: "Événement concerné",
    msgAucunEvenement: "Aucun",
    msgPourEvenement: "Pour : {titre}",
    msgVideAideVisiteur: "Les questions qu'on vous pose apparaîtront ici.",
    msgErreurVisiteur: "Vous pouvez répondre aux questions, pas en poser.",
    // Demande 007b : la phrase d'aide du réglage suit l'état du bouton.
    msgReglageAideEteint: "Seul le bureau écrit à tout le groupe.",
    msgReglageAideAllume: "Le bureau et les membres écrivent à tout le groupe.",
    // La ligne des créneaux à l'accueil du bureau, et la ligne d'aide de l'écran « Créneaux qui manquent de monde »
    accueilRappelsCreneaux: ["Voir le créneau qui manque de monde", "Voir les {n} créneaux qui manquent de monde"],
    accueilRappelsAide: "Les créneaux remplis à moins de la moitié",
    // Demande 007c : l'écran « Créneaux qui manquent de monde », ouvert par la ligne de l'accueil (bureau seulement)
    creneauxManqueTitre: "Créneaux qui manquent de monde",
    creneauManque: ["Il manque {n} personne", "Il manque {n} personnes"],
    creneauxManqueVide: "Aucun créneau ne manque de monde.",

    aideQuestions: [
      ["Comment créer un événement ?",
        "Ouvrez « Événements » et touchez « Créer un événement ». Seuls le nom et la date sont obligatoires. Ajoutez ensuite ses actions, puis ses postes pour les volontaires. Seul le bureau peut le faire."],
      // Demande 018 : une case à cocher, deux états.
      ["Comment dire qu'une action est faite\u00A0?",
        "Cochez la case à droite de l'action, dans «\u00A0Mes actions\u00A0» ou dans l'événement, onglet «\u00A0Actions\u00A0». Un commentaire est proposé juste après\u00A0; rien n'oblige à l'écrire. Pour rouvrir l'action, décochez la case. Seuls le bureau et ceux à qui l'action est confiée ont la case."],
      // Demande 018b : zéro référent, « Je m'en occupe », se désister.
      ["Comment noter une action sans savoir qui la fera\u00A0?",
        "Dans «\u00A0Ajouter une action\u00A0», ne cochez personne sous «\u00A0Qui s'en occupe\u00A0?\u00A0». L'action est «\u00A0À prendre\u00A0», en haut de l'onglet «\u00A0Actions\u00A0» de l'événement\u00A0: une personne du bureau ou un membre touche «\u00A0Je m'en occupe\u00A0». Pour se désister, elle ouvre l'action et touche «\u00A0Je ne peux plus m'en occuper\u00A0»\u00A0: le bureau est prévenu."],
      ["Comment trouver des parents pour aider ?",
        "Dans l'événement, onglet « Volontaires », touchez « Partager le tableau », puis « Copier le lien ». Collez-le dans le groupe de la classe ou envoyez-le sur WhatsApp."],
      ["Que voient les parents ?",
        "Seulement le tableau des volontaires, avec le prénom et l'initiale de ceux qui viennent. Ils n'ont pas besoin de compte et ne voient jamais les coordonnées."],
      ["Comment partager le bilan de la fête ?",
        "Dans l'événement passé, onglet « Bilan », touchez « Partager sur WhatsApp » ou « Enregistrer l'image »."],
      ["Un parent veut annuler, que faire ?",
        "Rien : il se retire lui-même, en touchant sa case sur l'appareil qui a servi à s'inscrire, ou avec son lien personnel. La place se libère toute seule."],
      // Demande 021 : la vue du bureau.
      ["Comment joindre un volontaire ?",
        "Dans l'événement, onglet «\u00A0Volontaires\u00A0», touchez sa case\u00A0: son nom complet et son contact s'affichent. Pour la liste entière, à l'ordinateur\u00A0: «\u00A0Exporter les inscrits\u00A0». Seul le bureau les voit."],
      // Demande 020b : la feuille imprimée.
      ["Comment afficher le tableau à la buvette\u00A0?",
        "À l'ordinateur, dans l'événement, onglet «\u00A0Volontaires\u00A0», touchez «\u00A0Imprimer le tableau\u00A0». La feuille montre le prénom et l'initiale, jamais les coordonnées."],
      // Demande 020c : fermer un créneau (téléphone et ordinateur), corriger ou supprimer un poste (ordinateur).
      ["Comment fermer un créneau\u00A0?",
        "Dans l'événement, onglet «\u00A0Volontaires\u00A0», touchez le nom du poste, puis «\u00A0Fermer ce créneau\u00A0». Le tableau affiche «\u00A0Fermé\u00A0» et plus personne ne peut s'y inscrire. Si des personnes y sont inscrites, une fenêtre les nomme\u00A0: elles perdent leur place, et celles qui ont laissé un contact sont prévenues. «\u00A0Rouvrir ce créneau\u00A0» lui rend ses places."],
      ["Comment corriger ou supprimer un poste\u00A0?",
        "À l'ordinateur, dans l'événement, onglet «\u00A0Volontaires\u00A0», touchez le nom du poste. Changez son nom, ses heures ou ses places, puis «\u00A0Enregistrer le poste\u00A0». «\u00A0Supprimer ce poste\u00A0» est en bas de l'écran."],
      // Demande 025 : les réunions et leurs comptes rendus.
      ["Comment écrire un compte rendu\u00A0?",
        "Ouvrez «\u00A0Association\u00A0», puis «\u00A0Réunions\u00A0», et touchez «\u00A0Créer une réunion\u00A0». Touchez un chapitre pour écrire\u00A0: tout s'enregistre seul. Seul le bureau voit les comptes rendus."],
      // Demande 024b : les retours d'un événement.
      ["Comment se souvenir de ce qui a manqué\u00A0?",
        "Après l'événement, touchez «\u00A0Noter les retours\u00A0» à l'accueil. Quand vous refaites l'événement, ces remarques s'affichent. Seul le bureau les lit."],
      // Demande 028 : le dossier de passation.
      ["Comment passer la main au nouveau bureau\u00A0?",
        "Ouvrez «\u00A0Association\u00A0» et touchez «\u00A0Préparer la passation\u00A0», puis «\u00A0Imprimer le dossier\u00A0». Seul le bureau peut le faire."],
      ["Comment ajouter une personne ou une équipe ?",
        "Ouvrez « Association », puis « Personnes » ou « Équipes ». Seul le bureau peut modifier ces listes ; l'équipe « Le bureau » se forme d'office."],
      ["Comment demander qui est partant ?",
        "Ouvrez « Messages », touchez « Écrire un message », puis « Demander qui est partant ». Écrivez la question, choisissez à qui, envoyez. Chacun répond Oui ou Non."],
      ["Comment ajouter une précision à ma réponse ?",
        "Ouvrez le message et écrivez sous « Commentaires », tout en bas. 300 caractères au plus."],
      ["Comment lancer une idée ?",
        "Ouvrez « Messages », touchez « Écrire un message », puis « Lancer une idée ». Écrivez-la en une ligne, choisissez à qui, envoyez. Chacun peut dire Bonne idée."],
      ["Comment savoir qui a vu mon info ?",
        "Ouvrez votre info dans « Messages » : le nombre de personnes qui l'ont vue est écrit sous le texte. Touchez « N'ont pas encore vu » pour lire les noms."],
      ["Comment faire répondre ceux qui n'ont pas MonAsso ?",
        "Ouvrez la question et touchez « Copier le lien ». Envoyez-le : chacun répond Oui ou Non, sans créer de compte."]
    ],
    aideAutreTexte: "Demandez à un membre du bureau. Dans la vraie application, un bouton permettra d'écrire à l'équipe MonAsso.",
    lienInconnuAide: "Le bureau de l'association peut vous aider.",
    charteCouleurReservee: "Seul le bureau peut changer la couleur de l'association.",
    charteCouleurTitre: "Couleur de l'association",
    charteCouleurTexte: "Essayez une autre couleur principale : tout l'affichage suit, en restant lisible.",
    charteCouleurDetail: "Aplats, repères, illustrations. Remplaçable par celle de l'association.",
    charteExemplePrincipal: "Créer un événement",
    charteEtatLecture: "État d'une action, en lecture seule",
    // Demande 017 : le libellé n'est plus souligné, le chevron dit qu'il s'ouvre.
    charteLigneOuvre: "Le libellé ouvre l'action, le chevron le montre",
    // Demande 018 : les lignes d'action de la page Charte. exemples : libellé, événement et référent de chaque ligne montrée (inertes).
    charteActions: {
      titre: "Actions",
      caseVide: "Une action à faire, pour qui peut la cocher\u00A0: une case vide. C'est un endroit où la forme n'a pas de mot à côté d'elle\u00A0; la ligne dit la date, et le mot reste lu.",
      caseCochee: "Une action faite\u00A0: la case pleine, le libellé gris, et «\u00A0Fait le…\u00A0». Jamais barrée.",
      etiquettes: "Pour qui lit seulement\u00A0: «\u00A0À faire\u00A0», ou «\u00A0Fait le 3\u00A0déc.\u00A0», du même gris. Le mot «\u00A0Fait\u00A0» ne s'écrit qu'une fois.",
      commentaire: "Juste après la coche, un commentaire est proposé, jamais imposé.",
      retard: "Seul le retard garde le rouge, toujours avec ses mots.",
      // Demande 018b.
      aPrendre: "«\u00A0À prendre\u00A0» se lit\u00A0; «\u00A0Je m'en occupe\u00A0» se touche\u00A0: lui seul porte un trait.",
      reservee: "Le cadenas ne va jamais sans ses mots\u00A0: «\u00A0Réservée au bureau\u00A0».",
      choixPlusieurs: "Un choix à plusieurs cases, replié\u00A0: son résumé nomme ce qui est coché.",
      exemplePersonnes: ["Claire", "Malik", "Nadia"],
      exempleEvenement: "Kermesse",
      exempleQuand: "pour le sam. 12\u00A0juin",
      exempleRetard: "en retard de 17 jours",
      exempleJour: "3\u00A0déc.",
      exemples: { caseVide: ["Commander les gobelets", "Malik"], caseCochee: ["Imprimer les affiches", "Julien"], aFaire: ["Réserver la salle polyvalente", "Claire"], faite: ["Prévenir la directrice", "Sophie"],
        commentaire: ["Faire le plan des emplacements", "Nadia"], retard: ["Demander l'arrêté en mairie", "Claire"],
        // reservee : jamais le libellé ni le référent d'une action réservée des données d'exemple ; tout le monde ouvre cette page (critère 15).
        aPrendre: ["Prêter deux tables pliantes"], reservee: ["Comparer les devis", "Sophie"] }
    },
    charteRegleVocabulaire: "« Actions » côté bureau, « volontaires » côté parents.",

    // ---------- Grand vert, 2ᵉ passe (demande du 6 déc., mots de l'ergonomie dans docs/recette/grand-vert-2e-passe.md) ----------
    // Accueil : la liste « À faire », au format des lignes de postes.
    accueilAFaire: "À faire",
    accueilAFaireVide: "Tout est fait.",
    accueilVoirMesActions: "Voir mes actions",
    actionEnRetard: "En retard",
    // Fiche d'un événement au téléphone : la liste des postes et la carte récap.
    postesTitre: "Postes",
    posteVolontairesSur: ["{n} volontaire sur {total}", "{n} volontaires sur {total}"],
    posteRecettesLu: "Recettes prévues : {montant}",
    recapRecettesPrevues: "recettes prévues",
    recapPostes: ["poste", "postes"]
    // Les trois mots de l'inscription par lien (tableauLienTitre, tableauLienChoisirTexte, validerLeCreneau) ne sont pas ajoutés :
    // la page par lien garde la structure de la 021 (arbitrage de la session, point 2).
  }
};

if (typeof module !== "undefined") { module.exports = MOTS; }
