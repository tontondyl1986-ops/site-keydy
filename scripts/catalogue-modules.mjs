// Contenu des pages « Modules Keydy Suite », famille par famille.
//
// Les PRIX ne sont jamais écrits ici : ils viennent de GET /api/keydy/catalog
// au moment de la génération (scripts/generer-pages-catalogue.mjs).
//
// Les textes reprennent docs/modules-keydy-detail.html (« Ce que cela comprend »)
// et, pour les détails d'écran, les aides intégrées de KeydyWeb
// (ModuleHelpCatalog, CalculationCategories). Aucune fonction non livrée :
// ce qui n'est pas souscriptible va dans `preparation` et s'affiche sans prix.
//
// Règles de rédaction : aucun nom de vrai client, aucune promesse d'essai,
// « devis PDF » et jamais le nom d'un logiciel tiers de devis.
//
// Lots de livraison (15/12/2026). K1 = production de KeydyWeb du 15/12 (nouvelle
// interface, reprise des lignes d'un autre devis, calcul VMC, recherche globale,
// vignettes d'images dans la fenêtre de discussion). Les textes des lots suivants
// sont déjà écrits ici mais NE S'AFFICHENT PAS tant que leur lot n'est pas dans
// LOTS_EN_PRODUCTION : K1, K2a (déployée le 16/12/2026) ; à venir : K2b (KeydyApp 2.3.113), KA (Keydy Assistant).
// Pour publier un lot : l'ajouter APRÈS son déploiement, puis
// `npm run catalogue:pages` et relire les pages générées.
// Aucune promesse publique d'une fonction non livrée.
const LOTS_EN_PRODUCTION = new Set(['K1', 'K2a']);
/** Puce(s) affichée(s) seulement quand le lot est en production. */
const si = (lot, ...textes) => (LOTS_EN_PRODUCTION.has(lot) ? textes : []);
/** Phrase ajoutée à un texte seulement quand le lot est en production. */
const siTexte = (lot, texte) => (LOTS_EN_PRODUCTION.has(lot) ? texte : '');

export const socle = {
  title: 'Socle Keydy',
  intro: 'La base commune de chaque abonnement : vos clients, leurs sites, leurs installations et vos devis, dans un même espace.',
  items: [
    'Clients, sites et installations : coordonnées, contacts, équipements et historique du dossier.',
    'Devis : lignes, options, document PDF, envoi et signature en ligne.',
    'Un menu rangé en familles de couleur et, dans l’en-tête, une recherche globale (loupe ou Ctrl+K) : clients, sites, devis et, selon vos modules, factures et interventions, aussi par leur numéro.'
  ],
  note: 'La facturation et les autres modules ne sont compris que s’ils sont souscrits.',
  media: [
    {id: 'clients', title: 'Clients, contacts et sites', image: 'assets/img/modules/clients.webp', alt: 'Fiche client et coordonnées dans Keydy', video: 'assets/video/clients.mp4?v=3',
      intro: 'Retrouvez les personnes à joindre et les lieux où intervenir à partir d’une fiche client.',
      items: ['Recherche du client, de ses coordonnées et de ses contacts.', 'Plusieurs sites par client, avec une adresse d’intervention distincte de celle de facturation.', 'Interventions et documents liés au dossier.',
        ...si('K2a', 'Alerte sur la fiche, au choix : consigne importante (un rappel pour l’équipe) ou ne plus intervenir.')],
      example: 'Enregistrez un syndic avec son adresse de facturation, puis rattachez-lui chacun des immeubles à entretenir.'},
    {id: 'installations', title: 'Installations et équipements', image: 'assets/img/modules/installations.webp', alt: 'Fiche technique d’une installation avec sa marque et son modèle', video: 'assets/video/installations.mp4?v=3',
      intro: 'Consultez la fiche technique de l’appareil sur lequel vous allez intervenir.',
      items: ['Chaque équipement rattaché à son site et à son emplacement.', 'Marque, modèle, numéro de série et caractéristiques utiles.', 'Historique d’entretien et prochaine échéance renseignée.'],
      example: 'Retrouvez la référence et le numéro de série de la chaudière du deuxième bâtiment avant de préparer la visite.'},
    {id: 'devis', title: 'Devis', image: 'assets/img/modules/devis.webp', alt: 'Liste des devis avec le client, le sujet, le responsable et les montants', video: 'assets/video/devis.mp4?v=3',
      intro: 'Préparez une offre à partir du dossier client et suivez sa décision.',
      items: ['Articles, quantités, prix et taux de TVA, depuis le catalogue ou en saisie libre.', 'Reprise de tout ou partie des lignes d’un autre devis, à la suite ou à la place, sans changer le numéro du devis ouvert.', 'Relecture du devis PDF avant l’envoi au client.', 'Lien de signature électronique et suivi de l’état du devis.'],
      example: 'Chiffrez le remplacement d’un circulateur, vérifiez le PDF et retrouvez le devis signé dans le dossier.'}
  ]
};

export const utilisateurs = {
  title: 'Utilisateurs KeydyWeb et KeydyApp',
  items: [
    'Un compte par personne, valable au bureau (KeydyWeb) et sur Android (KeydyApp), sans double licence.',
    'Les fonctions accessibles dépendent du rôle de la personne et des modules souscrits.',
    ...si('K2a', 'Menu réglable par chacun : modules ouverts au clic ou au survol, délais d’ouverture et de fermeture, un seul module ouvert à la fois.', 'Après chaque mise à jour, une fenêtre « Quoi de neuf » adaptée au rôle de chacun, et l’historique des nouveautés dans l’aide.')
  ]
};

export const familles = [
  {
    id: 'terrain', file: 'modules-terrain.html', title: 'Terrain et interventions',
    lead: 'Planifiez les visites, équipez vos techniciens et suivez les équipements de vos clients, de l’échéance d’entretien à l’attestation.',
    modules: [
      {key: 'PLANNING', intro: 'Organisez les rendez-vous et répartissez le travail entre vos collaborateurs.',
        items: ['Calendrier des rendez-vous en vue jour, semaine ou mois, filtrable par technicien.',
          'Affectation d’un rendez-vous : technicien, client, site, créneau et type d’intervention.',
          'Contrôle des indisponibilités et des chevauchements avant d’enregistrer.',
          'Accès mobile léger : agenda et ouverture de la navigation vers le site.'],
        note: 'Les rapports terrain complets relèvent du module Interventions terrain avancées.',
        example: 'Un client demande de reporter son entretien. Déplacez la visite au lendemain et choisissez un collègue disponible.',
        media: {image: 'assets/img/modules/planning.webp', alt: 'Calendrier mensuel des rendez-vous avec les couleurs des techniciens', video: 'assets/video/planning.mp4?v=3'}},
      {key: 'MOBILE', intro: 'Préparez et complétez les interventions depuis KeydyApp, l’application Android des techniciens.',
        items: ['Dossiers terrain : rendez-vous, client, site et installation.',
          'Rapports : travaux réalisés, travaux à prévoir, articles, main-d’œuvre et photos.',
          'Signatures du client et du technicien, clôture et bon de travail.',
          'Enregistrement local des opérations prises en charge, puis synchronisation au retour du réseau.',
          ...si('K2b', 'Agenda : description, installation, téléphone et commune visibles sur chaque rendez-vous, et compteur des rendez-vous du jour.', 'Matériel noté en quantités sur la tablette ; les prix restent gérés au bureau.')],
        note: 'KeydyApp s’installe sur Android à partir d’un fichier APK téléchargé depuis votre compte Keydy. Les attestations, le pointage, les congés et la messagerie suivent leurs propres modules.',
        link: {href: 'points-depannage.html', label: 'Points dépannage et Boutique Keydy (en cours de lancement)'},
        example: 'Consultez le dossier avant de partir, ajoutez une photo et le rapport sur place, puis vérifiez leur envoi.',
        media: {image: 'assets/img/modules/keydyapp-parcours-illustre.png', alt: 'Parcours illustré de KeydyApp, de la consultation de l’agenda à la synchronisation du rapport', video: 'assets/video/keydyapp.mp4?v=3'}},
      {key: 'SAV', intro: 'Suivez les équipements à entretenir et préparez vos tournées.',
        items: ['Suivi des sites, des installations et des échéances d’entretien.',
          'Repérage des entretiens en retard ou à venir, filtres par code postal et par combustible.',
          'Préparation des tournées et planification des visites.',
          'Inclus : attestations d’entretien et de mise en service pour les équipements pris en charge.'],
        note: 'Les attestations restent à contrôler et à signer par le professionnel habilité. Le journal F-Gas est un module distinct.',
        example: 'Regroupez les entretiens dus sous 30 jours dans un même code postal avant de fixer les rendez-vous.',
        media: {image: 'assets/img/modules/tournees.webp', alt: 'Liste fictive des entretiens à programmer et de leurs échéances', video: 'assets/video/tournees.mp4?v=3'}},
      {key: 'CYCLE_VIE', intro: 'Repérez les équipements à remplacer ou dont la garantie expire.',
        items: ['Liste des équipements filtrable par catégorie ou par statut.',
          'Remplacement estimé à partir de la mise en service et de la durée de vie saisie, ou de la durée habituelle de la catégorie.',
          'Correction de la fin de garantie et de la durée de vie.'],
        note: 'Rien n’est envoyé automatiquement au client.'},
      {key: 'CARTE_SITES', intro: 'Retrouvez vos clients et leurs sites d’intervention sur une carte.',
        items: ['Carte des sites et localisation des adresses.',
          'Accès au client, à l’adresse et au dossier depuis la carte.'],
        note: 'La position en direct des véhicules relève de la géolocalisation de la flotte, en préparation.'},
      {key: 'ATTESTATIONS_PERSO', intro: 'Adaptez les modèles d’attestation à votre entreprise.',
        items: ['Personnalisation des modèles d’attestation.'],
        note: 'Distinct des attestations d’entretien et de mise en service déjà incluses avec Tournées d’entretiens.'},
      {key: 'FGAS', intro: 'Tenez le registre des opérations sur les fluides frigorigènes.',
        items: ['Équipements et interventions concernés par les fluides.',
          'Saisie des quantités, des mesures, des dates et des intervenants.',
          'Consultation du registre et conservation des justificatifs.'],
        note: 'Ce registre ne remplace ni les qualifications ni les vérifications réglementaires du professionnel.'}
    ],
    preparation: []
  },
  {
    id: 'gestion', file: 'modules-gestion.html', title: 'Factures, chantiers et comptabilité',
    lead: 'Du devis signé à la facture, puis au comptable : suivez vos chantiers, vos paiements et vos indicateurs.',
    showSocle: true,
    modules: [
      {key: 'FACTURATION', intro: 'Passez de la prestation réalisée à la facture, puis au suivi du paiement.',
        items: ['Factures et notes de crédit : numérotation, TVA et suivi des paiements.',
          'Facture préparée depuis un devis ou une intervention, lignes vérifiées avant validation.',
          'Envoi du PDF par e-mail, ou sur le réseau Peppol lorsque le service est configuré.',
          'Paiements totaux ou partiels et solde restant dû.'],
        note: 'L’envoi Peppol passe par e-invoice.be : les crédits d’envoi s’y achètent et ne sont pas compris dans l’abonnement.',
        link: {href: 'facturation-electronique-peppol.html', label: 'La facturation électronique Peppol'},
        example: 'Contrôlez la facture d’une réparation et enregistrez le premier paiement reçu pour suivre le montant restant dû.',
        media: {image: 'assets/img/modules/factures.webp', alt: 'Écran de facturation avec les montants et le suivi du solde', video: 'assets/video/facturation.mp4?v=3'}},
      {key: 'CHANTIER', intro: 'Suivez les travaux et leur facturation progressive, chantier par chantier.',
        items: ['Dossiers de chantier, lots, lignes et documents associés.',
          'Avenants et suivi des prestations prévues et réalisées.',
          'États d’avancement, acomptes et facturation progressive.'],
        note: 'Les commandes aux fournisseurs relèvent du module Achats & fournisseurs.'},
      {key: 'COMPTA', intro: 'Complétez la facturation par les outils comptables et de TVA.',
        items: ['Journaux des ventes et des achats, encodage des achats.',
          'Balance et préparation de la déclaration TVA.',
          'Journal comptable, plan de comptes et contrôles de période.',
          'Rapprochement des paiements avec les factures.',
          'Exports comptables, dont WinBooks, BOB et Winauditor.',
          'Accès nominatif de votre comptable, avec les droits que vous lui donnez : il consulte les pièces et leurs justificatifs, la TVA de la période, vous laisse ses remarques et télécharge l’archive des périodes verrouillées.',
          ...si('K2a', 'Aperçu en lecture seule du portail tel que votre comptable le voit.')],
        note: 'La vérification comptable reste à la charge du professionnel.'},
      {key: 'REPORTS', intro: 'Consultez les indicateurs de gestion tirés de vos données.',
        items: ['Chiffre d’affaires mensuel, principaux clients et débiteurs.',
          'Rapports d’interventions et d’heures des techniciens.',
          'Indicateurs de pointage et de flotte lorsque ces modules sont souscrits.',
          'Export du rapport avec sa période de référence.'],
        note: 'Ce module n’active pas la saisie propre aux autres modules.'},
      {key: 'PORTAIL', intro: 'Donnez à vos clients un accès à leurs documents.',
        items: ['Consultation des devis, des factures et des documents rendus disponibles.',
          'Signature des devis en ligne.',
          'Demandes du client et choix de rendez-vous, selon votre configuration.'],
        note: 'Chaque accès est propre à un client et ne donne accès à aucun autre dossier.'}
    ],
    preparation: ['ASSISTANT']
  },
  {
    id: 'equipe', file: 'modules-equipe.html', title: 'Équipe et communication',
    lead: 'Les fiches de vos collaborateurs, leurs absences, leurs heures, leurs tâches et vos échanges internes.',
    modules: [
      {key: 'EMPLOYES', intro: 'Centralisez les fiches de vos collaborateurs.',
        items: ['Fiches employés, coordonnées et informations professionnelles.',
          'Horaire de travail par jour, avec les pauses et les jours de repos.',
          'Droits d’accès et modules accessibles pour chaque collaborateur.',
          'Validation des congés de l’équipe lorsque Congés & absences est aussi souscrit.',
          ...si('K2a', 'Agréments : plusieurs documents par agrément (certificat et recyclages), date d’expiration et dossier complet en un PDF.')]},
      {key: 'CONGES', intro: 'Centralisez les demandes d’absence et leurs justificatifs.',
        items: ['Demandes de congé et d’absence, pour une journée entière ou partielle, avec leur motif.',
          'Suivi des demandes, des statuts, des soldes et des justificatifs.',
          'Validation par les RH lorsque Employés & RH est aussi souscrit.'],
        note: 'Le pointage et les feuilles de temps forment un module distinct.'},
      {key: 'POINTAGE', intro: 'Suivez les heures réellement prestées.',
        items: ['Pointage de l’arrivée, des pauses et du départ.',
          'Comparaison jour par jour des heures prévues, travaillées et de l’écart.',
          'Feuilles de temps, rectifications motivées et tableau de bord RH.'],
        note: 'Les résultats doivent être vérifiés avant leur utilisation pour la paie.'},
      {key: 'TACHES', intro: 'Répartissez et suivez les actions de l’équipe.',
        items: ['Création et affectation des tâches.',
          'Échéances, priorités et suivi de l’avancement.',
          'Consultation des tâches attribuées à chaque collaborateur.']},
      {key: 'MESSAGERIE', intro: 'Échangez entre le bureau et le terrain, dans Keydy.',
        items: ['Conversations individuelles ou de groupe.',
          'Pièces jointes et confirmations de lecture disponibles.',
          'Images reçues affichées en vignette dans la fenêtre de discussion.',
          ...si('K2b', 'Photos envoyées et reçues dans KeydyApp.'),
          'Notifications qui ouvrent le dossier concerné.'],
        note: 'La boîte mail partagée est un module distinct.',
        example: 'Envoyez un schéma à l’équipe, puis ouvrez un devis signé depuis l’alerte de signature.',
        media: {image: 'assets/img/modules/messagerie.webp', alt: 'Conversation de démonstration dans la messagerie Keydy', video: 'assets/video/messagerie.mp4?v=3'}},
      {key: 'BOITE_MAIL', intro: 'Consultez et traitez vos e-mails professionnels dans Keydy.',
        items: ['Connexion des comptes de messagerie configurés.',
          'Lecture, rédaction et envoi d’e-mails avec leurs pièces jointes.',
          'Contrôle de l’expéditeur, des destinataires et de l’état d’envoi.'],
        note: 'L’adresse e-mail et l’abonnement de messagerie chez votre fournisseur ne sont pas compris.'}
    ],
    preparation: []
  },
  {
    id: 'logistique', file: 'modules-logistique.html', title: 'Stock, achats, véhicules et outillage',
    lead: 'Vos articles, votre dépôt, vos fournisseurs, vos véhicules et vos outils, au bureau comme sur le terrain.',
    modules: [
      {key: 'STOCK', intro: 'Gérez votre catalogue et suivez vos articles.',
        items: ['Fiches articles, familles, prix, unités et taux de TVA.',
          'Quantités, mouvements et historique du stock.',
          'Recherche par référence, désignation ou code-barres.',
          'Reprise d’un article dans un devis ou une facture.'],
        note: 'Les commandes aux fournisseurs sont comprises dans Achats & fournisseurs.',
        example: 'Vérifiez la disponibilité d’un circulateur, puis reprenez sa référence dans votre devis.',
        media: {image: 'assets/img/modules/catalogue.webp', alt: 'Catalogue Keydy avec les références et les détails des articles', video: 'assets/video/catalogue.mp4?v=3'}},
      {key: 'DEPOT_3D', intro: 'Aménagez votre dépôt et retrouvez les articles rangés.',
        items: ['Plan du dépôt dessiné en 2D et consultable en 3D, annexes et bâtiments compris.',
          'Rayonnages, travées et niveaux nommés par des codes courts.',
          'Rangement et déplacement des articles vers un emplacement précis.'],
        note: 'Les quantités restent celles du stock global.'},
      {key: 'FOURNISSEURS', intro: 'Gérez vos fournisseurs et préparez vos approvisionnements.',
        items: ['Fiches et coordonnées des fournisseurs.',
          'Inclus : commandes aux fournisseurs et contrôle des quantités reçues.',
          'Inclus : bons de commande de chantier.']},
      {key: 'FLOTTE', intro: 'Centralisez vos véhicules et leur suivi.',
        items: ['Fiches véhicules, immatriculation et caractéristiques.',
          'Affectation à un employé et documents du véhicule.',
          'Suivi des échéances et des entretiens du parc.'],
        note: 'Le suivi GPS en direct n’est pas compris : la géolocalisation de la flotte est en préparation.'},
      {key: 'OUTILLAGE', intro: 'Retrouvez vos outils et suivez leurs affectations.',
        items: ['Inventaire et fiches des outils.',
          'Affectation à un employé ou à un lieu.',
          'Carte de repérage lorsque des balises Bluetooth (BLE) compatibles sont installées.'],
        note: 'Les balises, les passerelles et les frais de connectivité ne sont pas compris.'}
    ],
    preparation: ['SCAN', 'FLOTTE_GPS']
  },
  {
    id: 'calculs', file: 'modules-calculs.html', title: 'Calculs techniques',
    lead: 'Des outils pour préparer et dimensionner vos installations. Le professionnel vérifie toujours les hypothèses et les résultats.'
      + siTexte('K2a', ' Les calculs enregistrés se retrouvent dans une même table et se rouvrent : chaque modification crée une nouvelle version, l’ancienne et son PDF restent.'),
    showSources: true,
    modules: [
      {key: 'CALCUL_CHAUFFAGE_SANITAIRE', intro: 'Les calculs de chauffage et d’eau chaude sanitaire.',
        items: ['Chauffage : coordonnées du projet, parois, locaux, ventilation et synthèse.',
          'Production : puissance de la chaudière, courbe de chauffe et temps de chauffe.',
          'Eau chaude sanitaire et mitigeur.',
          'Réseau : tuyauterie, vase d’expansion et plancher chauffant.',
          'Consommation mensuelle.'],
        note: 'Un calcul isolé ne constitue pas l’étude complète du bâtiment.'},
      {key: 'CALCUL_VMC', intro: 'Les débits et les diamètres de gaine de la ventilation mécanique contrôlée, local par local.',
        items: ['Locaux saisis un à un : nom, type proposé d’après le nom et toujours modifiable, surface obligatoire.',
          'Débit retenu et diamètre indicatif sur chaque ligne, recalculés à chaque ajout, modification ou suppression.',
          'Pulsion puis extraction, avec un sous-total chacune, et les totaux pour le collecteur.',
          'Rapport PDF avec la méthode et ses limites, à lier au client, au site ou au chantier.',
          ...si('K2a', 'Débits gardés sur le site du client et rattachement à un chantier créé plus tard.'),
          ...si('K2b', 'Fiche d’équilibrage dans KeydyApp : débits de conception repris, débits mesurés et écart, rapport signé.')],
        note: 'Estimation résidentielle selon la méthode de la NBN D 50-001 : ni mesure sur site ni attestation. Les pertes de charge et le réseau complet restent à dimensionner.'},
      {key: 'CALCUL_GAZ', intro: 'Les schémas et calculs des installations gaz.',
        items: ['Schéma isométrique de l’installation gaz.',
          'Ventilation du local des appareils à gaz.'],
        note: 'Le schéma ou le calcul ne vaut pas attestation de conformité.'},
      {key: 'CALCUL_SOLAIRE_PV', intro: 'La comparaison de scénarios solaires et photovoltaïques.',
        items: ['Solaire thermique.',
          'Photovoltaïque : puissance et amortissement.'],
        note: 'Les données du site, les prix et les hypothèses du scénario restent à vérifier.'},
      {key: 'CALCUL_ELECTRICITE', intro: 'Le calcul de la section d’un câble.',
        items: ['Section de câble selon la longueur et les caractéristiques électriques.'],
        note: 'Une section calculée ne qualifie pas l’installation électrique complète : les conditions de pose et les protections se vérifient séparément.'},
      {key: 'CALCUL_COMPLET', intro: 'Toutes les catégories de calcul dans un seul module.',
        items: ['Chauffage et sanitaire, ventilation VMC, gaz, solaire et photovoltaïque, électricité.',
          'Le pack remplace les catégories choisies séparément : elles ne sont pas facturées deux fois.']}
    ],
    preparation: ['CAD', 'CERTIBEAU']
  }
];

/** Textes des modules en préparation : affichés SANS prix. */
export const preparation = {
  SCAN: 'Application de scan des QR codes et codes-barres pour les articles, les réceptions, les livraisons et les inventaires. Elle dépendra du module Stock & articles.',
  FLOTTE_GPS: 'Suivi GPS des véhicules. Il dépendra du module Parc véhicules et d’un matériel compatible.',
  ASSISTANT: 'Fonctions d’assistance par intelligence artificielle. Le périmètre et les consommations seront précisés avant la mise en vente.',
  // KA, à utiliser SEULEMENT quand le catalogue propose le module (texte à relire par Dylan) :
  // 'Un assistant ouvert depuis l’en-tête de chaque écran et depuis KeydyApp : aide au dépannage, aide à
  //  l’utilisation de Keydy, questions sur les normes. Il ne cherche que ce que la personne peut déjà voir,
  //  et ne remplit rien sans confirmation.'
  CAD: 'Outils de dessin et de préparation technique.',
  CERTIBEAU: 'Préparation des données des dossiers CertIBEau.'
};

/** Ce qui n'est pas compris dans l'abonnement (services et matériel de tiers). */
export const nonCompris = [
  ['Crédits d’envoi Peppol', 'Ils s’achètent chez e-invoice.be, le point d’accès Peppol utilisé par Keydy.'],
  ['Appareil Android', 'Tablette ou smartphone Android sur lequel installer KeydyApp, à partir d’un fichier APK.'],
  ['Analyseur de combustion', 'Le Testo 300, pour transmettre ses mesures en Bluetooth à KeydyApp.'],
  ['Messagerie électronique', 'L’adresse et l’abonnement de messagerie chez votre fournisseur, pour la boîte mail partagée.'],
  ['Balises et connectivité', 'Les balises Bluetooth, les passerelles et leurs frais de connectivité, pour l’outillage.']
];
