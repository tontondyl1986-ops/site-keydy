(() => {
  const header = document.querySelector('[data-site-header], [data-keydy-site-header]');
  const toggle = header?.querySelector('[data-site-menu-toggle]');
  const navigation = header?.querySelector('.nav-links');
  const products = header?.querySelector('[data-site-products]');
  if (!toggle || !navigation || !products) return;
  // Menus déroulants de l'en-tête : « Produits » et « Connexion » (un par produit). Un seul ouvert à la fois.
  const menus = [products, header.querySelector('[data-site-login]')].filter(Boolean);

  const mobile = window.matchMedia('(max-width: 760px)');
  function closeMenus(except) {
    for (const menu of menus) if (menu !== except) menu.open = false;
  }
  function setMenuOpen(open) {
    navigation.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    if (!open) closeMenus();
  }

  for (const menu of menus) {
    menu.addEventListener('toggle', () => { if (menu.open) closeMenus(menu); });
  }
  toggle.addEventListener('click', () => setMenuOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  mobile.addEventListener('change', () => setMenuOpen(false));
  navigation.addEventListener('click', event => {
    if (event.target.closest('a')) setMenuOpen(false);
  });
  header.addEventListener('focusout', event => {
    for (const menu of menus) if (!menu.contains(event.relatedTarget)) menu.open = false;
    if (!header.contains(event.relatedTarget)) setMenuOpen(false);
  });
  document.addEventListener('pointerdown', event => {
    for (const menu of menus) if (!menu.contains(event.target)) menu.open = false;
    if (!header.contains(event.target)) setMenuOpen(false);
  });
  header.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const menu = menus.find(item => item.open && item.contains(event.target));
    if (menu) {
      menu.open = false;
      menu.querySelector('summary').focus();
    } else if (mobile.matches && navigation.classList.contains('open')) {
      setMenuOpen(false);
      toggle.focus();
    } else {
      return;
    }
    event.preventDefault();
  });

  header.classList.add('site-navigation-enhanced');
  toggle.hidden = false;
})();

// « Essayer / S'abonner » n'apparaît que si le catalogue en direct le permet (décision de Dylan du 11/12/2026).
// Sans réponse du catalogue, rien n'est promis : le bouton reste caché.
(() => {
  const cta = document.querySelector('[data-sales-cta]');
  if (!cta || typeof fetch !== 'function') return;
  const base = new URL(document.documentElement.dataset.keydyApi || 'https://keydy.be');
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 8000) : null;
  fetch(new URL('/api/keydy/catalog', base), {credentials: 'omit', cache: 'no-store', signal: controller?.signal})
    .then(response => response.ok ? response.json() : null)
    .then(catalog => {
      if (!catalog) return;
      const sale = catalog.subscriptionsOpen === true;
      // Ancien serveur (sans « selfService ») : l'essai suit la vente. Nouveau : l'essai a son propre réglage.
      const trial = catalog.freeTrialAvailable === true && catalog.freeTrialDays === 30
        && (catalog.selfService ? true : sale);
      if (!sale && !trial) return;
      cta.textContent = sale && trial ? 'Essayer / S’abonner' : sale ? 'S’abonner' : 'Essayer 30 jours';
      cta.hidden = false;
    })
    .catch(() => {})
    .finally(() => { if (timer) clearTimeout(timer); });
})();
