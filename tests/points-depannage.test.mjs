// Page « Points dépannage et Boutique Keydy » (décision de Dylan du 16/12/2026, M13 et M40).
// Publiée « en cours de lancement » : tant que l'avis du comptable n'est pas reçu, elle ne promet
// ni valeur, ni barème, ni date, ni récompense précise, et ne nomme aucun fournisseur ni aucune personne.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const read = file => readFile(new URL(file, root), 'utf8');
const html = await read('points-depannage.html');
// Texte visible : sans commentaires, balises, scripts ni en-tête et pied de page communs.
const main = html.match(/<main>([\s\S]*?)<\/main>/)[1];
const text = main.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');

test('the page shows the « En cours de lancement » badge and its explanation', () => {
  assert.match(main, /<span class="tag tag-lancement" data-statut-lancement>En cours de lancement<\/span>/);
  assert.match(text, /Points dépannage et Boutique Keydy/);
  assert.match(text, /confirme ou corrige la cause de la panne/);
  assert.match(text, /prochains dépannages vont plus vite/);
  assert.match(text, /autres installateurs/);
  assert.match(text, /réseau de diagnostic qui apprend des pannes réelles, de façon anonyme/);
  assert.match(text, /personnels et non transférables/);
  assert.match(text, /explication bidon ne rapporte rien/i);
  assert.match(text, /Boutique Keydy/);
  assert.match(text, /articles Keydy/);
  assert.match(text, /arrive bientôt/);
});

test('no value, scale, date, precise reward, supplier or real person', () => {
  assert.doesNotMatch(text, /\d/, 'aucun chiffre : ni barème, ni valeur, ni date');
  // Mots entiers (lettres accentuées comprises) : « mai » ne doit pas attraper « jamais ».
  const mots = (liste, flags = 'iu') => new RegExp(`(?<!\\p{L})(?:${liste.join('|')})(?!\\p{L})`, flags);
  assert.doesNotMatch(text, /€/);
  assert.doesNotMatch(text, mots(['EUR'], 'u'));
  assert.doesNotMatch(text, mots(['euros?', 'gratuite?s?', 'offerte?s?', 'bons? d[’\']achat', 'valeur']));
  assert.doesNotMatch(text, mots(['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre', 'printemps', 'été', 'automne', 'hiver', 'trimestre', 'semaines?', 'mois']));
  assert.doesNotMatch(text, mots(['casquettes?', 'pulls?', 'sweats?', 't-shirts?', 'sacoches?', 'mètres?', 'vêtements?', 'formations?', 'outillage', 'bronze', 'argent', 'or']));
  assert.doesNotMatch(text, mots(['Stanley', 'Stella', 'Printful', 'Spreadshirt', 'Vistaprint', 'Helloprint', 'sponsors?', 'grossistes?', 'fabricants?']));
  assert.doesNotMatch(text, mots(['Dylan', 'Keyngnaert', 'EGT', 'Julien', 'Karim', 'Demonceau'], 'u'));
  assert.match(text, /ne sont pas encore fixés/);
  assert.match(text, /rien n’est promis/);
});

test('the page is linked from the footer, the KeydyApp module, the FAQ and the sitemap', async () => {
  assert.match(await read('scripts/site-navigation.mjs'), /\['points-depannage\.html', 'Points dépannage et Boutique'\]/);
  assert.match(html, /<footer class="footer" data-site-footer>[\s\S]*href="points-depannage\.html"/);
  const terrain = await read('modules-terrain.html');
  assert.match(terrain.match(/<article[^>]*id="mobile"[\s\S]*?<\/article>/)[0], /href="points-depannage\.html"/);
  const faq = await read('faq.html');
  assert.match(faq, /Que sont les points dépannage et la Boutique Keydy \?/);
  assert.match(faq, /"name":"Que sont les points dépannage et la Boutique Keydy \?"/);
  assert.match(await read('sitemap.xml'), /<loc>https:\/\/www\.keydy\.be\/points-depannage\.html<\/loc>/);
});

test('the production lots (K1 to K8, 19/12/2026) are announced, KA (Keydy Assistant) is not', async () => {
  const source = await read('scripts/catalogue-modules.mjs');
  assert.match(source, /const LOTS_EN_PRODUCTION = new Set\(\['K1', 'K2a', 'K2b', 'K3', 'K4', 'K5', 'K6', 'K7', 'K8'\]\);/);
  assert.doesNotMatch(source.match(/const LOTS_EN_PRODUCTION = [^;]*;/)[0], /'KA'|'T4'/);
});
