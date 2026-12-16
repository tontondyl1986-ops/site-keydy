// Contenu de la page « Questions fréquentes » (faq.html), lot L2.
//
// Les MONTANTS ne sont jamais écrits ici : ils viennent du catalogue public
// (GET /api/keydy/catalog et /api/keydy/preview) et sont passés dans `c`
// par scripts/generer-pages-catalogue.mjs.
//
// Sources des réponses (lecture seule) :
//  - KeydyWeb, conditions particulières de la souscription autonome :
//    KeydySubscriptionDocuments.terms (durée, renouvellement, résiliation) ;
//  - KeydyWeb, contrat et CGV en vigueur : resources/commercial/keydy-b2b-2026-10-23-r8.json ;
//  - KeydyWeb : KeydySubscribeView (Belgique, TVA indicative), DocumentationView
//    (APK, import et export Excel, résiliation), ApplicationAccessService
//    (KeydyApp avec Calendrier & planning ou Interventions terrain avancées),
//    KeydyCollectionService et KeydySubscriptionPortal (Stripe, carte ou
//    domiciliation SEPA pour l'abonnement en ligne : Bancontact n'est proposé
//    que pour un paiement ponctuel sans prélèvement, donc pas ici) ;
//  - décisions de Dylan du 11/12/2026 : engagement d'un mois ou de douze mois
//    résiliable sans préavis ; changement de modules le jour même, au prorata,
//    repris sur la facture suivante ; hébergement chez Hostinger ; données
//    gardées 30 jours après la résiliation puis supprimées ; support à
//    info@keydy.be ; KeydyApp sur Android uniquement ; reprise des données :
//    import Excel ou CSV guidé, fait par le client, inclus (la prestation à
//    1 500 EUR est retirée le 14/12/2026, décision du 11/12) ;
//  - KeydyApp : minSdk 26 (Android 8.0), Testo 300 en Bluetooth ;
//  - site : facturation-electronique-peppol.html, sources-donnees.html,
//    confidentialite.html, catalogue-modules.mjs.
//
// Un point incertain est signalé par un commentaire HTML « à confirmer » :
// il n'est pas affiché et il est retiré des données structurées.
// Règles : aucun nom de client, aucun concurrent, aucune promesse d'essai
// tant que le catalogue répond freeTrialAvailable=false.

export function faq(c) {
  const {money, tiers, userPrice, includedUsers, maxUsers, annualDiscount, vat,
    recurringPaymentRequired, subscriptionsOpen, freeTrialAvailable, freeTrialDays, modulesCount, perUserModules, sameDayModuleChange} = c;
  const tierText = tiers.map(t => `${money(t.price)} de ${t.start} à ${t.end} utilisateurs`).join(', ');
  const devis = '<a href="contact.html?produit=suite&amp;demande=devis">demandez un devis</a>';

  return [
    {
      id: 'prix', kicker: 'Prix et facturation', title: 'Ce que vous payez',
      questions: [
        {q: 'Comment le prix de Keydy Suite est-il calculé ?',
          a: `<p>Le prix mensuel additionne trois éléments : le socle, qui dépend de la taille de l’équipe (${tierText}), ${money(userPrice)} par utilisateur, puis les modules que vous choisissez. Tous ces montants sont hors TVA. Le détail figure dans la <a href="grille-tarifs.html">grille des tarifs</a>, et le <a href="tarifs.html">configurateur</a> calcule votre total.</p>`},
        {q: 'Un utilisateur est-il compris dans le socle ?',
          a: includedUsers === 0
            ? `<p>Non. Chaque utilisateur coûte ${money(userPrice)} HTVA par mois, en plus du socle. Une même licence couvre le bureau (KeydyWeb) et la tablette ou le smartphone (KeydyApp) : un technicien n’est pas facturé deux fois.</p>`
            : `<p>Le socle comprend ${includedUsers} utilisateur(s). Chaque utilisateur supplémentaire coûte ${money(userPrice)} HTVA par mois. Une même licence couvre KeydyWeb et KeydyApp.</p>`},
        {q: 'Les modules sont-ils facturés par utilisateur ?',
          a: `<p>${perUserModules.length ? `Non, sauf ${perUserModules.join(', ')}.` : 'Non.'} Un module est facturé une fois par entreprise et par mois, quel que soit le nombre d’utilisateurs. Si un module en nécessite un autre, par exemple Interventions terrain avancées avec Calendrier &amp; planning, le second est ajouté à votre sélection. ${modulesCount} modules sont aujourd’hui proposés : voir <a href="modules.html">les modules</a>.</p>`},
        {q: 'Y a-t-il une remise si je paie à l’année ?',
          a: `<p>Oui : le paiement annuel donne une remise de ${annualDiscount} % sur l’abonnement. Vous choisissez entre le paiement mensuel et le paiement annuel au moment de souscrire.</p>`},
        {q: 'Les prix affichés comprennent-ils la TVA ?',
          a: `<p>Non. Les prix sont hors TVA ; la TVA de ${vat} % s’y ajoute pour une entreprise belge. Pour une autre situation fiscale, ${devis}.</p>`},
        {q: 'Y a-t-il des frais de mise en service ?',
          a: `<p>Pas pour un abonnement souscrit en ligne : aucun frais de mise en service. Vous reprenez vous-même vos données existantes avec l’import guidé, inclus dans l’abonnement.</p>`},
        {q: 'Comment se fait le paiement ?',
          a: `<p>Le paiement se fait en ligne, par Stripe : vous choisissez la carte bancaire ou la domiciliation SEPA.${recurringPaymentRequired ? ' Les échéances suivantes sont ensuite prélevées automatiquement avec le même moyen de paiement : votre accord explicite au prélèvement est demandé au moment de souscrire.' : ''}</p><!-- à confirmer : envoi des factures d'abonnement par Peppol. -->`},
        {q: 'L’abonnement est-il déductible fiscalement ?',
          a: '<p>Pour les périodes imposables 2024 à 2027, les petites entreprises et les indépendants bénéficient d’une déduction majorée de 120 % sur les abonnements aux logiciels de facturation. Vérifiez avec votre comptable si elle s’applique à votre situation. Plus d’informations sur la page <a href="facturation-electronique-peppol.html">facturation électronique Peppol</a>.</p><!-- à confirmer : la déduction majorée couvre-t-elle tout l\'abonnement Keydy ou seulement la partie facturation ? Texte repris de la page Peppol déjà publiée. -->'}
      ]
    },
    {
      id: 'engagement', kicker: 'Engagement et résiliation', title: 'Durée, changements et arrêt',
      questions: [
        {q: 'Suis-je engagé pour un an ?',
          a: '<p>Seulement si vous le choisissez. En ligne, l’engagement dure un mois ou douze mois, selon votre choix. La période se renouvelle ensuite automatiquement, au même rythme et aux prix acceptés, tant que vous ne résiliez pas. Vous pouvez résilier sans préavis : l’accès reste ouvert jusqu’à la fin de la période payée. Un abonnement préparé par Keydy sur devis suit son propre contrat, qui prévoit une durée de douze mois renouvelable : lisez-le avant de signer.</p>'},
        {q: 'Comment résilier mon abonnement ?',
          a: '<p>L’administrateur résilie en ligne, dans Mon abonnement, rubrique Paiements et contrat. L’écran affiche la date de fin de la période payée avant votre confirmation. Vous gardez l’accès jusqu’à cette date, sans préavis supplémentaire. Il n’y a pas de remboursement automatique de la période en cours. Vous pouvez annuler la résiliation avant la date de fin.</p>'},
        {q: 'Puis-je ajouter ou retirer des modules en cours d’abonnement ?',
          a: '<p>Oui, dans Mon abonnement, rubrique Modules et réglages. Keydy affiche le nouveau prix avant que vous acceptiez. ' + (sameDayModuleChange
            ? 'Le changement prend effet le jour même : le montant est calculé au prorata des jours restants et repris sur votre facture suivante.'
            : 'Le changement prend effet le 1er du mois qui suit votre accord.') + ' Les données d’un module retiré sont conservées.</p>'},
        {q: 'Puis-je changer le nombre d’utilisateurs ?',
          a: `<p>Oui. Un ajout se fait par un changement d’abonnement, avec son prix et sa date d’effet. Désactiver le compte d’un collaborateur conserve ses données, mais ne réduit pas à lui seul le nombre de licences facturées : la réduction prend effet à la fin de la période payée. En ligne, l’abonnement va jusqu’à ${maxUsers} utilisateurs ; au-delà, ${devis}.</p>`},
        {q: 'Les prix peuvent-ils augmenter ?',
          a: '<p>Une hausse ne s’applique jamais sans votre accord écrit. La poursuite de l’utilisation ou le renouvellement automatique ne vaut pas acceptation d’un nouveau prix. Les nouveaux prix du catalogue concernent les nouvelles souscriptions.</p><!-- à confirmer : la clause « Révision et évolution des tarifs » (CGV R8) parle de périodes de 12 mois ; vérifier sa lecture pour un abonnement mensuel souscrit en ligne. -->'}
      ]
    },
    {
      id: 'donnees', kicker: 'Vos données', title: 'Hébergement, sauvegardes, export et RGPD',
      questions: [
        {q: 'Où mes données sont-elles hébergées ?',
          a: '<p>Keydy est hébergé chez Hostinger. Comme le prévoit le contrat, l’hébergement principal est situé dans l’Union européenne, avec des sauvegardes quotidiennes. Chaque entreprise dispose de son propre espace, séparé de ceux des autres organisations. Les prestataires techniques vous sont communiqués avant l’activation.</p><!-- à confirmer : pays du serveur (non documenté dans le dépôt KeydyWeb) et durée de conservation des sauvegardes ; confidentialite.html dit encore « prévu dans l\'Union européenne ». -->'},
        {q: 'À qui appartiennent mes données ?',
          a: '<p>À vous. Vous conservez vos droits sur les données que vous saisissez ou importez. Keydy ne les revend pas et ne les réutilise pas pour d’autres clients.</p>'},
        {q: 'Puis-je exporter mes données ?',
          a: '<p>Oui. Un administrateur peut exporter à tout moment vos clients, sites, installations et articles en Excel, depuis Importer mes données. Après une résiliation, vos données sont gardées 30 jours. Au moins 7 jours avant leur suppression, un e-mail vous envoie un lien vers leur export complet : un fichier ZIP lisible, avec vos tableaux et documents classés par dossier, sans frais. Elles sont ensuite supprimées. Vos factures, notes de crédit, paiements et pièces comptables sont conservés 10 ans, sans accès, comme le demande la loi belge (Code de la TVA, art. 60). Si vous reprenez votre abonnement avant la suppression, tout est gardé.</p>'},
        {q: 'Keydy respecte-t-il le RGPD ?',
          a: '<p>Pour les données de vos clients et de votre personnel, votre entreprise est responsable du traitement et Keydy agit comme sous-traitant, sur vos instructions. Une annexe de protection des données est jointe au contrat : confidentialité, sécurité, signalement des incidents, assistance, restitution et suppression. Les prestataires techniques et leurs pays de traitement sont communiqués et soumis à votre accord avant activation. Voir aussi la page <a href="confidentialite.html">confidentialité</a>.</p>'},
        {q: 'Puis-je changer de logiciel plus tard ?',
          a: '<p>Oui. Le contrat prévoit la réversibilité : vous pouvez demander par écrit le transfert de vos données vers un autre fournisseur ou leur effacement. Keydy ne facture pas de frais de changement de fournisseur ni de récupération standard des données.</p>'}
      ]
    },
    {
      id: 'support', kicker: 'Support', title: 'Aide et accompagnement',
      questions: [
        {q: 'Comment obtenir de l’aide ?',
          a: '<p>Par e-mail, à <a href="mailto:info@keydy.be">info@keydy.be</a>, du lundi au vendredi de 9 h à 17 h, heure de Bruxelles, hors jours fériés belges. Ces horaires sont ceux de prise en charge des demandes : ils ne garantissent pas un délai de réponse. Dans Keydy, le menu Aide donne accès à la documentation et aux guides par module.</p>'},
        {q: 'Le support est-il compris dans l’abonnement ?',
          a: '<p>Oui : le support par e-mail, la maintenance et les mises à jour sont compris. Une formation complémentaire, un import supplémentaire de données ou un développement spécifique font l’objet d’un devis distinct, accepté avant toute intervention. Rien n’est facturé automatiquement.</p>'},
        {q: 'Puis-je voir Keydy avant de m’abonner ?',
          a: '<p>Oui. Regardez la <a href="demonstration.html">vidéo de Keydy Suite</a>, les <a href="fonctionnalites.html">fonctionnalités</a> en images et le détail de chaque <a href="modules.html">module</a>. Pour une question précise, <a href="contact.html?produit=suite">contactez-nous</a>.</p>'}
      ]
    },
    {
      id: 'keydyapp', kicker: 'KeydyApp et matériel', title: 'Tablette, smartphone et appareils',
      questions: [
        {q: 'Sur quels appareils KeydyApp fonctionne-t-elle ?',
          a: '<p>KeydyApp fonctionne uniquement sur Android : une tablette ou un smartphone Android 8.0 ou plus récent. Elle n’existe pas pour iPad ni pour iPhone. Au bureau, KeydyWeb s’utilise dans le navigateur.</p>'},
        {q: 'Comment installer KeydyApp ?',
          a: '<p>KeydyApp n’est pas distribuée par le Play Store. Chaque utilisateur télécharge le fichier d’installation (APK) depuis son compte Keydy, dans Aide puis Documentation, l’ouvre et suit les instructions. Android peut demander d’autoriser le navigateur comme source d’installation. Pour une mise à jour, gardez l’application existante afin de conserver ses données locales.</p>'},
        {q: 'Quels modules faut-il pour utiliser KeydyApp ?',
          a: '<p>L’application est disponible dès que Calendrier &amp; planning est souscrit : agenda et ouverture de la navigation vers le site. Les dossiers terrain, rapports, photos, signatures et bons de travail relèvent du module <a href="modules-terrain.html#mobile">Interventions terrain avancées</a>. Les attestations d’entretien et de mise en service sont comprises dans <a href="modules-terrain.html#sav">Tournées d’entretiens</a>.</p>'},
        {q: 'KeydyApp fonctionne-t-elle sans réseau ?',
          a: '<p>Oui, pour les opérations prises en charge hors ligne avec Interventions terrain avancées : elles sont enregistrées sur l’appareil, puis synchronisées au retour du réseau. C’est prévu pour les caves et les chaufferies sans signal.</p>'},
        {q: 'Quel matériel faut-il prévoir ?',
          a: '<p>Le matériel n’est pas compris dans l’abonnement. Prévoyez un appareil Android par technicien qui utilise KeydyApp. Pour transmettre les mesures de combustion en Bluetooth, KeydyApp prend en charge l’analyseur Testo 300. La carte de l’outillage nécessite des balises Bluetooth compatibles. La liste complète figure dans « <a href="grille-tarifs.html#non-compris">Ce qui n’est pas compris</a> ».</p>'},
        // M13/M40, décision de Dylan du 16/12 : publié « en cours de lancement », sans valeur, barème,
        // date ni récompense précise (avis du comptable attendu).
        {q: 'Que sont les points dépannage et la Boutique Keydy ?',
          a: '<p>C’est en cours de lancement. Après chaque dépannage, le technicien confirme ou corrige la cause de la panne : ses prochains dépannages vont plus vite, et il aide les autres installateurs, car Keydy construit un réseau de diagnostic qui apprend des pannes réelles, de façon anonyme. Ses explications lui rapportent des points personnels et non transférables ; une explication bidon ne rapporte rien. Les points s’échangeront dans la Boutique Keydy, qui arrive bientôt. Détails sur la page <a href="points-depannage.html">Points dépannage et Boutique Keydy</a>.</p>'}
      ]
    },
    {
      id: 'peppol', kicker: 'Peppol', title: 'Facturation électronique',
      questions: [
        {q: 'Keydy envoie-t-il mes factures par Peppol ?',
          a: '<p>Oui, avec le module <a href="modules-gestion.html#facturation">Facturation</a>. Vous ouvrez un compte chez e-invoice.be, le point d’accès Peppol utilisé par Keydy, puis vous collez la clé API obtenue dans Paramètres, rubrique Peppol. Vos factures partent ensuite sur le réseau depuis Keydy.</p>'},
        {q: 'Les envois Peppol sont-ils compris dans l’abonnement ?',
          a: '<p>Non. Les crédits d’envoi s’achètent directement chez e-invoice.be et ne sont pas facturés par Keydy. Quand ils sont épuisés, Keydy vous le dit clairement.</p>'},
        {q: 'Keydy reçoit-il aussi les factures de mes fournisseurs ?',
          a: '<p>Oui, si votre identifiant Peppol reçoit ses factures sur ce point d’accès. Sur Peppol, une entreprise ne déclare qu’un seul point d’accès de réception : si vos factures entrantes vont déjà chez votre comptable, il faut choisir. L’envoi depuis Keydy reste possible dans tous les cas. Détails sur la page <a href="facturation-electronique-peppol.html">facturation électronique Peppol</a>.</p>'}
      ]
    },
    {
      id: 'demarrage', kicker: 'Mise en route', title: 'Reprise de vos données',
      questions: [
        {q: 'Comment reprendre mes clients et mes installations ?',
          a: '<p>Vous les reprenez vous-même, sans frais, dans Keydy : menu Importer mes données. Déposez nos modèles Excel remplis, ou l’export Excel ou CSV de votre ancien logiciel tel quel : les noms de colonnes courants sont reconnus (code client, code postal, n° de TVA, GSM…). Un aperçu montre chaque ligne et ce qui est à corriger ; rien n’est ajouté avant votre confirmation. L’ordre : les clients, puis les sites, puis les installations ; les articles à tout moment. Une question ? Écrivez à <a href="mailto:info@keydy.be">info@keydy.be</a>.</p>'}
      ]
    },
    {
      id: 'acces', kicker: 'Conditions d’accès', title: 'Pour qui, et quand',
      questions: [
        {q: 'Qui peut s’abonner en ligne ?',
          a: `<p>Les entreprises établies en Belgique. Keydy Suite s’adresse aux professionnels : chauffagistes, installateurs sanitaires, HVAC et ventilation, électriciens et bureaux d’études. Pour une entreprise établie dans un autre pays, ${devis}.</p>`},
        {q: 'Puis-je m’abonner en ligne dès aujourd’hui ?',
          a: subscriptionsOpen === true
            ? '<p>Oui. Composez votre abonnement dans le <a href="tarifs.html">configurateur</a>, puis suivez les étapes : identité de l’entreprise, modules et utilisateurs, devis et contrat à signer en ligne, premier paiement. Votre espace est ensuite activé automatiquement et le premier administrateur reçoit son invitation.</p>'
            : `<p>Pas encore : la souscription en ligne ouvrira prochainement. Les prix du catalogue sont déjà publiés dans la <a href="grille-tarifs.html">grille des tarifs</a>. Pour vous abonner dès maintenant, ${devis}.</p>`},
        {q: 'Existe-t-il un essai gratuit ?',
          a: freeTrialAvailable === true
            ? `<p>Oui : l’essai dure ${freeTrialDays} jours, sans carte bancaire. Les conditions sont détaillées sur la page <a href="essai-gratuit.html">essai gratuit</a>.</p>`
            : '<p>Pas pour le moment. Pour découvrir Keydy, suivez la <a href="voir-keydy.html">visite guidée</a>, regardez la <a href="demonstration.html">vidéo</a> et le détail des <a href="modules.html">modules</a>, ou <a href="contact.html?produit=suite">posez-nous vos questions</a>.</p>'},
        {q: 'D’où viennent les données produits utilisées par Keydy ?',
          a: '<p>Keydy sait importer la base publique des produits PEB publiée sur epbd.be : c’est disponible. Keydy est aussi raccordé à la base européenne EPREL des produits à étiquetage énergétique : sa bibliothèque d’appareils en reprend les fiches (chaudières, pompes à chaleur, chauffe-eau, ballons, poêles, climatiseurs), en citant la source. Cette bibliothèque sert aux outils KeydyCAD, encore en préparation. Voir les <a href="sources-donnees.html">sources des données</a>.</p>'}
      ]
    }
  ];
}
