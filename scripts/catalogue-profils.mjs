// Contenu de la page « Quel ensemble pour mon entreprise ? » (comparatif.html), lot L2.
//
// Les PRIX ne sont jamais écrits ici : chaque exemple est calculé par
// GET /api/keydy/preview au moment de la génération
// (scripts/generer-pages-catalogue.mjs). La génération s'arrête si un module
// cité ici n'est plus souscriptible ou si un prérequis manque.
//
// Point de départ : les modules que KeydyWeb conseille selon l'activité
// (KeydySubscribeView : entreprise générale → Chantiers, Calculs chauffage,
// Interventions terrain, Planning ; bureau d'études → Pack calculs, Chantiers,
// Tâches). Les textes « pourquoi » reprennent catalogue-modules.mjs.
// Aucun concurrent nommé, aucun nom de client.

export const profils = [
  {
    id: 'chauffagiste-seul', title: 'Chauffagiste seul',
    who: 'Vous entretenez et dépannez des chaudières et des pompes à chaleur, seul ou presque, et vous faites vous-même vos devis et vos factures.',
    users: 1, usersLabel: '1 utilisateur : vous, au bureau et sur la tablette',
    modules: ['PLANNING', 'MOBILE', 'SAV', 'FACTURATION'],
    why: {
      PLANNING: 'vos rendez-vous et l’accès à KeydyApp',
      MOBILE: 'le dossier, le rapport, les photos et la signature du client sur la tablette, même sans réseau',
      SAV: 'les entretiens à prévoir et les attestations d’entretien et de mise en service',
      FACTURATION: 'la facture à partir de l’intervention, et l’envoi Peppol'
    },
    options: ['CYCLE_VIE', 'FGAS', 'CALCUL_CHAUFFAGE_SANITAIRE', 'CARTE_SITES']
  },
  {
    id: 'pme', title: 'PME de 2 à 10 techniciens',
    who: 'Une équipe sur la route, une ou deux personnes au bureau, des entretiens, des dépannages et quelques chantiers d’installation.',
    users: 6, usersLabel: '6 utilisateurs : 5 techniciens et 1 personne au bureau',
    modules: ['PLANNING', 'MOBILE', 'SAV', 'FACTURATION', 'CHANTIER', 'STOCK', 'CONGES', 'MESSAGERIE'],
    why: {
      PLANNING: 'la répartition des rendez-vous entre les techniciens',
      MOBILE: 'les rapports terrain de toute l’équipe dans KeydyApp',
      SAV: 'les tournées d’entretien et les attestations',
      FACTURATION: 'les factures, les paiements et l’envoi Peppol',
      CHANTIER: 'les installations suivies par lots, avec états d’avancement et acomptes',
      STOCK: 'les articles repris dans les devis et les factures',
      CONGES: 'les demandes d’absence de l’équipe',
      MESSAGERIE: 'les échanges entre le bureau et le terrain'
    },
    options: ['EMPLOYES', 'POINTAGE', 'FOURNISSEURS', 'FLOTTE', 'REPORTS', 'FGAS', 'PORTAIL', 'COMPTA'],
    tierNote: true
  },
  {
    id: 'bureau-etudes', title: 'Entreprise avec bureau d’études ou PEB',
    who: 'Vous dimensionnez des installations de chauffage, de ventilation ou de gaz avant de les chiffrer, puis vous suivez leur réalisation.',
    users: 3, usersLabel: '3 utilisateurs',
    modules: ['CALCUL_COMPLET', 'CHANTIER', 'TACHES', 'FACTURATION'],
    why: {
      CALCUL_COMPLET: 'toutes les catégories de calcul : chauffage et sanitaire, VMC, gaz, solaire et photovoltaïque, électricité',
      CHANTIER: 'le suivi des travaux, des avenants et des états d’avancement',
      TACHES: 'la répartition des études et leur échéance',
      FACTURATION: 'les factures d’études et de travaux'
    },
    options: ['PLANNING', 'REPORTS', 'PORTAIL'],
    preparation: ['CAD'],
    note: 'Les calculs aident à préparer et à dimensionner : le professionnel vérifie toujours les hypothèses et les résultats. Keydy ne remplace pas le logiciel PEB officiel ni le travail du certificateur ou du responsable PEB.'
  },
  {
    id: 'electricien', title: 'Électricien ou installateur RGIE',
    who: 'Vous installez et rénovez des installations électriques et photovoltaïques, du devis à la réception.',
    users: 2, usersLabel: '2 utilisateurs',
    modules: ['PLANNING', 'MOBILE', 'FACTURATION', 'CHANTIER', 'CALCUL_ELECTRICITE', 'CALCUL_SOLAIRE_PV'],
    why: {
      PLANNING: 'vos rendez-vous et l’accès à KeydyApp',
      MOBILE: 'le rapport, les photos et la signature sur place',
      FACTURATION: 'les factures et l’envoi Peppol',
      CHANTIER: 'les installations suivies par lots et les acomptes',
      CALCUL_ELECTRICITE: 'la section d’un câble selon la longueur et les caractéristiques électriques',
      CALCUL_SOLAIRE_PV: 'la puissance et l’amortissement d’une installation photovoltaïque'
    },
    options: ['STOCK', 'OUTILLAGE', 'PORTAIL'],
    preparation: ['CAD'],
    note: 'Une section calculée ne qualifie pas l’installation complète : les conditions de pose, les protections et le contrôle RGIE se vérifient séparément.'
  }
];
