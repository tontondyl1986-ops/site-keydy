// Génère les pages statiques « Modules » et « Grille des tarifs » à partir
// du catalogue public de Keydy. Lisibles sans JavaScript et par les moteurs.
//
//   npm run catalogue:pages          (relancer à chaque changement de prix)
//   KEYDY_API=https://keydy.be node scripts/generer-pages-catalogue.mjs
//
// Lecture seule : uniquement des GET sur /api/keydy/catalog et
// /api/keydy/preview. Aucun montant n'est écrit à la main : prix, tranches
// du socle, plafond d'utilisateurs, remise annuelle, TVA
// et exemples chiffrés viennent tous de l'API au moment de la génération.
//
// Le contenu rédactionnel est dans scripts/catalogue-modules.mjs. Si l'API
// publie un module que ce fichier ne range dans aucune famille, la génération
// s'arrête : un nouveau module ne disparaît jamais en silence.

import { writeFile } from 'node:fs/promises';
import { renderSiteHeader, renderSiteFooter } from './site-navigation.mjs';
import { socle, socleFonctionnalites, utilisateurs, familles, preparation, nonCompris } from './catalogue-modules.mjs';
import { faq } from './catalogue-faq.mjs';
import { profils } from './catalogue-profils.mjs';

const api = new URL(process.env.KEYDY_API || 'https://keydy.be');
const root = new URL('../', import.meta.url);

async function get(path, params = {}) {
  const url = new URL(path, api);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, Array.isArray(v) ? v.join(',') : String(v));
  const response = await fetch(url, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(20000) });
  return { ok: response.ok, status: response.status, body: response.ok ? await response.json() : null };
}
async function preview(modules, users, annual = false) {
  const r = await get('/api/keydy/preview', { modules, users, annual, vehicles: 0, scanners: 0, assistedImport: false });
  if (!r.ok) throw new Error(`Aperçu refusé (${r.status}) pour ${users} utilisateur(s) et ${modules.join(',') || 'aucun module'}`);
  return r.body;
}

// ---------- Lecture et contrôle du catalogue ----------
const { ok, status, body: catalog } = await get('/api/keydy/catalog');
if (!ok) throw new Error('Catalogue indisponible : HTTP ' + status);
const prices = catalog?.configuration?.prices;
if (!Array.isArray(catalog.modules) || !prices) throw new Error('Catalogue incomplet');

const available = new Map(catalog.modules.filter(m => !m.inDevelopment).map(m => [m.key, m]));
const unavailable = new Map([...(catalog.unavailableModules || []), ...catalog.modules.filter(m => m.inDevelopment)].map(m => [m.key, m]));
const placed = new Map();
for (const famille of familles) {
  for (const module of famille.modules) {
    if (placed.has(module.key)) throw new Error(`Module rangé deux fois : ${module.key}`);
    placed.set(module.key, famille);
  }
  for (const key of famille.preparation) if (!unavailable.has(key) && !available.has(key)) throw new Error(`Module en préparation inconnu du catalogue : ${key}`);
}
const orphans = [...available.keys()].filter(key => !placed.has(key));
if (orphans.length) throw new Error('Modules du catalogue sans famille dans catalogue-modules.mjs : ' + orphans.join(', '));
const orphansPrep = [...unavailable.keys()].filter(key => !familles.some(f => f.preparation.includes(key)) && !placed.has(key));
if (orphansPrep.length) throw new Error('Modules en préparation sans famille : ' + orphansPrep.join(', '));
for (const key of placed.keys()) if (!available.has(key) && !unavailable.has(key)) throw new Error(`Module décrit mais absent du catalogue : ${key}`);

// Tranches du socle : clés SOCLE_<premier utilisateur>, vérifiées par l'aperçu.
const tiersStart = Object.keys(prices).filter(k => /^SOCLE_\d+$/.test(k)).map(k => Number(k.slice(6))).sort((a, b) => a - b);
if (!tiersStart.length || tiersStart[0] !== 1) throw new Error('Tranches du socle introuvables');
// Plafond du libre-service : plus grand nombre d'utilisateurs accepté par l'aperçu.
let low = tiersStart.at(-1), high = 1000;
if (!(await get('/api/keydy/preview', { modules: '', users: low, annual: false, vehicles: 0, scanners: 0, assistedImport: false })).ok) throw new Error('Aperçu indisponible');
while (low < high) {
  const mid = Math.ceil((low + high) / 2);
  const r = await get('/api/keydy/preview', { modules: '', users: mid, annual: false, vehicles: 0, scanners: 0, assistedImport: false });
  if (r.ok) low = mid; else high = mid - 1;
}
const maxUsers = low;
const tiers = [];
for (const [i, start] of tiersStart.entries()) {
  const end = i + 1 < tiersStart.length ? tiersStart[i + 1] - 1 : maxUsers;
  for (const users of [start, end]) {
    const p = await preview([], users);
    const line = p.lines.find(l => l.code === 'SOCLE');
    if (!line || line.unitPrice !== prices['SOCLE_' + start]) throw new Error(`Tranche du socle incohérente pour ${users} utilisateur(s)`);
  }
  tiers.push({ start, end, price: prices['SOCLE_' + start] });
}
const userPrice = prices.USERS;
const includedUsers = catalog.configuration.includedUsers;
const annualDiscount = catalog.configuration.annualDiscount;
const vat = catalog.vatPercent;
if (![userPrice, includedUsers, annualDiscount, vat].every(Number.isFinite)) throw new Error('Prix des utilisateurs, remise ou TVA absents');

// Exemples calculés par l'API, jamais à la main.
const exempleModules = ['PLANNING', 'FACTURATION', 'MOBILE', 'SAV'].filter(k => available.has(k));
const exemples = [
  { title: 'Le socle seul, 1 utilisateur', modules: [], users: 1 },
  { title: `3 utilisateurs avec ${exempleModules.map(k => available.get(k).label).join(', ')}`, modules: exempleModules, users: 3 }
];
for (const e of exemples) {
  e.monthly = await preview(e.modules, e.users, false);
  e.annual = await preview(e.modules, e.users, true);
}

// ---------- Mise en forme ----------
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const money = n => new Intl.NumberFormat('fr-BE', { style: 'currency', currency: 'EUR', minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 }).format(n);
const anchor = key => key.toLowerCase().replace(/_/g, '-');
const today = new Intl.DateTimeFormat('fr-BE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Brussels' }).format(new Date());
const stamp = `Prix lus dans le catalogue Keydy le ${today} (révision ${catalog.revision}). Montants hors TVA ; TVA de ${vat} % en sus.`;
const label = key => (available.get(key) || unavailable.get(key)).label;
const moduleLink = (key, from) => {
  const famille = placed.get(key);
  const href = (famille && famille.file !== from ? famille.file : '') + '#' + anchor(key);
  return `<a href="${href}">${esc(label(key))}</a>`;
};
const unitOf = m => m.perUser ? 'HTVA par utilisateur et par mois' : 'HTVA par mois';

function page({ file, title, description, h1, breadcrumb, lead, body, video = false, head = '' }) {
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><link rel="icon" type="image/png" href="assets/img/keydy-icon.png"><link rel="stylesheet" href="assets/css/styles.css"><link rel="stylesheet" href="assets/css/fonctionnalites.css"><link rel="stylesheet" href="assets/css/modules.css"><meta name="description" content="${esc(description)}"><link rel="canonical" href="https://www.keydy.be/${file}"><meta property="og:type" content="website"><meta property="og:site_name" content="Keydy"><meta property="og:locale" content="fr_BE"><meta property="og:url" content="https://www.keydy.be/${file}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:image" content="https://www.keydy.be/assets/img/og-keydy.jpg">${head}
  <link rel="stylesheet" href="assets/css/site-navigation.css">
</head><body>
<!-- Page générée par scripts/generer-pages-catalogue.mjs : ne pas modifier à la main. -->
${renderSiteHeader(file)}
<main class="features-page">
  <section class="page-hero features-intro">
    <div class="container">
      <p class="breadcrumb">${breadcrumb}</p>
      <h1>${esc(h1)}</h1>
      <p class="lead">${lead}</p>
    </div>
  </section>
${body}
  <section class="cta">
    <div class="container">
      <div class="cta-box">
        <div><h2>Composer votre abonnement</h2><p>Choisissez vos modules et votre nombre d’utilisateurs : le configurateur calcule votre prix mensuel ou annuel.</p></div>
        <div class="module-cta-actions"><a class="btn btn-primary" href="tarifs.html">Ouvrir le configurateur</a> <a class="btn btn-secondary" href="contact.html?produit=suite">Nous contacter</a></div>
      </div>
    </div>
  </section>
${video ? `  <dialog class="feature-dialog" aria-labelledby="feature-dialog-title">
    <div class="feature-dialog-header">
      <h2 id="feature-dialog-title"></h2>
      <form method="dialog"><button type="submit" class="btn btn-secondary btn-sm" autofocus>Fermer</button></form>
    </div>
    <img alt="" hidden>
    <video controls playsinline preload="metadata" hidden></video>
  </dialog>
` : ''}</main>
${renderSiteFooter(file)}
<script src="assets/js/main.js"></script>
  <script src="assets/js/site-navigation.js" defer></script>
${video ? '<script src="assets/js/fonctionnalites.js?v=5" defer></script>\n' : ''}</body></html>
`;
}

function visual(media) {
  if (!media) return '';
  return `
        <div class="feature-visual">
          <a class="feature-capture" href="${esc(media.image)}" data-feature-media="image">
            <img src="${esc(media.image)}" alt="${esc(media.alt)}" loading="lazy">
            <span>Agrandir la capture</span>
          </a>${media.video ? `
          <a class="feature-video-link" href="${esc(media.video)}" data-feature-media="video"><span aria-hidden="true">▶</span> Voir la vidéo</a>` : ''}
        </div>`;
}

function article({ id, title, priceHtml, intro, items, requires = '', note, link, example, media }) {
  return `
      <article class="feature-module module-offer${media ? '' : ' module-offer-text'}" id="${id}" aria-labelledby="titre-${id}">
        <div class="feature-copy">
          <h2 id="titre-${id}">${esc(title)}</h2>
          ${priceHtml}
          <p>${esc(intro)}</p>
          <ul>
            ${items.map(i => `<li>${esc(i)}</li>`).join('\n            ')}
          </ul>${requires}${note ? `
          <p class="module-note">${esc(note)}</p>` : ''}${link ? `
          <p class="module-note"><a href="${esc(link.href)}">${esc(link.label)} →</a></p>` : ''}${example ? `
          <p class="feature-example"><strong>Exemple</strong> ${esc(example)}</p>` : ''}${media ? '' : `
          <p class="module-note module-media-slot" data-media-slot="${id}">Capture et vidéo de ce module en préparation. En attendant, suivez la <a href="voir-keydy.html">visite guidée de Keydy</a>.</p>`}
        </div>${visual(media)}
      </article>`;
}

function preparationList(keys) {
  if (!keys.length) return '';
  return `
  <section class="section alt module-preparation" id="en-preparation">
    <div class="container">
      <div class="section-head"><span class="kicker">En préparation</span><h2>Bientôt dans Keydy</h2><p>Ces modules ne sont pas encore proposés à la souscription. Leur prix sera communiqué à leur ouverture.</p></div>
      <div class="grid-3">
        ${keys.map(key => `<article class="card" id="${anchor(key)}"><span class="tag">En préparation</span><h3>${esc(label(key))}</h3><p>${esc(preparation[key])}</p></article>`).join('\n        ')}
      </div>
    </div>
  </section>`;
}

const sourcesBox = `
  <section class="section module-sources" id="sources-des-donnees">
    <div class="container">
      <div class="section-head"><span class="kicker">Sources des données</span><h2>D’où viennent les données produits</h2></div>
      <div class="grid-2">
        <article class="card"><span class="tag">Disponible</span><h3>Base des produits PEB (epbd.be)</h3><p>Keydy sait importer la base publique des produits PEB dans sa bibliothèque de produits, utilisée par KeydyCAD (en préparation).</p></article>
        <article class="card"><span class="tag">Raccordée</span><h3>Base européenne EPREL</h3><p>Keydy reprend dans sa bibliothèque d’appareils les fiches de la base européenne des produits à étiquetage énergétique (chaudières, pompes à chaleur, chauffe-eau, ballons, poêles, climatiseurs), en citant leur source.</p></article>
      </div>
      <p class="module-note"><a href="sources-donnees.html">Toutes les sources des données →</a></p>
    </div>
  </section>`;

const familyIndex = current => `
  <nav class="module-families" aria-label="Familles de modules">
    <div class="container">
      <ul>
        ${familles.map(f => `<li><a href="${f.file}"${f.file === current ? ' aria-current="page"' : ''}>${esc(f.title)}</a></li>`).join('\n        ')}
        <li><a href="grille-tarifs.html"${current === 'grille-tarifs.html' ? ' aria-current="page"' : ''}>Grille des tarifs</a></li>
      </ul>
    </div>
  </nav>`;

// ---------- Pages des familles ----------
const outputs = new Map();
for (const famille of familles) {
  const parts = [];
  if (famille.showSocle) {
    parts.push(...socle.media.map(m => article({
      id: m.id, title: m.title, priceHtml: '<p class="module-price module-price-included">Inclus dans le socle</p>',
      intro: m.intro, items: m.items, example: m.example, media: m
    })));
  }
  for (const m of famille.modules) {
    const entry = available.get(m.key);
    if (!entry) continue; // passé « en préparation » : affiché plus bas, sans prix
    const requires = entry.required?.length ? `
          <p class="module-requires">Nécessite : ${entry.required.map(k => moduleLink(k, famille.file)).join(', ')}</p>` : '';
    parts.push(article({
      id: anchor(m.key), title: entry.label,
      priceHtml: `<p class="module-price"><strong>${money(entry.monthly)}</strong> ${unitOf(entry)}</p>`,
      intro: m.intro, items: m.items, requires, note: m.note, link: m.link, example: m.example, media: m.media
    }));
  }
  const moved = famille.modules.map(m => m.key).filter(k => !available.has(k));
  const hasVideo = famille.modules.some(m => m.media) || famille.showSocle;
  const body = `${familyIndex(famille.file)}
  <div class="container module-list">
    <p class="module-stamp">${esc(stamp)} Les prérequis sont ajoutés automatiquement à votre sélection.</p>
    <div class="features-list">${parts.join('\n')}
    </div>
  </div>${preparationList([...moved, ...famille.preparation])}${famille.showSources ? sourcesBox : ''}`;
  outputs.set(famille.file, page({
    file: famille.file,
    title: `${famille.title} : modules et prix | Keydy`,
    description: `${famille.lead} Ce que comprend chaque module et son prix mensuel HTVA.`,
    h1: famille.title, breadcrumb: '<a href="keydy-suite.html">Keydy Suite</a> / <a href="modules.html">Modules</a> / ' + esc(famille.title),
    lead: esc(famille.lead), body, video: hasVideo
  }));
}

// ---------- Page d'accueil des modules ----------
{
  const cards = familles.map(f => {
    const keys = f.modules.map(m => m.key).filter(k => available.has(k));
    return `<a class="card module-family-card" href="${f.file}"><h3>${esc(f.title)}</h3><p>${esc(f.lead)}</p><ul>${keys.map(k => `<li>${esc(label(k))}</li>`).join('')}</ul><span class="module-family-more">${keys.length} module${keys.length > 1 ? 's' : ''} →</span></a>`;
  }).join('\n        ');
  const allPrep = familles.flatMap(f => [...f.modules.map(m => m.key).filter(k => !available.has(k)), ...f.preparation]);
  const body = `${familyIndex('modules.html')}
  <section class="section">
    <div class="container">
      <div class="grid-2 module-base">
        <article class="card"><span class="tag">Toujours compris</span><h3>${esc(socle.title)}</h3><p>${esc(socle.intro)}</p><ul>${socle.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul><p class="module-note">${esc(socle.note)}</p></article>
        <article class="card"><span class="tag">Par personne</span><h3>${esc(utilisateurs.title)}</h3><ul>${utilisateurs.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul><p class="module-note"><a href="grille-tarifs.html">Voir le prix du socle et des utilisateurs →</a></p></article>
      </div>
      <div class="section-head module-families-head"><span class="kicker">${available.size} modules à la carte</span><h2>Ajoutez seulement ce qui sert à votre entreprise</h2></div>
      <div class="grid-3 module-family-grid">
        ${cards}
      </div>
    </div>
  </section>${preparationList(allPrep)}`;
  outputs.set('modules.html', page({
    file: 'modules.html', title: 'Modules de Keydy Suite : ce que comprend chaque module | Keydy',
    description: 'Le socle Keydy et les modules à la carte, famille par famille : terrain, factures, chantiers, équipe, stock et calculs techniques.',
    h1: 'Les modules de Keydy Suite', breadcrumb: '<a href="keydy-suite.html">Keydy Suite</a> / Modules',
    lead: 'Un socle commun, un accès par utilisateur, puis les modules dont vous avez besoin. Chaque page détaille ce que comprend le module, son prix et ses prérequis.', body
  }));
}

// ---------- Grille des tarifs ----------
{
  const tierRows = tiers.map(t => `<tr><th scope="row">De ${t.start} à ${t.end} utilisateurs</th><td class="price">${money(t.price)}</td></tr>`).join('\n            ');
  const familyTables = familles.map(f => {
    const rows = f.modules.filter(m => available.has(m.key)).map(m => {
      const a = available.get(m.key);
      return `<tr><th scope="row"><a href="${f.file}#${anchor(m.key)}">${esc(a.label)}</a></th><td class="price">${money(a.monthly)}${a.perUser ? ' par utilisateur' : ''}</td><td>${a.required?.length ? a.required.map(k => esc(label(k))).join(', ') : '—'}</td></tr>`;
    }).join('\n            ');
    return `
      <h3 id="famille-${f.id}"><a href="${f.file}">${esc(f.title)}</a></h3>
      <div class="price-table-wrap"><table class="price-table">
        <thead><tr><th scope="col">Module</th><th scope="col">Prix HTVA par mois</th><th scope="col">Prérequis</th></tr></thead>
        <tbody>
            ${rows}
        </tbody>
      </table></div>`;
  }).join('\n');
  const allPrep = familles.flatMap(f => [...f.modules.map(m => m.key).filter(k => !available.has(k)), ...f.preparation]);
  const exRows = exemples.map(e => `
      <article class="card">
        <h3>${esc(e.title)}</h3>
        <ul class="price-lines">${e.monthly.lines.map(l => `<li><span>${esc(l.label)}${l.quantity !== 1 ? ` × ${l.quantity}` : ''}</span><span>${money(Math.round(l.quantity * l.unitPrice * 100) / 100)}</span></li>`).join('')}</ul>
        <p class="price-total"><span>Paiement mensuel</span><span><strong>${money(e.monthly.recurringHt)}</strong> HTVA par mois<br><small>${money(e.monthly.recurringTtc)} TVAC</small></span></p>
        <p class="price-total"><span>Paiement annuel (−${annualDiscount} %)</span><span><strong>${money(e.annual.recurringHt)}</strong> HTVA par an<br><small>${money(e.annual.recurringTtc)} TVAC</small></span></p>
      </article>`).join('');
  const body = `${familyIndex('grille-tarifs.html')}
  <section class="section">
    <div class="container module-pricing">
      <p class="module-stamp">${esc(stamp)}</p>
      ${catalog.subscriptionsOpen === true ? '' : '<p class="note">La souscription en ligne n’est pas encore ouverte. Ces prix sont ceux du catalogue public ; pour vous abonner dès maintenant, <a href="contact.html?produit=suite&amp;demande=devis">demandez un devis</a>.</p>'}

      <h2 id="socle">1. Le socle</h2>
      <p>${esc(socle.intro)} Son prix dépend du nombre d’utilisateurs.</p>
      <div class="price-table-wrap"><table class="price-table">
        <thead><tr><th scope="col">Taille de l’équipe</th><th scope="col">Socle, HTVA par mois</th></tr></thead>
        <tbody>
            ${tierRows}
        </tbody>
      </table></div>
      <ul>${socle.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>
      <p class="module-note">${esc(socle.note)} Au-delà de ${maxUsers} utilisateurs, <a href="contact.html?produit=suite&amp;demande=devis">l’offre se fait sur devis</a>.</p>

      <h2 id="utilisateurs">2. Les utilisateurs</h2>
      <p><strong>${money(userPrice)} HTVA par utilisateur et par mois.</strong> ${includedUsers === 0 ? 'Aucun utilisateur n’est compris dans le socle : chaque compte est facturé.' : `${includedUsers} utilisateur(s) compris dans le socle.`}</p>
      <ul>${utilisateurs.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>

      <h2 id="modules">3. Les modules à la carte</h2>
      <p>Prix par entreprise et par mois, quel que soit le nombre d’utilisateurs, sauf mention contraire. Un module qui en nécessite un autre l’ajoute à votre sélection.</p>
${familyTables}
      <h3 id="en-preparation">Modules en préparation</h3>
      <p>${allPrep.map(k => esc(label(k))).join(', ')} : ces modules ne sont pas encore proposés. Leur prix sera communiqué à leur ouverture.</p>

      <h2 id="paiement">4. Paiement, remise et mise en route</h2>
      <ul>
        <li>Paiement mensuel, ou annuel avec une remise de ${annualDiscount} % sur l’abonnement.</li>
        <li>TVA de ${vat} % en sus des montants HTVA.</li>
        ${catalog.recurringPaymentRequired === true ? '<li>L’abonnement se renouvelle et est prélevé automatiquement tant qu’il n’est pas résilié.</li>' : ''}
        <li>Aucun frais de mise en service obligatoire pour un abonnement souscrit en ligne.</li>
        <li>Reprise de vos données existantes : vous la faites vous-même, sans frais, avec l’import guidé (modèles Excel, ou export Excel ou CSV de votre ancien logiciel).</li>
        <li>Offre en ligne réservée aux entreprises établies en Belgique ; pour un autre pays, <a href="contact.html?produit=suite&amp;demande=devis">demandez un devis</a>.</li>
      </ul>

      <h2 id="exemples">5. Exemples calculés</h2>
      <p>Montants calculés par le catalogue Keydy pour ces configurations.</p>
      <div class="grid-2">${exRows}
      </div>

      <h2 id="non-compris">6. Ce qui n’est pas compris</h2>
      <p>Ces services et ce matériel viennent de tiers et ne sont pas facturés par Keydy :</p>
      <div class="price-table-wrap"><table class="price-table">
        <tbody>
            ${nonCompris.map(([t, d]) => `<tr><th scope="row">${esc(t)}</th><td>${esc(d)}</td></tr>`).join('\n            ')}
        </tbody>
      </table></div>
      <p class="module-note">Les sources des données produits sont détaillées sur la page <a href="sources-donnees.html">Sources des données</a>.</p>
    </div>
  </section>`;
  outputs.set('grille-tarifs.html', page({
    file: 'grille-tarifs.html', title: 'Grille des tarifs de Keydy Suite | Keydy',
    description: `Prix HTVA de Keydy Suite : socle dès ${money(tiers[0].price)} par mois, ${money(userPrice)} par utilisateur, modules à la carte, remise annuelle et coûts tiers.`,
    h1: 'Grille des tarifs de Keydy Suite', breadcrumb: '<a href="keydy-suite.html">Keydy Suite</a> / Grille des tarifs',
    lead: 'Le socle, le prix par utilisateur, chaque module et ce qui n’est pas compris, sur une seule page. Pour calculer votre prix, utilisez le <a href="tarifs.html">configurateur</a>.', body
  }));
}

// ---------- Questions fréquentes (lot L2) ----------
{
  const sections = faq({
    money, tiers, userPrice, includedUsers, maxUsers, annualDiscount, vat,
    selfImportIncluded: catalog.selfImportIncluded === true,
    recurringPaymentRequired: catalog.recurringPaymentRequired === true,
    subscriptionsOpen: catalog.subscriptionsOpen === true, freeTrialAvailable: catalog.freeTrialAvailable === true,
    sameDayModuleChange: catalog.selfService?.moduleChangeEffect === 'SAME_DAY_PRORATA',
    freeTrialDays: catalog.freeTrialDays, modulesCount: available.size,
    perUserModules: [...available.values()].filter(m => m.perUser).map(m => m.label)
  });
  // Texte brut des données structurées : exactement le texte affiché, sans les
  // commentaires « à confirmer » (jamais de contenu caché).
  const plain = html => html.replace(/<!--[\s\S]*?-->/g, '').replace(/<\/p>\s*<p>/g, ' ').replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  const questions = sections.flatMap(s => s.questions);
  for (const q of questions) if (!q.q || !plain(q.a)) throw new Error('Question de la FAQ sans réponse : ' + q.q);
  if (catalog.freeTrialAvailable !== true && questions.some(q => q.a.includes('essai-gratuit.html') || /sans carte/i.test(plain(q.a))))
    throw new Error('La FAQ promet un essai alors que le catalogue le ferme');
  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Accueil', item: 'https://www.keydy.be/' },
        { '@type': 'ListItem', position: 2, name: 'Questions fréquentes', item: 'https://www.keydy.be/faq.html' }] },
      { '@type': 'FAQPage', mainEntity: questions.map(q => ({ '@type': 'Question', name: q.q, acceptedAnswer: { '@type': 'Answer', text: plain(q.a) } })) }
    ]
  }).replace(/</g, '\\u003c');
  const body = `
  <nav class="module-families" aria-label="Thèmes des questions">
    <div class="container">
      <ul>
        ${sections.map(s => `<li><a href="#${s.id}">${esc(s.kicker)}</a></li>`).join('\n        ')}
      </ul>
    </div>
  </nav>
  <div class="module-list container"><p class="module-stamp">${esc(stamp)}</p></div>
${sections.map((s, i) => `  <section class="section${i % 2 ? ' alt' : ''} faq-section" id="${s.id}" aria-labelledby="titre-${s.id}">
    <div class="container">
      <div class="section-head"><span class="kicker">${esc(s.kicker)}</span><h2 id="titre-${s.id}">${esc(s.title)}</h2></div>
      <div class="grid-2 faq-list">
        ${s.questions.map(q => `<article class="card faq-item"><h3>${esc(q.q)}</h3>${q.a}</article>`).join('\n        ')}
      </div>
    </div>
  </section>`).join('\n')}`;
  outputs.set('faq.html', page({
    file: 'faq.html', title: 'Questions fréquentes avant de s’abonner à Keydy Suite | Keydy',
    description: 'Prix, engagement, résiliation, données, support, KeydyApp, Peppol et reprise des données : les réponses avant de vous abonner à Keydy Suite.',
    h1: 'Questions fréquentes avant de vous abonner', breadcrumb: '<a href="index.html">Accueil</a> / Questions fréquentes',
    lead: 'Prix, engagement, données, support, KeydyApp et Peppol : ce qu’il faut savoir avant de choisir Keydy Suite. Les montants viennent du catalogue Keydy.',
    body, head: `<script type="application/ld+json">${jsonLd}</script>`
  }));
}

// ---------- Quel ensemble pour mon entreprise ? (lot L2) ----------
{
  for (const p of profils) {
    for (const key of [...p.modules, ...p.options]) if (!available.has(key)) throw new Error(`Profil ${p.id} : module non souscriptible ${key}`);
    for (const key of p.preparation || []) if (!unavailable.has(key)) throw new Error(`Profil ${p.id} : module en préparation inconnu ${key}`);
    for (const key of p.modules) for (const req of available.get(key).required || []) if (!p.modules.includes(req)) throw new Error(`Profil ${p.id} : ${key} nécessite ${req}`);
    for (const key of p.modules) if (!p.why[key]) throw new Error(`Profil ${p.id} : rôle de ${key} non expliqué`);
    if (p.users > maxUsers) throw new Error(`Profil ${p.id} : plus d’utilisateurs que le libre-service`);
    p.monthly = await preview(p.modules, p.users, false);
    p.annual = await preview(p.modules, p.users, true);
    const lineCodes = p.monthly.lines.map(l => l.code);
    for (const key of p.modules) if (!lineCodes.includes(key)) throw new Error(`Profil ${p.id} : ${key} absent du prix calculé`);
  }
  const prepLink = key => {
    const famille = familles.find(f => f.preparation.includes(key));
    if (!famille) throw new Error('Module en préparation sans page : ' + key);
    return `<a href="${famille.file}#${anchor(key)}">${esc(label(key))}</a>`;
  };
  const tierOf = users => tiers.find(t => users >= t.start && users <= t.end);
  const unitPrice = key => `${money(available.get(key).monthly)}${available.get(key).perUser ? ' par utilisateur' : ''}`;
  // Tableau récapitulatif : modules dans l'ordre des familles.
  const order = familles.flatMap(f => f.modules.map(m => m.key));
  const rows = order.filter(k => profils.some(p => p.modules.includes(k) || p.options.includes(k)));
  const matrix = `
      <div class="price-table-wrap"><table class="price-table comparatif-table">
        <thead><tr><th scope="col">Module</th>${profils.map(p => `<th scope="col"><a href="#${p.id}">${esc(p.title)}</a></th>`).join('')}</tr></thead>
        <tbody>
            ${rows.map(k => `<tr><th scope="row">${moduleLink(k, 'comparatif.html')}</th>${profils.map(p => `<td>${p.modules.includes(k) ? '<strong>Conseillé</strong>' : p.options.includes(k) ? 'En option' : '<span aria-label="non prévu">—</span>'}</td>`).join('')}</tr>`).join('\n            ')}
        </tbody>
      </table></div>`;
  const cards = profils.map(p => {
    const tier = tierOf(p.users);
    const next = tiers[tiers.indexOf(tier) + 1];
    const tierText = p.tierNote && next ? ` Au-delà de ${tier.end} utilisateurs, le socle passe à ${money(next.price)} HTVA par mois.` : '';
    return `
      <article class="profil" id="${p.id}" aria-labelledby="titre-${p.id}">
        <h2 id="titre-${p.id}">${esc(p.title)}</h2>
        <p>${esc(p.who)}</p>
        <div class="grid-2">
          <div class="card">
            <h3>Les modules conseillés</h3>
            <ul class="profil-modules">
              ${p.modules.map(k => `<li>${moduleLink(k, 'comparatif.html')} <span class="profil-prix">${unitPrice(k)} par mois</span><br><small>${esc(p.why[k])}</small></li>`).join('\n              ')}
            </ul>
            <p class="module-note">En option : ${p.options.map(k => `${moduleLink(k, 'comparatif.html')} (${unitPrice(k)})`).join(', ')}.</p>${(p.preparation || []).length ? `
            <p class="module-note">En préparation, sans prix : ${p.preparation.map(prepLink).join(', ')}.</p>` : ''}
          </div>
          <div class="card">
            <h3>Exemple : ${esc(p.usersLabel)}</h3>
            <ul class="price-lines">${p.monthly.lines.map(l => `<li><span>${esc(l.label)}${l.quantity !== 1 ? ` × ${l.quantity}` : ''}</span><span>${money(Math.round(l.quantity * l.unitPrice * 100) / 100)}</span></li>`).join('')}</ul>
            <p class="price-total"><span>Paiement mensuel</span><span><strong>${money(p.monthly.recurringHt)}</strong> HTVA par mois<br><small>${money(p.monthly.recurringTtc)} TVAC</small></span></p>
            <p class="price-total"><span>Paiement annuel (−${annualDiscount} %)</span><span><strong>${money(p.annual.recurringHt)}</strong> HTVA par an<br><small>${money(p.annual.recurringTtc)} TVAC</small></span></p>
            <p class="module-note">Socle de la tranche de ${tier.start} à ${tier.end} utilisateurs.${tierText}</p>
          </div>
        </div>${p.note ? `
        <p class="module-note">${esc(p.note)}</p>` : ''}
      </article>`;
  }).join('\n');
  const body = `
  <nav class="module-families" aria-label="Profils d’entreprise">
    <div class="container">
      <ul>
        ${profils.map(p => `<li><a href="#${p.id}">${esc(p.title)}</a></li>`).join('\n        ')}
        <li><a href="#tableau">Tableau récapitulatif</a></li>
      </ul>
    </div>
  </nav>
  <section class="section">
    <div class="container module-pricing comparatif">
      <p class="module-stamp">${esc(stamp)} Exemples calculés par le catalogue Keydy.</p>
      ${catalog.subscriptionsOpen === true ? '' : '<p class="note">La souscription en ligne n’est pas encore ouverte. Pour vous abonner dès maintenant, <a href="contact.html?produit=suite&amp;demande=devis">demandez un devis</a>.</p>'}
      <p>Ces ensembles sont des points de départ, pas des formules imposées : chaque module s’ajoute ou se retire, et le socle comprend toujours vos clients, leurs sites, leurs installations et vos devis.</p>
${cards}
      <h2 id="tableau">Tableau récapitulatif</h2>
      <p>« Conseillé » : compris dans l’exemple chiffré. « En option » : utile selon votre activité, à ajouter dans le configurateur.</p>
${matrix}
      <p class="module-note">Les prix de tous les modules figurent dans la <a href="grille-tarifs.html">grille des tarifs</a>. Les réponses sur l’engagement, les données et KeydyApp sont dans les <a href="faq.html">questions fréquentes</a>.</p>
    </div>
  </section>`;
  outputs.set('comparatif.html', page({
    file: 'comparatif.html', title: 'Quel ensemble Keydy Suite pour mon entreprise ? | Keydy',
    description: 'Chauffagiste seul, PME de techniciens, bureau d’études ou électricien : les modules Keydy Suite utiles à chaque profil et un exemple de prix calculé.',
    h1: 'Quel ensemble pour mon entreprise ?', breadcrumb: '<a href="keydy-suite.html">Keydy Suite</a> / Quel ensemble choisir ?',
    lead: 'Quatre profils d’entreprise, les modules qui leur servent et un exemple de prix mensuel et annuel calculé par le catalogue Keydy.', body
  }));
}


// ---------- Page « Fonctionnalités » : TOUS les modules, sans prix ----------
// Demande de Dylan (19/12/2026) : chaque module avec son explication, rangé par famille comme
// modules.html, avec sa capture ou sa vidéo quand il en a une. Les prix restent sur les pages
// Modules et Grille des tarifs (catalogue live) : aucun montant sur cette page.
{
  // Ancres historiques de la page (liens déjà partagés) gardées pour les modules qui les avaient.
  const ancresHistoriques = { PLANNING: 'planning', FACTURATION: 'factures', SAV: 'tournees', STOCK: 'catalogue', MOBILE: 'keydyapp', MESSAGERIE: 'messagerie' };
  const ancre = key => ancresHistoriques[key] || anchor(key);
  const lienInterne = key => `<a href="#${ancre(key)}">${esc(label(key))}</a>`;
  const carte = ({ id, title, tag, intro, items, requires = '', note, link, example, media }) => `
          <article class="feature-module${media ? '' : ' feature-text'}" id="${id}" aria-labelledby="titre-${id}">
            <div class="feature-copy">
              <p class="feature-tag">${tag}</p>
              <h3 id="titre-${id}">${esc(title)}</h3>
              <p>${esc(intro)}</p>
              <ul>
                ${items.map(i => `<li>${esc(i)}</li>`).join('\n                ')}
              </ul>${requires}${note ? `
              <p class="module-note">${esc(note)}</p>` : ''}${link ? `
              <p class="module-note"><a href="${esc(link.href)}">${esc(link.label)} →</a></p>` : ''}${example ? `
              <p class="feature-example"><strong>Exemple</strong> ${esc(example)}</p>` : ''}
            </div>${media ? visual(media).replace(/\n {8}/g, '\n            ') : ''}
          </article>`;

  const sections = [];
  const index = [];
  // 1. Le socle : compris dans chaque abonnement.
  const socleArticles = [
    ...socleFonctionnalites.slice(0, 1),
    ...socle.media,
    ...socleFonctionnalites.slice(1)
  ].map(m => ({ id: m.id, title: m.title, tag: 'Compris dans le socle', intro: m.intro, items: m.items, note: m.note, example: m.example,
    media: m.image ? { image: m.image, alt: m.alt, video: m.video } : null }));
  socleArticles.push({ id: 'utilisateurs', title: utilisateurs.title, tag: 'Compris dans le socle',
    intro: 'Chaque personne a son propre accès, au bureau comme sur le terrain.', items: utilisateurs.items, note: socle.note });
  sections.push({ id: 'famille-socle', kicker: 'Compris dans chaque abonnement', title: socle.title, lead: socle.intro, articles: socleArticles });

  // 2. Les familles de modules à la carte, dans l'ordre de modules.html.
  for (const f of familles) {
    const articles = f.modules.filter(m => available.has(m.key)).map(m => {
      const entry = available.get(m.key);
      const requires = entry.required?.length ? `
              <p class="module-requires">Nécessite : ${entry.required.map(lienInterne).join(', ')}</p>` : '';
      return { id: ancre(m.key), title: entry.label, tag: `Module à la carte · <a href="${f.file}#${anchor(m.key)}">voir son prix</a>`,
        intro: m.intro, items: m.items, requires, note: m.note, link: m.link, example: m.example, media: m.media };
    });
    sections.push({ id: 'famille-' + f.id, kicker: 'Modules à la carte', title: f.title, lead: f.lead, articles, file: f.file });
  }
  for (const s of sections) index.push({ id: s.id, title: s.id === 'famille-socle' ? 'Le socle' : s.title, items: s.articles.map(a => ({ id: a.id, title: a.title })) });

  // 3. Bientôt : modules en préparation, sans prix.
  const bientot = familles.flatMap(f => [...f.modules.map(m => m.key).filter(k => !available.has(k)), ...f.preparation]);
  for (const key of bientot) if (!preparation[key]) throw new Error('Module en préparation sans texte : ' + key);
  index.push({ id: 'bientot', title: 'Bientôt dans Keydy', items: bientot.map(k => ({ id: anchor(k), title: label(k) })) });

  const nombre = sections.reduce((n, s) => n + s.articles.length, 0);
  const body = `
  <section class="page-hero features-intro">
    <div class="container">
      <p class="breadcrumb"><a href="keydy-suite.html">Keydy Suite</a> / Fonctionnalités</p>
      <h1>Toutes les fonctionnalités de Keydy</h1>
      <p class="lead">Du premier appel à la facture, le bureau et les techniciens travaillent dans le même dossier. Voici le socle compris dans chaque abonnement, puis chaque module à la carte, famille par famille, avec ce qu’il permet de faire, des exemples, des captures et de courtes vidéos.</p>
      <p class="features-intro-actions"><a class="btn btn-secondary btn-sm" href="modules.html">Les modules et leurs prix</a> <a class="btn btn-secondary btn-sm" href="comparatif.html">Quel ensemble choisir ?</a></p>
    </div>
  </section>

  <div class="container features-layout">
    <nav class="features-index" aria-label="Accès direct aux fonctionnalités">
      <strong>Accès direct</strong>
      ${index.map(g => `<p class="features-index-family"><a href="#${g.id}">${esc(g.title)}</a></p>
      <ul>
        ${g.items.map(i => `<li><a href="#${i.id}">${esc(i.title)}</a></li>`).join('\n        ')}
      </ul>`).join('\n      ')}
    </nav>

    <div class="features-families">
${sections.map(s => `      <section class="features-family" id="${s.id}" aria-labelledby="titre-${s.id}">
        <div class="features-family-head">
          <span class="kicker">${esc(s.kicker)}</span>
          <h2 id="titre-${s.id}">${esc(s.title)}</h2>
          <p>${esc(s.lead)}</p>${s.file ? `
          <p class="module-note"><a href="${s.file}">Les modules « ${esc(s.title)} » et leurs prix →</a></p>` : ''}
        </div>
        <div class="features-list">${s.articles.map(carte).join('\n')}
        </div>
      </section>`).join('\n\n')}

      <section class="features-family" id="bientot" aria-labelledby="titre-bientot">
        <div class="features-family-head">
          <span class="kicker">En préparation</span>
          <h2 id="titre-bientot">Bientôt dans Keydy</h2>
          <p>Ces modules ne sont pas encore proposés à la souscription. Leur contenu et leur prix seront précisés à leur ouverture.</p>
        </div>
        <div class="grid-3 features-soon">
          ${bientot.map(key => `<article class="card" id="${anchor(key)}"><span class="tag">En préparation</span><h3>${esc(label(key))}</h3><p>${esc(preparation[key])}</p></article>`).join('\n          ')}
        </div>
      </section>
    </div>
  </div>`;
  const description = `Les ${nombre} fonctionnalités de Keydy Suite expliquées, famille par famille : clients, devis, planning, KeydyApp, factures, comptabilité, équipe, stock, véhicules et calculs techniques.`;
  outputs.set('fonctionnalites.html', `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Fonctionnalités de Keydy Suite, module par module | Keydy</title><link rel="icon" type="image/png" href="assets/img/keydy-icon.png"><link rel="stylesheet" href="assets/css/styles.css"><meta name="description" content="${esc(description)}"><link rel="canonical" href="https://www.keydy.be/fonctionnalites.html"><meta property="og:type" content="website"><meta property="og:site_name" content="Keydy"><meta property="og:locale" content="fr_BE"><meta property="og:url" content="https://www.keydy.be/fonctionnalites.html"><meta property="og:title" content="Fonctionnalités — Keydy"><meta property="og:description" content="${esc(description)}"><meta property="og:image" content="https://www.keydy.be/assets/img/og-keydy.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Le tableau de bord de Keydy"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="Fonctionnalités — Keydy"><meta name="twitter:description" content="${esc(description)}"><meta name="twitter:image" content="https://www.keydy.be/assets/img/og-keydy.jpg">
  <link rel="stylesheet" href="assets/css/site-navigation.css">
  <link rel="stylesheet" href="assets/css/modules.css">
  <link rel="stylesheet" href="assets/css/fonctionnalites.css?v=5">
</head><body>
<!-- Page générée par scripts/generer-pages-catalogue.mjs : ne pas modifier à la main. -->
${renderSiteHeader('fonctionnalites.html')}
<main id="contenu" class="features-page">${body}

  <section class="cta">
    <div class="container">
      <div class="cta-box">
        <div><h2>Voir Keydy avec votre façon de travailler</h2><p>Choisissez le parcours que vous voulez voir, du planning au rapport ou du devis au règlement.</p></div>
        <a class="btn btn-primary" href="contact.html?produit=suite">Demander une démonstration</a>
      </div>
    </div>
  </section>

  <dialog class="feature-dialog" aria-labelledby="feature-dialog-title">
    <div class="feature-dialog-header">
      <h2 id="feature-dialog-title"></h2>
      <form method="dialog"><button type="submit" class="btn btn-secondary btn-sm" autofocus>Fermer</button></form>
    </div>
    <img alt="" hidden>
    <video controls playsinline preload="metadata" hidden></video>
  </dialog>
</main>
${renderSiteFooter('fonctionnalites.html')}
<script src="assets/js/main.js"></script>
  <script src="assets/js/site-navigation.js" defer></script>
<script src="assets/js/fonctionnalites.js?v=5" defer></script>
</body></html>
`);
  // Garde-fou : aucune somme en euros sur cette page (les prix vivent sur les pages Modules).
  if (/€|EUR\b|HTVA|TVAC/.test(outputs.get('fonctionnalites.html').replace(/<head>[\s\S]*?<\/head>/, ''))) throw new Error('Un prix est écrit sur la page Fonctionnalités');
}

for (const [file, html] of outputs) await writeFile(new URL(file, root), html, 'utf8');
console.log(`Pages générées (révision ${catalog.revision}, ${available.size} modules, ${tiers.length} tranches, plafond ${maxUsers} utilisateurs) : ${[...outputs.keys()].join(', ')}`);
