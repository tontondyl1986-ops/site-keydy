const products = [
  ['produits.html', 'Tous les produits'],
  ['keydy-suite.html', 'Keydy Suite'],
  ['keydy-time.html', 'Keydy Time'],
  ['keydy-wallet.html', 'Keydy Wallet'],
  ['keydy-coach.html', 'KeydyCoach']
];

const login = 'https://keydy.be/login';

// Chaque produit a ses propres comptes : « Connexion » demande d'abord lequel, au lieu d'envoyer
// tout le monde vers Keydy Suite. Pas de formulaire de connexion commun sur www.keydy.be.
// KeydyCoach : adresse provisoire coach.keydy.be, à remplacer par son domaine propre (keydycoach.be).
export const loginDestinations = [
  [login, 'Keydy Suite', 'Entreprise, chantiers, factures'],
  ['https://wallet.keydy.be/wallet/', 'Keydy Wallet', 'Budget du ménage · achats Keydy Time'],
  ['https://coach.keydy.be/', 'KeydyCoach', 'Clubs et entraîneurs de football']
];

function renderLoginMenu() {
  return `<details class="site-login-menu" data-site-login>
        <summary class="btn btn-secondary btn-sm">Connexion</summary>
        <ul class="site-login-links" aria-label="Se connecter à">
          ${loginDestinations.map(([target, name, detail]) => `<li><a href="${target}"><strong>${name}</strong><span>${detail}</span></a></li>`).join('\n          ')}
        </ul>
      </details>`;
}

function pagePaths(page) {
  const parts = page.replaceAll('\\', '/').split('/').filter(Boolean);
  const prefix = '../'.repeat(Math.max(0, parts.length - 1));
  const current = parts.join('/') || 'index.html';
  const href = target => target.startsWith('https://') || target.startsWith('mailto:') ? target : prefix + target;
  return {current, href};
}

export function renderSiteHeader(page = 'index.html') {
  const {current, href} = pagePaths(page);
  const link = (target, label, buttonClass) => {
    const active = target === current;
    const classes = [buttonClass, active && 'active'].filter(Boolean).join(' ');
    return `<a href="${href(target)}"${classes ? ` class="${classes}"` : ''}${active ? ' aria-current="page"' : ''}>${label}</a>`;
  };
  const productLinks = [...products, ['modules.html', 'Modules Keydy Suite'], ['tarifs.html', 'Tarifs Keydy Suite'], ['grille-tarifs.html', 'Grille des tarifs'], ['comparatif.html', 'Quel ensemble choisir ?'], ['faq.html', 'Questions fréquentes'], ['aide.html', 'Centre d’aide']];
  const productsActive = productLinks.some(([target]) => target === current);
  return `<header class="site-header" data-site-header>
  <div class="container nav">
    <a class="brand site-brand" href="${href('index.html')}" aria-label="Keydy, accueil"><img src="${href('assets/img/logo-keydy-marque-clair.svg')}" alt="" width="44" height="44"><span aria-hidden="true">Keydy</span></a>
    <button class="nav-toggle" data-site-menu-toggle type="button" aria-label="Menu principal" aria-controls="navigation-principale" aria-expanded="false" hidden>Menu <span aria-hidden="true">☰</span></button>
    <nav class="nav-links" id="navigation-principale" aria-label="Navigation principale">
      ${link('index.html', 'Accueil')}
      <details class="site-products-menu" data-site-products>
        <summary${productsActive ? ' class="active"' : ''}>Produits</summary>
        <ul class="site-products-links">
          ${productLinks.map(([target, label]) => `<li>${link(target, label)}</li>`).join('\n          ')}
        </ul>
      </details>
      ${link('a-propos.html', 'À propos')}
      ${link('voir-keydy.html', 'Voir Keydy')}
      <a href="${href('abonnement.html')}" class="btn btn-primary btn-sm site-sales-cta${current === 'abonnement.html' ? ' active' : ''}" data-sales-cta hidden>Essayer / S’abonner</a>
      ${renderLoginMenu()}
    </nav>
  </div>
</header>`;
}

export function renderSiteFooter(page = 'index.html') {
  const {href} = pagePaths(page);
  const groups = [
    ['Produits', products],
    ['Ressources', [
      ['modules.html', 'Modules Keydy Suite'],
      ['tarifs.html', 'Tarifs Keydy Suite'],
      ['grille-tarifs.html', 'Grille des tarifs'],
      ['comparatif.html', 'Quel ensemble choisir ?'],
      ['faq.html', 'Questions fréquentes'],
      ['aide.html', 'Centre d’aide'],
      ['voir-keydy.html', 'Voir Keydy : visite guidée'],
      ['demonstration.html', 'Vidéo de Keydy Suite'],
      ['abonnement.html', 'S’abonner à Keydy Suite'],
      ['logiciel-chauffagiste.html', 'Logiciel chauffagiste'],
      ['facturation-electronique-peppol.html', 'Facturation Peppol'],
      ['sources-donnees.html', 'Sources des données'],
      ['points-depannage.html', 'Points dépannage et Boutique']
    ]],
    ['Keydy', [
      ['a-propos.html', 'À propos'],
      ['contact.html', 'Contact'],
      ...loginDestinations.map(([target, name]) => [target, 'Connexion ' + name]),
      ['confidentialite.html', 'Confidentialité'],
      ['conditions-generales.html', 'Conditions générales']
    ]]
  ];
  return `<footer class="footer" data-site-footer>
  <div class="container">
    <nav class="footer-grid" aria-label="Navigation de pied de page">
      <div><a class="site-brand footer-brand" href="${href('index.html')}" aria-label="Keydy, accueil"><img src="${href('assets/img/logo-keydy-marque.svg')}" alt="" width="40" height="40"><span aria-hidden="true">Keydy</span></a></div>
      ${groups.map(([title, links]) => `<div>
        <h2>${title}</h2>
        <ul class="footer-links">${links.map(([target, label]) => `<li><a href="${href(target)}">${label}</a></li>`).join('')}</ul>
      </div>`).join('\n      ')}
    </nav>
    <div class="footer-bottom">© 2026 Keydy · Belgique · <a href="mailto:info@keydy.be">info@keydy.be</a><br><a href="${href('sources-donnees.html')}">Données produits</a> : base européenne EPREL des produits à étiquetage énergétique · base des produits PEB (epbd.be)</div>
  </div>
</footer>`;
}
