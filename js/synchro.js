// Un mot de la Bible · synchronisation de « Ma Bible » entre appareils.
// Fonctions pures (aucun accès au navigateur) : elles servent au site et aux tests Node.
// Principe : chaque appareil garde tout ; à la synchronisation, on fusionne les deux côtés.
// Le plus récent gagne, élément par élément. Une suppression laisse une « trace » datée
// (ote) pour qu'un autre appareil ne fasse pas revenir ce qui a été effacé.

export const FORMAT = 1;
export const CLES = { mb: 'umb-mabible', carnet: 'umb-carnet', plan: 'umb-plan', parc: 'umb-parcours', otes: 'umb-otes' };
const GARDE_OTE = 200 * 864e5; // une trace de suppression est gardée 200 jours

const tps = (x) => (x ? Date.parse(x) || 0 : 0);
const lire = (s, def) => { try { return s == null ? def : JSON.parse(s); } catch { return def; } };
const egal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const date = (e) => e?.m ?? e?.maj ?? e?.d ?? e?.date ?? e?.cree ?? '';

// --------- marquer les changements au moment où l'appareil enregistre ---------

// Ma Bible : surlignages, notes, favoris. Date « m » sur ce qui change, trace sur ce qui disparaît.
export function marquerMB(avant, apres, maintenant = new Date().toISOString()) {
  apres.ote ??= {};
  for (const t of ['surl', 'notes', 'fav']) {
    const a = avant?.[t] ?? {}; const b = (apres[t] ??= {});
    for (const k of Object.keys(a)) if (!(k in b)) apres.ote[`${t}|${k}`] = maintenant;
    for (const [k, v] of Object.entries(b)) {
      if (apres.ote[`${t}|${k}`]) delete apres.ote[`${t}|${k}`];
      if (!(k in a) || !egal({ ...a[k], m: 0 }, { ...v, m: 0 })) v.m = maintenant;
    }
  }
  nettoyerOtes(apres.ote, maintenant);
  return apres;
}

// Liste d'éléments à identifiant (carnet de méditation).
export function marquerListe(avant, apres, otes, maintenant = new Date().toISOString()) {
  const a = new Map((avant ?? []).map((e) => [e.id, e]));
  const ids = new Set();
  for (const e of apres) {
    ids.add(e.id); delete otes[e.id];
    const v = a.get(e.id);
    if (!v || !egal({ ...v, m: 0 }, { ...e, m: 0 })) e.m = maintenant;
  }
  for (const id of a.keys()) if (!ids.has(id)) otes[id] = maintenant;
  nettoyerOtes(otes, maintenant);
  return apres;
}

// Objet à clés (progression des parcours).
export function marquerObjet(avant, apres, otes, maintenant = new Date().toISOString()) {
  for (const k of Object.keys(avant ?? {})) if (!(k in apres)) otes[k] = maintenant;
  for (const [k, v] of Object.entries(apres)) { delete otes[k]; if (!egal(avant?.[k], v)) v.maj = v.maj && avant?.[k]?.maj !== v.maj ? v.maj : maintenant; }
  nettoyerOtes(otes, maintenant);
  return apres;
}

export function nettoyerOtes(otes, maintenant = new Date().toISOString()) {
  const limite = tps(maintenant) - GARDE_OTE;
  for (const [k, d] of Object.entries(otes)) if (tps(d) < limite) delete otes[k];
  return otes;
}

// --------- lire et écrire l'état complet d'un appareil ---------

// État de l'appareil, depuis un objet de type localStorage ({ cle: chaine }).
export function coffreDepuis(stock) {
  const otes = lire(stock[CLES.otes], {});
  return {
    format: FORMAT,
    mabible: lire(stock[CLES.mb], null),
    carnet: lire(stock[CLES.carnet], []),
    plan: lire(stock[CLES.plan], null),
    parcours: lire(stock[CLES.parc], {}),
    otes: { carnet: otes.carnet ?? {}, parcours: otes.parcours ?? {}, plan: otes.plan ?? null },
  };
}

// Ce qu'il faut écrire dans le stockage pour refléter un coffre (null = effacer la clé).
export function ecrituresDe(c) {
  return {
    [CLES.mb]: c.mabible ? JSON.stringify(c.mabible) : null,
    [CLES.carnet]: c.carnet?.length ? JSON.stringify(c.carnet) : null,
    [CLES.plan]: c.plan ? JSON.stringify(c.plan) : null,
    [CLES.parc]: Object.keys(c.parcours ?? {}).length ? JSON.stringify(c.parcours) : null,
    [CLES.otes]: JSON.stringify(c.otes ?? {}),
  };
}

// --------- fusion de deux appareils ---------

function fusionOtes(a = {}, b = {}) { const o = { ...a }; for (const [k, d] of Object.entries(b)) if (tps(d) > tps(o[k])) o[k] = d; return o; }

function fusionMB(a, b) {
  if (!a && !b) return null;
  a ??= {}; b ??= {};
  const ote = fusionOtes(a.ote, b.ote);
  const r = { surl: {}, notes: {}, fav: {}, hist: [], ote };
  for (const t of ['surl', 'notes', 'fav']) {
    for (const k of new Set([...Object.keys(a[t] ?? {}), ...Object.keys(b[t] ?? {})])) {
      const x = a[t]?.[k]; const y = b[t]?.[k];
      const e = !x ? y : !y ? x : tps(date(y)) > tps(date(x)) ? y : x;
      if (tps(ote[`${t}|${k}`]) >= tps(date(e))) continue; // effacé après sa dernière modification
      r[t][k] = e; delete ote[`${t}|${k}`];
    }
  }
  const vus = new Set();
  r.hist = [...(a.hist ?? []), ...(b.hist ?? [])].filter((h) => { const k = `${h.code}.${h.c}.${h.d}`; if (vus.has(k)) return false; vus.add(k); return true; })
    .sort((x, y) => (x.d < y.d ? 1 : -1)).slice(0, 300);
  for (const k of ['export']) { const v = [a[k], b[k]].filter(Boolean).sort().pop(); if (v) r[k] = v; }
  return r;
}

function fusionListe(a = [], b = [], otesA = {}, otesB = {}) {
  const otes = fusionOtes(otesA, otesB);
  const m = new Map();
  for (const e of [...a, ...b]) { const x = m.get(e.id); if (!x || tps(date(e)) > tps(date(x))) m.set(e.id, e); }
  const liste = [...m.values()].filter((e) => { if (tps(otes[e.id]) >= tps(date(e))) return false; delete otes[e.id]; return true; })
    .sort((x, y) => (date(x) < date(y) ? 1 : -1));
  return { liste, otes };
}

function fusionObjet(a = {}, b = {}, otesA = {}, otesB = {}) {
  const otes = fusionOtes(otesA, otesB);
  const r = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[k]; const y = b[k];
    let e = !x ? y : !y ? x : tps(y.maj) > tps(x.maj) ? y : x;
    if (x && y && x.faits && y.faits) e = { ...e, faits: { ...x.faits, ...y.faits, ...e.faits } }; // jours lus : on garde l'union
    if (tps(otes[k]) >= tps(e.maj)) continue;
    r[k] = e; delete otes[k];
  }
  return { objet: r, otes };
}

function fusionPlan(a, b, oteA, oteB) {
  const ote = [oteA, oteB].filter(Boolean).sort().pop() ?? null;
  let p = !a ? b : !b ? a : tps(date(b)) > tps(date(a)) ? b : a;
  if (a && b && a.cree === b.cree && a.titre === b.titre) p = { ...p, lus: { ...a.lus, ...b.lus } }; // même plan sur deux appareils
  if (p && tps(ote) >= tps(date(p))) p = null;
  return { plan: p, ote: p ? null : ote };
}

export function fusionner(a, b) {
  if (!b) return a; if (!a) return b;
  const carnet = fusionListe(a.carnet, b.carnet, a.otes?.carnet, b.otes?.carnet);
  const parcours = fusionObjet(a.parcours, b.parcours, a.otes?.parcours, b.otes?.parcours);
  const plan = fusionPlan(a.plan, b.plan, a.otes?.plan, b.otes?.plan);
  return { format: FORMAT, mabible: fusionMB(a.mabible, b.mabible), carnet: carnet.liste, plan: plan.plan, parcours: parcours.objet, otes: { carnet: carnet.otes, parcours: parcours.otes, plan: plan.ote } };
}

export const memeCoffre = (a, b) => egal(a, b);

// Résumé lisible (« 12 surlignages, 3 notes… »).
export function resume(c) {
  const n = (o) => Object.keys(o ?? {}).length;
  return [[n(c?.mabible?.surl), 'surlignage', 'surlignages'], [n(c?.mabible?.notes), 'note', 'notes'], [n(c?.mabible?.fav), 'favori', 'favoris'], [c?.carnet?.length ?? 0, 'méditation', 'méditations'], [c?.plan ? 1 : 0, 'plan de lecture', 'plans'], [n(c?.parcours), 'parcours', 'parcours']]
    .filter(([k]) => k).map(([k, s, p]) => `${k} ${k > 1 ? p : s}`).join(', ');
}
