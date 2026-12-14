// Page « S'abonner » : n'annonce que ce que le catalogue en direct permet (décisions de Dylan du 11/12/2026).
// Sans réponse du catalogue, la vente est présentée comme non ouverte : rien n'est promis.
export function saleState(catalog) {
  return {
    sale: catalog?.subscriptionsOpen === true && catalog?.subscriptionFlow === 'SELF_SERVICE_V1',
    sameDay: catalog?.selfService?.moduleChangeEffect === 'SAME_DAY_PRORATA',
    maxUsers: Number.isInteger(catalog?.selfService?.maxSelfServiceUsers) ? catalog.selfService.maxSelfServiceUsers : null
  };
}
export async function initSubscriptionPage(document, fetcher = globalThis.fetch) {
  const open = [...document.querySelectorAll('[data-sale-open]')];
  const closed = [...document.querySelectorAll('[data-sale-closed]')];
  const modules = document.querySelector('[data-module-change]');
  const base = new URL(document.documentElement.dataset.keydyApi || 'https://keydy.be');
  let state = saleState(null);
  try {
    const r = await fetcher(new URL('/api/keydy/catalog', base), {credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(12000)});
    if (r.ok) state = saleState(await r.json());
  } catch (ignored) { /* catalogue injoignable : vente présentée comme fermée */ }
  for (const e of open) e.hidden = !state.sale;
  for (const e of closed) e.hidden = state.sale;
  if (modules) modules.textContent = state.sameDay
    ? 'Ajout ou retrait de modules dans Mon abonnement : effet le jour même, montant au prorata des jours restants repris sur la facture suivante.'
    : 'Ajout ou retrait de modules dans Mon abonnement : le nouveau prix est affiché avant votre accord, puis appliqué selon votre contrat.';
  return state;
}
if (typeof document !== 'undefined') initSubscriptionPage(document);
