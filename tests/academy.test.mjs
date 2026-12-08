import test from 'node:test';import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {validateManifest,filterVideos,filterOptions,playerHtml,cardHtml,durationLabel,productPage} from '../assets/js/academy.mjs';
import {renderSiteHeader,renderSiteFooter} from '../scripts/site-navigation.mjs';
const read=path=>readFile(new URL('../'+path,import.meta.url),'utf8');
const manifest=JSON.parse(await read('assets/data/academy.json'));
const html=await read('academy.html');const js=await read('assets/js/academy.mjs');
test('the Academy manifest is valid and announces no video yet',()=>{
  assert.deepEqual(validateManifest(manifest),[]);
  assert.ok(manifest.videos.length>=15);
  for(const v of manifest.videos){
    assert.equal(v.langue,'fr');
    assert.equal(v.video,null,v.id);assert.equal(v.miniature,null,v.id);assert.equal(v.sousTitres,null,v.id);
    assert.equal(v.statutVideo,'en préparation',v.id);
    assert.equal(v.duree.statut,'estimée',v.id);
    assert.match(cardHtml(v),/Vidéo en préparation/);assert.doesNotMatch(cardHtml(v),/<video/);
    assert.match(durationLabel(v.duree),/estimée/);
  }
});
test('the page is hidden from search engines and from the shared navigation',()=>{
  assert.match(html,/<meta name="robots" content="noindex, nofollow">/);
  assert.doesNotMatch(renderSiteHeader('index.html')+renderSiteFooter('index.html'),/academy/);
  return read('sitemap.xml').then(s=>assert.doesNotMatch(s,/academy/));
});
test('no video ever starts by itself',()=>{
  assert.doesNotMatch(html+js,/autoplay/i);
  assert.doesNotMatch(js,/\.play\(/);
  assert.doesNotMatch(html,/<video/);
  const player=playerHtml({id:'x',titre:'Essai',video:'v.mp4',sousTitres:'v.fr.vtt',pisteChapitres:'v.chapters.vtt',miniature:'v.jpg'});
  assert.match(player,/<video preload="none" controls/);
  assert.match(player,/<track kind="subtitles" srclang="fr"[^>]*src="v\.fr\.vtt"/);
  assert.match(player,/<track kind="chapters" srclang="fr"/);
  assert.equal(playerHtml({id:'x',video:null}),'');
});
test('product status badges distinguish pilots and projects in development',()=>{
  const base=manifest.videos[0];
  assert.match(cardHtml({...base,statutProduit:'projet en développement'}),/>Projet en développement</);
  assert.match(cardHtml({...base,statutProduit:'pilote',contientPilote:true}),/>Pilote</);
  assert.doesNotMatch(cardHtml({...base,statutProduit:'disponible',contientPilote:false,contientProjetEnDeveloppement:false}),/Pilote|Projet en développement/);
  assert.match(cardHtml({...base,titre:'<img src=x onerror=alert(1)>'}),/&lt;img/);
  assert.equal(productPage({modulePrincipal:'wallet-local'}).href,'keydy-wallet.html');
});
test('search ignores accents and filters combine',()=>{
  const v=manifest.videos;
  assert.ok(filterVideos(v,{query:'peppol'}).length>=1);
  assert.deepEqual(filterVideos(v,{query:'echeance facturation zzz'}),[]);
  assert.ok(filterVideos(v,{query:'tournee'}).some(x=>x.id==='ts-tournees-entretien'));
  const {logiciels,statuts}=filterOptions(v);
  for(const [logiciel] of logiciels)assert.ok(filterVideos(v,{logiciel}).length>0);
  for(const [statut] of statuts)assert.ok(filterVideos(v,{statut}).every(x=>x.statutProduit===statut));
});
