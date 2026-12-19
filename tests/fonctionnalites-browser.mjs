// Recette navigateur de la page « Fonctionnalités » (19/12/2026) à 1900 et 1024 px :
// chaque module visible avec son texte, images chargées, 0 erreur JavaScript, 0 lien cassé,
// aucun prix écrit sur la page, capture et vidéo qui s'ouvrent dans la fenêtre.
//   KEYDY_SITE_TEST_URL=http://127.0.0.1:18766 node tests/fonctionnalites-browser.mjs [dossier-captures]
import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const base = new URL(process.env.KEYDY_SITE_TEST_URL || 'http://127.0.0.1:18745');
assert.ok(['127.0.0.1', 'localhost'].includes(base.hostname));
assert.notEqual(base.port, '8080');
const output = process.argv[2] || 'site-smoke-output';
await mkdir(output, { recursive: true });
const channel = process.env.KEYDY_BROWSER_CHANNEL;
const executablePath = process.env.KEYDY_CHROME_EXECUTABLE;
const browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : channel ? { channel } : {}) });
const root = new URL('../', import.meta.url);
const pageCache = new Map();
const lirePage = async file => {
  if (!pageCache.has(file)) pageCache.set(file, await readFile(new URL(file, root), 'utf8').catch(() => null));
  return pageCache.get(file);
};
let controles = 0;
const ok = (condition, message) => { assert.ok(condition, message); controles++; };

try {
  for (const width of [1900, 1024]) {
    const context = await browser.newContext({ viewport: { width, height: 1000 }, reducedMotion: 'reduce' });
    await context.route('**/*', route => new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort());
    const page = await context.newPage();
    const errors = [];
    const failed = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', r => { if (r.status() >= 400 && new URL(r.url()).origin === base.origin) failed.push(r.status() + ' ' + r.url()); });
    ok((await page.goto(new URL('fonctionnalites.html', base).href)).ok(), 'page servie');

    // Chaque article : visible, titre, explication en puces.
    const articles = page.locator('main article.feature-module');
    const count = await articles.count();
    ok(count >= 33, `${count} articles (socle + 29 modules)`);
    for (let i = 0; i < count; i++) {
      const a = articles.nth(i);
      await a.scrollIntoViewIfNeeded();
      const id = await a.getAttribute('id');
      ok(await a.isVisible(), `${width} › ${id} visible`);
      ok((await a.locator('h3').innerText()).trim().length > 2, `${width} › ${id} titre`);
      ok(await a.locator('ul > li').count() >= 1, `${width} › ${id} explication`);
      const img = a.locator('.feature-capture img');
      if (await img.count()) {
        await img.scrollIntoViewIfNeeded();
        await page.waitForFunction(el => el.complete && el.naturalWidth > 0, await img.elementHandle(), { timeout: 15000 });
        ok(true, `${width} › ${id} image chargée`);
      }
    }
    // Modules en préparation : cartes sans prix.
    ok(await page.locator('#bientot article.card').count() === 5, 'cinq modules en préparation');
    // Aucun prix sur la page.
    const text = await page.locator('main').innerText();
    ok(!/€|\bEUR\b|HTVA|TVAC|par mois/.test(text), `${width} › aucun prix écrit`);
    // Pas de débordement horizontal.
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${width} › rien ne déborde`);

    // Liens : fichiers locaux qui existent, ancres présentes sur la page visée.
    const hrefs = await page.locator('main a[href], nav.features-index a[href]').evaluateAll(as => as.map(a => a.getAttribute('href')));
    for (const href of new Set(hrefs)) {
      if (/^(https?:|mailto:)/.test(href)) continue;
      const [file, hash] = href.split('#');
      const cible = file ? file.split('?')[0] : 'fonctionnalites.html';
      if (/\.(webp|png|jpg|mp4)$/.test(cible)) {
        const r = await page.request.get(new URL(cible, base).href);
        ok(r.ok(), `${width} › média ${cible}`);
        continue;
      }
      const html = await lirePage(cible);
      ok(html !== null, `${width} › lien ${href}`);
      if (hash) ok(html.includes(`id="${hash}"`), `${width} › ancre ${href}`);
    }

    // La capture et la vidéo s'ouvrent dans la fenêtre, avec le titre du module.
    const chantier = page.locator('#chantier');
    await chantier.locator('.feature-capture').click();
    ok(await page.locator('.feature-dialog[open]').isVisible(), `${width} › capture ouverte`);
    ok((await page.locator('#feature-dialog-title').innerText()).includes('Chantiers'), `${width} › titre de la fenêtre`);
    await page.getByRole('button', { name: 'Fermer' }).click();
    await page.locator('#planning .feature-video-link').click();
    ok(await page.locator('.feature-dialog video:not([hidden])').isVisible(), `${width} › vidéo ouverte`);
    await page.getByRole('button', { name: 'Fermer' }).click();

    // Accès direct : un clic amène au module.
    await page.locator('nav.features-index a[href="#depot-3d"]').click();
    await page.waitForTimeout(400);
    ok(await page.evaluate(() => { const r = document.getElementById('depot-3d').getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; }), `${width} › accès direct`);

    ok(errors.length === 0, `${width} › aucune erreur JavaScript : ${errors.join(' | ')}`);
    ok(failed.length === 0, `${width} › aucune ressource en erreur : ${failed.join(' | ')}`);
    await page.evaluate(() => window.scrollTo(0, 0));
    // Charger toutes les images avant la capture pleine page.
    await page.evaluate(() => document.querySelectorAll('img[loading=lazy]').forEach(i => { i.loading = 'eager'; }));
    await page.waitForTimeout(800);
    await page.screenshot({ path: join(output, `fonctionnalites-${width}.png`), fullPage: true });
    await context.close();
  }
  console.log(`Page Fonctionnalités validée à 1900 et 1024 px : ${controles} contrôles.`);
} finally {
  await browser.close();
}
