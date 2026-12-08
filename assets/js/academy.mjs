// Keydy Academy : catalogue des vidéos, lu depuis assets/data/academy.json
// (copie du manifeste de Keydy Video Studio). Aucune vidéo ne se lance seule :
// le lecteur n'est créé qu'au clic, avec preload="none" et sans démarrage automatique.

export const STATUS_LABELS = {
  'disponible': 'Disponible',
  'pilote': 'Pilote',
  'projet en développement': 'Projet en développement'
};

// Page du site qui présente le logiciel de la vidéo (module principal du manifeste).
const PRODUCT_PAGES = [
  ['wallet', 'keydy-wallet.html', 'Keydy Wallet'],
  ['time', 'keydy-time.html', 'Keydy Time'],
  ['suite-', 'keydy-suite.html', 'Keydy Suite'],
  ['ts-', 'keydy-suite.html', 'Keydy Suite'],
  ['app-', 'keydy-suite.html', 'Keydy Suite'],
  ['keydy-presentation', 'produits.html', 'Tous les produits']
];

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
}

const fold = text => String(text ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export function productPage(video) {
  const found = PRODUCT_PAGES.find(([prefix]) => video.modulePrincipal === prefix || video.modulePrincipal?.startsWith(prefix));
  return found ? {href: found[1], label: found[2]} : null;
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function durationLabel(duree) {
  if (!duree) return '';
  return duree.estimee ? `≈ ${duree.minutes} min (durée estimée)` : `${duree.minutes} min`;
}

export function validateManifest(data) {
  const errors = [];
  if (!data || data.version !== 1 || !Array.isArray(data.videos)) return ['manifeste illisible'];
  const ids = new Set();
  for (const v of data.videos) {
    const at = v?.id || '?';
    if (!v?.id || ids.has(v.id)) errors.push(`${at} : identifiant manquant ou en double`);
    ids.add(v?.id);
    for (const key of ['titre', 'descriptionCourte', 'logiciel']) if (!v?.[key]) errors.push(`${at} : ${key} manquant`);
    if (!v?.categorie?.id || !v?.categorie?.libelle) errors.push(`${at} : catégorie manquante`);
    if (!(v?.statutProduit in STATUS_LABELS)) errors.push(`${at} : statut du produit inconnu`);
    if (!Number.isFinite(v?.duree?.minutes)) errors.push(`${at} : durée manquante`);
    if (!Array.isArray(v?.chapitres)) errors.push(`${at} : chapitres manquants`);
    if (v?.video && typeof v.video !== 'string') errors.push(`${at} : chemin vidéo invalide`);
  }
  return errors;
}

export function filterVideos(videos, {query = '', logiciel = '', categorie = '', statut = ''} = {}) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  return videos.filter(v => {
    if (logiciel && v.logiciel !== logiciel) return false;
    if (categorie && v.categorie?.id !== categorie) return false;
    if (statut && v.statutProduit !== statut) return false;
    if (!words.length) return true;
    const haystack = fold([v.titre, v.sousTitre, v.descriptionCourte, v.descriptionDetaillee, v.logiciel, v.categorie?.libelle,
      ...(v.motsCles || []), ...(v.chapitres || []).map(c => c.titre)].join(' '));
    return words.every(w => haystack.includes(w));
  });
}

export function filterOptions(videos) {
  const unique = (list) => [...new Map(list).entries()].sort((a, b) => a[1].localeCompare(b[1], 'fr'));
  return {
    logiciels: unique(videos.map(v => [v.logiciel, v.logiciel])),
    categories: unique(videos.map(v => [v.categorie.id, v.categorie.libelle])),
    statuts: Object.entries(STATUS_LABELS).filter(([id]) => videos.some(v => v.statutProduit === id))
  };
}

// Lecteur créé au clic seulement : aucun démarrage automatique, aucun préchargement.
export function playerHtml(video) {
  if (!video?.video) return '';
  const tracks = [
    video.sousTitres && `<track kind="subtitles" srclang="fr" label="Français" src="${escapeHtml(video.sousTitres)}" default>`,
    video.pisteChapitres && `<track kind="chapters" srclang="fr" label="Chapitres" src="${escapeHtml(video.pisteChapitres)}">`
  ].filter(Boolean).join('');
  const poster = video.miniature ? ` poster="${escapeHtml(video.miniature)}"` : '';
  return `<video preload="none" controls playsinline${poster} aria-label="${escapeHtml(video.titre)}"><source src="${escapeHtml(video.video)}" type="video/mp4">${tracks}<a href="${escapeHtml(video.video)}">Télécharger la vidéo</a></video>`;
}

function badges(video) {
  const out = [];
  if (video.statutProduit === 'pilote') out.push('<span class="tag academy-tag-pilot">Pilote</span>');
  if (video.statutProduit === 'projet en développement') out.push('<span class="tag academy-tag-dev">Projet en développement</span>');
  if (video.statutProduit !== 'projet en développement' && video.contientProjetEnDeveloppement) out.push('<span class="tag academy-tag-dev">Inclut des projets en développement</span>');
  if (video.statutProduit === 'disponible' && video.contientPilote) out.push('<span class="tag academy-tag-pilot">Inclut des fonctions pilotes</span>');
  return out.join('');
}

export function cardHtml(video) {
  const page = productPage(video);
  const media = video.video
    ? `<button class="academy-media academy-play" type="button" data-academy-play="${escapeHtml(video.id)}"${video.miniature ? ` style="background-image:url('${escapeHtml(video.miniature)}')"` : ''}><span class="academy-play-icon" aria-hidden="true">▶</span><span>Lire la vidéo</span></button>`
    : `<div class="academy-media academy-pending" role="note"><span>Vidéo en préparation</span></div>`;
  const chapters = (video.chapitres || []).length
    ? `<details class="academy-details"><summary>Chapitres (${video.chapitres.length})</summary><ol class="academy-chapters">${video.chapitres.map(c =>
      `<li><span class="academy-time">${c.estime ? '≈ ' : ''}${formatClock(c.debut)}</span> ${escapeHtml(c.titre)}</li>`).join('')}</ol></details>`
    : '';
  return `<article class="card academy-card" data-academy-card="${escapeHtml(video.id)}">
  ${media}
  <div class="academy-badges"><span class="tag">${escapeHtml(video.categorie.libelle)}</span>${badges(video)}</div>
  <h3>${escapeHtml(video.titre)}</h3>
  <p class="academy-meta"><span>${escapeHtml(durationLabel(video.duree))}</span><span>${escapeHtml(video.logiciel)}</span></p>
  <p>${escapeHtml(video.descriptionCourte)}</p>
  <details class="academy-details"><summary>Description détaillée</summary><p>${escapeHtml(video.descriptionDetaillee)}</p></details>
  ${chapters}
  ${page ? `<p class="academy-link"><a class="btn btn-secondary btn-sm" href="${page.href}">Découvrir ${escapeHtml(page.label)}</a></p>` : ''}
</article>`;
}

export async function initAcademy(document, fetcher = globalThis.fetch) {
  const root = document.querySelector('[data-academy]');
  if (!root) return;
  const list = root.querySelector('[data-academy-list]');
  const count = root.querySelector('[data-academy-count]');
  const search = document.querySelector('[data-academy-search]');
  const selects = {
    logiciel: root.querySelector('[data-academy-filter="logiciel"]'),
    categorie: root.querySelector('[data-academy-filter="categorie"]'),
    statut: root.querySelector('[data-academy-filter="statut"]')
  };
  let videos = [];
  try {
    const response = await fetcher(root.dataset.academySource || 'assets/data/academy.json');
    if (!response.ok) throw new Error(String(response.status));
    const data = await response.json();
    const errors = validateManifest(data);
    if (errors.length) throw new Error(errors.join(' ; '));
    videos = data.videos;
  } catch {
    list.innerHTML = '<p class="note">Le catalogue des vidéos est momentanément indisponible.</p>';
    count.textContent = '';
    return;
  }
  const options = filterOptions(videos);
  const fill = (select, entries) => {
    for (const [value, label] of entries) {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = label;
      select.append(option);
    }
  };
  fill(selects.logiciel, options.logiciels);
  fill(selects.categorie, options.categories);
  fill(selects.statut, options.statuts);

  const render = () => {
    const shown = filterVideos(videos, {
      query: search?.value || '',
      logiciel: selects.logiciel.value,
      categorie: selects.categorie.value,
      statut: selects.statut.value
    });
    list.innerHTML = shown.length ? shown.map(cardHtml).join('') : '<p class="note">Aucune vidéo ne correspond à cette recherche.</p>';
    count.textContent = `${shown.length} vidéo${shown.length > 1 ? 's' : ''} sur ${videos.length}`;
  };
  search?.addEventListener('input', render);
  Object.values(selects).forEach(select => select.addEventListener('change', render));
  root.querySelector('[data-academy-reset]')?.addEventListener('click', () => {
    if (search) search.value = '';
    Object.values(selects).forEach(select => { select.value = ''; });
    render();
  });
  list.addEventListener('click', event => {
    const button = event.target.closest('[data-academy-play]');
    if (!button) return;
    const video = videos.find(v => v.id === button.dataset.academyPlay);
    if (!video?.video) return;
    const wrap = document.createElement('div');
    wrap.className = 'video-wrap academy-player';
    wrap.innerHTML = playerHtml(video);
    button.replaceWith(wrap);
    wrap.querySelector('video')?.focus();
  });
  render();
}

if (typeof document !== 'undefined') initAcademy(document);
