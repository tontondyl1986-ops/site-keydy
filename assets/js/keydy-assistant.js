/*
 * Keydy Assistant sur keydy.be : une bulle en bas à droite, pour poser une question sur Keydy et recevoir une réponse
 * tout de suite. Le serveur Keydy répond à partir des pages publiées du site et du catalogue en direct.
 * La bulle ne s'affiche que si l'assistant est allumé dans Gestion Keydy (aperçu : ajouter #apercu-assistant à l'adresse).
 * Rien n'est gardé dans le navigateur au-delà de l'onglet (sessionStorage) : fil et brouillon restent tant que l'onglet
 * est ouvert, même en changeant de page.
 */
(() => {
  const base = new URL(document.documentElement.dataset.keydyApi || 'https://keydy.be');
  const url = chemin => new URL(chemin, base).toString();
  const CLE_FIL = 'keydy.assistant.site.fil';
  const CLE_BROUILLON = 'keydy.assistant.site.brouillon';
  const CLE_OUVERT = 'keydy.assistant.site.ouvert';
  const MAX_QUESTION = 600;
  const apercu = location.hash === '#apercu-assistant';
  const SUGGESTIONS = ['Combien coûte Keydy ?', 'Puis-je essayer gratuitement ?', 'Keydy envoie-t-il les factures par Peppol ?'];

  const lire = (cle, defaut) => { try { return JSON.parse(sessionStorage.getItem(cle)) ?? defaut; } catch { return defaut; } };
  const ecrire = (cle, valeur) => { try { sessionStorage.setItem(cle, JSON.stringify(valeur)); } catch { /* navigation privée */ } };

  function el(tag, attrs = {}, ...enfants) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'text') e.textContent = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v);
    }
    for (const c of enfants) if (c) e.append(c);
    return e;
  }

  async function demarrer() {
    let mention = 'Réponses rédigées par une IA à partir des pages de keydy.be.';
    if (!apercu) {
      try {
        const r = await fetch(url('/public/site-assistant/etat'), { headers: { Accept: 'application/json' }, credentials: 'omit' });
        if (!r.ok) return;
        const etat = await r.json();
        if (!etat.actif) return;
        mention = etat.mention || mention;
      } catch { return; }
    }
    construire(mention);
  }

  function construire(mention) {
    const logo = () => el('img', { src: 'assets/img/keydy-assistant.svg', alt: '', width: '28', height: '28' });
    const bouton = el('button', { type: 'button', class: 'ka-bouton', id: 'ka-bouton', 'aria-expanded': 'false',
      'aria-controls': 'ka-panneau' }, logo(), el('span', { text: 'Une question ?' }));
    const fil = el('div', { class: 'ka-fil', id: 'ka-fil', 'aria-live': 'polite' });
    const question = el('textarea', { id: 'ka-question', rows: '2', maxlength: String(MAX_QUESTION),
      placeholder: 'Votre question sur Keydy…', 'aria-label': 'Votre question sur Keydy' });
    const envoyer = el('button', { type: 'submit', class: 'ka-envoyer', id: 'ka-envoyer', text: 'Envoyer' });
    const reflechit = el('div', { class: 'ka-reflechit', id: 'ka-reflechit', hidden: '' }, el('span'), el('span'), el('span'));
    const suggestions = el('div', { class: 'ka-suggestions', id: 'ka-suggestions' },
      ...SUGGESTIONS.map(s => el('button', { type: 'button', text: s, onclick: () => { question.value = s; poser(); } })));
    const formulaire = el('form', { class: 'ka-saisie', onsubmit: e => { e.preventDefault(); poser(); } }, question, envoyer);
    const fermer = el('button', { type: 'button', class: 'ka-fermer', id: 'ka-fermer', 'aria-label': 'Fermer', text: '×' });
    const panneau = el('section', { class: 'ka-panneau', id: 'ka-panneau', role: 'dialog', 'aria-label': 'Keydy Assistant', hidden: '' },
      el('header', { class: 'ka-tete' }, logo(),
        el('div', {}, el('strong', { text: 'Keydy Assistant' }), el('small', { text: 'Questions sur Keydy, réponse immédiate' })), fermer),
      fil, reflechit, suggestions, formulaire, el('p', { class: 'ka-mention', id: 'ka-mention', text: mention }));
    document.body.append(bouton, panneau);

    let historique = lire(CLE_FIL, []);
    question.value = lire(CLE_BROUILLON, '');
    question.addEventListener('input', () => ecrire(CLE_BROUILLON, question.value));
    question.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); poser(); } });

    function bulle(role, texte, classe) {
      const b = el('div', { class: `ka-bulle ka-${role}${classe ? ' ' + classe : ''}` });
      b.textContent = texte;
      fil.append(b);
      fil.scrollTop = fil.scrollHeight;
    }
    function afficherFil() {
      fil.replaceChildren();
      bulle('assistant', 'Bonjour ! Posez votre question sur Keydy : fonctions, prix, essai, abonnement. Je réponds à partir des pages de ce site.');
      for (const t of historique) bulle(t.role === 'assistant' ? 'assistant' : 'visiteur', t.texte);
      suggestions.hidden = historique.length > 0;
    }
    function ouvrir(oui) {
      panneau.hidden = !oui;
      bouton.setAttribute('aria-expanded', String(oui));
      bouton.classList.toggle('ka-ouvert', oui);
      ecrire(CLE_OUVERT, oui);
      if (oui) { afficherFil(); question.focus(); }
    }
    bouton.addEventListener('click', () => ouvrir(panneau.hidden));
    fermer.addEventListener('click', () => { ouvrir(false); bouton.focus(); });
    panneau.addEventListener('keydown', e => { if (e.key === 'Escape') { ouvrir(false); bouton.focus(); } });

    let enCours = false;
    async function poser() {
      const texte = question.value.trim();
      if (!texte || enCours) return;
      enCours = true;
      envoyer.disabled = true;
      suggestions.hidden = true;
      bulle('visiteur', texte);
      question.value = '';
      reflechit.hidden = false;
      try {
        const r = await fetch(url('/public/site-assistant/question'), {
          method: 'POST', credentials: 'omit',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ question: texte, historique: historique.slice(-6) })
        });
        const corps = await r.json().catch(() => ({}));
        if (!r.ok || !corps.reponse) throw new Error(corps.erreur || 'Pas de réponse pour le moment. Réessayez dans un instant ou écrivez à info@keydy.be.');
        historique = [...historique, { role: 'visiteur', texte }, { role: 'assistant', texte: corps.reponse }].slice(-12);
        ecrire(CLE_FIL, historique);
        ecrire(CLE_BROUILLON, '');
        bulle('assistant', corps.reponse);
      } catch (e) {
        // Jamais perdre la saisie : la question revient dans le champ.
        fil.lastChild?.remove();
        question.value = texte;
        ecrire(CLE_BROUILLON, texte);
        bulle('assistant', `${e.message} Votre question est remise dans le champ.`, 'ka-erreur');
      } finally {
        reflechit.hidden = true;
        envoyer.disabled = false;
        enCours = false;
        question.focus();
      }
    }

    if (lire(CLE_OUVERT, false)) ouvrir(true);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer); else demarrer();
})();
