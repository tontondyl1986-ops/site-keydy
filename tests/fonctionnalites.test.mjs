// Page « Fonctionnalités » (demande de Dylan du 19/12/2026) : TOUS les modules, chacun avec son
// explication, rangés par famille comme modules.html ; aucun prix (il vit sur les pages Modules).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile, access} from 'node:fs/promises';
import {familles, socle, socleFonctionnalites, preparation} from '../scripts/catalogue-modules.mjs';

const root = new URL('../', import.meta.url);
const html = await readFile(new URL('fonctionnalites.html', root), 'utf8');
const main = html.match(/<main id="contenu" class="features-page">([\s\S]*?)<\/main>/)[1];
const text = main.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const ancres = {PLANNING: 'planning', FACTURATION: 'factures', SAV: 'tournees', STOCK: 'catalogue', MOBILE: 'keydyapp', MESSAGERIE: 'messagerie'};
const article = id => main.match(new RegExp(`<article class="feature-module[^"]*" id="${id}"[\\s\\S]*?</article>`))?.[0];

test('every module of every family has its own article with its explanation', () => {
  for (const f of familles) {
    assert.match(main, new RegExp(`<section class="features-family" id="famille-${f.id}"`), f.id);
    for (const m of f.modules) {
      const a = article(ancres[m.key] || m.key.toLowerCase().replace(/_/g, '-'));
      assert.ok(a, 'article manquant : ' + m.key);
      assert.ok((a.match(/<li>/g) || []).length >= 1, 'explication manquante : ' + m.key);
      for (const item of m.items) assert.ok(a.includes(item.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')), m.key + ' › ' + item);
    }
  }
  for (const m of [...socleFonctionnalites, ...socle.media]) assert.ok(article(m.id), 'socle : ' + m.id);
  assert.ok(article('utilisateurs'));
});

test('the historical anchors of the page still work', () => {
  for (const id of ['tableau-de-bord', 'planning', 'clients', 'installations', 'devis', 'factures', 'tournees', 'catalogue', 'messagerie', 'keydyapp']) assert.ok(article(id), id);
});

test('modules in preparation are shown without price', () => {
  const soon = main.match(/<section class="features-family" id="bientot"[\s\S]*?<\/section>/)[0];
  for (const key of familles.flatMap(f => f.preparation)) {
    assert.match(soon, new RegExp(`id="${key.toLowerCase().replace(/_/g, '-')}"`), key);
    assert.ok(soon.includes(preparation[key].replace(/&/g, '&amp;')), key);
  }
});

test('no price, no third-party quote software name, nothing that is not in production', () => {
  assert.doesNotMatch(text, /€|\bEUR\b|HTVA|TVAC|par mois/);
  assert.doesNotMatch(text, /PowerGes/i);
  assert.doesNotMatch(text, /à récupérer|remboursement de TVA/i, 'TVA à récupérer (T4) pas en production');
  assert.doesNotMatch(text, /Les Bulles|Virtonaise|Keyngnaert|Buderus|Radson|Desco|Energie\+|Linear/i);
});

test('every image and video of the page exists', async () => {
  const refs = [...main.matchAll(/(?:src|href)="(assets\/[^"?]+)/g)].map(m => m[1]);
  assert.ok(refs.length > 10);
  for (const ref of new Set(refs)) await access(new URL(ref, root));
});
