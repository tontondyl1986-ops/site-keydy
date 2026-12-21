import assert from 'node:assert/strict';
import { mkdir, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const base = new URL(process.env.KEYDY_SITE_TEST_URL || 'http://127.0.0.1:18745');
assert.ok(['127.0.0.1', 'localhost'].includes(base.hostname));
const output = process.env.KEYDY_SITE_SCREENSHOTS || 'site-smoke-output';
const channel = process.env.KEYDY_BROWSER_CHANNEL;
const browser = await chromium.launch({ headless: true, ...(channel ? { channel } : {}) });
// Les liens mailto ouvriraient la vraie messagerie du poste (Outlook) : la recette ne doit jamais le faire.
// Le script d'initialisation peut tourner avant que <html> existe (Chrome récent) : on pose la marque dès que possible.
const sansCourrier=()=>{const poser=()=>{if(document.documentElement)document.documentElement.dataset.recetteSansCourrier='1';};poser();if(!document.documentElement)document.addEventListener('DOMContentLoaded',poser,{once:true});};
const newContext=browser.newContext.bind(browser);
browser.newContext=async(...args)=>{const c=await newContext(...args);await c.addInitScript(sansCourrier);return c;};
const root = new URL('../', import.meta.url);
const pages = (await readdir(root)).filter(file => file.endsWith('.html'));
await mkdir(output, { recursive: true });

function navigation(page) {
  return page.getByRole('navigation', { name: 'Navigation principale' });
}

try {
  const desktop = await browser.newContext({ viewport: { width: 1440, height: 950 }, reducedMotion: 'reduce' });
  const page = await desktop.newPage();
  await desktop.route('**/*', route => new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort());
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  for (const file of pages) {
    assert.ok((await page.goto(new URL(file, base).href)).ok(), file);
    const nav = navigation(page);
    assert.equal(await nav.getByRole('link', { name: 'Accueil', exact: true }).getAttribute('href'), 'index.html');
    assert.equal(await nav.getByRole('link', { name: 'À propos', exact: true }).getAttribute('href'), 'a-propos.html');
    assert.equal(await nav.getByRole('link', { name: 'Voir Keydy', exact: true }).getAttribute('href'), 'voir-keydy.html');
    // Catalogue injoignable pendant le test : « Essayer / S’abonner » ne doit rien promettre.
    assert.equal(await nav.locator('[data-sales-cta]').isVisible(), false, file + ' › bouton de vente caché');
    // « Connexion » demande le produit : chaque logiciel Keydy a ses propres comptes.
    const login = nav.locator('[data-site-login]');
    await login.locator('summary').click();
    for (const [name, href] of [['Keydy Suite', 'https://keydy.be/login'], ['Keydy Wallet', 'https://wallet.keydy.be/wallet/'], ['KeydyCoach', 'https://coach.keydy.be/']]) {
      const entry = login.getByRole('link', { name: new RegExp('^' + name + '\\b') });
      assert.ok(await entry.isVisible(), file + ' › Connexion › ' + name);
      assert.equal(await entry.getAttribute('href'), href, file + ' › Connexion › ' + name);
    }
    await nav.locator('[data-site-products] summary').click();
    assert.equal(await login.evaluate(menu => menu.open), false, file + ' › un seul menu ouvert');
    for (const name of ['Tous les produits', 'Keydy Suite', 'Keydy Time', 'Keydy Wallet', 'KeydyCoach']) {
      assert.ok(await nav.locator('[data-site-products]').getByRole('link', { name, exact: true }).isVisible(), file + ' › ' + name);
    }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), file);
  }
  // Points dépannage et Boutique Keydy : publiée « en cours de lancement », atteinte depuis KeydyApp (Terrain) et le pied de page.
  await page.goto(new URL('modules-terrain.html#mobile', base).href);
  await page.locator('#mobile').getByRole('link', { name: /Points dépannage et Boutique Keydy/ }).click();
  assert.equal(new URL(page.url()).pathname, '/points-depannage.html');
  const lancement = page.locator('main [data-statut-lancement]');
  assert.ok(await lancement.isVisible(), 'badge « En cours de lancement » visible');
  assert.equal((await lancement.innerText()).trim(), 'En cours de lancement');
  assert.equal(await page.getByRole('heading', { level: 1 }).innerText(), 'Points dépannage et Boutique Keydy');
  assert.ok(await page.locator('#boutique').getByText('La boutique arrive bientôt').isVisible());
  assert.equal(await page.locator('footer').getByRole('link', { name: 'Points dépannage et Boutique', exact: true }).getAttribute('href'), 'points-depannage.html');
  await page.screenshot({ path: join(output, 'points-depannage-desktop.png'), fullPage: true });
  for (const file of ['index.html', 'produits.html', 'a-propos.html', 'contact.html']) {
    await page.goto(new URL(file, base).href);
    await page.screenshot({ path: join(output, file.replace('.html', '-desktop.png')), fullPage: true });
  }
  for (const [product, destination] of [['wallet','keydy-wallet.html#offres'], ['time','keydy-time.html#offres']]) {
    await page.goto(new URL('contact.html?produit='+product, base).href);
    await page.waitForURL(new URL(destination, base).href);
    assert.equal(await page.locator('[data-demo-form]').count(),0);
    assert.equal(await page.locator('main a[href*="subject=Keydy%20"]').count(),0);
  }
  await page.goto(new URL('contact.html?produit=batiment', base).href);
  const product=page.locator('select[name=produit]');
  assert.equal(await product.inputValue(),'suite');
  assert.equal(await product.locator('option[value=time], option[value=wallet]').count(),0);
  for(const value of ['batiment','etudes-architecture','promotion']) {
    const future=product.locator('option[value="'+value+'"]');
    assert.equal(await future.evaluate(option => option.disabled),true);
    assert.match(await future.textContent(),/en développement/);
  }
  await page.locator('input[name=nom]').fill('Compte de recette');
  await page.locator('input[name=email]').fill('demo@example.invalid');
  await page.locator('textarea[name=besoin]').fill('Je souhaite voir le planning des techniciens.');
  await page.getByRole('button', { name: 'Préparer mon e-mail' }).click();
  assert.ok(await page.locator('[data-mail-copy]').isVisible());
  const prepared = await page.locator('#demande-a-copier').inputValue();
  assert.match(prepared, /Objet : Une démonstration · Keydy Suite/);
  assert.match(prepared, /Je souhaite voir le planning des techniciens/);
  const purpose=page.locator('select[name=demande]');
  await purpose.selectOption('question');
  assert.equal(await page.getByRole('heading', { level: 1 }).innerText(),'Demander un renseignement');
  assert.equal(await page.locator('[data-mail-copy]').isVisible(),false);
  for(const value of ['suite','batiment','etudes-architecture','promotion','time','wallet','autre']) {
    await product.selectOption(value);
    assert.equal(await product.inputValue(),value);
  }
  await product.selectOption('wallet');
  await page.getByRole('button', { name: 'Préparer mon e-mail' }).click();
  assert.match(await page.locator('#demande-a-copier').inputValue(),/Objet : Un renseignement · Keydy Wallet/);
  await purpose.selectOption('devis');
  assert.equal(await page.locator('[data-mail-copy]').isVisible(),false);
  assert.equal(await product.inputValue(),'suite');
  assert.equal(await product.locator('option[value=wallet], option[value=time]').count(),0);
  assert.equal(await page.locator('input[name=email]').inputValue(),'demo@example.invalid');
  assert.equal(await product.locator('option[value=batiment]').evaluate(option=>option.disabled),true);
  for(const value of ['wallet','time','etudes-architecture']) {
    await page.goto(new URL('contact.html?demande=question&produit='+value, base).href);
    assert.equal(await purpose.inputValue(),'question');
    assert.equal(await product.inputValue(),value);
  }
  await page.goto(new URL('contact.html?produit=suite&demande=devis', base).href);
  assert.equal(await page.getByRole('heading', { level: 1 }).innerText(), 'Demander un devis');
  assert.equal(await page.locator('select[name=demande]').inputValue(), 'devis');
  assert.deepEqual(errors, []);
  await desktop.close();

  for (const width of [375, 820]) {
    const mobile = await browser.newContext({ viewport: { width, height: 800 }, reducedMotion: 'reduce' });
    const page = await mobile.newPage();
    for (const file of ['index.html','produits.html','a-propos.html','contact.html','keydy-suite.html','keydy-time.html','keydy-wallet.html','keydy-coach.html','points-depannage.html']) {
      await page.goto(new URL(file, base).href);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), file + ' ' + width);
      if (file === 'index.html' && width === 375) {
        await page.screenshot({ path: join(output, 'home-mobile.png'), fullPage: true });
      }
    }
    if (width === 375) {
      const menu = page.getByRole('button', { name: 'Menu principal' });
      await menu.click();
      await navigation(page).locator('[data-site-products] summary').click();
      await navigation(page).getByRole('link', { name: 'Keydy Time', exact: true }).click();
      assert.equal(new URL(page.url()).pathname, '/keydy-time.html');
      await menu.click();
      await navigation(page).locator('[data-site-products] summary').focus();
      await page.keyboard.press('Enter');
      assert.ok(await navigation(page).getByRole('link', { name: 'Keydy Wallet', exact: true }).isVisible());
      await page.keyboard.press('Escape');
      await page.keyboard.press('Escape');
      assert.equal(await menu.getAttribute('aria-expanded'), 'false');
      assert.ok(await menu.evaluate(button => button === document.activeElement));
    }
    await mobile.close();
  }
  const noScript = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 375, height: 800 } });
  const staticPage = await noScript.newPage();
  await staticPage.goto(new URL('produits.html', base).href);
  await navigation(staticPage).locator('[data-site-products] summary').click();
  await navigation(staticPage).getByRole('link', { name: 'Keydy Wallet', exact: true }).click();
  assert.equal(new URL(staticPage.url()).pathname, '/keydy-wallet.html');
  await noScript.close();
  console.log('Navigation validée sur ' + pages.length + ' pages, avec ordinateur, mobile, clavier et JavaScript désactivé. Démo et devis vérifiés localement.');
} finally {
  await browser.close();
}
