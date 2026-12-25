import { marquerMB as noterChangementsMB, marquerListe, marquerObjet } from './synchro.js?v=1';
import { morphFr } from './morph.js?v=3';
import { creerAdresses, TITRES, titreComplet, SITE, slug } from './adresses.js?v=5';
import { pageCapsule, pageLivres, capsulesDuChapitre, videoWeb, heros, suiteAccueil, pageListeParcours, pageParcours, pageJourParcours } from './gabarits.js?v=5';
// Un mot de la Bible · site
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const norm = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const cle = (s) => norm(s).replace(/[^a-z0-9]/g, '');
const app = $('#app');
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
addEventListener('scroll', () => document.getElementById('tete')?.classList.toggle('ombre', scrollY > 8), { passive: true });
const AUJ = new Date().toLocaleDateString('fr-CA');
// image absente : on la cache, sans code dans les pages (politique de sécurité)
document.addEventListener('error', (e) => { if (e.target?.tagName === 'IMG') e.target.style.opacity = 0; }, true);
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const dateFr = (d) => { const [a, m, j] = d.split('-').map(Number); return `${j === 1 ? '1er' : j} ${MOIS[m - 1]} ${a}`; };
const ICO = {
  bas: '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  loupe: '<svg width="17" height="17" viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="6" fill="none" stroke="currentColor" stroke-width="2"/><path d="m13 13 5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  g: '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4 6.5 10l6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  d: '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="m7.5 4 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  x: '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 3.5 9 9m0-9-9 9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  aa: '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18 8 6l5 12M4.8 14h6.4M15 18l3.2-8 3.2 8m-5.4-2.6h4.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  play: '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path class="i-play" d="M8 5.5v13l11-6.5z" fill="currentColor"/><path class="i-pause" d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z" fill="currentColor"/></svg>',
  casque: '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 15v-3a8 8 0 0 1 16 0v3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><rect x="3" y="14" width="5" height="7" rx="2" fill="currentColor"/><rect x="16" y="14" width="5" height="7" rx="2" fill="currentColor"/></svg>',
  jouer: '<svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>',
};

// ---------- Données ----------
const cacheJSON = new Map();
const charger = (url) => {
  if (!cacheJSON.has(url)) cacheJSON.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(url); return url.endsWith('.txt') ? r.text() : r.json(); }).catch((e) => { cacheJSON.delete(url); throw e; }));
  return cacheJSON.get(url);
};
let CONFIG = {}, VERSIONS = [], LIVRES = [], MOTS = [], PAR_V = {}, PAR_L = {}, MOTS_PAR_NUM = {};
const livreDe = (code) => PAR_L[code];

// ---------- Icônes de la marque « Braise & Encre » ----------
// Trait encre (currentColor), bouts ronds ; l'accent (classe a) prend le dégradé braise → or défini dans index.html (#umb-g).
const LIVRE_OUVERT = '<path d="M12 7.5C10 6 7.2 5.5 4 5.8v12.5c3.2-.3 6 .2 8 1.7 2-1.5 4.8-2 8-1.7V5.8c-3.2-.3-6 .2-8 1.7zM12 7.5V20"/>';
const IC = {
  bible: LIVRE_OUVERT + '<path class="a" d="M15.3 5.9v4.6l1.5-1.1 1.5 1.1V5.6"/>',
  nt: LIVRE_OUVERT + '<path class="a" d="M12 1.6c1 1.1 1.5 2 1.5 2.8a1.5 1.5 0 0 1-3 0c0-.8.5-1.7 1.5-2.8z"/>',
  at: '<path d="M8.5 4h10a1.6 1.6 0 0 1 0 3.2H17v10.6a2.2 2.2 0 0 1-2.2 2.2H5.6a1.6 1.6 0 0 1 0-3.2H7V5.6A1.6 1.6 0 0 1 8.5 4z"/><path class="a" d="M10 10.2h4.5M10 13.4h4.5"/>',
  evangiles: '<rect x="3.8" y="4.5" width="7" height="7" rx="1.6"/><rect class="a" x="13.2" y="4.5" width="7" height="7" rx="1.6"/><rect x="3.8" y="13.5" width="7" height="6.5" rx="1.6"/><rect x="13.2" y="13.5" width="7" height="6.5" rx="1.6"/>',
  sagesse: '<path d="M7.2 4.5C5.4 7.6 5.6 12 8.2 15h7.6c2.6-3 2.8-7.4 1-10.5M8.2 15v4h7.6v-4"/><path class="a" d="M10.6 7v8M13.4 7v8"/>',
  choix: '<path d="M10 6.5h10M10 12h10M10 17.5h10"/><path class="a" d="M3.6 6.6l1.3 1.3 2.1-2.4M3.6 12.1l1.3 1.3 2.1-2.4M3.6 17.6l1.3 1.3 2.1-2.4"/>',
  casque: '<path d="M4 15.5V12a8 8 0 0 1 16 0v3.5"/><path class="a" d="M4 14.5h2.8a1 1 0 0 1 1 1V20H5a1 1 0 0 1-1-1zM20 14.5h-2.8a1 1 0 0 0-1 1V20H19a1 1 0 0 0 1-1z"/>',
  livre: '<path d="M5.5 4.5h11a2 2 0 0 1 2 2v13.5h-11a2 2 0 0 1-2-2z"/><path d="M5.5 17.5a2 2 0 0 1 2-2h11"/><path class="a" d="M9.5 8h5M9.5 11h3.5"/>',
  meditation: '<path d="M9 11.5h6V20H9zM6.5 20h11"/><path class="a" d="M12 2.8c1.7 1.9 2.5 3.4 2.5 4.7a2.5 2.5 0 0 1-5 0c0-1.3.8-2.8 2.5-4.7z"/>',
  lexique: '<path d="M16 8.2c-1.1 4.9-3.1 7.4-5.7 7.4a3.7 3.7 0 0 1 0-7.4c2.7 0 4.6 3.3 6.2 7.4"/><path class="a" d="M5 19.6h14"/>',
  projet: '<path class="a" d="M5 6l6 6-6 6M12.5 6l6 6-6 6"/>',
  versions: '<rect x="3.8" y="5" width="4.2" height="15" rx="1"/><rect x="9.4" y="5" width="4.2" height="15" rx="1"/><path class="a" d="M15 6.4l3.7-1 3.6 13.7-3.7 1z"/>',
  soutenir: '<path class="a" d="M12 20s-7.6-4.6-7.6-10A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.6 2.7c0 5.4-7.6 10-7.6 10z"/>',
  comparer: '<rect x="3.8" y="4.5" width="7" height="15" rx="1.6"/><rect x="13.2" y="4.5" width="7" height="15" rx="1.6"/><path class="a" d="M6.3 8.5h2M15.7 8.5h2M6.3 11.5h2M15.7 11.5h2"/>',
  reglages: '<path d="M4 7h9.5M18.5 7H20M4 17h3.5M12.5 17H20"/><circle class="a" cx="16" cy="7" r="2.3"/><circle class="a" cx="10" cy="17" r="2.3"/>',
  chercher: '<circle cx="10.5" cy="10.5" r="6.2"/><path class="a" d="M15.2 15.2l4.8 4.8"/>',
  plus: '<circle cx="12" cy="12" r="8.8"/><path class="a" d="M12 8v8M8 12h8"/>',
  arreter: '<circle cx="12" cy="12" r="8.8"/><path class="a" d="M9.2 9.2l5.6 5.6M14.8 9.2l-5.6 5.6"/>',
  plan: '<rect x="4" y="5.5" width="16" height="14.5" rx="2.4"/><path d="M4 10h16"/><path class="a" d="M8.5 3.5v4M15.5 3.5v4M9.2 14.8l1.9 1.9 3.8-3.9"/>',
  centre: '<circle cx="12" cy="12" r="8.8"/><path class="a" d="M12 7.6v8.8M9.3 10.6h5.4"/>',
  minute: '<circle cx="12" cy="13.5" r="7.3"/><path d="M10 3h4M12 3v3"/><path class="a" d="M12 13.5V9.6M12 13.5l2.6 1.6"/>',
  prier: '<path d="M12 20.5V12"/><path class="a" d="M8 12.5l4-4 4 4M8 7.5l4-4 4 4"/>',
  partager: '<path d="M18.5 14v4.6a1.4 1.4 0 0 1-1.4 1.4H5.4A1.4 1.4 0 0 1 4 18.6V6.9a1.4 1.4 0 0 1 1.4-1.4H10"/><path class="a" d="M14 4h6v6M20 4l-8.5 8.5"/>',
  abonner: '<path d="M6 16.2V11a6 6 0 0 1 12 0v5.2l1.5 2H4.5z"/><path class="a" d="M10 20.6a2 2 0 0 0 4 0"/>',
  capsule: '<rect x="3.5" y="6" width="17" height="12" rx="2.6"/><path class="a" d="M10.4 9.4v5.2l4.2-2.6z"/>',
  emission: '<rect x="3.5" y="7" width="12" height="10" rx="2"/><path class="a" d="M15.5 10.6l5-3v8.8l-5-3"/>',
  chaine: '<circle cx="12" cy="12" r="1.9"/><path class="a" d="M8 8a5.7 5.7 0 0 0 0 8M16 8a5.7 5.7 0 0 1 0 8M5.2 5.2a9.6 9.6 0 0 0 0 13.6M18.8 5.2a9.6 9.6 0 0 1 0 13.6"/>',
  copier: '<rect x="8.5" y="8" width="11.5" height="12" rx="2"/><path class="a" d="M5 15.5V5.8A1.8 1.8 0 0 1 6.8 4h9.7"/>',
  naissance: '<path d="M12 20.5V12"/><path class="a" d="M12 12C12 8.4 9.5 6 5.5 6c0 3.6 2.5 6 6.5 6zM12 14c0-3 2.2-5 5.6-5 0 3-2.2 5-5.6 5z"/>',
  etoile: '<path class="a" d="M12 3.2l2.2 5.6 6 .3-4.6 3.8 1.6 5.8L12 15.4l-5.2 3.3 1.6-5.8-4.6-3.8 6-.3z"/>',
  voix: '<path d="M4 5h11v8H8.5L4 16.3z"/><path class="a" d="M17.5 9H20v8.3L17.5 15H11v-2"/>',
  bouclier: '<path d="M12 3.5l7 2.6v5.4c0 4.4-2.9 7.4-7 9-4.1-1.6-7-4.6-7-9V6.1z"/><path class="a" d="M9 12l2.2 2.2L15.2 10"/>',
  omega: '<path class="a" d="M6.5 18.5h3c-2.2-1.6-3.3-3.5-3.3-5.8a5.8 5.8 0 0 1 11.6 0c0 2.3-1.1 4.2-3.3 5.8h3"/>',
};
const ic = (n, t = 24) => `<svg class="ic" width="${t}" height="${t}" viewBox="0 0 24 24" aria-hidden="true">${IC[n] ?? ''}</svg>`;
const publie = (m) => !!m.video; // le site ne reçoit que les capsules déjà sorties (outils/pages.mjs)
let AVENIR = { nb: 0 };

async function init() {
  let caps, strong;
  [VERSIONS, LIVRES, caps, CONFIG, strong] = await Promise.all([charger('data/bibles/versions.json'), charger('data/bibles/livres.json'), charger('data/capsules.json'), charger('config.json').catch(() => ({})), charger('data/adresses-strong.json').catch(() => ({}))]);
  MOTS = caps.capsules; AVENIR = caps.avenir ?? AVENIR;
  ({ versURL, lireURL } = creerAdresses(LIVRES, { strong, capsules: MOTS, themes: MED_THEMES.map((t) => t.id) }));
  // table des matières gardée ici : YouVersion n'est interrogé que pour un chapitre du Semeur ou une écoute (leurs demandes sont limitées)
  if (CONFIG.youversion) { const yvs = await charger('data/youversion.json').catch(() => null); if (yvs?.semeur) { SOMMAIRE_YV = yvs; VERSIONS = [...VERSIONS, versionSemeur(yvs.semeur)]; } }
  PAR_V = Object.fromEntries(VERSIONS.map((v) => [v.id, v]));
  PAR_L = Object.fromEntries(LIVRES.map((l) => [l.code, l]));
  for (const m of MOTS) for (const n of m.strong) (MOTS_PAR_NUM[n] ??= []).push(m);
  window.addEventListener('popstate', route);
  window.addEventListener('hashchange', () => { if (location.hash.startsWith('#/')) route(); }); // ancien lien collé dans la barre d'adresse
  suivreLiens();
  route();
  synchroAuDemarrage();
}

// ---------- Préférences ----------
const PREF_DEF = { v: 'lsg', v2: null, v3: null, livre: 'JHN', chap: 1, strong: false, numeros: false, theme: 'papier', taille: 1.22, mise: 'auto', jesus: true, copieNum: true, copieRef: 'fin', copieGuil: true, strongSrc: 'org' };
PREF_DEF.vitesse = 1;
const pref = { ...PREF_DEF, ...JSON.parse(localStorage.getItem('umb-lecteur') || '{}') };
const sauver = () => localStorage.setItem('umb-lecteur', JSON.stringify(pref));
document.documentElement.dataset.theme = pref.theme;

// ---------- Références ----------
const ALIAS = { jn: 'JHN', jean: 'JHN', joh: 'JHN', mt: 'MAT', mat: 'MAT', matt: 'MAT', mc: 'MRK', mr: 'MRK', lc: 'LUK', lu: 'LUK', ac: 'ACT', act: 'ACT', rm: 'ROM', ro: 'ROM', rom: 'ROM',
  ga: 'GAL', gal: 'GAL', ep: 'EPH', eph: 'EPH', ph: 'PHP', phil: 'PHP', php: 'PHP', col: 'COL', he: 'HEB', heb: 'HEB', hebr: 'HEB', jc: 'JAS', jac: 'JAS', ap: 'REV', apo: 'REV', apoc: 'REV',
  gn: 'GEN', gen: 'GEN', ge: 'GEN', ex: 'EXO', exo: 'EXO', lv: 'LEV', lev: 'LEV', nb: 'NUM', dt: 'DEU', deut: 'DEU', ps: 'PSA', psa: 'PSA', psaume: 'PSA', pr: 'PRO', prov: 'PRO',
  es: 'ISA', esa: 'ISA', is: 'ISA', isaie: 'ISA', jr: 'JER', jer: 'JER', ez: 'EZK', eze: 'EZK', ezech: 'EZK', dn: 'DAN', dan: 'DAN', os: 'HOS', qo: 'ECC', ec: 'ECC', ecc: 'ECC', ct: 'SNG', cant: 'SNG', jb: 'JOB',
  jos: 'JOS', jg: 'JDG', jug: 'JDG', rt: 'RUT', ne: 'NEH', neh: 'NEH', est: 'EST', lm: 'LAM', lam: 'LAM', jl: 'JOL', am: 'AMO', ab: 'OBA', abd: 'OBA', jon: 'JON', mi: 'MIC', mich: 'MIC', na: 'NAM', nah: 'NAM',
  ha: 'HAB', hab: 'HAB', so: 'ZEP', soph: 'ZEP', ag: 'HAG', agg: 'HAG', za: 'ZEC', zach: 'ZEC', ml: 'MAL', mal: 'MAL', tt: 'TIT', tite: 'TIT', phm: 'PHM', jd: 'JUD', jude: 'JUD',
  '1co': '1CO', '2co': '2CO', '1cor': '1CO', '2cor': '2CO', '1th': '1TH', '2th': '2TH', '1tm': '1TI', '2tm': '2TI', '1tim': '1TI', '2tim': '2TI', '1p': '1PE', '2p': '2PE', '1pi': '1PE', '2pi': '2PE',
  '1jn': '1JN', '2jn': '2JN', '3jn': '3JN', '1s': '1SA', '2s': '2SA', '1sam': '1SA', '2sam': '2SA', '1r': '1KI', '2r': '2KI', '1ch': '1CH', '2ch': '2CH', '1chr': '1CH', '2chr': '2CH', '1m': '1MA', '2m': '2MA' };
function lireRef(q) {
  const m = String(q).trim().match(/^([1-4]?\s*[A-Za-zÀ-ÿ’'.\s]+?)\.?\s*(\d+)?(?:\s*[.:,]\s*(\d+)(?:\s*[-–]\s*(\d+))?)?\s*$/);
  if (!m) return null;
  const k = cle(m[1]);
  if (!k) return null;
  let code = ALIAS[k] ?? LIVRES.find((l) => cle(l.nom) === k || cle(l.abr) === k || l.code.toLowerCase() === k)?.code;
  if (!code && k.length >= 3) code = LIVRES.find((l) => cle(l.nom).startsWith(k))?.code;
  if (!code) return null;
  return { code, c: m[2] ? +m[2] : 1, v1: m[3] ? +m[3] : null, v2: m[4] ? +m[4] : null, chapSeul: !m[2] };
}
const refTxt = (code, c, vs) => {
  const l = livreDe(code); if (!vs?.length) return `${l.nom} ${c}`;
  const s = [...vs].sort((a, b) => a - b); const parts = []; let d = s[0], p = s[0];
  for (const x of s.slice(1).concat(Infinity)) { if (x === p + 1) { p = x; continue; } parts.push(d === p ? `${d}` : `${d}-${p}`); d = p = x; }
  return `${l.nom} ${c}.${parts.join(', ')}`;
};

// ---------- Texte ----------
const brut = (x) => (typeof x === 'string' ? x : Array.isArray(x) ? x.map((w) => w[0]).join(' ') : x?.t ?? '');
const plat = (x) => brut(x).replace(/⟦([^|⟧]*)\|[^⟧]*⟧/g, '$1').replace(/[⟨⟩]/g, '');
const aVideo = (nums) => nums.some((n) => MOTS_PAR_NUM[n]?.some(publie));
let GLOSES = {};
const NB_FR = () => VERSIONS.filter((v) => !v.original).length;
function htmlOrig(x, { numeros = false } = {}) {
  return x.map(([w, tr, s, m]) => `<span class="ow${aVideo([s]) ? ' vid' : ''}" data-s="${s}" data-m="${esc(m)}" data-w="${esc(w)}"><b>${esc(w)}</b><i>${esc(tr)}</i><em>${esc(GLOSES[s] ?? '')}</em>${numeros ? `<small>${s}</small>` : ''}</span>`).join(' ');
}
function htmlTexte(x, { strong = false, numeros = false } = {}) {
  if (Array.isArray(x)) return htmlOrig(x, { numeros });
  let s = esc(brut(x));
  s = s.replace(/⟦([^|⟧]*)\|([^⟧]*)⟧/g, (m, mot, nums) => {
    if (!strong) return mot;
    const l = nums.split(' ');
    return `<span class="w${aVideo(l) ? ' vid' : ''}" data-s="${l[0]}" data-all="${l.join(' ')}">${mot}</span>${numeros ? `<sup class="sn">${l.map((n) => n.slice(1)).join(' ')}</sup>` : ''}`;
  });
  s = s.replace(/⟨/g, '<span class="wj">').replace(/⟩/g, '</span>');
  if (typeof x === 'object' && x?.n?.length) s += x.n.map((n, i) => `<button class="note-btn" data-note="${esc(n)}" aria-label="Note">${'abcdefghij'[i] ?? '*'}</button>`).join('');
  return s;
}
const livreJSON = (v, code, c) => (PAR_V[v]?.direct ? chapitreDirect(v, code, c) : charger(`data/bibles/${v}/${code}.json`));

// ---------- Versions lues en direct (YouVersion Platform) ----------
// Le texte n'est jamais enregistré : il est demandé chapitre par chapitre, gardé en mémoire le temps de la visite.
let SOMMAIRE_YV = null;
function versionSemeur({ livres, credit }) {
  const versets = Object.values(livres).flat().reduce((a, n) => a + n, 0);
  return { id: 'bds', yvId: 21, direct: true, nom: 'Bible du Semeur', court: 'BDS', annee: 2015, famille: 'Moderne',
    desc: 'Une traduction moderne et fidèle, en français courant soigné, avec ses notes. Lue en direct avec l’autorisation de Biblica.',
    licence: 'Utilisée avec la permission de Biblica', credit,
    livres, versets };
}
const YV_ID = { lsg: 93, bds: 21 };
const CHAP_DIRECT = new Map();
function chapitreDirect(v, code, c) {
  const cle = `${v}/${code}/${c}`;
  if (!CHAP_DIRECT.has(cle)) CHAP_DIRECT.set(cle, yv(`/bibles/${PAR_V[v].yvId}/passages/${code}.${c}?format=html&include_headings=true&include_notes=true`)
    .then((p) => { const arr = []; arr[c - 1] = versetsDepuisHTML(p.content ?? ''); return arr; })
    .catch((e) => { CHAP_DIRECT.delete(cle); throw e; }));
  return CHAP_DIRECT.get(cle);
}
const BLOCS_PARA = /^(p|m|pi\d?|mi|nb|pc|d|q1|qa|li1|po|pmo|cls)$/;
function versetsDepuisHTML(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const vs = []; let k = 0, titre = null, debutBloc = false, blocPrec = '';
  const cur = () => (vs[k - 1] ??= { t: '', n: [] });
  const ajouter = (t) => { if (!k) return; const x = cur(); x.t += t.replace(/╵/g, ' '); };
  const marche = (n, jesus) => {
    if (n.nodeType === 3) { ajouter(n.nodeValue); return; }
    if (n.nodeType !== 1) return;
    const cl = n.classList;
    if (cl.contains('yv-vlbl')) return;
    if (cl.contains('yv-v')) {
      k = parseInt(n.getAttribute('v'), 10) || k + 1; const x = cur();
      if (titre) { x.h = titre; titre = null; }
      if (debutBloc) { x.p = 1; debutBloc = false; }
      if (jesus) x.t += '⟨';
      return;
    }
    if (cl.contains('yv-n')) { if (!k) return; const c = n.cloneNode(true); c.querySelectorAll('.fr').forEach((e) => e.remove()); const t = c.textContent.replace(/\s+/g, ' ').trim(); if (t) cur().n.push(t); return; }
    if (cl.contains('yv-h') || /^(s\d?|ms\d?|mr|r|sp)$/.test(n.className)) { titre = n.textContent.replace(/\s+/g, ' ').trim() || titre; return; }
    const bloc = n.tagName === 'DIV' && n.className;
    if (bloc) {
      const para = BLOCS_PARA.test(n.className) && !(n.className.startsWith('q') && blocPrec.startsWith('q'));
      if (para) debutBloc = true; ajouter(' ');
      blocPrec = n.className;
    }
    const wj = cl.contains('wj');
    if (wj && !jesus) ajouter('⟨');
    for (const e of n.childNodes) marche(e, jesus || wj);
    if (wj && !jesus) ajouter('⟩');
    if (bloc) debutBloc = false;
  };
  marche(doc.body, false);
  return Array.from({ length: vs.length }, (_, i) => {
    const x = vs[i]; if (!x) return '';
    const t = x.t.replace(/⟨\s*⟩/g, '').replace(/⟩(\s*)⟨/g, (m, e) => (e ? ' ' : '')).replace(/\s+/g, ' ').replace(/\s+([,.;:!?»)])/g, (m, p) => (/[;:!?»]/.test(p) ? '\u202f' + p : p)).trim();
    if (!x.h && !x.p && !x.n.length) return t;
    const o = { t }; if (x.h) o.h = x.h; if (x.p) o.p = 1; if (x.n.length) o.n = x.n; return o;
  });
}
const mentionDirecte = (v) => (PAR_V[v]?.direct ? ` · <a href="https://www.biblica.com/" target="_blank" rel="noopener">Biblica</a> · lu via <a href="https://www.youversion.com/" target="_blank" rel="noopener">YouVersion</a>` : '');

// ---------- Outils d'interface ----------
let toastT;
function toast(msg, { annuler } = {}) {
  const t = $('#toast'); t.textContent = msg; t.classList.toggle('avec-action', !!annuler);
  if (annuler) { const b = document.createElement('button'); b.textContent = 'Annuler'; b.onclick = () => { t.classList.remove('vu'); annuler(); }; t.append(b); }
  t.classList.add('vu'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('vu'), annuler ? 5000 : 2200);
}
async function copier(txt, msg = 'Copié') {
  try { await navigator.clipboard.writeText(txt); }
  catch { const ta = document.createElement('textarea'); ta.value = txt; document.body.append(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
  toast(msg);
}
function ouvrirFeuille(html, { large = false } = {}) {
  fermerTiroir(true);
  const f = $('#feuille'); f.innerHTML = html; f.hidden = false; f.style.width = large ? 'min(1100px, calc(100vw - 24px))' : '';
  $('#voile').hidden = false; f.scrollTop = 0;
  return f;
}
function fermerFeuille() { $('#feuille').hidden = true; if ($('#panneau').hidden) $('#voile').hidden = true; }
function fermerPanneau() { $('#panneau').hidden = true; $$('.w.actif').forEach((w) => w.classList.remove('actif')); $$('#panneau video').forEach((v) => v.pause()); if ($('#feuille').hidden) $('#voile').hidden = true; }
$('#voile').addEventListener('click', () => { fermerFeuille(); fermerPanneau(); fermerTiroir(); });
let observateur;
function animer() {
  observateur?.disconnect();
  observateur = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('vu'); observateur.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.apparait').forEach((el) => observateur.observe(el));
}

// ---------- Routeur ----------
// Dans le code, une page s'appelle « #/bible/lsg/JHN/3 » ; à l'écran, c'est « /bible/lsg/jean/3/ » (js/adresses.js).
let versURL = (r) => r, lireURL = null, premiere = true;
const vraie = (h) => (h?.startsWith('#/') ? versURL(h) : h);
function suivreLiens() {
  // 1. les liens écrits « #/… » reçoivent leur vraie adresse (copie, nouvel onglet, partage)
  const corriger = (n) => { if (n.nodeType !== 1) return; if (n.matches('a[href^="#/"]')) n.setAttribute('href', versURL(n.getAttribute('href'))); n.querySelectorAll('a[href^="#/"]').forEach((a) => a.setAttribute('href', versURL(a.getAttribute('href')))); };
  corriger(document.body);
  new MutationObserver((l) => l.forEach((m) => (m.type === 'attributes' ? corriger(m.target) : m.addedNodes.forEach(corriger)))).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['href'] });
  // 2. un clic change de page sans recharger le site
  document.addEventListener('click', (e) => {
    const p = e.target.closest?.('[data-partager]'); if (p) { partager(p.dataset.partager); return; }
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest?.('a[href]'); if (!a || a.target || a.hasAttribute('download')) return;
    if (a.classList.contains('saut')) { e.preventDefault(); app.focus(); app.scrollIntoView(); return; }
    const u = new URL(a.href, location.href); if (u.origin !== location.origin || /\.[a-z0-9]{2,5}$/i.test(u.pathname)) return;
    e.preventDefault(); allerURL(u.pathname + u.search + u.hash);
  });
}
function allerURL(u) { if (u !== location.pathname + location.search + location.hash) history.pushState(null, '', u); route(); }
async function partager(chemin) {
  const d = { title: document.title, url: SITE + chemin };
  if (navigator.share) { try { await navigator.share(d); } catch {} } else copier(d.url, 'Lien copié : envoyez-le à quelqu’un');
}
// Titre, adresse officielle et consigne pour Google de la page affichée
function entete(cle, args, { index = true } = {}) {
  const [t, d] = (TITRES[cle] ?? TITRES.autre)(...(args ?? []));
  document.title = titreComplet(t);
  const meta = (s, attr, v) => { const e = document.head.querySelector(s); if (e) e.setAttribute(attr, v); };
  const u = SITE + location.pathname;
  meta('meta[name="description"]', 'content', d); meta('meta[property="og:title"]', 'content', t); meta('meta[property="og:description"]', 'content', d); meta('meta[property="og:url"]', 'content', u);
  meta('link[rel="canonical"]', 'href', u); meta('meta[name="robots"]', 'content', index ? 'index, follow, max-image-preview:large' : 'noindex, follow');
}
function route() {
  // un lien mal formé (« 50% ») ne doit jamais bloquer le site : le décodage protégé est dans adresses.js
  const lu = lireURL(location);
  if (lu.ancien) { history.replaceState(null, '', versURL('#/' + lu.route.map(encodeURIComponent).join('/'))); return route(); }
  const [page, ...rest] = lu.route;
  const debut = premiere; premiere = false; // la page fabriquée à l'avance est déjà à l'écran
  if (!debut) delete app.dataset.fabrique;
  arreterMeditation(); fermerFeuille(); fermerPanneau(); fermerTiroir(true); $('#selection').hidden = true;
  document.body.classList.toggle('lecture', page === 'bible' || page === 'recherche');
  $$('.tete-nav a, .tete-don').forEach((a) => a.classList.toggle('actif', a.dataset.nav === ({ recherche: 'bible', livres: 'bible', capsule: 'mots', strong: 'lexique', plan: 'ma-bible' }[page] ?? page)));
  const onglet = ['recherche'].includes(page) ? 'bible' : ['projet', 'versions', 'soutenir', 'lexique', 'strong', 'meditation', 'parcours', 'confidentialite', 'contact', 'compte'].includes(page) ? 'aucun' : page === 'capsule' ? 'mots' : page === 'livres' ? 'bible' : page === 'plan' ? 'ma-bible' : page;
  $$('#onglets [data-onglet]').forEach((a) => { const on = a.dataset.onglet === onglet; a.classList.toggle('actif', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  document.body.classList.remove('barres-cachees');
  const vues = { livres: pageTousLivres, capsule: pageUneCapsule, introuvable: pageIntrouvable, plan: pagePlan, parcours: pageParcoursApp, 'ma-bible': (r) => chargerParcours().then(moduleMB).then((m) => m.pageMaBible(ctxMB(), r)), meditation: pageMeditation, '': () => { accueil(); accueilPerso(); carteInstaller(); cartePlanAccueil(); }, bible: lecteur, recherche: recherche, strong: pageStrong, lexique: pageLexique, mots: pageMots, projet: pageProjet, soutenir: pageSoutenir, versions: pageVersions, confidentialite: pageConfidentialite, contact: pageContact, compte: (r) => moduleCompte().then((m) => (r[0] === 'tableau' ? m.pageTableau(ctxCompte()) : m.pageCompte(ctxCompte()))).catch(() => toast('Vérifiez votre connexion')) };
  const T = { parcours: null, 'ma-bible': 'ma-bible', compte: 'compte', '': 'accueil', bible: null, livres: null, capsule: null, strong: null, recherche: 'bible', introuvable: 'autre' };
  if (page === 'mots') entete('mots', [MOTS.length]);
  else if (page === 'meditation' && rest[0] === 'theme') { const t = MED_THEMES.find((x) => x.id === rest[1]); if (t) entete('theme', [t]); }
  else if (!(page in T)) entete(page, [], { index: !rest.length });
  else if (T[page]) entete(T[page], [], { index: page === '' });
  (vues[page] ?? pageIntrouvable)(rest);
  if (page !== 'bible') window.scrollTo(0, 0);
}
const aller = (h) => allerURL(vraie(h));
function pageIntrouvable() {
  app.innerHTML = `<div class="page texte-page"><span class="surtitre">Page introuvable</span><h1 class="h2">Ce chemin <span class="or">ne mène nulle part.</span></h1><p class="chapo">L’adresse est peut-être incomplète. Cherchez un verset, ou repartez de l’accueil.</p><p><a class="btn btn-braise" href="#/">Accueil</a> <a class="btn" href="#/bible">Ouvrir la Bible</a></p></div>`;
}
function pageTousLivres([v]) {
  const ver = PAR_V[v]; if (!ver) return pageIntrouvable();
  entete('livres', [ver.nom], { index: v === 'lsg' });
  app.innerHTML = pageLivres(ver, LIVRES, (r) => versURL(r));
}
async function pageUneCapsule([id]) {
  const m = MOTS.find((x) => x.id === id); if (!m) { entete('autre', [], { index: false }); return pageIntrouvable(); }
  entete('capsule', [m]);
  if (app.dataset.fabrique) return; // déjà affichée, avec le même gabarit
  app.innerHTML = '<div class="page"><div class="chargement"></div></div>';
  const [textes, liste] = await Promise.all([charger('data/capsules-textes.json').catch(() => ({})), charger('data/strong/gloses.json').catch(() => ({}))]);
  const mots = []; for (const n of m.strong) { const f = await fiche(n).catch(() => null); if (f) mots.push({ n, l: f.l, g: f.g ?? liste[n] ?? '' }); }
  if (!location.pathname.includes(m.slug)) return;
  const i = MOTS.indexOf(m);
  app.innerHTML = pageCapsule(m, { texte: textes[m.id] ?? [], url: (r) => versURL(r), mots, autres: capsulesProches(m), prec: MOTS[i - 1], suiv: MOTS[i + 1] });
}
const capsulesProches = (m) => { const i = MOTS.indexOf(m); return [...MOTS.slice(i + 1), ...MOTS.slice(0, i).reverse()].slice(0, 4); };

// ======================================================================
// ACCUEIL
// ======================================================================
function vignette(m) {
  return `<a class="vignette" href="#/capsule/${m.id}">
    <img src="media/affiches/${m.id.toLowerCase()}.jpg" alt="" loading="lazy">
    <span class="bas"><span class="grec">${esc(m.mot)}</span><small>${esc(m.sens)}</small></span></a>`;
}
const motDuJour = () => MOTS.filter(publie).sort((a, b) => (a.sortie === b.sortie ? (a.id < b.id ? 1 : -1) : a.sortie < b.sortie ? 1 : -1))[0];
function accueil() {
  const jour = motDuJour(); const url = (r) => versURL(r);
  const nbVersets = VERSIONS.filter((v) => v.id !== 'org').reduce((a, v) => a + v.versets, 0);
  const suite = suiteAccueil({ capsules: MOTS, avenir: AVENIR.nb, nbVersions: NB_FR(), nbVersets, url, vision: blocVision() });
  const garde = app.dataset.fabrique && $('.heros', app);
  if (garde) { while (garde.nextSibling) garde.nextSibling.remove(); garde.insertAdjacentHTML('afterend', suite); } // rien n'est redessiné en haut de page
  else app.innerHTML = heros(jour, { nbVersions: NB_FR(), url }) + suite;
  // reprendre la lecture là où on l'a laissée
  if (localStorage.getItem('umb-lecteur')) { const l = livreDe(pref.livre); const b = $('#h-lire'); if (l && b) { b.textContent = `Reprendre ${l.nom} ${pref.chap}`; b.href = versURL(`bible/${pref.v}/${pref.livre}/${pref.chap}`); } }
  $('#f-heros').addEventListener('submit', (e) => { e.preventDefault(); chercherGlobal(e.target.q.value); });
  $$('.exemples button').forEach((b) => b.addEventListener('click', () => chercherGlobal(b.dataset.q)));
  // la démonstration charge la Darby (60 Ko) seulement quand on arrive dessus
  const demo = $('#demo'); if (demo) new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); demoAccueil(); } }, { rootMargin: '200px' }).observe(demo);
  animer();
}
async function demoAccueil() {
  const d = $('#demo'); if (!d) return;
  const jn = await livreJSON('jnd', 'JHN').catch(() => null); if (!jn) return;
  d.innerHTML = `<div class="ref">Jean 3.16 · Darby avec Strong</div>
    <p class="verset-demo texte">${htmlTexte(jn[2][15], { strong: true })}</p>
    <div class="astuce"><span class="tag">Essayez</span> Touchez <b>aimé</b>, <b>monde</b> ou <b>vie</b>.</div>`;
  d.addEventListener('click', (e) => { const w = e.target.closest('.w'); if (w) { $$('.w.actif', d).forEach((x) => x.classList.remove('actif')); w.classList.add('actif'); ouvrirStrong(w.dataset.s); } });
}
function blocVision() {
  return `<section class="section vision blanc">
    <div class="contenu">
      <div class="apparait"><span class="surtitre">La vision</span>
      <h2 class="h2">Une capsule aujourd’hui. <span class="or">Une chaîne demain.</span></h2>
      <p class="chapo">« Un mot de la Bible » commence par une minute sur un mot. Il deviendra un lieu complet pour lire, comprendre et vivre la Parole.</p></div>
      <div class="etapes apparait">
        <div class="etape fait"><span class="rond">1</span><h3>Les capsules</h3><p>Un mot hébreu ou grec par jour, son sens, son verset, son appel.</p><span class="quand">En cours</span></div>
        <div class="etape encours"><span class="rond">2</span><h3>La Bible mot à mot</h3><p>Toutes les versions françaises, le Strong, les capsules au bon endroit.</p><span class="quand">Lancée</span></div>
        <div class="etape"><span class="rond">3</span><h3>Les émissions</h3><p>Des formats longs : personnages, villes, conversations, directs.</p><span class="quand">2027</span></div>
        <div class="etape"><span class="rond">4</span><h3>La chaîne en continu</h3><p>Une chaîne en ligne, 24 heures sur 24, nourrie de la Parole.</p><span class="quand">Ensuite</span></div>
        <div class="etape"><span class="rond">5</span><h3>Nos productions</h3><p>Séries, animation, documentaires : la Bible racontée avec excellence.</p><span class="quand">L’horizon</span></div>
      </div>
    </div>
  </section>`;
}
async function chercherGlobal(q) {
  q = (q || '').trim(); if (!q) return;
  const s = q.match(/^([GHgh])\s?0*(\d{1,4})$/); if (s) { aller(`#/strong/${s[1].toUpperCase()}${s[2]}`); return; }
  const r = lireRef(q);
  if (r) { pref.livre = r.code; pref.chap = r.c; sauver(); aller(`#/bible/${pref.v}/${r.code}/${r.c}${r.v1 ? '/' + r.v1 + (r.v2 ? '-' + r.v2 : '') : ''}`); return; }
  aller(`#/recherche/${pref.v}/${encodeURIComponent(q)}`);
}

// ======================================================================
// LECTEUR
// ======================================================================
let LEC = null; // état du chapitre affiché
async function lecteur(rest) {
  let [v, code, c, vs] = rest;
  if (!v || !PAR_V[v]) { history.replaceState(null, '', versURL(`#/bible/${pref.v}/${pref.livre}/${pref.chap}`)); route(); return; }
  const ver = PAR_V[v];
  if (!code || !livreDe(code)) code = pref.livre;
  if (!ver.livres[code]) code = Object.keys(ver.livres).includes(pref.livre) ? pref.livre : Object.keys(ver.livres)[0];
  const nbChap = ver.livres[code].length;
  c = Math.min(Math.max(1, parseInt(c, 10) || 1), nbChap);
  pref.v = v; pref.livre = code; pref.chap = c; sauver();
  let cible = null;
  if (vs) { const m = vs.match(/^(\d+)(?:-(\d+))?$/); if (m) cible = { a: +m[1], b: +(m[2] ?? m[1]) }; }
  const memeChap = LEC && LEC.v === v && LEC.code === code && LEC.c === c && $('.lecteur');
  LEC = { v, code, c, sel: new Set(cible ? Array.from({ length: cible.b - cible.a + 1 }, (_, i) => cible.a + i) : []) };
  entete('chapitre', [livreDe(code).nom, c, ver.nom], { index: v === 'lsg' });
  if (!memeChap) {
    const deja = app.dataset.fabrique && $('#texte-zone'); // le chapitre fabriqué à l'avance reste à l'écran, tel quel
    app.innerHTML = `<div class="lecteur">${barreLecteur()}<div id="texte-zone">${deja ? '' : '<div class="chargement">Chargement…</div>'}</div></div>`;
    if (deja) $('#texte-zone').replaceWith(deja);
    brancherBarre();
  }
  await rendreChapitre();
  if (cible) {
    const el = $(`#c1 [data-v="${cible.a}"]`);
    if (el) { const go = () => el.scrollIntoView({ block: 'center' }); go(); requestAnimationFrame(go); document.fonts?.ready.then(go); for (let k = cible.a; k <= cible.b; k++) $(`#c1 [data-v="${k}"]`)?.classList.add('cible'); }
    majSelection();
  } else if (!memeChap) window.scrollTo(0, 0);
}
function barreLecteur() {
  const { v, code, c } = LEC; const ver = PAR_V[v]; const l = livreDe(code);
  return `<div class="barre">
    <button class="profil-btn mobile-seul" type="button" data-tiroir aria-label="Ouvrir le menu et mon profil" aria-haspopup="dialog"><span class="avatar" data-avatar>${avatarHTML()}</span></button>
    <button class="choix livre" id="b-livre" aria-haspopup="dialog" aria-label="${esc(l.nom)} ${c}, changer de livre ou de chapitre"><span class="nom-long">${esc(l.nom)} ${c}</span><span class="nom-court">${esc(l.abr ?? l.nom)} ${c}</span> ${ICO.bas}</button>
    <button class="choix" id="b-version" aria-haspopup="dialog" title="${esc(ver.nom)}">${esc(ver.court)} <small>${esc(ver.nom.replace(/ · .*/, ''))}</small> ${ICO.bas}</button>
    <button class="bascule" id="b-comparer" aria-pressed="${!!pref.v2}" title="Comparer des versions"><span aria-hidden="true">⫴</span><span class="txt">Comparer</span></button>
    <button class="bascule" id="b-strong" aria-pressed="${pref.strong}" title="Afficher le grec et l’hébreu (Strong)"><span class="g">α</span><span class="txt">Strong</span></button>
    <button class="bascule" id="b-ecouter" title="Écouter ce chapitre"${AUDIOS && LEC && audiosPour(LEC.code, LEC.c).length ? '' : ' hidden'}>${ICO.casque}<span class="txt">Écouter</span></button>
    <span class="espace"></span>
    <button class="ico-btn mobile-seul" id="b-plus-lect" aria-label="Plus d’options de lecture"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><circle cx="5.5" cy="12" r="1.7" fill="currentColor"/><circle cx="12" cy="12" r="1.7" fill="currentColor"/><circle cx="18.5" cy="12" r="1.7" fill="currentColor"/></svg></button>
    <form class="barre-recherche" id="f-barre" role="search">${ICO.loupe}<input name="q" placeholder="Passage, mot, G26…" aria-label="Chercher" autocomplete="off"></form>
    <button class="ico-btn" id="b-reglages" aria-label="Réglages de lecture">${ICO.aa}</button>
  </div>`;
}
function brancherBarre() {
  $('#b-livre').addEventListener('click', choisirLivre);
  $('#b-version').addEventListener('click', () => choisirVersion('v'));
  $('#b-comparer').addEventListener('click', () => { if (pref.v2) { pref.v2 = null; pref.v3 = null; sauver(); rendreChapitre(); majBarre(); } else choisirVersion('v2'); });
  $('#b-strong').addEventListener('click', () => { pref.strong = !pref.strong; sauver(); majBarre(); rendreChapitre(); if (pref.strong) toast(versionStrong() === 'org' || LEC.v === 'org' ? 'Touchez un mot hébreu ou grec pour ouvrir sa fiche' : 'Touchez un mot souligné pour ouvrir le grec ou l’hébreu'); });
  $('#b-reglages').addEventListener('click', reglages);
  $('#b-plus-lect').addEventListener('click', optionsLecture);
  $('#b-ecouter').addEventListener('click', () => ecouter(LEC.code, LEC.c, { depuis: LEC.sel.size ? Math.min(...LEC.sel) : null }));
  $('#f-barre').addEventListener('submit', (e) => { e.preventDefault(); chercherGlobal(e.target.q.value); e.target.q.blur(); });
}
function majBarre() {
  const b = $('.barre'); if (!b) return;
  const nouveau = document.createElement('div'); nouveau.innerHTML = barreLecteur(); b.replaceWith(nouveau.firstElementChild); brancherBarre();
}
const versionStrong = () => {
  if (!pref.strong || LEC.v === 'org') return null;
  if (pref.strongSrc === 'jnd') return LEC.v === 'jnd' ? null : 'jnd';
  return 'org';
};
const versionsAutres = () => {
  const v = LEC.v; const liste = [];
  for (const x of [versionStrong() ?? pref.v2, pref.v3]) if (x && x !== v && PAR_V[x] && !liste.includes(x)) liste.push(x);
  return liste;
};
async function rendreChapitre() {
  const { v, code, c } = LEC;
  const zone = $('#texte-zone'); if (!zone) return;
  document.documentElement.style.setProperty('--l-taille', pref.taille + 'rem');
  const autres = versionsAutres(); const v2 = autres[0] ?? null;
  const [A, ...Bs] = await Promise.all([livreJSON(v, code, c), ...autres.map((x) => (PAR_V[x].livres[code] ? livreJSON(x, code, c) : null))]);
  if ((v === 'org' || autres.includes('org')) && !Object.keys(GLOSES).length) GLOSES = await charger('data/strong/gloses.json').catch(() => ({}));
  if (LEC.v !== v || LEC.code !== code || LEC.c !== c) return;
  const ch = A[c - 1] ?? []; const chs = Bs.map((B) => (B ? B[c - 1] ?? [] : null));
  const l = livreDe(code); const ver = PAR_V[v];
  const strongA = pref.strong && v === 'jnd';
  const mise = pref.mise === 'lignes' || (pref.mise === 'auto' && !ch.some((x) => x?.p)) ? 'lignes' : 'par';
  const vers = (x, k, strong) => {
    const t = plat(x); if (!t) return '';
    const h = typeof x === 'object' && x.h ? `<h2 class="t-section">${esc(x.h)}</h2>` : '';
    const orig = Array.isArray(x); const heb = orig && x[0]?.[2]?.[0] === 'H';
    return `${h}<span class="v${typeof x === 'object' && x.p ? ' p' : ''}${orig ? ' orig' + (heb ? ' heb' : '') : ''}"${heb ? ' dir="rtl" lang="he"' : orig ? ' lang="el"' : ''} data-v="${k}" id="v${k}"><sup class="vn">${k}</sup>${htmlTexte(x, { strong, numeros: pref.numeros })}</span> `;
  };
  const nb = Math.max(ch.length, ...chs.map((x) => x?.length ?? 0));
  let corps;
  if (!autres.length) {
    corps = `<div class="texte ${mise}${pref.jesus ? '' : ' sans-jesus'}" id="c1">${ch.map((x, i) => vers(x, i + 1, strongA)).join('')}</div>`;
  } else {
    const cls = `texte lignes${pref.jesus ? '' : ' sans-jesus'}`;
    const lettres = ['b', 'c'];
    const peutAjouter = autres.length < 2;
    let rangs = `<div class="col-tete">${esc(ver.court)} · ${esc(ver.nom)}</div>` + autres.map((x, i) => {
      const n = i === 0 ? 'v2' : 'v3';
      const fixe = i === 0 && versionStrong();
      return `<div class="col-tete col-tete-${lettres[i]}">${esc(PAR_V[x].court)} · ${esc(PAR_V[x].nom)} ${fixe ? '' : `<button data-chg="${n}">changer</button>`}${i === 1 ? '<button data-retirer="v3" aria-label="Retirer cette version">retirer</button>' : ''}${i === autres.length - 1 && peutAjouter ? '<button data-ajouter="v3" class="ajouter">+ une version</button>' : ''}</div>`;
    }).join('');
    const sansH = (x) => (!Array.isArray(x) && typeof x === 'object' && x?.h ? { ...x, h: undefined } : x);
    for (let k = 1; k <= nb; k++) {
      const a = ch[k - 1];
      const h = typeof a === 'object' && a?.h ? `<h2 class="rang-titre">${esc(a.h)}</h2>` : '';
      rangs += `${h}<div class="${cls} cel-a">${a ? vers(sansH(a), k, strongA) : ''}</div>` + autres.map((x, i) => {
        const chx = chs[i]; const b = chx?.[k - 1];
        return `<div class="${cls} cel-b cel-${lettres[i]}" data-court="${esc(PAR_V[x].court)}">${b ? vers(sansH(b), k, pref.strong && x === 'jnd') : (chx ? '' : k === 1 ? `<p class="vide-livre">Ce livre n’est pas dans la ${esc(PAR_V[x].nom)}.</p>` : '')}</div>`;
      }).join('');
    }
    corps = `<div class="colonnes" id="c1" style="--nc:${autres.length + 1}">${rangs}</div>`;
  }
  const prec = chapVoisin(-1), suiv = chapVoisin(1);
  const avant = app.dataset.fabrique && $('#c1', zone); // texte déjà affiché, fabriqué à l'avance
  zone.innerHTML = `<article class="page-texte${v2 ? ' double' : ''}${autres.length > 1 ? ' triple' : ''}">
    <header class="tete-chapitre"><h1 class="titre-chapitre"><span class="livre-nom">${esc(l.nom)}</span> <span class="num">${c}</span></h1><div class="version">${esc(ver.nom)}${autres.length ? ` · comparée à ${autres.map((x) => esc(PAR_V[x].nom)).join(' et ')}` : ''}</div></header>
    ${ch.length ? corps : '<p class="vide-livre">Ce chapitre n’existe pas dans cette version.</p>'}
    ${capsulesDuChapitre(MOTS, code, c, (r) => versURL(r))}
    ${htmlExternes(code, c)}
    <nav class="pied-chap">${prec ? `<a href="${prec.h}">← ${esc(prec.t)}</a>` : '<span></span>'}${suiv ? `<a href="${suiv.h}">${esc(suiv.t)} →</a>` : '<span></span>'}</nav>
    <p class="credit">${esc(ver.nom)} · ${esc(ver.licence)} · ${esc(ver.credit)}${mentionDirecte(v)}${autres.map((x) => `<br>${esc(PAR_V[x].nom)} · ${esc(PAR_V[x].licence)}${PAR_V[x].direct ? ' · ' + esc(PAR_V[x].credit) + mentionDirecte(x) : ''}`).join('')}</p>
  </article>
  ${prec ? `<a class="nav-chap prec" href="${prec.h}" aria-label="Chapitre précédent">${ICO.g}</a>` : ''}${suiv ? `<a class="nav-chap suiv" href="${suiv.h}" aria-label="Chapitre suivant">${ICO.d}</a>` : ''}`;
  // même texte : on garde l'ancien, pour que la page ne se redessine pas sous les yeux du lecteur
  if (avant) { const neuf = $('#c1', zone); if (neuf && neuf.outerHTML === avant.outerHTML) neuf.replaceWith(avant); }
  $$('[data-chg]', zone).forEach((b) => b.addEventListener('click', () => choisirVersion(b.dataset.chg)));
  $$('[data-ajouter]', zone).forEach((b) => b.addEventListener('click', () => choisirVersion('v3')));
  $$('[data-retirer]', zone).forEach((b) => b.addEventListener('click', () => { pref.v3 = null; sauver(); rendreChapitre(); majSelection(); }));
  zone.onclick = clicTexte;
  for (const k of LEC.sel) $$(`[data-v="${k}"]`, zone).forEach((e) => e.classList.add('sel'));
  marquerMB();
  noterLecture(v, code, c);
  majSelection();
  majEcouter();
  bandeauPlan();
}
function chapVoisin(d) {
  const { v, code, c } = LEC; const liv = PAR_V[v].livres; const codes = LIVRES.map((l) => l.code).filter((k) => liv[k]);
  let i = codes.indexOf(code), cc = c + d;
  if (cc < 1) { i--; if (i < 0) return null; cc = liv[codes[i]].length; }
  else if (cc > liv[code].length) { i++; if (i >= codes.length) return null; cc = 1; }
  return { h: `#/bible/${v}/${codes[i]}/${cc}`, t: `${livreDe(codes[i]).nom} ${cc}` };
}
let dernierClic = null;
function clicTexte(e) {
  const nb = e.target.closest('.note-btn');
  if (nb) { e.stopPropagation(); bulle(nb, nb.dataset.note); return; }
  const ow = e.target.closest('.ow');
  if (ow) { $$('.ow.actif, .w.actif').forEach((x) => x.classList.remove('actif')); ow.classList.add('actif'); ouvrirStrong(ow.dataset.s, { forme: { w: ow.dataset.w, m: ow.dataset.m } }); return; }
  const w = e.target.closest('.w');
  if (w) { $$('.w.actif').forEach((x) => x.classList.remove('actif')); w.classList.add('actif'); ouvrirStrong(w.dataset.s, { autres: w.dataset.all.split(' ') }); return; }
  const mq = e.target.closest('[data-note]'); if (mq) { const n = MB.notes[mq.dataset.note]; if (n) ouvrirNote(n); return; }
  const v = e.target.closest('.v'); if (!v) return;
  if (window.getSelection()?.toString().length > 2) return;
  const k = +v.dataset.v;
  if (e.shiftKey && dernierClic) { const [a, b] = [Math.min(dernierClic, k), Math.max(dernierClic, k)]; for (let i = a; i <= b; i++) LEC.sel.add(i); }
  else if (LEC.sel.has(k)) LEC.sel.delete(k); else LEC.sel.add(k);
  dernierClic = k;
  $$('.v.sel').forEach((x) => x.classList.remove('sel'));
  for (const s of LEC.sel) $$(`.v[data-v="${s}"]`).forEach((x) => x.classList.add('sel'));
  majSelection();
}
function bulle(cible, texte) {
  $('.bulle')?.remove();
  const b = document.createElement('div'); b.className = 'bulle'; b.textContent = texte; document.body.append(b);
  const r = cible.getBoundingClientRect(); const w = Math.min(360, innerWidth - 24);
  b.style.width = w + 'px'; b.style.left = Math.max(12, Math.min(innerWidth - w - 12, r.left - w / 2)) + 'px'; b.style.top = (scrollY + r.bottom + 8) + 'px';
  setTimeout(() => document.addEventListener('click', () => b.remove(), { once: true }), 0);
}
function majSelection() {
  const s = $('#selection');
  if (!LEC || !LEC.sel.size || !$('.lecteur')) { s.hidden = true; return; }
  const vs = [...LEC.sel].sort((a, b) => a - b);
  const autres = versionsAutres();
  s.innerHTML = `<span class="ref">${esc(refTxt(LEC.code, LEC.c, vs))}</span>
    <button class="prim" id="s-copier">Copier</button>${autres.length ? `<button id="s-copier2">Copier les ${autres.length + 1}</button>` : ''}
    <button id="s-surligner"><i class="pt-couleurs" aria-hidden="true"></i>Surligner</button><button id="s-note">Note</button>
    <button id="s-fav" class="${favDe(LEC.code, LEC.c, vs) ? 'actif' : ''}" aria-pressed="${!!favDe(LEC.code, LEC.c, vs)}" aria-label="Favori">${ic('etoile', 18)}</button><button id="s-image">Image</button>
    <button id="s-mediter">Méditer</button><button id="s-toutes">Toutes les versions</button><button id="s-lien">Lien</button>
    <button class="x" id="s-x" aria-label="Annuler la sélection">${ICO.x}</button>`;
  s.hidden = false;
  $('#s-copier').onclick = async () => copier(await texteCopie(LEC.v, vs), 'Versets copiés');
  $('#s-copier2') && ($('#s-copier2').onclick = async () => { const blocs = []; for (const x of [LEC.v, ...autres]) blocs.push(await texteCopie(x, vs)); copier(blocs.join('\n\n'), `${blocs.length} versions copiées`); });
  $('#s-toutes').onclick = () => toutesVersions(vs);
  $('#s-surligner').onclick = () => paletteSurlignage(vs);
  $('#s-note').onclick = () => ouvrirNote(MB.notes[idPassage(LEC.code, LEC.c, vs)] ?? { code: LEC.code, c: LEC.c, vs, v: LEC.v });
  $('#s-fav').onclick = () => basculerFavori(vs);
  $('#s-image').onclick = () => moduleMB().then((m) => m.carteVerset(ctxMB(), { code: LEC.code, c: LEC.c, vs, v: LEC.v }));
  $('#s-mediter').onclick = () => { if (vs[vs.length - 1] - vs[0] > 11) return toast('Choisissez au plus 12 versets à méditer'); aller(lienMed(versionMed(LEC.v, LEC.code), LEC.code, LEC.c, [vs[0], vs[vs.length - 1]])); };
  $('#s-lien').onclick = () => copier(SITE + versURL(`#/bible/${LEC.v}/${LEC.code}/${LEC.c}/${vs[0]}${vs.length > 1 ? '-' + vs[vs.length - 1] : ''}`), 'Lien copié');
  $('#s-x').onclick = () => { LEC.sel.clear(); $$('.v.sel').forEach((x) => x.classList.remove('sel')); majSelection(); };
}
async function texteCopie(v, vs, { avecRef = true } = {}) {
  const livre = await livreJSON(v, LEC.code, LEC.c); const ch = livre[LEC.c - 1] ?? [];
  const parts = vs.map((k) => ({ k, t: plat(ch[k - 1]) })).filter((x) => x.t);
  const multi = parts.length > 1;
  let corps = parts.map((p) => (multi && pref.copieNum ? `${p.k} ` : '') + p.t).join(' ');
  if (pref.copieGuil) corps = `« ${corps} »`;
  const ref = `${refTxt(LEC.code, LEC.c, vs)} (${PAR_V[v].court})`;
  if (!avecRef) return corps;
  return pref.copieRef === 'debut' ? `${ref}\n${corps}` : `${corps}\n— ${ref}`;
}
const EXTERNES = [
  ['S21', 152, 'Segond 21'], ['BDS', 21, 'Bible du Semeur'], ['PDV2017', 133, 'Parole de Vie'],
  ['NBS', 104, 'Nouvelle Bible Segond'], ['NEG79', 106, 'Nouvelle Édition de Genève'], ['BFC', 63, 'Français courant'],
];
const lienExterne = (code, c, vs) => (sigle, id) => `https://www.bible.com/fr/bible/${id}/${code}.${c}${vs?.length ? '.' + (vs.length > 1 ? vs[0] + '-' + vs[vs.length - 1] : vs[0]) : ''}.${sigle}`;
function htmlExternes(code, c, vs) {
  if (!livreDe(code) || livreDe(code).groupe === 'dc') return '';
  const lien = lienExterne(code, c, vs);
  const ext = EXTERNES.filter(([s]) => !(s === 'BDS' && PAR_V.bds));
  return `<div class="externes"><span>Lire aussi ${vs?.length ? 'ce passage' : 'ce chapitre'} dans</span>${ext.map(([s, id, nom]) => `<a href="${lien(s, id)}" target="_blank" rel="noopener" title="${esc(nom)}, sur bible.com">${esc(nom)}<i>↗</i></a>`).join('')}</div>`;
}
// ======================================================================
// ÉCOUTER · audio lu en direct depuis YouVersion Platform (rien n'est gardé)
// ======================================================================
const YV = 'https://api.youversion.com/v1';
const NOMS_AUDIO = { JAbQonZBdVAD0Br7nmxKYw: 'Nouveau Testament lu · APOGÉE', FcEWRmtdChx8QCHEzR5zuw: 'Lecture EPUdF Aix', 'VhCRfPNdqZgYKcwqYZ-Otg': 'Édition audio Biblica' };
const BIBLE_AUDIO = { 93: 'Louis Segond 1910', 21: 'Bible du Semeur' };
let AUDIOS = null;
const ECO = { rec: null, code: null, c: null, timings: [], suite: false, vu: 0, el: null };
async function yv(chemin) {
  const r = await fetch(YV + chemin, { headers: { 'X-YVP-App-Key': CONFIG.youversion } });
  if (!r.ok) throw new Error('YouVersion ' + r.status);
  return r.json();
}
async function audiosFR() {
  if (AUDIOS) return AUDIOS;
  AUDIOS = (SOMMAIRE_YV?.audios ?? []).map((a) => ({ ...a, livres: Object.fromEntries(Object.entries(a.livres).map(([k, l]) => [k, new Set(l)])), nb: Object.keys(a.livres).length })).sort((a, b) => b.nb - a.nb);
  return AUDIOS;
}
// l'identifiant d'un enregistrement est délivré par YouVersion pour la visite : demandé à la première écoute
let IDS_AUDIO = null;
async function idAudio(rec) {
  IDS_AUDIO ??= yv('/audio-bibles?language_ranges[]=fr&page_size=99').then((j) => Object.fromEntries((j.data ?? []).map((a) => [a.stable_id, a.id]))).catch((e) => { IDS_AUDIO = null; throw e; });
  return (await IDS_AUDIO)[rec.stable_id];
}
const nomAudio = (a) => `${BIBLE_AUDIO[a.bible_ids?.[0]] ?? 'Bible'} · ${NOMS_AUDIO[a.stable_id] ?? a.title}`;
const audiosPour = (code, c) => (AUDIOS ?? []).filter((a) => a.livres[code]?.has(c));
async function majEcouter() {
  const b = $('#b-ecouter'); if (!b || !LEC) return;
  const { code, c } = LEC;
  const recs = (await audiosFR(), audiosPour(code, c));
  if (LEC.code !== code || LEC.c !== c) return;
  b.hidden = !recs.length;
  if (ECO.suite && recs.length && ECO.code === code && ECO.c === c) { ECO.suite = false; ecouter(code, c, { depuis: null }); }
  surlignerLu();
}
function lecteurAudio() {
  if (ECO.el) return ECO.el;
  const d = document.createElement('div'); d.className = 'ecoute'; d.id = 'ecoute'; d.hidden = true;
  d.innerHTML = `<audio preload="none"></audio><span class="eco-poignee" title="Glissez pour déplacer, double-clic pour remettre en place" aria-hidden="true"></span>
    <button class="eco-jouer" aria-label="Lecture">${ICO.play ?? '▶'}</button>
    <div class="eco-info"><a class="eco-ref" href="#"></a><small class="eco-nom"></small></div>
    <div class="eco-piste"><input type="range" class="eco-barre" min="0" max="1000" value="0" aria-label="Position"><span class="eco-temps">0:00</span><button class="eco-pt eco-vitesse" aria-label="Vitesse de lecture">1×</button><button class="eco-pt eco-minut" aria-label="Minuterie d’arrêt">${ic('minute', 16)}<span></span></button></div>
    <select class="eco-choix" aria-label="Enregistrement" hidden></select>
    <span class="eco-outils"><button class="eco-mini"><svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="m-moins" d="M8.5 3.5v5h-5M11.500 16.500v-5h5"/><path class="m-plus" d="M12 3.500h4.500V8M8 16.500H3.500V12"/></svg></button><button class="eco-x" aria-label="Fermer le lecteur">${ICO.x}</button></span>
    <p class="eco-credit"></p>`;
  document.body.append(d); rendreMobile(d);
  const au = $('audio', d);
  $('.eco-jouer', d).onclick = () => (au.paused ? au.play() : au.pause());
  $('.eco-x', d).onclick = fermerEcoute;
  const vit = $('.eco-vitesse', d); const poserVitesse = () => { au.defaultPlaybackRate = au.playbackRate = pref.vitesse; vit.textContent = String(pref.vitesse).replace('.', ',') + '×'; vit.classList.toggle('actif', pref.vitesse !== 1); };
  vit.onclick = () => { const l = [1, 1.25, 1.5, 2, 0.75]; pref.vitesse = l[(l.indexOf(pref.vitesse) + 1) % l.length]; sauver(); poserVitesse(); toast('Vitesse ' + vit.textContent); };
  au.addEventListener('loadedmetadata', poserVitesse); poserVitesse();
  $('.eco-minut', d).onclick = () => basculerMinuterie();
  $('.eco-credit', d).onclick = (e) => { if (!e.target.closest('a')) e.currentTarget.classList.toggle('ouvert'); };
  $('.eco-barre', d).oninput = (e) => { if (au.duration) au.currentTime = (e.target.value / 1000) * au.duration; };
  $('.eco-choix', d).onchange = (e) => { ECO.rec = (AUDIOS ?? []).find((a) => a.stable_id === e.target.value) ?? ECO.rec; ECO.manuel = true; ecouter(ECO.code, ECO.c, { depuis: versetLu() }); };
  au.addEventListener('play', () => { d.classList.add('joue'); $('.eco-jouer', d).setAttribute('aria-label', 'Pause'); });
  au.addEventListener('pause', () => { d.classList.remove('joue'); $('.eco-jouer', d).setAttribute('aria-label', 'Lecture'); });
  au.addEventListener('timeupdate', () => {
    if (au.duration) $('.eco-barre', d).value = Math.round((au.currentTime / au.duration) * 1000);
    $('.eco-temps', d).textContent = `${duree(au.currentTime)} / ${duree(au.duration || 0)}`;
    const k = versetLu(); if (k !== ECO.vu) { ECO.vu = k; surlignerLu(true); majRefEcoute(); }
  });
  au.addEventListener('ended', () => {
    if (MINUT.chap) { arreterMinuterie(); surlignerLu(); toast('Minuterie : lecture arrêtée en fin de chapitre'); return; }
    const n = chapAudioSuivant(); if (!n) { surlignerLu(); return; }
    ECO.suite = true; ECO.code = n.code; ECO.c = n.c;
    const v = PAR_V[LEC?.v]?.livres[n.code] ? LEC.v : 'lsg';
    if ($('.lecteur')) aller(`#/bible/${v}/${n.code}/${n.c}`); else { ECO.suite = false; ecouter(n.code, n.c, { depuis: null }); }
  });
  return (ECO.el = d);
}
const duree = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function versetLu() {
  const au = ECO.el && $('audio', ECO.el); if (!au || !ECO.timings.length) return 0;
  const ms = au.currentTime * 1000; let k = 0;
  for (const t of ECO.timings) { if (t.start_ms <= ms) k = +t.passage_id.split('.').pop(); else break; }
  return k;
}
function majRefEcoute() {
  const d = ECO.el; if (!d || !ECO.code) return;
  const l = livreDe(ECO.code);
  const a = $('.eco-ref', d); a.textContent = `${l?.nom ?? ECO.code} ${ECO.c}${ECO.vu ? ' · v. ' + ECO.vu : ''}`;
  a.href = `#/bible/${PAR_V[LEC?.v]?.livres[ECO.code] ? LEC.v : 'lsg'}/${ECO.code}/${ECO.c}`;
  if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: a.textContent, artist: nomAudio(ECO.rec), album: 'Un mot de la Bible' });
}
function surlignerLu(defiler) {
  $$('.v.lu').forEach((x) => x.classList.remove('lu'));
  if (!ECO.el || ECO.el.hidden || !LEC || LEC.code !== ECO.code || LEC.c !== ECO.c || !ECO.vu) return;
  const els = $$(`#c1 .v[data-v="${ECO.vu}"]`); els.forEach((x) => x.classList.add('lu'));
  if (defiler && els[0] && !$('audio', ECO.el).paused) {
    const r = els[0].getBoundingClientRect();
    if (r.top < 140 || r.bottom > innerHeight - 150) els[0].scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
}
function chapAudioSuivant() {
  const rec = ECO.rec; if (!rec) return null;
  const codes = LIVRES.map((l) => l.code).filter((k) => rec.livres[k]);
  if (rec.livres[ECO.code]?.has(ECO.c + 1)) return { code: ECO.code, c: ECO.c + 1 };
  const i = codes.indexOf(ECO.code); const n = codes[i + 1];
  return n ? { code: n, c: Math.min(...rec.livres[n]) } : null;
}
async function ecouter(code, c, { depuis } = {}) {
  await audiosFR();
  const recs = audiosPour(code, c);
  if (!recs.length) { toast('Pas d’audio pour ce chapitre'); return; }
  const rec = (ECO.manuel && recs.find((a) => a.stable_id === ECO.rec?.stable_id)) || recs.find((a) => a.bible_ids?.includes(YV_ID[LEC?.v])) || recs.find((a) => a.stable_id === ECO.rec?.stable_id) || recs[0];
  const d = lecteurAudio(); const au = $('audio', d);
  Object.assign(ECO, { rec, code, c, timings: [], vu: 0 });
  const choix = $('.eco-choix', d);
  choix.innerHTML = recs.map((a) => `<option value="${a.stable_id}"${a === rec ? ' selected' : ''}>${esc(nomAudio(a))}</option>`).join('');
  choix.hidden = recs.length < 2;
  $('.eco-nom', d).textContent = nomAudio(rec);
  $('.eco-credit', d).innerHTML = `${esc((rec.copyright ?? '').replace(/\s*\n\s*/g, ' · '))}${rec.bible_ids?.includes(21) ? ' · <a href="https://www.biblica.com/" target="_blank" rel="noopener">Biblica</a>' : ''} · <a href="https://www.youversion.com/" target="_blank" rel="noopener">YouVersion</a>`;
  d.hidden = false; document.body.classList.add('a-ecoute');
  majRefEcoute();
  try {
    const ch = await yv(`/audio-bibles/${encodeURIComponent(await idAudio(rec))}/books/${code}/chapters/${c}`);
    if (ECO.code !== code || ECO.c !== c) return;
    const src = ch.playback_sources?.find((s) => s.format === 'mp3') ?? ch.playback_sources?.[0];
    ECO.timings = ch.timings ?? [];
    au.src = src.url;
    const t = depuis && ECO.timings.find((x) => +x.passage_id.split('.').pop() === depuis);
    if (t) au.addEventListener('loadedmetadata', () => { au.currentTime = t.start_ms / 1000; }, { once: true });
    await au.play();
  } catch (e) {
    if (e?.name === 'NotAllowedError') return; // le navigateur attend un geste : le bouton lecture reste là
    toast('L’audio ne répond pas pour le moment');
  }
}
function fermerEcoute() {
  if (!ECO.el) return;
  arreterMinuterie();
  const au = $('audio', ECO.el); au.pause(); au.removeAttribute('src'); au.load();
  ECO.el.hidden = true; ECO.vu = 0; ECO.suite = false; document.body.classList.remove('a-ecoute'); surlignerLu();
}
async function toutesVersions(vs) {
  const liste = VERSIONS.filter((v) => v.livres[LEC.code]);
  const f = ouvrirFeuille(`<div class="feuille-tete"><h2>${esc(refTxt(LEC.code, LEC.c, vs))} · toutes les versions</h2><button class="btn btn-petit btn-braise" id="t-tout" style="height:38px">Tout copier</button><button class="ico-btn" id="t-x" aria-label="Fermer">${ICO.x}</button></div><div class="feuille-corps toutes" id="t-corps"><div class="chargement" style="padding:40px 0"></div></div>`, { large: true });
  $('#t-x', f).onclick = fermerFeuille;
  const textes = await Promise.all(liste.map(async (v) => {
    const l = await livreJSON(v.id, LEC.code, LEC.c).catch(() => []); const ch = l[LEC.c - 1] ?? [];
    const t = vs.map((k) => ({ k, t: plat(ch[k - 1]) })).filter((x) => x.t);
    return { v, t };
  }));
  $('#t-corps', f).innerHTML = htmlExternes(LEC.code, LEC.c, vs) + textes.map(({ v, t }) => `<div class="ligne-v"><div class="nomv">${esc(v.court)}<small>${esc(v.nom)}</small></div>
    <div class="txt">${t.length ? t.map((x) => (t.length > 1 ? `<sup class="vn">${x.k}</sup>` : '') + esc(x.t)).join(' ') : '<span class="absent">Absent de cette version</span>'}${v.direct && t.length ? `<small class="mention-directe">${esc(v.credit)}${mentionDirecte(v.id)}</small>` : ''}</div>
    ${t.length ? `<button class="ico-btn" data-c="${v.id}" aria-label="Copier la ${esc(v.nom)}" title="Copier">⧉</button>` : '<span></span>'}</div>`).join('');
  $$('[data-c]', f).forEach((b) => (b.onclick = async () => copier(await texteCopie(b.dataset.c, vs), `${PAR_V[b.dataset.c].court} copiée`)));
  $('#t-tout', f).onclick = async () => {
    const blocs = [];
    for (const { v, t } of textes) if (t.length) blocs.push(`${v.court} · ${(await texteCopie(v.id, vs, { avecRef: false }))}`);
    copier(`${refTxt(LEC.code, LEC.c, vs)}\n\n${blocs.join('\n\n')}`, 'Toutes les versions copiées');
  };
}
function choisirLivre() {
  const ver = PAR_V[LEC.v];
  const groupes = [['at', 'Ancien Testament'], ['nt', 'Nouveau Testament'], ['dc', 'Livres deutérocanoniques et Septante']];
  const f = ouvrirFeuille(`<div class="feuille-tete"><input id="fl-q" placeholder="Filtrer : Jean, Ps, 1 Co…" aria-label="Filtrer les livres"><button class="ico-btn" id="fl-x" aria-label="Fermer">${ICO.x}</button></div>
    <div class="feuille-corps" id="fl-corps"></div>`);
  const dessiner = (q = '') => {
    const k = cle(q);
    $('#fl-corps', f).innerHTML = groupes.map(([g, t]) => {
      const ls = LIVRES.filter((l) => l.groupe === g && ver.livres[l.code] && (!k || cle(l.nom).includes(k) || cle(l.abr).startsWith(k)));
      return ls.length ? `<div class="groupe-livres"><h3>${t}</h3><div class="livres">${ls.map((l) => `<button data-l="${l.code}" class="${l.code === LEC.code ? 'actif' : ''}">${esc(l.nom)}</button>`).join('')}</div></div>` : '';
    }).join('') || '<p class="vide-livre">Aucun livre.</p>';
    $$('[data-l]', f).forEach((b) => (b.onclick = () => chapitres(b.dataset.l)));
  };
  const chapitres = (code) => {
    const n = ver.livres[code].length;
    if (n === 1) { fermerFeuille(); aller(`#/bible/${LEC.v}/${code}/1`); return; }
    $('#fl-corps', f).innerHTML = `<p><button class="retour" id="fl-ret">← Tous les livres</button></p><div class="groupe-livres"><h3>${esc(livreDe(code).nom)} · ${n} chapitres</h3></div>
      <div class="chapitres">${Array.from({ length: n }, (_, i) => `<button data-c="${i + 1}" class="${code === LEC.code && i + 1 === LEC.c ? 'actif' : ''}">${i + 1}</button>`).join('')}</div>`;
    $('#fl-ret', f).onclick = () => dessiner();
    $$('[data-c]', f).forEach((b) => (b.onclick = () => { fermerFeuille(); aller(`#/bible/${LEC.v}/${code}/${b.dataset.c}`); }));
  };
  dessiner();
  $('#fl-x', f).onclick = fermerFeuille;
  const q = $('#fl-q', f); q.oninput = () => dessiner(q.value);
  q.onkeydown = (e) => { if (e.key === 'Enter') { const r = lireRef(q.value); if (r && ver.livres[r.code]) { if (r.chapSeul) chapitres(r.code); else { fermerFeuille(); aller(`#/bible/${LEC.v}/${r.code}/${r.c}${r.v1 ? '/' + r.v1 : ''}`); } } } };
  if (matchMedia('(pointer: fine)').matches) q.focus();
}
function choisirVersion(cible) {
  const actuelle = cible === 'v' ? LEC.v : pref[cible];
  const prises = [LEC.v, ...versionsAutres()].filter((x) => x !== actuelle);
  const familles = ['Original', 'Protestante', 'Catholique', 'Moderne', 'Ancienne'];
  const f = ouvrirFeuille(`<div class="feuille-tete"><h2>${cible === 'v' ? 'Choisir la version' : cible === 'v3' ? 'Ajouter une troisième version' : 'Comparer avec…'}</h2><a class="lien-fleche" href="#/versions" style="color:var(--l-accent);font-size:.85rem">Sources</a><button class="ico-btn" id="fv-x" aria-label="Fermer">${ICO.x}</button></div>
    <div class="feuille-corps"><div class="liste-versions">${[...VERSIONS].sort((a, b) => familles.indexOf(a.famille) - familles.indexOf(b.famille)).map((v) => `
      <button class="carte-version${v.id === actuelle ? ' actif' : ''}" data-v="${v.id}" ${cible !== 'v' && prises.includes(v.id) ? 'disabled style="opacity:.4"' : ''}>
        <span class="h"><span class="sigle">${esc(v.court)}</span><b>${esc(v.nom)}</b>${v.strong ? '<span class="tag">Strong</span>' : ''}</span>
        <small>${esc(v.famille)} · ${v.annee} · ${Object.keys(v.livres).length} livres${v.livres[LEC.code] ? '' : ' · sans ce livre'}</small>
        <p>${esc(v.desc)}</p></button>`).join('')}</div></div>`, { large: true });
  $('#fv-x', f).onclick = fermerFeuille;
  $$('[data-v]', f).forEach((b) => (b.onclick = () => {
    fermerFeuille();
    if (cible === 'v') aller(`#/bible/${b.dataset.v}/${LEC.code}/${LEC.c}`);
    else { pref[cible] = b.dataset.v; sauver(); majBarre(); rendreChapitre(); majSelection(); }
  }));
}
function reglages() {
  const seg = (nom, opts) => `<div class="seg" data-r="${nom}">${opts.map(([val, t]) => `<button data-val="${val}" aria-pressed="${String(pref[nom]) === String(val)}">${t}</button>`).join('')}</div>`;
  const f = ouvrirFeuille(`<div class="feuille-tete"><h2>Réglages de lecture</h2><button class="ico-btn" id="fr-x" aria-label="Fermer">${ICO.x}</button></div>
    <div class="feuille-corps reglages">
      <div class="reglage"><span>Taille du texte</span>${seg('taille', [[1.02, 'A−'], [1.22, 'A'], [1.42, 'A+'], [1.65, 'A++']])}</div>
      <div class="reglage"><span>Thème</span>${seg('theme', [['papier', 'Papier'], ['nuit', 'Nuit']])}</div>
      <div class="reglage"><span>Mise en page<small>En paragraphes quand la version les donne</small></span>${seg('mise', [['auto', 'Paragraphes'], ['lignes', 'Un verset par ligne']])}</div>
      <div class="reglage"><span>Paroles de Jésus en couleur</span>${seg('jesus', [[true, 'Oui'], [false, 'Non']])}</div>
      <div class="reglage"><span>Mode Strong : à côté du texte<small>Le texte original mot à mot, ou la Darby avec ses numéros</small></span>${seg('strongSrc', [['org', 'Hébreu et grec'], ['jnd', 'Darby']])}</div>
      <div class="reglage"><span>Numéros Strong visibles<small>Sous chaque mot original et dans la Darby</small></span>${seg('numeros', [[false, 'Non'], [true, 'Oui']])}</div>
      <div class="reglage"><span>Copie : référence</span>${seg('copieRef', [['fin', 'À la fin'], ['debut', 'Au début']])}</div>
      <div class="reglage"><span>Copie : numéros de versets</span>${seg('copieNum', [[true, 'Oui'], [false, 'Non']])}</div>
      <div class="reglage"><span>Copie : guillemets « »</span>${seg('copieGuil', [[true, 'Oui'], [false, 'Non']])}</div>
    </div>`);
  $('#fr-x', f).onclick = fermerFeuille;
  $$('.seg', f).forEach((s) => s.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const nom = s.dataset.r; const brutV = b.dataset.val;
    pref[nom] = brutV === 'true' ? true : brutV === 'false' ? false : isNaN(+brutV) ? brutV : +brutV; sauver();
    $$('button', s).forEach((x) => x.setAttribute('aria-pressed', x === b));
    if (nom === 'theme') document.documentElement.dataset.theme = pref.theme;
    rendreChapitre();
  }));
}

// ---------- Recherche plein texte ----------
const VARI = { a: '[aàâäáãå]', e: '[eéèêë]', i: '[iîïíì]', o: '[oôöóò]', u: '[uùûüú]', c: '[cç]', y: '[yÿ]', n: '[nñ]', "'": "['’]" };
const motifMot = (w) => [...norm(w)].map((ch) => VARI[ch] ?? ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('');
async function recherche(rest) {
  const [v0, ...q0] = rest; const v0b = PAR_V[v0] ? v0 : pref.v; const v = v0b === 'org' || PAR_V[v0b]?.direct ? 'lsg' : v0b; const q = q0.join('/');
  app.innerHTML = `<div class="lecteur"><div class="resultats" id="res"><div class="chargement">Recherche dans la ${esc(PAR_V[v].nom)}…</div></div></div>`;
  const txt = await charger(`data/bibles/${v}/recherche.txt`);
  const phrase = q.match(/^"(.+)"$/);
  const mots = phrase ? [phrase[1]] : q.split(/[\s.,;:!?«»"()]+/).filter((w) => w.length > 1 || /\d/.test(w));
  const res = $('#res');
  if (!mots.length) { res.innerHTML = '<p>Entrez au moins un mot.</p>'; return; }
  const regs = mots.map((w) => new RegExp(`(^|[^\\p{L}])(${motifMot(w)})`, 'iu'));
  const surl = new RegExp(`(${mots.map(motifMot).join('|')})`, 'giu');
  let filtre = 'tout';
  const lignes = txt.split('\n');
  const trouves = [];
  for (const ligne of lignes) { const i = ligne.indexOf('\t'); const t = ligne.slice(i + 1); if (regs.every((r) => r.test(t))) trouves.push([ligne.slice(0, i), t]); }
  const proches = !phrase && jetons(q).length >= 3 ? (await chercherVersets(q, v, { max: trouves.length ? 1 : 12 })).filter((x) => x.note >= (trouves.length ? 0.6 : 0.3)) : [];
  if (!res.isConnected) return;
  const carte = (x, cl = '') => `<a class="res${cl}" href="#/bible/${v}/${x.code}/${x.c}/${x.vs[0]}"><b>${esc(refTxt(x.code, x.c, x.vs))}</b><p>${surligner(x.t, q)}</p></a>`;
  const dessiner = () => {
    const f = trouves.filter(([r]) => filtre === 'tout' || livreDe(r.split(' ')[0]).groupe === filtre);
    res.innerHTML = `<h2>« ${esc(q)} »</h2><p class="meta">${f.length.toLocaleString('fr-FR')} verset${f.length > 1 ? 's' : ''} avec tous ces mots dans la ${esc(PAR_V[v].nom)}${f.length > 300 ? ' · 300 premiers affichés' : ''}</p>
      ${proches.length ? `<p class="res-titre">${trouves.length ? 'Le verset le plus proche' : 'Les versets les plus proches'}</p>${proches.map((x, i) => carte(x, i ? '' : ' res-top')).join('')}` : ''}
      <div class="filtres">${[['tout', 'Toute la Bible'], ['at', 'Ancien Testament'], ['nt', 'Nouveau Testament'], ['dc', 'Deutérocanoniques']].map(([k, t]) => `<button data-f="${k}" aria-pressed="${filtre === k}">${t}</button>`).join('')}
      <select id="r-v" aria-label="Version" style="margin-left:auto;border-radius:999px;padding:6px 12px;border:1px solid var(--l-filet);background:var(--l-fond-2);color:var(--l-texte);font:600 .82rem var(--sans)">${VERSIONS.filter((x) => !x.direct).map((x) => `<option value="${x.id}" ${x.id === v ? 'selected' : ''}>${esc(x.nom)}</option>`).join('')}</select></div>
      ${f.slice(0, 300).map(([r, t]) => { const [code, cv] = r.split(' '); const [c, vv] = cv.split(':'); return `<a class="res" href="#/bible/${v}/${code}/${c}/${vv}"><b>${esc(livreDe(code).nom)} ${c}.${vv}</b><p>${esc(t).replace(surl, '<mark>$1</mark>')}</p></a>`; }).join('')}
      ${f.length || proches.length ? '' : '<p>Aucun verset ne contient tous ces mots. Essayez un autre mot ou une autre version.</p>'}`;
    $$('[data-f]', res).forEach((b) => (b.onclick = () => { filtre = b.dataset.f; dessiner(); }));
    $('#r-v', res).onchange = (e) => aller(`#/recherche/${e.target.value}/${encodeURIComponent(q)}`);
  };
  dessiner();
}

// ======================================================================
// STRONG
// ======================================================================
const tranche = (n) => charger(`data/strong/${n[0]}${Math.floor(+n.slice(1) / 100)}.json`);
async function fiche(n) { return (await tranche(n))[n]; }
function lierStrong(txt) { return esc(txt).replace(/\b([GH])(\d{1,4})\b/g, '<a href="#/strong/$1$2" data-s="$1$2">$1$2</a>'); }
function htmlCapsule(m) {
  const ok = publie(m);
  const aff = `media/affiches/${m.id.toLowerCase()}.jpg`;
  return `<div class="capsule">
    <div class="entete"><img src="img/symbole.svg" alt=""><b>Un mot de la Bible</b><small>${esc(m.libelle)}</small></div>
    ${ok ? `<video controls playsinline preload="metadata" poster="${aff}"><source src="${esc(videoWeb(m.video))}" type="video/mp4"><source src="${esc(m.video)}" type="video/mp4"></video>`
      : `<div class="affiche"><img src="${aff}" alt=""><div class="msg"><span class="pastille"><i></i>Bientôt</span><p style="margin:10px 0 0;font-weight:700">Cette capsule sort le ${dateFr(m.sortie)}.</p></div></div>`}
    <div class="infos"><div class="sens">${esc(m.sens)}</div>
      ${m.verset ? `<p>« ${esc(m.verset.texte)} »</p><p class="ref">${esc(m.verset.ref)}</p>` : ''}
      ${m.orateur ? `<p style="font-family:var(--sans);font-size:.82rem;color:var(--clair-3)">Extrait : ${esc(m.orateur)}${m.eglise ? ' · ' + esc(m.eglise) : ''}</p>` : ''}
      <p class="cap-lien"><a class="lien-fleche" href="#/capsule/${m.id}">Ouvrir la page de la capsule</a></p>
    </div></div>`;
}
function origineFr(o) {
  if (!o) return '';
  const refs = [...o.matchAll(/\b([GH])(\d{1,4})\s*\(([^)]+)\)/g)].map((m) => `<a href="#/strong/${m[1]}${m[2]}" data-s="${m[1]}${m[2]}"><span class="${m[1] === 'H' ? 'hebreu' : 'grec'}">${esc(m[3])}</span> <small>${m[1]}${m[2]}</small></a>`);
  const seuls = refs.length ? [] : [...o.matchAll(/\b([GH])(\d{1,4})\b/g)].map((m) => `<a href="#/strong/${m[1]}${m[2]}" data-s="${m[1]}${m[2]}">${m[1]}${m[2]}</a>`);
  const liens = refs.length ? refs : seuls;
  let tete = '';
  if (/primitive root/i.test(o)) tete = 'Racine primitive';
  else if (/primary (verb|word|particle|preposition|root)/i.test(o)) tete = 'Mot primaire';
  else if (/Hebrew origin/i.test(o)) tete = 'D’origine hébraïque';
  else if (/Chaldee origin|Aramaic origin/i.test(o)) tete = 'D’origine araméenne';
  else if (/Latin origin/i.test(o)) tete = 'D’origine latine';
  else if (/foreign origin/i.test(o)) tete = 'D’origine étrangère';
  else if (/uncertain/i.test(o) && !liens.length) tete = 'Origine incertaine';
  const comp = /compound|compounded/i.test(o);
  if (!liens.length) return tete;
  return `${tete ? tete + ' · ' : ''}${comp ? 'Composé de' : 'Vient de'} ${liens.join(comp ? ' et ' : ', ')}`;
}
async function htmlFiche(n, { focus, forme } = {}) {
  const f = await fiche(n); if (!f) return '<p>Numéro introuvable.</p>';
  const heb = n[0] === 'H';
  const caps = (MOTS_PAR_NUM[n] ?? []).slice().sort((a, b) => (a.id === focus ? -1 : b.id === focus ? 1 : a.sortie < b.sortie ? -1 : 1));
  const orig = f.of ? lierStrong(f.of) : origineFr(f.o);
  const occ = f.r.slice(0, 15);
  return `<div class="p-lemme ${heb ? 'hebreu' : 'grec'}">${esc(f.l)}</div>
    <div class="p-ligne"><span class="p-translit">${esc(f.x ?? '')}</span>${f.t ? `<span class="p-nature">${esc(f.t)}</span>` : ''}</div>
    ${f.g ? `<div class="p-sens">${esc(f.g)}</div>` : ''}
    ${forme ? `<div class="p-forme"><span class="${heb ? 'hebreu' : 'grec'}">${esc(forme.w.replace(/[,.;·׃׀]+$/u, ''))}</span><p><b>Dans ce verset</b> · ${esc(morphFr(forme.m))}</p></div>` : ''}
    <div class="p-bloc"><h4>Définition</h4>${f.df ? `<p class="p-def">${esc(f.df)}</p>` : `<p class="p-def p-attente">La définition française de ce mot est en cours de rédaction. En attendant, voyez comment la Bible le traduit ci-dessous.</p>`}</div>
    ${f.fr?.length ? `<div class="p-bloc"><h4>Généralement traduit par</h4><div class="puces">${f.fr.map(([w, c]) => `<span>${esc(w)}<em>${c}</em></span>`).join('')}</div><p class="p-note">Dans la traduction Darby.</p></div>` : ''}
    ${orig ? `<div class="p-bloc"><h4>Origine du mot</h4><p class="p-def p-origine">${orig}</p></div>` : ''}
    ${caps.length ? `<div class="p-bloc"><h4>${caps.length > 1 ? 'Les capsules sur ce mot' : 'La capsule sur ce mot'}</h4>${caps.map(htmlCapsule).join('')}</div>` : ''}
    ${f.nv ? `<div class="p-bloc"><h4>${f.n.toLocaleString('fr-FR')} fois dans ${f.nv.toLocaleString('fr-FR')} verset${f.nv > 1 ? 's' : ''}</h4><div class="occ" id="p-occ">${occ.map((r, i) => `<a href="#" data-r="${r}"><b>${esc(refCourte(r))}</b> <em class="forme ${heb ? 'hebreu' : 'grec'}">${esc(f.f?.[i] ?? '')}</em><span>…</span></a>`).join('')}</div>
      ${f.r.length > 15 ? `<div class="refs-plus">${f.r.slice(15, 160).map((r) => `<a href="#" data-r="${r}">${esc(refCourte(r))}</a>`).join('')}${f.nv > 160 ? `<a href="#/strong/${n}" style="color:var(--or)">et ${(f.nv - 160).toLocaleString('fr-FR')} autres</a>` : ''}</div>` : ''}</div>` : ''}
    <p class="p-note" style="margin-top:26px">Strong ${n}. Texte original et grammaire : STEPBible.org (CC BY 4.0). Lexique : Un mot de la Bible, d’après le dictionnaire de James Strong (1890).</p>`;
}
const refCourte = (r) => { const [code, c, v] = r.split('.'); return `${livreDe(code)?.abr ?? code} ${c}.${v}`; };
const versionLecture = (code) => (PAR_V[pref.v]?.livres[code] && pref.v !== 'org' && !PAR_V[pref.v].direct ? pref.v : PAR_V.lsg.livres[code] ? 'lsg' : 'jnd');
async function remplirOcc(n, racine) {
  const liens = $$('#p-occ a', racine); if (!liens.length) return;
  for (const a of liens) {
    const [code, c, v] = a.dataset.r.split('.');
    const ver = versionLecture(code);
    const liv = await livreJSON(ver, code).catch(() => null); const x = liv?.[c - 1]?.[v - 1];
    if (!x) continue;
    $('span', a).textContent = plat(x);
  }
}
function brancherFiche(racine, n) {
  racine.addEventListener('click', (e) => {
    const r = e.target.closest('[data-r]');
    if (r) { e.preventDefault(); const [code, c, v] = r.dataset.r.split('.'); const ver = versionLecture(code); fermerPanneau(); aller(`#/bible/${ver}/${code}/${c}/${v}`); return; }
    const s = e.target.closest('a[data-s]');
    if (s && racine.id === 'panneau') { e.preventDefault(); ouvrirStrong(s.dataset.s); }
  });
  remplirOcc(n, racine);
}
async function ouvrirStrong(n, { focus, autres, forme } = {}) {
  const p = $('#panneau'); $('#voile').hidden = false; p.hidden = false;
  const jeton = (p._jeton = (p._jeton ?? 0) + 1);
  const heb = n[0] === 'H';
  const autresBtns = (autres ?? []).filter((x) => x !== n);
  p.innerHTML = `<div class="p-tete"><span class="num">${n}</span><span class="langue">${heb ? 'Hébreu · Ancien Testament' : 'Grec · Nouveau Testament'}</span>
    <button id="p-x" aria-label="Fermer">${ICO.x}</button></div><div class="p-corps"><div class="chargement" style="padding:60px 0"></div></div>`;
  $('#p-x', p).onclick = fermerPanneau;
  const corps = $('.p-corps', p);
  const html = (autresBtns.length ? `<div class="puces" style="margin-bottom:12px">${[n, ...autresBtns].map((x) => `<a href="#" data-s="${x}" class="btn btn-petit" style="height:30px">${x}</a>`).join('')}</div>` : '') + (await htmlFiche(n, { focus, forme }))
    + `<div class="p-actions"><a class="btn btn-petit" href="#/strong/${n}">Ouvrir la fiche complète</a><button class="btn btn-petit" id="p-cop">Copier la fiche</button></div>`;
  if (p._jeton !== jeton) return;
  corps.innerHTML = html;
  $('#p-cop', p).onclick = async () => { const f = await fiche(n); copier(`${f.l} (${f.x ?? ''}) · Strong ${n}${f.t ? ' · ' + f.t : ''}\n${f.g ? 'Sens : ' + f.g + '\n' : ''}${f.df ? f.df + '\n' : ''}${f.fr?.length ? 'Traduit par : ' + f.fr.map((x) => x[0]).join(', ') : ''}`, 'Fiche copiée'); };
  if (!p.dataset.branche) { brancherFiche(p, n); p.dataset.branche = '1'; } else remplirOcc(n, p);
  p._n = n;
  p.scrollTop = 0;
}
function ouvrirCapsule(m) {
  if (m.strong[0]) { ouvrirStrong(m.strong[0], { focus: m.id }); return; }
  const p = $('#panneau'); $('#voile').hidden = false; p.hidden = false;
  p.innerHTML = `<div class="p-tete"><span class="num">Capsule</span><span class="langue">${esc(m.libelle)}</span><button id="p-x" aria-label="Fermer">${ICO.x}</button></div>
    <div class="p-corps"><div class="p-lemme grec">${esc(m.mot)}</div><div class="p-translit">${esc(m.translit ?? '')}</div><div class="p-bloc">${htmlCapsule(m)}</div></div>`;
  $('#p-x', p).onclick = fermerPanneau;
}
async function pageStrong([n]) {
  n = (n || '').toUpperCase().replace(/^([GH])0*/, '$1');
  const deja = app.dataset.fabrique && $('#ps')?.innerHTML;
  app.innerHTML = `<div class="page"><a class="lien-fleche" href="#/lexique" style="flex-direction:row-reverse">Lexique</a><div id="ps" style="max-width:760px;margin:28px auto 0">${deja || '<div class="chargement"></div>'}</div></div>`;
  const f = await fiche(n).catch(() => null);
  const ps = $('#ps'); if (!ps) return;
  entete(f ? 'strong' : 'autre', f ? [n, f] : [], { index: !!f?.df });
  if (!f) { ps.innerHTML = '<p>Ce numéro Strong n’existe pas.</p>'; return; }
  ps.innerHTML = `<span class="surtitre">${n} · ${n[0] === 'H' ? 'Hébreu' : 'Grec'}</span>` + (await htmlFiche(n)).replace(/<div class="p-lemme/, '<h1 class="p-lemme').replace('</div>', '</h1>').replace(/<(\/?)h4>/g, (x, f) => (f ? '</h2>' : '<h2 class="p-h">'));
  // tous les versets mémorisés
  if (f.r.length > 12) {
    const plus = $('.refs-plus', ps);
    if (plus) plus.innerHTML = f.r.slice(12).map((r) => `<a href="#" data-r="${r}">${esc(refCourte(r))}</a>`).join('') + (f.n > f.r.length ? `<span style="color:var(--clair-3);font-size:.8rem;padding:5px">… ${(f.n - f.r.length).toLocaleString('fr-FR')} autres</span>` : '');
  }
  brancherFiche(ps, n);
}

// ======================================================================
// LEXIQUE
// ======================================================================
async function pageLexique() {
  app.innerHTML = `<div class="page"><span class="surtitre">Lexique</span><h1 class="h2">Les mots <span class="or">de l’hébreu et du grec</span></h1>
    <p class="chapo">Les 14 197 mots du dictionnaire de Strong. Les mots grecs les plus courants du Nouveau Testament ont déjà leur définition en français ; pour les autres, vous voyez comment la Darby les traduit. Cherchez en français, en grec, en hébreu ou par numéro.</p>
    <div class="outils-liste"><input id="lx-q" placeholder="amour, ἀγάπη, agapê, G26, H157…" aria-label="Chercher dans le lexique" autocomplete="off">
    <div class="puces-filtre" id="lx-f"><button data-f="" aria-pressed="true">Tous</button><button data-f="cap" aria-pressed="false">Avec une capsule</button><button data-f="G" aria-pressed="false">Grec</button><button data-f="H" aria-pressed="false">Hébreu</button></div></div>
    <p class="lex-compte" id="lx-n" role="status"></p>
    <div class="lexique" id="lx"><div class="chargement"></div></div></div>`;
  const liste = await charger('data/strong/liste.json');
  let filtre = '';
  const lx = $('#lx'), q = $('#lx-q');
  const dessiner = () => {
    const k = norm(q.value.trim()).replace(/ς/g, 'σ');
    const num = k.match(/^([gh])\s?0*(\d+)$/);
    let r = liste;
    if (num) r = r.filter((e) => e[0] === num[1].toUpperCase() + num[2]);
    else if (k) r = r.filter((e) => norm(e[1]).replace(/ς/g, 'σ').includes(k) || norm(e[2]).includes(k) || norm(e[3]).split(', ').some((w) => w.startsWith(k)));
    if (filtre === 'cap') r = r.filter((e) => MOTS_PAR_NUM[e[0]]); else if (filtre) r = r.filter((e) => e[0][0] === filtre);
    if (k) r = [...r].sort((a, b) => b[4] - a[4]);
    else if (!filtre) r = [...r.filter((e) => MOTS_PAR_NUM[e[0]]), ...r.filter((e) => !MOTS_PAR_NUM[e[0]])];
    $('#lx-n').textContent = r.length > 200 ? `${r.length.toLocaleString('fr-FR')} mots · les 200 premiers sont affichés, cherchez pour affiner` : r.length ? `${r.length} mot${r.length > 1 ? 's' : ''}` : '';
    lx.innerHTML = r.slice(0, 200).map(([n, l, x, fr, c]) => `<a class="lex" href="#/strong/${n}" data-s="${n}"><span class="n">${n}</span><span class="l ${n[0] === 'H' ? 'hebreu' : 'grec'}" style="text-align:left">${esc(l)}<small>${esc(x)}</small></span><span class="f">${esc(fr)}${MOTS_PAR_NUM[n] ? ' <span class="vid">▶ capsule</span>' : ''}</span><span class="c">${c ? c.toLocaleString('fr-FR') + ' v.' : ''}</span></a>`).join('')
      || '<p style="color:var(--clair-2)">Aucun mot trouvé. Essayez « Tous », une autre orthographe ou un numéro comme G26.</p>';
  };
  q.oninput = dessiner;
  $$('#lx-f button').forEach((b) => (b.onclick = () => { filtre = b.dataset.f; $$('#lx-f button').forEach((x) => x.setAttribute('aria-pressed', x === b)); dessiner(); }));
  lx.addEventListener('click', (e) => { const a = e.target.closest('.lex'); if (a) { e.preventDefault(); ouvrirStrong(a.dataset.s); } });
  dessiner();
}

// ======================================================================
// CAPSULES
// ======================================================================
function pageMots() {
  const series = [...new Map(MOTS.map((m) => [m.serie, m.libelle])).entries()];
  // livre du verset de chaque capsule, rangé dans l'ordre de la Bible
  const livreCap = (m) => { const x = (m.verset?.ref || '').replace(/\s+\d+([.:,].*)?$/, '').trim(); return x ? x.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_, s, l) => s + l.toUpperCase()) : ''; };
  const rangLivre = (nom) => { const i = LIVRES.findIndex((l) => norm(l.nom) === norm(nom)); return i < 0 ? 999 : i; };
  const livresCaps = [...new Set(MOTS.map(livreCap).filter(Boolean))].sort((a, b) => rangLivre(a) - rangLivre(b));
  app.innerHTML = `<div class="page"><span class="surtitre">Les capsules</span><h1 class="h2">Un mot. <span class="or">Une minute.</span></h1>
    <p class="chapo">Chaque capsule explique un mot hébreu ou grec : son sens, un verset, et ce qu’il change pour toi. <b>${MOTS.length} capsules à voir</b>, une nouvelle chaque jour, ${AVENIR.nb} à venir.</p>
    <div class="outils-liste"><input id="m-q" placeholder="Chercher : grâce, χάρις, Jean 3…" aria-label="Chercher une capsule" autocomplete="off">
      <select id="m-l" class="choix-liste" aria-label="Livre de la Bible"><option value="">Livres</option>${livresCaps.map((l) => `<option value="${esc(l)}">${esc(l)}</option>`).join('')}</select>
      <select id="m-t" class="choix-liste" aria-label="Trier"><option value="recent">Récentes</option><option value="ancien">Anciennes</option><option value="fr">Sens A→Z</option><option value="grec">Grec A→Ω</option></select></div>
    <p class="compte-liste" id="m-n" aria-live="polite"></p>
    <div class="puces-filtre" id="m-f" style="margin-bottom:26px"><button data-f="" aria-pressed="true">Toutes</button>${series.map(([s, l]) => `<button data-f="${s}" aria-pressed="false">${esc(l.replace(/ · .*/, ''))}</button>`).join('')}</div>
    <div class="grille-vignettes" id="m-g"></div></div>`;
  let f = '';
  const g = $('#m-g'), q = $('#m-q'), sl = $('#m-l'), st = $('#m-t');
  const dessiner = () => {
    const k = norm(q.value.trim());
    let r = MOTS.filter((m) => !f || m.serie === f);
    if (k) r = r.filter((m) => [m.mot, m.translit, m.sens, m.verset?.ref, m.verset?.texte, m.orateur].some((x) => norm(x).includes(k)));
    if (sl.value) r = r.filter((m) => livreCap(m) === sl.value);
    const fr = new Intl.Collator('fr'), gr = new Intl.Collator('el');
    const tri = { recent: (a, b) => (a.sortie < b.sortie ? 1 : -1), ancien: (a, b) => (a.sortie < b.sortie ? -1 : 1), fr: (a, b) => fr.compare(a.sens, b.sens), grec: (a, b) => gr.compare(a.mot, b.mot) }[st.value];
    r = [...r].sort(tri);
    $('#m-n').textContent = r.length === MOTS.length ? '' : `${r.length} capsule${r.length > 1 ? 's' : ''} sur ${MOTS.length}`;
    g.innerHTML = r.map(vignette).join('') || '<p style="color:var(--texte-2)">Aucune capsule ne correspond. Essayez un autre mot ou retirez un filtre.</p>';
  };
  q.oninput = dessiner; sl.onchange = dessiner; st.onchange = dessiner;
  $$('#m-f button').forEach((b) => (b.onclick = () => { f = b.dataset.f; $$('#m-f button').forEach((x) => x.setAttribute('aria-pressed', x === b)); dessiner(); }));
  dessiner();
}

// ======================================================================
// PROJET · SOUTENIR · VERSIONS
// ======================================================================
function pageProjet() {
  const nbSorties = MOTS.filter(publie).length;
  app.innerHTML = `
  <section class="bandeau-page"><div class="contenu">
    <span class="surtitre">Le projet</span>
    <h1 class="h1">Un mot<br><span class="or">peut tout changer.</span></h1>
    <p class="chapo" style="margin-top:26px">« Un mot de la Bible » prend un mot hébreu ou grec de l’Écriture et l’ouvre en une minute : ce qu’il voulait dire, le verset où il brille, et ce qu’il change pour ta vie.</p>
  </div></section>
  <section class="section" style="padding-top:0"><div class="contenu grille-2">
    <div class="bloc-video apparait"><div><span style="font-size:2rem">▶</span><b>Le mot du pasteur</b>La vidéo de présentation du projet arrive ici.</div></div>
    <div class="apparait"><span class="surtitre">Pourquoi</span><h2 class="h2">Lire la Bible <span class="or">jusqu’au mot.</span></h2>
      <p class="chapo">Le Nouveau Testament a été écrit en grec, l’Ancien en hébreu. Derrière « grâce », « amour » ou « pardon », il y a des mots riches que nos traductions ne peuvent pas tout dire. Nous les rendons simples, justes et vivants.</p></div>
  </div></section>
  <section class="section" style="padding-top:0"><div class="contenu">
    <blockquote class="citation apparait">« Toute Écriture est inspirée de Dieu, et utile pour enseigner, pour convaincre, pour corriger, pour instruire dans la justice… »<cite>2 Timothée 3.16 · Louis Segond 1910</cite></blockquote>
    <div class="cartes-3">
      <div class="carte apparait"><div class="ico">${ic('centre', 28)}</div><h3>Christ au centre</h3><p>Chaque mot nous ramène à Jésus et à ce qu’il a fait pour nous.</p></div>
      <div class="carte apparait"><div class="ico grec">α</div><h3>La rigueur</h3><p>Le grec et l’hébreu exacts, des versets vérifiés, aucun raccourci trompeur.</p></div>
      <div class="carte apparait"><div class="ico">${ic('minute', 28)}</div><h3>Une minute</h3><p>Court, clair et beau, pour être vu, compris et partagé.</p></div>
    </div>
  </div></section>
  <section class="section" style="padding-top:0"><div class="contenu">
    <span class="surtitre">Déjà</span><h2 class="h2">${nbSorties} capsules publiées <span class="or">et ce n’est qu’un début.</span></h2>
    <div class="chiffres" style="margin-top:34px;border-radius:22px;border:1px solid var(--filet)">
      <div><b>${nbSorties}</b><span>capsules déjà publiées</span></div>
      <div><b>${AVENIR.nb}</b><span>prêtes, à paraître</span></div>
      <div><b>4</b><span>réseaux chaque jour</span></div>
      <div><b>${NB_FR()}</b><span>Bibles sur ce site</span></div>
    </div>
    <ul class="affecte" style="grid-template-columns:1fr 1fr;display:grid">
      <li><span class="ico">${ic('naissance')}</span><div><h3>Saison 1 · La nouvelle naissance</h3><p>Vingt mots pour naître de nouveau : τέκνον, υἱός, χάρις…</p></div></li>
      <li><span class="ico">${ic('etoile')}</span><div><h3>En route vers Noël · Spécial Noël</h3><p>Les mots de l’attente et de la venue du Sauveur.</p></div></li>
      <li><span class="ico">${ic('voix')}</span><div><h3>Les saisons « Grandis » et « Les voix »</h3><p>Des serviteurs de Dieu expliquent un mot, puis nous l’ouvrons ensemble.</p></div></li>
      <li><span class="ico">${ic('omega')}</span><div><h3>De l’Alpha à l’Oméga, les jeudis, les quiz</h3><p>Des rendez-vous chaque semaine pour apprendre en s’amusant.</p></div></li>
    </ul>
  </div></section>
  ${blocVision()}
  <section class="section appel-don"><div class="contenu apparait">
    <h2 class="h2">Construisons-le <span class="or">ensemble.</span></h2>
    <p class="chapo">Plus de capsules, une Bible plus complète, des émissions et une chaîne en continu : votre prière et vos partages font avancer la vision.</p>
    <a class="btn btn-braise" href="#/soutenir">Soutenir le projet</a>
  </div></section>`;
  animer();
}
// Pas de don en ligne sur ce site : il affiche des textes autorisés pour un usage non commercial
// (Bible du Semeur, Darby révisée). Décision du pasteur du 21.12.2026.
const RESEAUX = [['YouTube', 'https://www.youtube.com/@pasteurhamed'], ['Instagram', 'https://www.instagram.com/un_mot_de_la_bible/'], ['TikTok', 'https://www.tiktok.com/@hamedorouzime'], ['Facebook', 'https://www.facebook.com/1499728966553646']];
const COURRIEL = 'info@unmotdelabible.com';
const RESPONSABLE = 'Vessels of Honor Edmonton Society';
function pageSoutenir() {
  app.innerHTML = `
  <section class="bandeau-page"><div class="contenu">
    <span class="surtitre">Soutenir</span>
    <h1 class="h1">Portez la Parole <span class="or">avec nous.</span></h1>
    <p class="chapo" style="margin-top:26px">« Un mot de la Bible » est gratuit pour tous, sans publicité. Il avance grâce à ceux qui prient, qui partagent et qui en parlent autour d’eux.</p>
    <div class="cartes-3">
      <div class="carte"><div class="ico">${ic('prier', 28)}</div><h2 class="h-carte">Priez</h2><p>Pour que chaque capsule touche un cœur et ouvre la Bible à quelqu’un.</p><a class="lien-fleche" href="#/meditation/theme/priere">Méditer sur la prière</a></div>
      <div class="carte"><div class="ico">${ic('partager', 28)}</div><h2 class="h-carte">Partagez</h2><p>Envoyez ce site ou une capsule à quelqu’un qui en a besoin.</p><button class="btn btn-braise" id="so-partager">Partager le site</button></div>
      <div class="carte"><div class="ico">${ic('abonner', 28)}</div><h2 class="h-carte">Abonnez-vous</h2><p>Chaque abonné aide la Parole à aller plus loin.</p><p class="so-reseaux">${RESEAUX.map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`).join('')}</p></div>
    </div>
  </div></section>
  <section class="section" style="padding-top:0"><div class="contenu">
    <span class="surtitre">Ce que nous construisons</span><h2 class="h2">La vision, <span class="or">pas à pas.</span></h2>
    <ul class="affecte affecte-2">
      <li><span class="ico">${ic('capsule')}</span><div><h3>Une capsule chaque jour</h3><p>Voix, musique, montage, recherche : chaque minute demande des heures de travail.</p></div></li>
      <li><span class="ico grec">α</span><div><h3>Une Bible plus complète</h3><p>Un lexique Strong en français, de nouvelles versions sous licence, des parcours guidés.</p></div></li>
      <li><span class="ico">${ic('emission')}</span><div><h3>Des émissions</h3><p>Des séries sur les personnages et les lieux de la Bible.</p></div></li>
      <li><span class="ico">${ic('chaine')}</span><div><h3>Une chaîne 24 h sur 24</h3><p>Notre rêve : la Parole diffusée jour et nuit, partout dans le monde.</p></div></li>
    </ul>
    <p class="so-dons">Il n’y a pas de don en ligne sur ce site. Une question, une idée, l’envie d’aider ? <a href="#/contact">Écrivez-nous</a>.</p>
  </div></section>`;
  $('#so-partager').onclick = async () => {
    const d = { title: 'Un mot de la Bible', text: 'La Bible en français, mot à mot, et des capsules d’une minute.', url: 'https://unmotdelabible.com/' };
    if (navigator.share) { try { await navigator.share(d); } catch {} } else copier(`${d.text}\n${d.url}`, 'Lien copié : envoyez-le à quelqu’un');
  };
}
function pageContact() {
  app.innerHTML = `<div class="page texte-page">
    <span class="surtitre">Contact</span><h1 class="h2">Écrivez-nous.</h1>
    <p class="chapo">Une question, une erreur à signaler, un témoignage, un sujet de prière ou un mot que vous aimeriez comprendre ?</p>
    <p><button class="btn btn-braise" data-remarque="">Écrire une remarque</button> <a class="btn" href="mailto:${COURRIEL}">${COURRIEL}</a></p>
    <h2>Signaler une erreur</h2>
    <p>Indiquez le passage ou le mot, la version de la Bible et ce qui ne va pas. Un lien vers la page nous aide beaucoup.</p>
    <h2>Qui publie ce site</h2>
    <p>« Un mot de la Bible » est animé par le pasteur Hamed Orou Zime. Le site est publié par ${RESPONSABLE}, à Edmonton, en Alberta (Canada).</p>
    <h2>Droits et sources</h2>
    <p>Chaque traduction a son auteur et sa licence : elles sont toutes indiquées sur la page <a href="#/versions">Les versions</a>. Si un contenu vous appartient et pose problème, écrivez-nous : nous répondrons et corrigerons.</p>
  </div>`;
}
function pageConfidentialite() {
  const comptes = !!CONFIG.supabase?.url; const lettre = comptes && !!CONFIG.supabase.lettre;
  app.innerHTML = `<div class="page texte-page">
    <span class="surtitre">Confidentialité</span><h1 class="h2">Ce qui est à vous <span class="or">reste à vous.</span></h1>
    <p class="chapo">${comptes ? 'Pas de compte obligatoire' : 'Pas de compte'}, pas de publicité, pas de mesure d’audience, pas de cookies de notre part. ${comptes ? 'Sans compte, nous ne recevons ni vos notes, ni vos prières, ni vos recherches.' : 'Nous ne recevons ni vos notes, ni vos prières, ni vos recherches.'}</p>
    <h2>Ce qui est gardé sur votre appareil</h2>
    <ul><li>Vos réglages de lecture et votre dernier chapitre</li><li>Vos surlignages, notes, favoris et votre historique de lecture</li><li>Votre plan de lecture et votre progression</li><li>Votre carnet de méditation et vos prières enregistrées</li><li>Une copie des pages et des chapitres déjà ouverts, pour lire sans connexion</li></ul>
    <p>${comptes ? 'Sans compte, ces données ne sont pas synchronisées.' : 'Ces données ne sont pas synchronisées.'} Elles disparaissent si vous effacez les données du navigateur ou si vous changez d’appareil : copiez dans un autre endroit ce qui compte pour vous.</p>
    ${comptes ? `<h2>Si vous ouvrez un compte (facultatif)</h2>
    <ul><li><b>Votre adresse courriel</b>, pour vous connecter. Il n’y a pas de mot de passe.</li>
    <li><b>Votre profil</b> : prénom, nom, pays et photo, si vous les donnez. ${CONFIG.supabase?.google ? 'Si vous choisissez « Continuer avec Google », Google nous transmet votre nom, votre adresse courriel et votre photo, rien d’autre : ni vos contacts, ni vos courriels. Ces données servent seulement à ouvrir votre compte et à afficher votre profil. Elles sont gardées par Supabase, ne sont ni vendues ni partagées, et sont effacées avec votre compte.' : ''} Vous pouvez tout modifier ou effacer.</li>
    <li><b>Une copie de Ma Bible</b> : surlignages, notes, favoris, historique, plan de lecture, progression des parcours et carnet de méditation (vos notes écrites). Elle sert seulement à la retrouver sur vos autres appareils. Les prières enregistrées au micro ne quittent jamais l’appareil.</li>
    ${lettre ? '<li><b>La lettre du dimanche</b>, seulement si vous la demandez, avec la date de votre accord. Chaque lettre porte un lien pour se désinscrire en un clic.</li>' : ''}</ul>
    <p>Personne d’autre que vous ne peut lire votre copie par le site. Elle est gardée par <b>Supabase</b> (base de données au Canada) ; les courriels sont envoyés par <b>Resend</b> (États-Unis). Le responsable du site voit la liste des inscrits (nom, adresse, pays, date d’inscription et de dernière visite) et les remarques reçues. Il ne lit pas vos notes ni votre carnet ; il ne peut accéder à la base elle-même qu’en cas de panne. Rien n’est vendu, partagé ni utilisé pour de la publicité.</p>
    <p>Depuis <a href="#/compte">Mon compte</a>, vous pouvez ${lettre ? 'vous désinscrire de la lettre, ' : ''}vous déconnecter, ou <b>supprimer votre compte</b> : l’adresse, le profil${lettre ? ', la copie en ligne et l’abonnement' : ' et la copie en ligne'} sont alors effacés tout de suite.</p>
    <h2>Les remarques</h2>
    <p>Quand vous envoyez une remarque, nous gardons votre message, la page d’où il vient et, si vous la donnez, votre adresse pour vous répondre. Écrivez-nous pour qu’il soit effacé.</p>` : ''}
    <h2>Le micro et la dictée</h2>
    <p>Quand vous touchez le micro pendant une méditation, votre voix est enregistrée sur votre appareil seulement.</p>
    <p>La dictée, qui écrit vos paroles, est un service de votre navigateur. Selon l’appareil, <b>votre voix peut être envoyée à Google, à Apple ou à un autre fournisseur</b> pour être transformée en texte. La dictée est éteinte au départ : c’est vous qui la choisissez, avant chaque méditation. Vous pouvez aussi écrire vos notes au clavier.</p>
    <h2>Les services que le site utilise</h2>
    <ul>
      <li><b>GitHub Pages</b> héberge le site et les vidéos. Comme tout hébergeur, il reçoit votre adresse IP.</li>
      <li><b>YouVersion</b> fournit la Bible du Semeur et la lecture audio. Votre navigateur s’y connecte seulement quand vous lisez cette version ou que vous écoutez un chapitre.</li>
      ${comptes ? '<li><b>Supabase</b> garde les comptes, les copies de Ma Bible et les remarques. <b>Resend</b> envoie les codes de connexion' + (lettre ? ' et la lettre du dimanche' : '') + '.</li>' : ''}
    </ul>
    <p>Les liens vers YouTube, Instagram, TikTok, Facebook ou bible.com ouvrent des sites qui ont leurs propres règles.</p>
    <h2>Effacer mes données</h2>
    <p>${comptes ? 'Ce bouton n’efface pas votre compte (pour cela, allez dans <a href="#/compte">Mon compte</a>). ' : ''}Ce bouton efface de cet appareil vos réglages, vos surlignages, notes et favoris, votre historique, votre plan, votre carnet et vos enregistrements. Pensez à <a href="#/ma-bible">télécharger une sauvegarde</a> avant.</p>
    <p><button class="btn" id="cf-effacer">Effacer mes données</button></p>
    <h2>Une question ?</h2>
    <p>Écrivez à <a href="mailto:${COURRIEL}">${COURRIEL}</a>. Responsable : ${RESPONSABLE}, Edmonton (Canada).</p>
    <p class="maj">Mise à jour : 25 décembre 2026</p>
  </div>`;
  $('#cf-effacer').onclick = () => {
    const f = ouvrirFeuille(`<div class="feuille-tete"><h2>Tout effacer ?</h2></div><div class="feuille-corps"><p>Vos réglages, vos surlignages, notes et favoris, votre historique, votre plan de lecture, votre carnet et vos prières enregistrées seront effacés de cet appareil. Cela ne peut pas être annulé.</p><div class="med-actions"><button class="btn btn-braise" id="cf-oui">Tout effacer</button><button class="btn" id="cf-non">Annuler</button></div></div>`);
    $('#cf-non', f).onclick = fermerFeuille;
    $('#cf-oui', f).onclick = () => {
      Object.keys(localStorage).filter((k) => k.startsWith('umb-')).forEach((k) => localStorage.removeItem(k));
      const fin = () => { location.href = '/'; };
      try { const r = indexedDB.deleteDatabase('umb-meditation'); r.onsuccess = r.onerror = r.onblocked = fin; } catch { fin(); }
    };
  };
}
function pageVersions() {
  app.innerHTML = `<div class="page">
    <span class="surtitre">Les versions</span><h1 class="h2">${NB_FR()} Bibles françaises, <span class="or">libres ou autorisées.</span></h1>
    <p class="chapo">Les sources et les licences sont indiquées pour chaque traduction. La Bible du Semeur est lue en direct depuis YouVersion, avec l’autorisation de Biblica : elle se lit, se compare et se copie, mais n’entre pas dans la recherche.</p>
    <div class="tableau-versions">${VERSIONS.map((v) => `<a class="tv" href="#/bible/${v.id}/${v.livres[pref.livre] ? pref.livre : Object.keys(v.livres)[0]}/1"><span class="s">${esc(v.court)}</span>
      <div><b>${esc(v.nom)}</b> ${v.strong ? '<span class="tag">Strong</span>' : ''}${v.direct ? '<span class="tag">En direct</span>' : ''}<p>${esc(v.desc)}</p><small>${esc(v.credit)}</small></div>
      <div class="droite">${v.annee}<br>${Object.keys(v.livres).length} livres · ${v.versets.toLocaleString('fr-FR')} versets<br>${esc(v.licence)}</div></a>`).join('')}</div>
    <div class="sous-droits"><h3 style="margin:0">Et les versions modernes ?</h3>
      <p style="color:var(--clair-2);margin:10px 0 0">Les traductions récentes appartiennent à leurs éditeurs. Elles pourront rejoindre ce site avec leur accord :</p>
      <ul><li>Segond 21</li><li>Nouvelle Édition de Genève (NEG 1979)</li><li>La Colombe</li><li>Nouvelle Bible Segond (NBS)</li>${PAR_V.bds ? '' : '<li>Bible du Semeur</li>'}<li>Parole de Vie</li><li>Bible en français courant</li><li>Traduction œcuménique (TOB)</li><li>Bible de Jérusalem</li><li>Nouvelle Français courant</li></ul>
    </div>
    <p style="color:var(--clair-3);font-size:.85rem;margin-top:28px">Texte hébreu et grec mot à mot : STEPBible (Tyndale House, Cambridge), CC BY 4.0. Numéros Strong de la Darby : module SWORD FreJND (CrossWire). Darby révisée : © Bibles et Publications Chrétiennes, CC BY-NC-ND 4.0, texte non modifié. Dictionnaire de Strong (1890) : Open Scriptures, CC BY-SA. Néo-Crampon Libre : © 2022 Fraternité de Tibériade, CC BY-SA 4.0.</p>
  </div>`;
}

// ---------- Clavier ----------
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { $('.bulle')?.remove(); if (!$('#feuille').hidden) fermerFeuille(); else if (!$('#panneau').hidden) fermerPanneau(); else if (LEC?.sel.size) { $('#s-x')?.click(); } return; }
  if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === '/' && $('#feuille').hidden && !$('.lecteur .page-texte') && !$('.meditation')) { e.preventDefault(); feuilleRecherche(); return; }
  if (!$('.lecteur .page-texte') || !$('#feuille').hidden) return;
  if (e.key === 'ArrowLeft') $('.nav-chap.prec')?.click();
  else if (e.key === 'ArrowRight') $('.nav-chap.suiv')?.click();
  else if (e.key === '/') { e.preventDefault(); $('#f-barre input')?.focus(); }
  else if (e.key === 'c' && LEC?.sel.size) $('#s-copier')?.click();
});

init().catch((e) => { console.error(e); app.innerHTML = '<div class="page"><p>Le site n’a pas pu se charger. Rechargez la page.</p></div>'; });

// ======================================================================
// APPLICATION · téléphone, installation, hors connexion
// ======================================================================
const estInstallee = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const estIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let invitation = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); invitation = e; document.body.classList.add('installable'); });
addEventListener('appinstalled', () => { invitation = null; document.body.classList.remove('installable'); toast('Application installée'); });
if (estInstallee()) document.body.classList.add('installee');
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

async function installer() {
  if (estInstallee()) { toast('L’application est déjà installée'); return; }
  if (invitation) { invitation.prompt(); const { outcome } = await invitation.userChoice; invitation = null; if (outcome === 'accepted') document.body.classList.remove('installable'); return; }
  const ios = estIOS();
  const f = ouvrirFeuille(`<div class="feuille-tete"><h2>Installer l’application</h2><button class="ico-btn" id="i-x" aria-label="Fermer">${ICO.x}</button></div>
    <div class="feuille-corps etapes-install">
      <img src="img/icone-192.png" alt="" width="72" height="72">
      <p>Ajoutez <b>Un mot de la Bible</b> à votre écran d’accueil : elle s’ouvre en plein écran, comme une application, et garde les chapitres déjà lus hors connexion.</p>
      <ol>${ios
        ? '<li>Touchez le bouton <b>Partager</b> <span class="pict">⬆︎</span> en bas de Safari.</li><li>Choisissez <b>Sur l’écran d’accueil</b>.</li><li>Touchez <b>Ajouter</b>.</li>'
        : '<li>Ouvrez le menu du navigateur <span class="pict">⋮</span>.</li><li>Choisissez <b>Installer l’application</b> ou <b>Ajouter à l’écran d’accueil</b>.</li><li>Confirmez.</li>'}</ol>
    </div>`);
  $('#i-x', f).onclick = fermerFeuille;
}

// ---------- Profil et tiroir ----------
const profilLocal = () => { try { return JSON.parse(localStorage.getItem('umb-profil') || 'null') ?? {}; } catch { return {}; } };
const estConnecte = () => !!localStorage.getItem('umb-session');
const PERSONNE = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.6" r="3.7"/><path d="M4.8 19.6c.9-3.6 3.7-5.4 7.2-5.4s6.3 1.8 7.2 5.4"/></svg>';
function avatarHTML() {
  const p = estConnecte() ? profilLocal() : {};
  if (p.photo) return `<img src="${esc(p.photo)}" alt="" referrerpolicy="no-referrer">`;
  if (p.prenom) return `<b>${esc([...p.prenom][0].toUpperCase())}</b>`;
  return PERSONNE;
}
function majProfil() {
  $$('[data-avatar]').forEach((a) => { a.innerHTML = avatarHTML(); a.classList.toggle('connecte', estConnecte()); const i = $('img', a); if (i) i.onerror = () => { a.innerHTML = PERSONNE; }; });
}
addEventListener('umb-profil', () => { majProfil(); if (lireURL && lireURL(location).route[0] === '') accueilPerso(); });
majProfil();

let tiroirRetour = null;
const LIGNE = (href, ico, titre, val = '') => `<a class="tg-ligne" href="${href}">${ic(ico, 22)}<b>${titre}</b>${val ? `<small>${esc(val)}</small>` : ''}${ICO.d}</a>`;
async function ouvrirTiroir(ev) {
  tiroirRetour = ev?.currentTarget ?? document.activeElement;
  await Promise.race([chargerParcours().catch(() => {}), new Promise((r) => setTimeout(r, 120))]);
  const p = profilLocal(), ok = estConnecte(), pl = planActif(), e = pl ? etatPlan(pl) : null, nb = carnet().length;
  const parc = (typeof parcoursEnCours === 'function' && PARCOURS ? parcoursEnCours() : '').split(' · ').pop();
  const t = $('#tiroir');
  t.innerHTML = `<div class="tg-tete">
      <button class="ico-btn tg-x" aria-label="Fermer le menu">${ICO.x}</button>
      <a class="tg-qui" href="#/compte"><span class="avatar grand${ok ? ' connecte' : ''}" data-avatar>${avatarHTML()}</span>
        <span><b>Shalom${ok && p.prenom ? ', ' + esc(p.prenom) : ''}</b><i>${ok ? 'Voir mon profil' : 'Connexion ou inscription'} ${ICO.d}</i></span></a>
    </div>
    <div class="tg-corps">
      ${p.admin && ok ? `<div class="tg-groupe">${LIGNE('#/compte/tableau', 'comparer', 'Tableau de bord')}</div>` : ''}
      <div class="tg-large"><h2>Lire</h2><div class="tg-groupe">${LIGNE('#/bible', 'bible', 'La Bible')}${LIGNE('#/mots', 'capsule', 'Les capsules')}${LIGNE('#/ma-bible', 'etoile', 'Ma Bible')}</div></div>
      <h2>Grandir</h2>
      <div class="tg-groupe">
        ${LIGNE('#/plan', 'plan', 'Plan de lecture', e ? `Jour ${Math.min(e.auj, e.n)} sur ${e.n}` : '')}
        ${LIGNE('#/parcours', 'nt', 'Parcours guidés', parc)}
        ${LIGNE('#/meditation', 'meditation', 'Méditation guidée')}
        ${LIGNE('#/meditation/carnet', 'livre', 'Mon carnet', nb ? String(nb) : '')}
      </div>
      <h2>Étudier</h2>
      <div class="tg-groupe">
        ${LIGNE('#/lexique', 'lexique', 'Lexique grec et hébreu')}
        ${LIGNE('#/versions', 'versions', 'Les versions', String(NB_FR()))}
      </div>
      <h2>Un mot de la Bible</h2>
      <div class="tg-groupe">
        ${LIGNE('#/projet', 'projet', 'Le projet')}
        ${LIGNE('#/soutenir', 'soutenir', 'Soutenir')}
        <button class="tg-ligne" id="tg-ecrire">${ic('voix', 22)}<b>Nous écrire</b>${ICO.d}</button>
        ${LIGNE('#/confidentialite', 'bouclier', 'Confidentialité')}
      </div>
      ${estInstallee() ? '' : '<button class="tg-installer" id="tg-installer"><img src="img/icone-192.png" alt="" width="40" height="40"><span><b>Installer l’application</b><small>Sur votre écran d’accueil</small></span></button>'}
      <div class="tg-reseaux"><a href="https://www.youtube.com/@pasteurhamed" target="_blank" rel="noopener">YouTube</a><a href="https://www.instagram.com/un_mot_de_la_bible/" target="_blank" rel="noopener">Instagram</a><a href="https://www.tiktok.com/@hamedorouzime" target="_blank" rel="noopener">TikTok</a><a href="https://www.facebook.com/1499728966553646" target="_blank" rel="noopener">Facebook</a></div>
    </div>`;
  majProfil();
  t.hidden = false; $('#voile').hidden = false; document.body.classList.add('tiroir-ouvert'); t.scrollTop = 0;
  requestAnimationFrame(() => requestAnimationFrame(() => t.classList.add('ouvert')));
  $('.tg-x', t).onclick = () => fermerTiroir(); $('.tg-x', t).focus({ preventScroll: true });
  $$('a', t).forEach((a) => a.addEventListener('click', () => fermerTiroir(true)));
  $('#tg-ecrire', t).onclick = () => { fermerTiroir(true); remarque(); };
  if ($('#tg-installer', t)) $('#tg-installer', t).onclick = () => { fermerTiroir(true); installer(); };
}
function fermerTiroir(vite = false) {
  const t = $('#tiroir'); if (!t || t.hidden) return;
  t.classList.remove('ouvert'); document.body.classList.remove('tiroir-ouvert');
  if ($('#feuille').hidden && $('#panneau').hidden) $('#voile').hidden = true;
  if (!vite && tiroirRetour?.isConnected) tiroirRetour.focus({ preventScroll: true });
  setTimeout(() => { if (!t.classList.contains('ouvert')) t.hidden = true; }, vite ? 0 : 300);
}
document.addEventListener('click', (ev) => { const b = ev.target.closest?.('[data-tiroir]'); if (b) ouvrirTiroir({ currentTarget: b }); });
document.addEventListener('keydown', (ev) => {
  const t = $('#tiroir'); if (t.hidden) return;
  if (ev.key === 'Escape') { fermerTiroir(); return; }
  if (ev.key === 'Tab') { const l = $$('a, button', t); const a = l[0], z = l.at(-1); if (ev.shiftKey && document.activeElement === a) { ev.preventDefault(); z.focus(); } else if (!ev.shiftKey && document.activeElement === z) { ev.preventDefault(); a.focus(); } }
});
{ // glisser vers la gauche referme le tiroir
  const t = $('#tiroir'); let x0 = null, y0 = 0, dx = 0;
  t.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dx = 0; }, { passive: true });
  t.addEventListener('touchmove', (e) => { if (x0 == null) return; const x = e.touches[0].clientX - x0, y = e.touches[0].clientY - y0; if (!dx && Math.abs(y) > Math.abs(x)) { x0 = null; return; } dx = Math.min(0, x); if (dx < -8) { t.style.transition = 'none'; t.style.transform = `translateX(${dx}px)`; } }, { passive: true });
  const fin = () => { t.style.transition = t.style.transform = ''; if (dx < -70) fermerTiroir(); x0 = null; dx = 0; };
  t.addEventListener('touchend', fin); t.addEventListener('touchcancel', fin);
}
$('#onglet-chercher')?.addEventListener('click', feuilleRecherche);

// ---------- Accueil : le salut et les raccourcis ----------
function accueilPerso() {
  const h = $('.heros'); if (!h) return;
  const lu = !!localStorage.getItem('umb-lecteur'), l = livreDe(pref.livre), pl = planActif(), p = estConnecte() ? profilLocal() : {};
  const revenu = estConnecte() || (lu && MB.hist.length > 0) || !!pl; // quelqu'un qui revient : son accueil, pas la présentation
  h.classList.toggle('perso', revenu);
  if (revenu) {
    const s = $('#h-salut'); s.hidden = false;
    s.innerHTML = `<small>${new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</small><span>Shalom${p.prenom ? ', <b>' + esc(p.prenom) + '</b>' : ''}</span>`;
  }
  const poser = (id, href, titre, sous) => { const t = $(id); if (!t) return; t.href = versURL(href); $('b', t).textContent = titre; $('small', t).textContent = sous; };
  if (lu && l) poser('#t-lire', `bible/${pref.v}/${pref.livre}/${pref.chap}`, 'Reprendre', `${l.nom} ${pref.chap}`);
  if (pl) { const e = etatPlan(pl); poser('#t-plan', 'plan', 'Mon plan', e.fini ? 'Terminé' : `Jour ${Math.min(e.auj, e.n)} sur ${e.n}`); }
  if (localStorage.getItem('umb-parcours')) chargerParcours().then(() => { const [a, b] = parcoursEnCours().split(' · '); if (a) poser('#t-parcours', 'parcours', 'Mon parcours', b ? b[0].toUpperCase() + b.slice(1) : a); }).catch(() => {});
}
function remarque(o) { moduleCompte().then((m) => m.ouvrirRemarque(ctxCompte(), o)).catch(() => { location.href = `mailto:${COURRIEL}`; }); }
document.addEventListener('click', (ev) => { const b = ev.target.closest?.('[data-remarque]'); if (b) { ev.preventDefault(); remarque({ ref: b.dataset.remarque || '' }); } });

function feuilleRecherche() {
  const f = ouvrirFeuille(`<div class="chercheur"><form class="feuille-tete" id="fr-form" role="search">${ICO.loupe}<input name="q" placeholder="Tapez un verset, même de mémoire" aria-label="Chercher un verset, une référence ou un mot" autocomplete="off" enterkeyhint="search"><button class="ico-btn" type="button" id="fr-x" aria-label="Fermer">${ICO.x}</button></form>
    <div class="feuille-corps"><div class="cv-liste" aria-live="polite"></div><p class="aide-recherche">Les paroles du verset (<b>Car Dieu a tant aimé le monde</b>), une référence (<b>Rm 8.28</b>), un mot (<b>berger</b>) ou un numéro Strong (<b>G26</b>).</p></div></div>`);
  brancherChercheur($('.chercheur', f), { global: true, choisir: (x) => { fermerFeuille(); aller(`#/bible/${PAR_V[pref.v]?.livres[x.code] && !PAR_V[pref.v].original ? pref.v : x.v}/${x.code}/${x.c}/${x.vs[0]}${x.vs.length > 1 ? '-' + x.vs.at(-1) : ''}`); } });
  $('#fr-x', f).onclick = fermerFeuille;
  $('#fr-form', f).onsubmit = (e) => { e.preventDefault(); const q = e.target.q.value.trim(); if (!q) return; fermerFeuille(); chercherGlobal(q); };
  $('input', f).focus();
}
function optionsLecture() {
  const f = ouvrirFeuille(`<div class="feuille-tete"><h2>Lecture</h2><button class="ico-btn" id="o-x" aria-label="Fermer">${ICO.x}</button></div>
    <div class="feuille-corps menu-plus">
      <button class="ligne-menu" id="o-comparer"><span class="pastille-ico">${ic('comparer')}</span><span><b>${pref.v2 ? 'Arrêter la comparaison' : 'Comparer des versions'}</b><small>Deux ou trois versions côte à côte</small></span></button>
      <button class="ligne-menu" id="o-reglages"><span class="pastille-ico">${ic('reglages')}</span><span><b>Réglages de lecture</b><small>Taille, thème, mise en page, copie</small></span></button>
      <button class="ligne-menu" id="o-chercher"><span class="pastille-ico">${ic('chercher')}</span><span><b>Chercher</b><small>Un passage, un mot, un numéro Strong</small></span></button>
    </div>`);
  $('#o-x', f).onclick = fermerFeuille;
  $('#o-comparer', f).onclick = () => { fermerFeuille(); $('#b-comparer').click(); };
  $('#o-reglages', f).onclick = () => { fermerFeuille(); reglages(); };
  $('#o-chercher', f).onclick = () => { fermerFeuille(); feuilleRecherche(); };
}

// Barres qui s'effacent pendant la lecture, et reviennent dès qu'on remonte
let dernierY = 0;
addEventListener('scroll', () => {
  const y = scrollY, d = y - dernierY;
  if (Math.abs(d) < 6) return;
  const cacher = document.body.classList.contains('lecture') && d > 0 && y > 140 && matchMedia('(max-width: 760px)').matches && $('#feuille').hidden;
  document.body.classList.toggle('barres-cachees', cacher);
  dernierY = y;
}, { passive: true });

// Glisser à gauche ou à droite pour changer de chapitre
let toucheDepart = null;
document.addEventListener('touchstart', (e) => { if (!e.target.closest('#texte-zone') || e.touches.length > 1) { toucheDepart = null; return; } const t = e.touches[0]; toucheDepart = { x: t.clientX, y: t.clientY, t: Date.now() }; }, { passive: true });
document.addEventListener('touchend', (e) => {
  if (!toucheDepart || !LEC || !$('.lecteur')) return;
  const t = e.changedTouches[0]; const dx = t.clientX - toucheDepart.x, dy = t.clientY - toucheDepart.y, dt = Date.now() - toucheDepart.t; toucheDepart = null;
  if (dt > 600 || Math.abs(dx) < 80 || Math.abs(dy) > Math.abs(dx) * 0.5 || window.getSelection()?.toString()) return;
  const v = chapVoisin(dx < 0 ? 1 : -1); if (v) aller(v.h);
}, { passive: true });

function carteInstaller() {
  if (estInstallee() || localStorage.getItem('umb-install-vu') === '2') return;
  const b = document.createElement('button'); b.className = 'carte-installer'; b.id = 'a-installer';
  b.innerHTML = '<img src="img/icone-192.png" alt="" width="44" height="44"><span><b>Installer l’application</b><small>Un mot de la Bible sur votre écran d’accueil</small></span><i>Installer</i>';
  b.onclick = installer;
  ($('.chiffres') ?? $('.heros'))?.after(b);
}

// ======================================================================
// PLAN DE LECTURE PERSONNALISÉ (gardé sur l'appareil, sans compte)
// ======================================================================
const CLE_PLAN = 'umb-plan';
const planActif = () => { try { return JSON.parse(localStorage.getItem(CLE_PLAN) || 'null'); } catch { return null; } };
const sauverPlan = (p) => { const o = otes(); if (p) { p.m = new Date().toISOString(); o.plan = null; localStorage.setItem(CLE_PLAN, JSON.stringify(p)); } else { if (localStorage.getItem(CLE_PLAN)) o.plan = new Date().toISOString(); localStorage.removeItem(CLE_PLAN); } sauverOtes(o); planifierSynchro(); };
const jourISO = (d = new Date()) => d.toLocaleDateString('fr-CA');
const ajouterJours = (iso, n) => { const [a, m, j] = iso.split('-').map(Number); return jourISO(new Date(a, m - 1, j + n)); };
const ecartJours = (a, b) => { const [x, y, z] = a.split('-').map(Number), [u, v, w] = b.split('-').map(Number); return Math.round((new Date(u, v - 1, w) - new Date(x, y - 1, z)) / 864e5); };
const cleChap = (code, c) => `${code}.${c}`;
const OBJECTIFS = [
  { id: 'bible', titre: 'Toute la Bible', sous: 'De la Genèse à l’Apocalypse', ico: ic('bible', 28), livres: () => LIVRES.filter((l) => l.groupe !== 'dc').map((l) => l.code) },
  { id: 'nt', titre: 'Le Nouveau Testament', sous: 'De Matthieu à l’Apocalypse', ico: ic('nt', 28), livres: () => LIVRES.filter((l) => l.groupe === 'nt').map((l) => l.code) },
  { id: 'at', titre: 'L’Ancien Testament', sous: 'De la Genèse à Malachie', ico: ic('at', 28), livres: () => LIVRES.filter((l) => l.groupe === 'at').map((l) => l.code) },
  { id: 'evangiles', titre: 'Les quatre Évangiles', sous: 'Matthieu, Marc, Luc et Jean', ico: ic('evangiles', 28), livres: () => ['MAT', 'MRK', 'LUK', 'JHN'] },
  { id: 'sagesse', titre: 'Psaumes et Proverbes', sous: 'La prière et la sagesse', ico: ic('sagesse', 28), livres: () => ['PSA', 'PRO'] },
  { id: 'choix', titre: 'Mes livres', sous: 'Un ou plusieurs livres au choix', ico: ic('choix', 28), livres: () => [] },
];
const DUREES = [[30, '30 jours'], [60, '2 mois'], [90, '3 mois'], [180, '6 mois'], [365, '1 an']];
const versetsDe = (code, c) => PAR_V.lsg.livres[code]?.[c - 1] ?? PAR_V.jnd.livres[code]?.[c - 1] ?? 25;
const chapitresDe = (codes) => codes.flatMap((code) => Array.from({ length: (PAR_V.lsg.livres[code] ?? PAR_V.jnd.livres[code] ?? []).length }, (_, i) => ({ code, c: i + 1 })));

// Répartit des chapitres sur n jours, au plus près d'un même nombre de versets par jour
function repartir(chaps, n) {
  if (chaps.length < n) { // moins de chapitres que de jours : on les étale sur toute la période
    const total = chaps.reduce((a, x) => a + versetsDe(x.code, x.c), 0); const jours = Array.from({ length: n }, () => []); let cumul = 0;
    for (const x of chaps) { const v = versetsDe(x.code, x.c); let d = Math.min(n - 1, Math.floor(((cumul + v / 2) / total) * n)); jours[d].push(cleChap(x.code, x.c)); cumul += v; }
    return jours;
  }
  const jours = []; let i = 0;
  let reste = chaps.reduce((a, x) => a + versetsDe(x.code, x.c), 0);
  for (let d = 0; d < n; d++) {
    const joursRestants = n - d;
    const cible = reste / joursRestants; const jour = []; let somme = 0;
    while (i < chaps.length) {
      const v = versetsDe(chaps[i].code, chaps[i].c);
      if (jour.length) {
        if (chaps.length - i <= joursRestants - 1) break; // garder au moins un chapitre pour chaque jour qui reste
        if (Math.abs(somme + v - cible) > Math.abs(somme - cible)) break;
      }
      jour.push(cleChap(chaps[i].code, chaps[i].c)); somme += v; reste -= v; i++;
    }
    jours.push(jour);
  }
  while (i < chaps.length) jours[jours.length - 1].push(cleChap(chaps[i].code, chaps[i++].c));
  return jours;
}
// Version « un peu d'Ancien et de Nouveau Testament chaque jour »
function repartirMele(codes, n) {
  const at = chapitresDe(codes.filter((c) => livreDe(c)?.groupe === 'at')), nt = chapitresDe(codes.filter((c) => livreDe(c)?.groupe !== 'at'));
  if (!at.length || !nt.length) return repartir(chapitresDe(codes), n);
  const a = repartir(at, n), b = repartir(nt, n);
  return a.map((j, k) => [...j, ...(b[k] ?? [])]);
}
const minutesLecture = (jour) => Math.max(1, Math.round(jour.reduce((s, k) => { const [code, c] = k.split('.'); return s + versetsDe(code, +c); }, 0) * 25 / 200));
const nomChap = (k) => { const [code, c] = k.split('.'); return `${livreDe(code)?.nom ?? code} ${c}`; };
const resumeJour = (jour) => {
  if (!jour?.length) return 'Repos';
  const [d, f] = [jour[0], jour[jour.length - 1]]; const [cd, nd] = d.split('.'), [cf, nf] = f.split('.');
  if (jour.length === 1) return nomChap(d);
  if (cd === cf) return `${livreDe(cd)?.nom ?? cd} ${nd}–${nf}`;
  return jour.length > 3 ? `${nomChap(d)} → ${nomChap(f)}` : jour.map(nomChap).join(', ');
};
function etatPlan(p) {
  const n = p.jours.length; const auj = Math.min(n, Math.max(1, ecartJours(p.debut, jourISO()) + 1));
  const fait = (j) => p.jours[j - 1].every((k) => p.lus[k]);
  let retard = 0; for (let j = 1; j < auj; j++) if (!fait(j)) retard++;
  const total = p.jours.flat().length, lus = p.jours.flat().filter((k) => p.lus[k]).length;
  let serie = 0; for (let j = fait(auj) ? auj : auj - 1; j >= 1; j--) { if (!p.jours[j - 1].length) continue; if (!fait(j)) break; serie++; }
  const premierAFaire = (() => { for (let j = 1; j <= n; j++) if (!fait(j)) return j; return null; })();
  return { n, auj, retard, total, lus, pct: total ? (lus && lus / total < 0.1 ? Math.round((lus / total) * 1000) / 10 : Math.round((lus / total) * 100)) : 0, serie, fait, premierAFaire, fini: lus === total, avance: ecartJours(p.debut, jourISO()) < 0 };
}

async function pagePlan(rest) {
  if (rest[0] === 'nouveau') return assistantPlan();
  const p = planActif();
  if (!p) return accueilPlan();
  const e = etatPlan(p); const jourVu = Math.min(e.n, Math.max(1, +rest[0] || (e.premierAFaire && e.premierAFaire < e.auj ? e.auj : e.auj)));
  const jour = p.jours[jourVu - 1] ?? [];
  const anneau = (pct) => `<svg class="anneau" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" class="fond"/><circle cx="60" cy="60" r="52" class="val" style="stroke-dasharray:${(pct / 100) * 326.7} 326.7"/></svg>`;
  const dateJour = ajouterJours(p.debut, jourVu - 1);
  app.innerHTML = `<div class="page plan">
    <header class="plan-tete">
      <div class="plan-anneau">${anneau(e.pct)}<div><b>${String(e.pct).replace(".", ",")} %</b><small>${e.lus}/${e.total} chap.</small></div></div>
      <div class="plan-titre"><span class="surtitre">Mon plan de lecture</span><h1>${esc(p.titre)}</h1>
        <p>${esc(PAR_V[p.version]?.nom ?? '')} · ${e.n} jours · ${e.serie ? `<span class="serie">🔥 ${e.serie} jour${e.serie > 1 ? 's' : ''} d’affilée</span>` : 'jusqu’au ' + dateFr(ajouterJours(p.debut, e.n - 1))}</p></div>
    </header>
    ${e.fini ? `<div class="plan-alerte fini"><b>Plan terminé. Gloire à Dieu !</b><span>Vous avez lu ${e.total} chapitres.</span><a class="btn btn-braise" href="#/plan/nouveau">Commencer un nouveau plan</a></div>` : ''}
    ${!e.fini && e.retard ? `<div class="plan-alerte"><b>${e.retard} jour${e.retard > 1 ? 's' : ''} en retard</b><span>Pas de souci : reprenez où vous en êtes, ou étalez le reste sur les jours qui restent.</span>
      <div class="plan-alerte-btns"><a class="btn" href="#/plan/${e.premierAFaire}">Reprendre au jour ${e.premierAFaire}</a><button class="btn" id="p-recalc">Recalculer la suite</button></div></div>` : ''}
    <section class="plan-jour">
      <div class="plan-jour-tete">
        <a class="ico-btn" href="#/plan/${Math.max(1, jourVu - 1)}" aria-label="Jour précédent"${jourVu <= 1 ? ' aria-disabled="true" tabindex="-1"' : ''}>${ICO.g}</a>
        <div><b>${jourVu === e.auj ? 'Aujourd’hui' : `Jour ${jourVu}`}</b><small>Jour ${jourVu} sur ${e.n} · ${dateFr(dateJour)}</small></div>
        <a class="ico-btn" href="#/plan/${Math.min(e.n, jourVu + 1)}" aria-label="Jour suivant"${jourVu >= e.n ? ' aria-disabled="true" tabindex="-1"' : ''}>${ICO.d}</a>
      </div>
      <p class="plan-resume">${esc(resumeJour(jour))} <span>· environ ${minutesLecture(jour)} min</span></p>
      <ul class="plan-chaps">${jour.map((k) => { const [code, c] = k.split('.'); return `<li class="${p.lus[k] ? 'lu' : ''}">
        <button class="coche" data-coche="${k}" aria-pressed="${!!p.lus[k]}" aria-label="${p.lus[k] ? 'Lu' : 'Marquer comme lu'} : ${esc(nomChap(k))}"><svg viewBox="0 0 24 24"><path d="m6 12.5 4 4 8-9"/></svg></button>
        <a href="#/bible/${p.version}/${code}/${c}" data-lire="${k}">${esc(nomChap(k))}<small>${versetsDe(code, +c)} versets</small></a></li>`; }).join('')}</ul>
      ${jour.length ? `<div class="plan-actions">
        <button class="btn btn-braise" id="p-lire">${jour.every((k) => p.lus[k]) ? 'Relire' : jour.some((k) => p.lus[k]) ? 'Continuer la lecture' : 'Commencer la lecture'}</button>
        <button class="btn bascule-audio" id="p-audio" aria-pressed="${!!p.audio}">${ICO.casque}<span>${p.audio ? 'Audio activé' : 'Audio'}</span></button></div>` : '<p class="plan-repos">Jour de repos.</p>'}
    </section>
    <section class="plan-semaine"><h2>Les jours suivants</h2>
      <ol>${Array.from({ length: Math.min(7, e.n - jourVu) }, (_, i) => jourVu + i + 1).map((j) => `<li><a href="#/plan/${j}"><span class="num">${j}</span><span>${esc(resumeJour(p.jours[j - 1]))}<small>${dateFr(ajouterJours(p.debut, j - 1))}</small></span>${e.fait(j) ? '<i>✓</i>' : ''}</a></li>`).join('') || '<li class="vide">C’est le dernier jour du plan.</li>'}</ol>
    </section>
    <section class="plan-grille"><h2>Tout le plan</h2><div class="cases">${p.jours.map((_, k) => `<a href="#/plan/${k + 1}" class="${e.fait(k + 1) ? 'faite' : k + 1 < e.auj ? 'manquee' : ''}${k + 1 === e.auj ? ' auj' : ''}${k + 1 === jourVu ? ' vue' : ''}" aria-label="Jour ${k + 1}">${k + 1}</a>`).join('')}</div></section>
    <section class="plan-reglages"><h2>Réglages du plan</h2>
      <button class="ligne-menu" id="p-version"><span class="pastille-ico">${ic('versions')}</span><span><b>Version</b><small>${esc(PAR_V[p.version]?.nom ?? '')}</small></span></button>
      <a class="ligne-menu" href="#/plan/nouveau"><span class="pastille-ico">${ic('plus')}</span><span><b>Nouveau plan</b><small>Remplace le plan actuel</small></span></a>
      <button class="ligne-menu danger" id="p-suppr"><span class="pastille-ico">${ic('arreter')}</span><span><b>Arrêter ce plan</b><small>Efface la progression sur cet appareil</small></span></button>
      <p class="note-locale">Votre plan est gardé sur cet appareil. Avec les comptes, il vous suivra partout.</p>
    </section>
  </div>`;
  $$('[data-coche]').forEach((b) => (b.onclick = () => { const k = b.dataset.coche; const q = planActif(); if (q.lus[k]) delete q.lus[k]; else q.lus[k] = jourISO(); sauverPlan(q); pagePlan([String(jourVu)]); }));
  $$('[data-lire]').forEach((a) => (a.onclick = () => { sessionStorage.setItem('umb-plan-jour', jourVu); }));
  $('#p-lire') && ($('#p-lire').onclick = () => { const k = jour.find((x) => !p.lus[x]) ?? jour[0]; const [code, c] = k.split('.'); sessionStorage.setItem('umb-plan-jour', jourVu); if (p.audio) sessionStorage.setItem('umb-plan-audio', '1'); aller(`#/bible/${p.version}/${code}/${c}`); });
  $('#p-audio') && ($('#p-audio').onclick = () => { const q = planActif(); q.audio = !q.audio; sauverPlan(q); toast(q.audio ? 'L’audio accompagnera votre lecture' : 'Audio désactivé'); pagePlan([String(jourVu)]); });
  $('#p-recalc') && ($('#p-recalc').onclick = () => {
    const q = planActif(); const restants = q.jours.flat().filter((k) => !q.lus[k]); const nbJours = Math.max(1, e.n - e.auj + 1);
    const faits = q.jours.slice(0, e.auj - 1).map((j) => j.filter((k) => q.lus[k]));
    const ch = restants.map((k) => { const [code, c] = k.split('.'); return { code, c: +c }; });
    q.jours = [...faits, ...repartir(ch, nbJours)]; sauverPlan(q); toast('La suite du plan est recalculée'); pagePlan([String(e.auj)]);
  });
  $('#p-version').onclick = () => choisirVersionPlan((v) => { const q = planActif(); q.version = v; sauverPlan(q); pagePlan([String(jourVu)]); });
  $('#p-suppr').onclick = () => {
    const f = ouvrirFeuille(`<div class="feuille-tete"><h2>Arrêter ce plan ?</h2><button class="ico-btn" id="s-x" aria-label="Fermer">${ICO.x}</button></div>
      <div class="feuille-corps"><p>La progression de « ${esc(p.titre)} » sera effacée de cet appareil. Cette action ne peut pas être annulée.</p>
      <div class="plan-actions"><button class="btn" id="s-non">Garder mon plan</button><button class="btn btn-danger" id="s-oui">Arrêter le plan</button></div></div>`);
    $('#s-x', f).onclick = $('#s-non', f).onclick = fermerFeuille;
    $('#s-oui', f).onclick = () => { sauverPlan(null); fermerFeuille(); toast('Plan arrêté'); aller('#/plan'); };
  };
}
function accueilPlan() {
  app.innerHTML = `<div class="page plan plan-vide">
    <span class="surtitre">Plan de lecture</span>
    <h1 class="h2">Lisez toute la Bible, <span class="or">à votre rythme.</span></h1>
    <p class="chapo">Choisissez ce que vous voulez lire, en combien de temps et dans quelle version. Chaque jour, votre lecture vous attend, avec l’audio si vous le souhaitez.</p>
    <a class="btn btn-braise grand-btn" href="#/plan/nouveau">Créer mon plan</a>
    <ul class="plan-atouts"><li><b>Sur mesure</b><span>De 30 jours à 1 an, toute la Bible ou quelques livres.</span></li><li><b>Équilibré</b><span>Des portions de même longueur, calculées verset par verset.</span></li><li><b>Avec l’audio</b><span>Écoutez la lecture du jour en même temps.</span></li><li><b>Bienveillant</b><span>Un retard ? Le plan se recalcule en un geste.</span></li></ul>
  </div>`;
}
function choisirVersionPlan(choisir) {
  const liste = VERSIONS.filter((v) => !v.original && !v.direct);
  const f = ouvrirFeuille(`<div class="feuille-tete"><h2>Version du plan</h2><button class="ico-btn" id="vp-x" aria-label="Fermer">${ICO.x}</button></div>
    <div class="feuille-corps menu-plus">${liste.map((v) => `<button class="ligne-menu" data-vp="${v.id}"><span class="pastille-ico">${esc(v.court)}</span><span><b>${esc(v.nom)}</b><small>${esc(v.famille)} · ${v.annee} · ${Object.keys(v.livres).length} livres</small></span></button>`).join('')}
    ${PAR_V.bds ? '<p class="note-locale">La Bible du Semeur rejoindra les plans dès l’accord de Biblica.</p>' : ''}</div>`);
  $('#vp-x', f).onclick = fermerFeuille;
  $$('[data-vp]', f).forEach((b) => (b.onclick = () => { fermerFeuille(); choisir(b.dataset.vp); }));
}

// Assistant : objectif → durée → version → audio
function assistantPlan() {
  const brouillon = { etape: 1, objectif: null, livres: [], jours: 365, fin: null, mele: true, version: PAR_V[pref.v] && !PAR_V[pref.v].direct && !PAR_V[pref.v].original ? pref.v : 'lsg', audio: false, debut: jourISO() };
  const codes = () => (brouillon.objectif === 'choix' ? brouillon.livres : OBJECTIFS.find((o) => o.id === brouillon.objectif)?.livres() ?? []);
  const versionsOk = () => VERSIONS.filter((v) => !v.original && !v.direct && codes().every((c) => v.livres[c]));
  const portions = () => (brouillon.mele && brouillon.objectif === 'bible' ? repartirMele(codes(), brouillon.jours) : repartir(chapitresDe(codes()), brouillon.jours));
  const dessiner = () => {
    const b = brouillon; const nbChap = chapitresDe(codes()).length;
    const parJour = nbChap ? (nbChap / b.jours) : 0;
    const etapes = ['Objectif', 'Durée', 'Version', 'Audio'];
    let corps = '';
    if (b.etape === 1) corps = `<h1>Que voulez-vous lire ?</h1>
      <div class="choix-grille">${OBJECTIFS.map((o) => `<button class="choix-carte${b.objectif === o.id ? ' actif' : ''}" data-obj="${o.id}"><span class="ico">${o.ico}</span><b>${o.titre}</b><small>${o.sous}</small></button>`).join('')}</div>
      ${b.objectif === 'choix' ? `<div class="livres-choix">${['at', 'nt'].map((g) => `<h3>${g === 'at' ? 'Ancien Testament' : 'Nouveau Testament'}</h3><div>${LIVRES.filter((l) => l.groupe === g).map((l) => `<button data-livre="${l.code}" aria-pressed="${b.livres.includes(l.code)}">${esc(l.nom)}</button>`).join('')}</div>`).join('')}</div>` : ''}`;
    if (b.etape === 2) corps = `<h1>En combien de temps ?</h1>
      <div class="choix-grille duree">${DUREES.map(([j, t]) => `<button class="choix-carte${b.jours === j && !b.fin ? ' actif' : ''}" data-jours="${j}"><b>${t}</b><small>${nbChap ? `${(nbChap / j < 1 ? (nbChap / j).toFixed(1) : Math.round((nbChap / j) * 10) / 10).toString().replace('.', ',')} chap./jour` : ''}</small></button>`).join('')}</div>
      <label class="champ-date"><span>Ou choisissez une date de fin</span><input type="date" id="w-fin" min="${ajouterJours(b.debut, 6)}" value="${b.fin ?? ''}"></label>
      <label class="champ-date"><span>Date de début</span><input type="date" id="w-debut" value="${b.debut}"></label>
      ${b.objectif === 'bible' ? `<label class="interrupteur"><input type="checkbox" id="w-mele" ${b.mele ? 'checked' : ''}><span><b>Un peu d’Ancien et de Nouveau Testament chaque jour</b><small>Sinon, la Bible se lit dans l’ordre, de la Genèse à l’Apocalypse.</small></span></label>` : ''}
      <p class="estimation">≈ <b>${minutesLecture(portions()[0] ?? [])} min</b> de lecture par jour · ${nbChap} chapitres en ${b.jours} jours</p>`;
    if (b.etape === 3) corps = `<h1>Dans quelle version ?</h1>
      <div class="menu-plus">${versionsOk().map((v) => `<button class="ligne-menu${b.version === v.id ? ' choisie' : ''}" data-ver="${v.id}"><span class="pastille-ico">${esc(v.court)}</span><span><b>${esc(v.nom)}</b><small>${esc(v.famille)} · ${v.annee}</small></span></button>`).join('')}</div>
      ${PAR_V.bds ? '<p class="note-locale">La Bible du Semeur rejoindra les plans dès l’accord de Biblica.</p>' : ''}`;
    if (b.etape === 4) {
      const avecAudio = codes().filter((c) => (AUDIOS ?? []).some((a) => a.livres[c])).length;
      corps = `<h1>Voulez-vous écouter en même temps ?</h1>
      <div class="choix-grille duree"><button class="choix-carte${b.audio ? ' actif' : ''}" data-audio="1"><span class="ico">${ic('casque', 28)}</span><b>Oui, avec l’audio</b><small>La lecture du jour démarre toute seule</small></button><button class="choix-carte${!b.audio ? ' actif' : ''}" data-audio="0"><span class="ico">${ic('livre', 28)}</span><b>Non, je lis</b><small>Vous pourrez l’activer plus tard</small></button></div>
      ${AUDIOS && avecAudio < codes().length ? `<p class="note-locale">L’audio existe aujourd’hui pour ${avecAudio} des ${codes().length} livres choisis (le Nouveau Testament en Segond). D’autres lectures arrivent.</p>` : ''}
      <div class="recap"><h3>Votre plan</h3><p><b>${esc(titrePlan())}</b><br>${b.jours} jours, du ${dateFr(b.debut)} au ${dateFr(ajouterJours(b.debut, b.jours - 1))}<br>${esc(PAR_V[b.version]?.nom ?? '')} · environ ${minutesLecture(portions()[0] ?? [])} min par jour</p></div>`;
    }
    const peutSuivre = b.etape === 1 ? codes().length > 0 : b.etape === 3 ? versionsOk().some((v) => v.id === b.version) : true;
    app.innerHTML = `<div class="page plan assistant">
      <div class="assistant-tete"><button class="ico-btn" id="w-retour" aria-label="${b.etape === 1 ? 'Annuler' : 'Étape précédente'}">${b.etape === 1 ? ICO.x : ICO.g}</button>
        <ol class="etapes-points">${etapes.map((t, i) => `<li class="${i + 1 < b.etape ? 'faite' : i + 1 === b.etape ? 'en-cours' : ''}"><span>${t}</span></li>`).join('')}</ol></div>
      <div class="assistant-corps">${corps}</div>
      <div class="assistant-pied"><button class="btn btn-braise" id="w-suivant" ${peutSuivre ? '' : 'disabled'}>${b.etape === 4 ? 'Créer mon plan' : 'Continuer'}</button></div>
    </div>`;
    $('#w-retour').onclick = () => { if (b.etape === 1) history.length > 1 ? history.back() : aller('#/plan'); else { b.etape--; dessiner(); } };
    $('#w-suivant').onclick = () => {
      if (b.etape < 4) { if (b.etape === 2 && !versionsOk().some((v) => v.id === b.version)) b.version = versionsOk()[0]?.id ?? 'lsg'; b.etape++; dessiner(); window.scrollTo(0, 0); return; }
      const plan = { titre: titrePlan(), objectif: b.objectif, livres: codes(), debut: b.debut, version: b.version, audio: b.audio, jours: portions(), lus: {}, cree: jourISO() };
      sauverPlan(plan); toast('Votre plan est prêt'); aller('#/plan');
    };
    $$('[data-obj]').forEach((x) => (x.onclick = () => { b.objectif = x.dataset.obj; dessiner(); }));
    $$('[data-livre]').forEach((x) => (x.onclick = () => { const c = x.dataset.livre; b.livres = b.livres.includes(c) ? b.livres.filter((y) => y !== c) : LIVRES.map((l) => l.code).filter((y) => y === c || b.livres.includes(y)); dessiner(); }));
    $$('[data-jours]').forEach((x) => (x.onclick = () => { b.jours = +x.dataset.jours; b.fin = null; dessiner(); }));
    $('#w-fin') && ($('#w-fin').onchange = (ev) => { if (!ev.target.value) return; b.fin = ev.target.value; b.jours = Math.max(7, ecartJours(b.debut, b.fin) + 1); dessiner(); });
    $('#w-debut') && ($('#w-debut').onchange = (ev) => { if (!ev.target.value) return; b.debut = ev.target.value; if (b.fin) b.jours = Math.max(7, ecartJours(b.debut, b.fin) + 1); dessiner(); });
    $('#w-mele') && ($('#w-mele').onchange = (ev) => { b.mele = ev.target.checked; dessiner(); });
    $$('[data-ver]').forEach((x) => (x.onclick = () => { b.version = x.dataset.ver; dessiner(); }));
    $$('[data-audio]').forEach((x) => (x.onclick = () => { b.audio = x.dataset.audio === '1'; dessiner(); }));
  };
  const titrePlan = () => { const o = OBJECTIFS.find((x) => x.id === brouillon.objectif); if (brouillon.objectif !== 'choix') return `${o?.titre ?? 'Plan'} en ${DUREES.find(([j]) => j === brouillon.jours)?.[1] ?? brouillon.jours + ' jours'}`; const l = brouillon.livres; return l.length === 1 ? `${livreDe(l[0]).nom} en ${brouillon.jours} jours` : `${l.length} livres en ${brouillon.jours} jours`; };
  audiosFR().then(() => { if (brouillon.etape === 4) dessiner(); });
  dessiner();
}

// Dans le lecteur : un bandeau quand le chapitre fait partie du plan
function bandeauPlan() {
  $('.bandeau-plan')?.remove();
  const p = planActif(); if (!p || !LEC) return;
  const k = cleChap(LEC.code, LEC.c);
  const idx = p.jours.findIndex((j) => j.includes(k)); if (idx < 0) return;
  const jour = p.jours[idx]; const pos = jour.indexOf(k); const suivant = jour.slice(pos + 1).find((x) => !p.lus[x]) ?? jour[pos + 1];
  const b = document.createElement('div'); b.className = 'bandeau-plan';
  const dessiner = () => {
    const lu = !!planActif().lus[k];
    b.innerHTML = `<a href="#/plan/${idx + 1}" class="bp-info"><small>Plan · jour ${idx + 1}</small><b>Chapitre ${pos + 1} sur ${jour.length}</b></a>
      <button class="btn ${lu ? '' : 'btn-braise'}" id="bp-lu">${lu ? '✓ Lu' : 'J’ai lu ce chapitre'}</button>`;
    $('#bp-lu', b).onclick = () => {
      const q = planActif(); if (q.lus[k]) delete q.lus[k]; else q.lus[k] = jourISO(); sauverPlan(q);
      if (q.lus[k] && suivant) { const [code, c] = suivant.split('.'); toast('Chapitre lu'); aller(`#/bible/${LEC.v}/${code}/${c}`); }
      else if (q.lus[k] && jour.every((x) => q.lus[x])) { toast('Lecture du jour terminée'); aller(`#/plan/${idx + 1}`); }
      else dessiner();
    };
  };
  dessiner();
  $('.page-texte')?.append(b);
  if (sessionStorage.getItem('umb-plan-audio') && p.audio) { sessionStorage.removeItem('umb-plan-audio'); audiosFR().then(() => { const ok = audiosPour(LEC.code, LEC.c).some((r) => r.bible_ids?.includes(YV_ID[LEC.v])); if (ok) ecouter(LEC.code, LEC.c, {}); else toast(`Pas encore d’audio de la ${PAR_V[LEC.v]?.nom ?? 'version'} pour ce livre`); }); }
}

function cartePlanAccueil() {
  const p = planActif(); const c = document.createElement('a'); c.className = 'carte-plan-accueil';
  if (p) { const e = etatPlan(p); const j = e.premierAFaire && e.premierAFaire < e.auj ? e.premierAFaire : e.auj; c.href = '#/plan';
    c.innerHTML = `<span class="cpa-ico">${Math.round(e.pct)}%</span><span><small>Mon plan · jour ${j} sur ${e.n}</small><b>${esc(resumeJour(p.jours[j - 1]))}</b></span><i>${e.fini ? 'Terminé' : 'Lire'}</i>`; }
  else { c.href = '#/plan/nouveau'; c.innerHTML = '<span class="cpa-ico">' + ic('plan', 26) + '</span><span><small>Plan de lecture</small><b>Lisez la Bible à votre rythme</b></span><i>Créer</i>'; }
  ($('.chiffres') ?? $('.heros'))?.after(c);
}

// ======================================================================
// MÉDITATION GUIDÉE ET CARNET
// ======================================================================
const CLE_CARNET = 'umb-carnet';
const carnet = () => { try { return JSON.parse(localStorage.getItem(CLE_CARNET) || '[]'); } catch { return []; } };
const sauverCarnet = (l) => { const o = otes(); o.carnet ??= {}; marquerListe(lireStock(CLE_CARNET, []), l, o.carnet); sauverOtes(o); localStorage.setItem(CLE_CARNET, JSON.stringify(l)); planifierSynchro(); };
const majEntree = (id, f) => { const l = carnet(); const e = l.find((x) => x.id === id); if (e) { f(e); sauverCarnet(l); } return e; };
function idbMed() {
  return new Promise((ok, ko) => { const r = indexedDB.open('umb-meditation', 1); r.onupgradeneeded = () => r.result.createObjectStore('audio'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
}
async function idbFaire(mode, f) {
  const db = await idbMed();
  return new Promise((ok, ko) => { const t = db.transaction('audio', mode); const req = f(t.objectStore('audio')); t.oncomplete = () => ok(req?.result); t.onerror = () => ko(t.error); });
}
const audioMettre = (id, blob) => idbFaire('readwrite', (s) => s.put(blob, id));
const audioLire = (id) => idbFaire('readonly', (s) => s.get(id));
const audioOter = (id) => idbFaire('readwrite', (s) => s.delete(id));

const MED_ETAPES = [
  { id: 'poser', titre: 'Se poser', part: 0.08, consigne: 'Installe-toi. Respire lentement. Laisse le bruit de la journée retomber.' },
  { id: 'lire', titre: 'Lire lentement', part: 0.15, consigne: 'Lis le passage à voix basse, deux fois. Ne cherche rien encore : écoute.' },
  { id: 'contexte', titre: 'Le contexte', part: 0.12, consigne: 'Regarde autour du passage.', questions: ['Qui parle, et à qui ?', 'Que se passe-t-il juste avant ?'] },
  { id: 'mot', titre: 'Un mot', part: 0.15, consigne: 'Quel mot retient ton attention ? Touche-le.', apres: 'Répète-le doucement. Pourquoi celui-là, aujourd’hui ?' },
  { id: 'questions', titre: 'Creuser', part: 0.25, consigne: 'Laisse chaque question descendre.', questions: ['Que me dit ce texte sur Dieu ?', 'Que me dit-il sur moi ?', 'Y a-t-il une promesse à recevoir, un ordre à suivre, quelque chose à laisser ?', 'Qu’est-ce que l’Esprit veut me montrer aujourd’hui ?'] },
  { id: 'prier', titre: 'Répondre à Dieu', part: 0.17, consigne: 'Parle-lui de ce que tu as reçu. Écris ou enregistre ta prière.' },
  { id: 'garder', titre: 'Garder', part: 0.08, consigne: 'En une phrase : ce que j’emporte aujourd’hui.' },
];
const MED_SUGG = [
  ['PSA', 23, [1, 2, 3], 'Le berger'], ['MAT', 11, [28, 29, 30], 'Le repos'], ['ISA', 40, [29, 30, 31], 'La force'], ['JHN', 15, [4, 5], 'Demeurer'],
  ['PHP', 4, [6, 7], 'La paix'], ['LAM', 3, [22, 23], 'Chaque matin'], ['ROM', 8, [38, 39], 'Rien ne nous sépare'], ['PSA', 46, [10], 'Arrête-toi'],
];
const ICO_MED = {
  micro: '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  note: '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h10l4 4v12H5z M15 4v4h4 M8.5 12h7M8.5 15.5h5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg>',
  son: '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path class="ondes" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  suiv: '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5.5v13l9-6.5z M17 5.5v13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg>',
};
const versionMed = (v, code) => (v && PAR_V[v] && !PAR_V[v].direct && !PAR_V[v].original && PAR_V[v].livres[code] ? v : versionLecture(code));
const lienMed = (v, code, c, vs) => `#/meditation/${v}/${code}/${c}/${vs[0]}${vs.length > 1 ? '-' + vs[vs.length - 1] : ''}`;
const dureeTxt = (s) => (s < 60 ? `${Math.round(s)} s` : `${Math.round(s / 60)} min`);

async function pageMeditation(rest) {
  if (rest[0] === 'carnet') return rest[1] ? pageEntreeCarnet(rest[1]) : pageCarnet();
  if (rest[0] === 'theme') return pageThemeMed(rest[1]);
  if (rest.length >= 4) return preparerMeditation(rest);
  const l = carnet();
  app.innerHTML = `<div class="page med-accueil">
    <span class="surtitre">Méditation guidée</span>
    <h1 class="h2">Méditer, c’est <span class="or">laisser un verset descendre.</span></h1>
    <p class="chapo">Un passage au centre, le reste qui s’efface, une musique douce. Sept étapes pour lire, s’arrêter sur un mot, se poser les bonnes questions, puis répondre à Dieu. Vos notes et vos prières enregistrées restent sur cet appareil. <a href="#/confidentialite">En savoir plus</a></p>
    <ol class="med-etapes">${MED_ETAPES.map((e, i) => `<li><span>${i + 1}</span><b>${e.titre}</b></li>`).join('')}</ol>
    <h2 class="med-h">Chercher un verset</h2>
    <div class="chercheur med-chercheur"><form class="cv-champ" role="search">${ICO.loupe}<input name="q" placeholder="Jean 3.16, ou les mots du verset" aria-label="Chercher le verset à méditer" autocomplete="off" enterkeyhint="search"></form><div class="cv-liste" aria-live="polite"></div></div>
    <h2 class="med-h">Ou choisir un thème <small>${MED_THEMES.length} thèmes · ${MED_THEMES.reduce((x, t) => x + t.passages.length, 0)} passages</small></h2>
    <div class="med-themes">${MED_THEMES.map((t) => `<a class="med-theme-carte" href="#/meditation/theme/${t.id}"><span class="med-theme-ill">${dessin(t.ico)}</span><b>${esc(t.titre)}</b><small>${esc(t.sous)}</small><em>${t.passages.length} passages</em></a>`).join('')}</div>
    <p class="med-astuce">Ou dans la Bible : touchez un ou plusieurs versets, puis <b>Méditer</b>.</p>
    <h2 class="med-h">Mon carnet <small>${l.length ? `${l.length} méditation${l.length > 1 ? 's' : ''}` : ''}</small></h2>
    ${l.length ? `<div class="med-liste">${l.slice(0, 6).map(ligneCarnet).join('')}</div>${l.length > 6 ? '<a class="lien-fleche" href="#/meditation/carnet">Tout le carnet →</a>' : ''}` : '<p class="med-vide">Vos méditations apparaîtront ici.</p>'}
  </div>`;
  const zone = $('.med-chercheur'); const mediter = (x) => x && aller(lienMed(versionMed(pref.v, x.code), x.code, x.c, x.vs));
  const ch = brancherChercheur(zone, { choisir: mediter });
  $('form', zone).onsubmit = async (e) => { e.preventDefault(); await ch.lancer(); $('input', zone).blur(); };
}
const ligneCarnet = (e) => `<a class="med-ligne" href="#/meditation/carnet/${e.id}"><span class="med-date">${dateFr(e.date)}</span><b>${esc(e.ref)}</b><small>${esc(e.garde || e.mot ? (e.garde || `« ${e.mot} »`) : 'Sans note')}${e.audios?.length ? ` · ${e.audios.length} enregistrement${e.audios.length > 1 ? 's' : ''}` : ''}</small></a>`;
function pageCarnet() {
  const l = carnet();
  app.innerHTML = `<div class="page med-accueil"><a class="lien-retour" href="#/meditation">← Méditation</a>
    <h1 class="h2">Mon carnet</h1><p class="chapo">Tout reste sur cet appareil. Copiez une méditation pour la garder ailleurs.</p>
    ${l.length ? `<div class="med-liste">${l.map(ligneCarnet).join('')}</div>` : '<p class="med-vide">Aucune méditation pour l’instant.</p>'}</div>`;
}
async function pageEntreeCarnet(id) {
  const e = carnet().find((x) => x.id === id);
  if (!e) return pageCarnet();
  const notes = MED_ETAPES.filter((x) => e.notes?.[x.id]?.trim()).map((x) => `<div class="med-note"><small>${x.titre}</small><p>${esc(e.notes[x.id]).replace(/\n/g, '<br>')}</p></div>`).join('');
  app.innerHTML = `<div class="page med-entree"><a class="lien-retour" href="#/meditation/carnet">← Mon carnet</a>
    <span class="surtitre">${dateFr(e.date)} · ${dureeTxt(e.duree || 0)}</span>
    <h1 class="h2">${esc(e.ref)}</h1>
    <blockquote class="med-verset-carnet">${esc(e.texte)}<cite>${esc(PAR_V[e.v]?.nom ?? '')}</cite></blockquote>
    ${e.mot ? `<p class="med-mot-carnet">Le mot : <b>${esc(e.mot)}</b></p>` : ''}
    ${e.garde ? `<div class="med-garde"><small>Ce que j’emporte</small><p>${esc(e.garde)}</p></div>` : ''}
    ${notes}
    <div id="med-audios"></div>
    <div class="med-actions"><a class="btn btn-braise" href="${lienMed(e.v, e.code, e.c, e.vs)}">Méditer à nouveau</a><button class="btn" id="mc-copier">Copier</button><button class="btn" id="mc-suppr">Supprimer</button></div>
  </div>`;
  const zone = $('#med-audios');
  for (const [i, a] of (e.audios ?? []).entries()) {
    const blob = await audioLire(a).catch(() => null); if (!blob) continue;
    zone.insertAdjacentHTML('beforeend', `<div class="med-audio"><small>Prière enregistrée ${i + 1}</small><audio controls preload="metadata" src="${URL.createObjectURL(blob)}"></audio></div>`);
  }
  $('#mc-copier').onclick = () => copier([`${e.ref} — ${dateFr(e.date)}`, `« ${e.texte} »`, e.mot ? `Le mot : ${e.mot}` : '', ...MED_ETAPES.filter((x) => e.notes?.[x.id]?.trim()).map((x) => `${x.titre} : ${e.notes[x.id].trim()}`), e.garde ? `Ce que j’emporte : ${e.garde}` : ''].filter(Boolean).join('\n\n'), 'Méditation copiée');
  $('#mc-suppr').onclick = () => {
    const f = ouvrirFeuille(`<div class="feuille-tete"><h2>Supprimer cette méditation ?</h2></div><div class="feuille-corps"><p>Les notes et les enregistrements de cette méditation seront effacés de cet appareil. Cela ne peut pas être annulé.</p><div class="med-actions"><button class="btn btn-braise" id="ms-oui">Supprimer</button><button class="btn" id="ms-non">Annuler</button></div></div>`);
    $('#ms-non', f).onclick = fermerFeuille;
    $('#ms-oui', f).onclick = async () => { for (const a of e.audios ?? []) await audioOter(a).catch(() => {}); sauverCarnet(carnet().filter((x) => x.id !== id)); fermerFeuille(); toast('Méditation supprimée'); aller('#/meditation/carnet'); };
  };
}

// ---------- Préparation ----------
async function preparerMeditation([v0, code, c0, plage]) {
  const c = +c0; const [a, b] = String(plage).split('-').map(Number); const vs = []; for (let k = a; k <= (b || a); k++) vs.push(k);
  if (!livreDe(code) || !c || !a) return aller('#/meditation');
  const v = versionMed(v0, code);
  pageMeditation([]);
  const f = ouvrirFeuille(`<div class="feuille-tete"><h2>${esc(refTxt(code, c, vs))}</h2><button class="ico-btn" id="mp-x" aria-label="Fermer">${ICO.x}</button></div>
    <div class="feuille-corps"><p class="med-prep-txt">Combien de temps voulez-vous y consacrer ?</p>
    <div class="med-durees">${[5, 10, 15, 20].map((m) => `<button class="choix-carte${m === 10 ? ' actif' : ''}" data-min="${m}"><b>${m} min</b></button>`).join('')}</div>
    <label class="interrupteur"><input type="checkbox" id="mp-musique" checked><span>Musique douce</span></label>
    ${window.SpeechRecognition || window.webkitSpeechRecognition ? `<label class="interrupteur"><input type="checkbox" id="mp-dictee"${pref.dictee ? ' checked' : ''}><span>Écrire mes paroles quand je parle<small>Votre navigateur peut envoyer votre voix à son service de dictée (Google, Apple…). Sinon, elle est seulement enregistrée ici.</small></span></label>` : ''}
    <p class="note-locale">Le téléphone en silencieux, les notifications coupées : c’est votre temps avec Dieu.</p>
    <button class="btn btn-braise grand-btn" id="mp-go">Commencer</button></div>`);
  let minutes = 10;
  $$('[data-min]', f).forEach((x) => (x.onclick = () => { minutes = +x.dataset.min; $$('[data-min]', f).forEach((y) => y.classList.toggle('actif', y === x)); }));
  $('#mp-x', f).onclick = () => { fermerFeuille(); history.replaceState(null, '', versURL('#/meditation')); };
  $('#mp-go', f).onclick = async () => {
    pref.dictee = !!$('#mp-dictee', f)?.checked; sauver();
    const musique = $('#mp-musique', f).checked ? creerMusique() : null; musique?.monter(); fermerFeuille();
    const livre = await livreJSON(v, code, c); const ch = livre[c - 1] ?? [];
    const texte = vs.map((k) => plat(ch[k - 1])).filter(Boolean).join(' ');
    if (!texte) { toast('Passage introuvable'); return; }
    const avant = []; const apres = [];
    for (let k = Math.max(1, a - 3); k < a; k++) if (ch[k - 1]) avant.push(plat(ch[k - 1]));
    for (let k = (b || a) + 1; k <= Math.min(ch.length, (b || a) + 3); k++) if (ch[k - 1]) apres.push(plat(ch[k - 1]));
    lancerMeditation({ v, code, c, vs, texte, avant: avant.join(' '), apres: apres.join(' '), minutes, musique });
  };
}

// ---------- Musique douce (synthétisée dans le navigateur) ----------
function creerMusique() {
  // Morceau de méditation (ElevenLabs Music, 4 min, bouclé sans couture) lu par un élément audio,
  // passé dans Web Audio pour les fondus ; mis en pause (et non baissé) pendant qu'on enregistre sa voix.
  const AC = window.AudioContext || window.webkitAudioContext;
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
  const piste = new Audio('media/meditation.m4a?v=1'); piste.loop = true; piste.preload = 'auto'; piste.setAttribute('playsinline', '');
  let ctx = null, maitre = null, comp = null;
  if (AC) {
    ctx = new AC(); ctx.resume?.();
    comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 2; comp.connect(ctx.destination);
    maitre = ctx.createGain(); maitre.gain.value = 0; maitre.connect(comp);
    try { ctx.createMediaElementSource(piste).connect(maitre); } catch { maitre = null; }
  }
  let volume = 0.85, actif = false, attente = null;
  const viser = (v, tau) => { if (maitre) { maitre.gain.cancelScheduledValues(ctx.currentTime); maitre.gain.setTargetAtTime(v, ctx.currentTime, tau); } else piste.volume = v; };
  const jouer = () => { clearTimeout(attente); ctx?.resume?.(); const p = piste.play(); p?.catch?.(() => {}); };
  const suspendre = (delai) => { clearTimeout(attente); attente = setTimeout(() => piste.pause(), delai); };
  return {
    ctx: ctx ?? { resume() {} }, get volume() { return volume; },
    monter() { actif = true; jouer(); viser(volume, 1.2); },
    couper() { actif = false; viser(0, 0.35); suspendre(1400); },
    baisser(x) { if (!actif) return; if (x > 0.05) { jouer(); viser(volume * x, 0.4); } else { viser(0, 0.12); suspendre(450); } },
    regler(x) { volume = x; if (actif) viser(x, 0.3); },
    cloche() {
      if (!ctx) return; ctx.resume?.(); const t = ctx.currentTime;
      [523.25, 784, 1046.5].forEach((fr, i) => { const o = ctx.createOscillator(); o.frequency.value = fr; const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.12 / (i + 1), t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 4.5); o.connect(g); g.connect(comp); o.start(t); o.stop(t + 4.6); });
    },
    fin() { actif = false; viser(0, 0.8); setTimeout(() => { piste.pause(); piste.removeAttribute('src'); piste.load(); ctx?.close?.(); }, 2600); },
  };
}

// ---------- Séance ----------
let MED = null;
function arreterMeditation() {
  if (!MED) return;
  const m = MED; MED = null;
  clearInterval(m.tic); m.musique?.fin(); m.verrou?.release?.().catch(() => {});
  m.dicteeOn = false; try { m.dictee?.stop(); } catch {}
  if (m.rec && m.rec.state !== 'inactive') m.rec.stop();
  m.el.remove(); document.body.classList.remove('en-meditation');
  const e = carnet().find((x) => x.id === m.id);
  if (e && !e.audios?.length && !Object.values(e.notes ?? {}).some((t) => t.trim()) && !e.garde && !e.mot && (e.duree ?? 0) < 60) sauverCarnet(carnet().filter((x) => x.id !== m.id));
}
function lancerMeditation({ v, code, c, vs, texte, avant, apres, minutes, musique }) {
  arreterMeditation();
  const id = 'm' + Date.now().toString(36);
  const ref = refTxt(code, c, vs);
  sauverCarnet([{ id, date: AUJ, ref, v, code, c, vs, texte, notes: {}, audios: [], duree: 0 }, ...carnet()]);
  const total = minutes * 60;
  const bornes = []; let cumul = 0; for (const e of MED_ETAPES) { bornes.push(cumul); cumul += e.part * total; }
  const mots = texte.split(/\s+/).filter(Boolean);
  const el = document.createElement('div'); el.className = 'meditation'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', `Méditation : ${ref}`);
  el.innerHTML = `<div class="med-fond" aria-hidden="true"><p>${esc(avant)} ${esc(texte)} ${esc(apres)}</p><i class="brume b1"></i><i class="brume b2"></i><i class="brume b3"></i></div>
    <header class="med-haut"><button class="med-ico" id="md-x" aria-label="Terminer">${ICO.x}</button>
      <ol class="med-points">${MED_ETAPES.map((e) => `<li data-p="${e.id}" title="${e.titre}"></li>`).join('')}</ol>
      <span class="med-temps" id="md-temps"></span></header>
    <main class="med-centre">
      <p class="med-etape" id="md-etape"></p>
      <div class="med-souffle" id="md-souffle" aria-hidden="true"><i></i><span></span></div>
      <p class="med-contexte avant" id="md-avant">${esc(avant)}</p>
      <blockquote class="med-verset" id="md-verset">${mots.map((w, i) => `<span data-i="${i}">${esc(w)}</span>`).join(' ')}</blockquote>
      <cite class="med-ref">${esc(ref)} · ${esc(PAR_V[v].court)}</cite>
      <p class="med-contexte apres" id="md-apres">${esc(apres)}</p>
      <p class="med-consigne" id="md-consigne"></p>
      <p class="med-question" id="md-question" aria-live="polite"></p>
      <div class="med-dictee" id="md-dictee" hidden><i></i><span id="md-dictee-txt"></span><button class="med-dictee-stop" id="md-dictee-stop">Arrêter</button></div>
      <div class="med-saisie" id="md-saisie" hidden><textarea id="md-texte" rows="3" placeholder="Écrivez ici…"></textarea></div>
    </main>
    <footer class="med-bas">
      <button class="med-ico" id="md-son" aria-label="Musique" aria-pressed="${!!musique}">${ICO_MED.son}</button>
      <button class="med-ico" id="md-rec" aria-label="Enregistrer ma voix" aria-pressed="false">${ICO_MED.micro}<em id="md-rec-t"></em></button>
      <button class="med-pause" id="md-pause" aria-label="Pause">${ICO.play}</button>
      <button class="med-ico" id="md-carnet" aria-label="Mon carnet">${ICO_MED.note}</button>
      <button class="med-ico" id="md-suiv" aria-label="Étape suivante">${ICO_MED.suiv}</button>
    </footer>
    <section class="med-tiroir" id="md-tiroir" hidden><div class="med-tiroir-tete"><b>Mon carnet</b><button class="med-ico" id="md-tiroir-x" aria-label="Fermer">${ICO.x}</button></div><div id="md-tiroir-corps"></div></section>`;
  el.style.setProperty('--v-taille', texte.length < 140 ? 'clamp(1.5rem, 3.8vw, 2.4rem)' : texte.length < 260 ? 'clamp(1.22rem, 3vw, 2rem)' : 'clamp(1.06rem, 2.4vw, 1.7rem)');
  document.body.append(el); document.body.classList.add('en-meditation');
  MED = { id, el, t: 0, reel: 0, pause: false, etape: -1, musique, rec: null, recDebut: 0 };
  const m = MED;
  m.musique?.monter();
  navigator.wakeLock?.request?.('screen').then((w) => { if (MED === m) m.verrou = w; else w.release(); }).catch(() => {});
  const E = (s) => $(s, el);
  const sauverNote = () => { const et = MED_ETAPES[m.etape]; if (!et) return; const val = E('#md-texte').value; majEntree(id, (x) => { if (et.id === 'garder') x.garde = val.trim(); else x.notes[et.id] = val; }); };
  E('#md-texte').addEventListener('input', sauverNote);
  E('#md-verset').addEventListener('click', (ev) => {
    const s = ev.target.closest('span[data-i]'); if (!s || MED_ETAPES[m.etape]?.id !== 'mot') return;
    $$('.choisi', E('#md-verset')).forEach((x) => x.classList.remove('choisi')); s.classList.add('choisi');
    const mot = s.textContent.replace(/^[«"“(]+|[.,;:!?»"”)]+$/g, '');
    majEntree(id, (x) => (x.mot = mot)); E('#md-question').textContent = MED_ETAPES[m.etape].apres; m.motChoisi = true;
  });
  const allerEtape = (i) => {
    if (m.etape >= 0) sauverNote();
    m.etape = i; const et = MED_ETAPES[i];
    if (!et) return finir();
    if (i > 0 && !E('#md-rec')?.classList.contains('rec')) m.musique?.cloche();
    el.dataset.etape = et.id;
    $$('.med-points li', el).forEach((li, k) => { li.classList.toggle('fait', k < i); li.classList.toggle('actif', k === i); });
    E('#md-etape').textContent = `${i + 1} · ${et.titre}`;
    E('#md-consigne').textContent = et.consigne;
    E('#md-question').textContent = '';
    m.qVue = -1;
    const ecrit = ['contexte', 'mot', 'questions', 'prier', 'garder'].includes(et.id);
    E('#md-saisie').hidden = !ecrit;
    const e = carnet().find((x) => x.id === id);
    E('#md-texte').value = et.id === 'garder' ? e?.garde ?? '' : e?.notes?.[et.id] ?? '';
    E('#md-texte').placeholder = { contexte: 'Ce que je remarque…', mot: 'Pourquoi ce mot…', questions: 'Ce que je reçois…', prier: 'Seigneur…', garder: 'Aujourd’hui, j’emporte…' }[et.id] ?? '';
    if (et.id === 'mot' && e?.mot) { m.motChoisi = true; E('#md-question').textContent = et.apres; }
  };
  const finir = () => {
    sauverNote(); clearInterval(m.tic); m.musique?.cloche(); m.musique?.couper();
    m.dicteeOn = false; try { m.dictee?.stop(); } catch {}
    if (m.rec && m.rec.state !== 'inactive') m.rec.stop();
    majEntree(id, (x) => (x.duree = Math.round(m.reel)));
    el.dataset.etape = 'fin'; E('#md-temps').textContent = '';
    E('.med-centre').innerHTML = `<p class="med-etape">Méditation terminée</p><blockquote class="med-verset fin">${esc(texte)}</blockquote><cite class="med-ref">${esc(ref)}</cite>
      <p class="med-consigne">« Ta parole est une lampe à mes pieds, et une lumière sur mon sentier. » <small>Psaume 119.105</small></p>
      <div class="med-actions"><a class="btn btn-braise" href="#/meditation/carnet/${id}">Voir dans mon carnet</a><button class="btn" id="md-fermer">Fermer</button></div>`;
    E('.med-bas').hidden = true;
    E('#md-fermer').onclick = () => { arreterMeditation(); aller('#/meditation'); };
    E('.med-centre a').addEventListener('click', () => setTimeout(arreterMeditation, 0));
  };
  const majTemps = () => {
    const reste = Math.max(0, total - m.t); E('#md-temps').textContent = `${Math.floor(reste / 60)}:${String(Math.floor(reste % 60)).padStart(2, '0')}`;
    const i = bornes.reduce((acc, bo, k) => (m.t >= bo ? k : acc), 0);
    if (i !== m.etape && i > m.etape) allerEtape(i);
    const et = MED_ETAPES[m.etape]; if (!et) return;
    const dans = m.t - bornes[m.etape]; const long = et.part * total;
    if (et.id === 'lire') { const k = Math.floor((dans / long) * mots.length * 1.6) % (mots.length + 6); $$('#md-verset span', el).forEach((s, j) => s.classList.toggle('lu', j <= k)); }
    if (et.questions && et.id !== 'mot') { const q = Math.min(et.questions.length - 1, Math.floor((dans / long) * et.questions.length)); if (q !== m.qVue) { m.qVue = q; E('#md-question').textContent = et.questions[q]; } }
    if (m.rec?.state === 'recording') { const s = Math.round((performance.now() - m.recDebut) / 1000); E('#md-rec-t').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
    if (m.t >= total) finir();
  };
  let dernier = performance.now();
  m.tic = setInterval(() => { const n = performance.now(); if (!m.pause) { m.t += (n - dernier) / 1000; m.reel += (n - dernier) / 1000; if (Math.round(m.reel * 4) % 60 === 0) majEntree(id, (x) => (x.duree = Math.round(m.reel))); } dernier = n; majTemps(); }, 250);
  allerEtape(0); majTemps();
  E('#md-x').onclick = () => { if (m.etape >= MED_ETAPES.length - 1 || m.reel > 60) finir(); else { arreterMeditation(); history.back(); } };
  E('#md-suiv').onclick = () => { if (m.etape < MED_ETAPES.length - 1) { m.t = bornes[m.etape + 1]; majTemps(); } else finir(); };
  E('#md-pause').onclick = (ev) => { m.pause = !m.pause; ev.currentTarget.classList.toggle('en-pause', m.pause); ev.currentTarget.setAttribute('aria-label', m.pause ? 'Reprendre' : 'Pause'); el.classList.toggle('en-pause', m.pause); if (m.pause) m.musique?.couper(); else m.musique?.monter(); };
  E('#md-son').onclick = (ev) => {
    if (!m.musique) { m.musique = creerMusique(); m.musique?.monter(); ev.currentTarget.setAttribute('aria-pressed', 'true'); return; }
    m.musique.ctx.resume?.();
    const on = ev.currentTarget.getAttribute('aria-pressed') !== 'true'; ev.currentTarget.setAttribute('aria-pressed', on); on ? m.musique.monter() : m.musique.couper(); toast(on ? 'Musique activée' : 'Musique coupée');
  };
  const SR = pref.dictee ? window.SpeechRecognition || window.webkitSpeechRecognition : null; // dictée : seulement si la personne l’a choisie
  const arreterMicro = () => { m.dicteeOn = false; try { m.dictee?.stop(); } catch {} if (m.rec?.state === 'recording') m.rec.stop(); else finMicro(); };
  const finMicro = () => { const b = E('#md-rec'); if (!b) return; b.setAttribute('aria-pressed', 'false'); b.classList.remove('rec'); E('#md-rec-t').textContent = ''; E('#md-dictee').hidden = true; m.musique?.baisser(1); sauverNote(); };
  const ajouterTexte = (txt) => {
    const t = E('#md-texte'); if (!t) return;
    if (E('#md-saisie').hidden) E('#md-saisie').hidden = false;
    t.value = (t.value.trim() ? t.value.trim() + ' ' : '') + txt.trim(); t.dispatchEvent(new Event('input'));
  };
  E('#md-rec').onclick = async (ev) => {
    const b = ev.currentTarget;
    if (b.classList.contains('rec')) return arreterMicro();
    if (!navigator.mediaDevices?.getUserMedia) return toast('Le micro n’est pas disponible sur ce navigateur');
    m.musique?.baisser(0);
    b.setAttribute('aria-pressed', 'true'); b.classList.add('rec'); m.recDebut = performance.now(); m.sansVoix = false;
    E('#md-dictee').hidden = false; E('#md-dictee-txt').textContent = SR ? 'Parlez : vos mots s’écrivent ici.' : 'Enregistrement de votre voix…';
    // a. dictée : les mots s’écrivent dans le carnet
    if (SR) {
      const r = new SR(); r.lang = 'fr-FR'; r.continuous = true; r.interimResults = true; m.dictee = r; m.dicteeOn = true;
      r.onresult = (e2) => { let prov = ''; for (let i = e2.resultIndex; i < e2.results.length; i++) { const res = e2.results[i]; if (res.isFinal) ajouterTexte(res[0].transcript); else prov += res[0].transcript; } E('#md-dictee-txt').textContent = prov || 'Je vous écoute…'; };
      r.onerror = (e2) => { if (e2.error === 'not-allowed' || e2.error === 'service-not-allowed') { m.dicteeOn = false; if (m.sansVoix || !window.MediaRecorder) { finMicro(); toast('Micro refusé : autorisez-le dans les réglages du navigateur'); } else E('#md-dictee-txt').textContent = 'La dictée n’est pas disponible ici : seule votre voix est enregistrée.'; } };
      r.onend = () => { if (m.dicteeOn && MED === m) { try { r.start(); } catch {} } };
      try { r.start(); } catch {}
    }
    // b. enregistrement de la voix, gardé dans le carnet
    if (window.MediaRecorder) {
      let flux; try { flux = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); } catch { flux = null; }
      if (!flux) { m.sansVoix = true; if (!SR || !m.dicteeOn) { finMicro(); toast('Micro refusé : autorisez-le dans les réglages du navigateur'); } return; }
      if (!b.classList.contains('rec')) { flux.getTracks().forEach((t) => t.stop()); return; }
      const morceaux = []; let rec; try { rec = new MediaRecorder(flux); } catch { flux.getTracks().forEach((t) => t.stop()); return; }
      m.rec = rec;
      rec.ondataavailable = (e2) => e2.data.size && morceaux.push(e2.data);
      rec.onstop = async () => {
        flux.getTracks().forEach((t) => t.stop()); finMicro();
        if (!morceaux.length || performance.now() - m.recDebut < 1200) return;
        const aid = `${id}-a${Date.now().toString(36)}`;
        try { await audioMettre(aid, new Blob(morceaux, { type: rec.mimeType || 'audio/webm' })); majEntree(id, (x) => x.audios.push(aid)); toast('Prière gardée dans le carnet : texte et voix'); } catch { toast('Texte gardé ; la voix n’a pas pu être enregistrée sur cet appareil'); }
      };
      rec.start(1000);
    }
  };
  E('#md-carnet').onclick = async () => {
    sauverNote();
    const e = carnet().find((x) => x.id === id); const t = E('#md-tiroir');
    const notes = MED_ETAPES.filter((x) => (x.id === 'garder' ? e.garde : e.notes?.[x.id])?.trim()).map((x) => `<p><small>${x.titre}</small>${esc(x.id === 'garder' ? e.garde : e.notes[x.id])}</p>`).join('');
    E('#md-tiroir-corps').innerHTML = `${e.mot ? `<p><small>Le mot</small>${esc(e.mot)}</p>` : ''}${notes || '<p class="med-vide">Rien d’écrit pour l’instant.</p>'}<div id="md-tiroir-audios"></div>`;
    for (const [i, a] of (e.audios ?? []).entries()) { const blob = await audioLire(a).catch(() => null); if (blob) $('#md-tiroir-audios', el).insertAdjacentHTML('beforeend', `<div class="med-audio"><small>Prière ${i + 1}</small><audio controls src="${URL.createObjectURL(blob)}"></audio></div>`); }
    t.hidden = false;
  };
  E('#md-dictee-stop').onclick = () => arreterMicro();
  E('#md-tiroir-x').onclick = () => (E('#md-tiroir').hidden = true);
  el.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') E('#md-x').click(); if (ev.key === ' ' && ev.target.tagName !== 'TEXTAREA') { ev.preventDefault(); E('#md-pause').click(); } });
  el.tabIndex = -1; el.focus();
}

// ---------- Thèmes de méditation ----------
// Chaque passage : 'LIVRE chap.v' ou 'LIVRE chap.v1-v2' (numérotation Louis Segond 1910).
const MED_THEMES = [
  { id: 'paix', titre: 'La paix', sous: 'Quand le cœur s’agite', ico: 'colombe', passages: ['JHN 14.27', 'PHP 4.6-7', 'ISA 26.3', 'PSA 4.9', 'JHN 16.33', 'COL 3.15', 'ROM 5.1', 'NUM 6.24-26', '2TH 3.16'] },
  { id: 'berger', titre: 'Le bon berger', sous: 'Être conduit et gardé', ico: 'houlette', passages: ['PSA 23.1-3', 'PSA 23.4-6', 'JHN 10.11', 'JHN 10.14-15', 'JHN 10.27-28', 'ISA 40.11', 'EZK 34.15-16', '1PE 2.25', 'LUK 15.4-6'] },
  { id: 'repos', titre: 'Le repos', sous: 'Déposer ses fardeaux', ico: 'lune', passages: ['MAT 11.28-30', 'PSA 62.2-3', 'EXO 33.14', 'PSA 127.2', 'HEB 4.9-10', 'ISA 30.15', 'MRK 6.31', 'PSA 116.7', 'JER 6.16'] },
  { id: 'force', titre: 'La force', sous: 'Quand on n’en peut plus', ico: 'aigle', passages: ['ISA 40.29-31', 'PHP 4.13', '2CO 12.9-10', 'NEH 8.10', 'PSA 46.2-3', 'JOS 1.9', 'EPH 6.10', 'PSA 18.33-34', 'HAB 3.19'] },
  { id: 'guerison', titre: 'La guérison', sous: 'Le corps et l’âme restaurés', ico: 'guerison', passages: ['ISA 53.4-5', 'EXO 15.26', 'PSA 103.2-5', 'JER 17.14', 'JAS 5.14-15', '1PE 2.24', 'PSA 107.20', 'MAT 8.16-17', 'JER 30.17'] },
  { id: 'miracles', titre: 'Les miracles de Jésus', sous: 'Rien n’est impossible', ico: 'barque', passages: ['JHN 2.7-11', 'MRK 4.39-41', 'JHN 6.11-13', 'MRK 10.51-52', 'JHN 11.43-44', 'MAT 14.29-31', 'MRK 5.34', 'LUK 5.12-13', 'LUK 7.14-15'] },
  { id: 'amour', titre: 'L’amour de Dieu', sous: 'Aimé sans condition', ico: 'coeur', passages: ['JHN 3.16', 'ROM 5.8', '1JN 4.9-10', 'ROM 8.38-39', 'JER 31.3', 'EPH 3.17-19', 'ZEP 3.17', '1JN 3.1', '1CO 13.4-7'] },
  { id: 'foi', titre: 'La foi', sous: 'Croire sans voir', ico: 'graine', passages: ['HEB 11.1', 'HEB 11.6', 'MRK 11.22-24', 'ROM 10.17', 'MAT 17.20', 'GAL 2.20', 'EPH 2.8', '2CO 5.7', 'MRK 9.23'] },
  { id: 'peur', titre: 'Vaincre la peur', sous: 'Anxiété, inquiétude, crainte', ico: 'bouclier', passages: ['ISA 41.10', '2TI 1.7', 'PSA 27.1', '1PE 5.7', 'PSA 56.4-5', 'JHN 14.1', 'MAT 6.34', 'PSA 34.5', 'ISA 43.1-2'] },
  { id: 'pardon', titre: 'Le pardon', sous: 'Recevoir et donner', ico: 'chaine', passages: ['1JN 1.9', 'PSA 103.10-12', 'ISA 1.18', 'EPH 4.32', 'COL 3.13', 'MIC 7.18-19', 'LUK 15.20', 'PSA 32.1-2', 'MAT 6.14-15'] },
  { id: 'provision', titre: 'La provision', sous: 'Dieu pourvoit', ico: 'pain', passages: ['PHP 4.19', 'MAT 6.31-33', 'PSA 37.25', 'MAL 3.10', '2CO 9.8', 'PSA 34.11', 'LUK 12.24', 'GEN 22.14', 'DEU 8.18'] },
  { id: 'sagesse', titre: 'La sagesse', sous: 'Pour bien décider', ico: 'lampe', passages: ['JAS 1.5', 'PRO 3.5-6', 'PSA 32.8', 'PRO 16.3', 'ISA 30.21', 'PSA 119.105', 'PRO 2.6', 'COL 3.16', 'PRO 4.7'] },
  { id: 'esprit', titre: 'Le Saint-Esprit', sous: 'Sa présence en nous', ico: 'flamme', passages: ['ACT 1.8', 'JHN 14.26', 'ROM 8.26', 'GAL 5.22-23', 'EZK 36.26-27', 'JHN 16.13', 'ACT 2.4', 'ROM 8.14-16', 'ZEC 4.6'] },
  { id: 'priere', titre: 'La prière', sous: 'Parler avec le Père', ico: 'encens', passages: ['MAT 6.6', 'JER 33.3', '1TH 5.16-18', 'MAT 7.7-8', 'JHN 15.7', '1JN 5.14-15', 'PSA 145.18', 'LUK 18.1', 'HEB 4.16'] },
  { id: 'identite', titre: 'Mon identité en Christ', sous: 'Qui je suis pour lui', ico: 'couronne', passages: ['2CO 5.17', 'EPH 2.10', '1PE 2.9', 'ROM 8.1', 'JHN 1.12', 'PSA 139.14', 'ROM 8.17', 'COL 3.3', 'JHN 15.15'] },
  { id: 'esperance', titre: 'L’espérance', sous: 'Un avenir et un espoir', ico: 'ancre', passages: ['JER 29.11', 'ROM 15.13', 'LAM 3.22-23', 'HEB 6.19', 'ROM 8.28', 'REV 21.4', 'PSA 42.12', 'ISA 40.31', '1PE 1.3'] },
  { id: 'famille', titre: 'La famille', sous: 'Bâtir sur le roc', ico: 'maison', passages: ['JOS 24.15', 'PSA 127.1', 'EPH 5.25', 'PRO 22.6', 'ACT 16.31', 'PSA 128.3-4', 'COL 3.18-21', 'DEU 6.6-7', 'MAT 7.24-25'] },
];
// Illustrations des thèmes (grille 48, même trait que les icônes de la marque)
const MED_DESSINS = {
  colombe: '<path d="M8 27c6 1 11-1 15-6 2-3 5-5 9-5 3 0 5 2 6 3l3 1-3 1c0 6-5 12-13 13-6 1-12-1-17-7z"/><path class="a" d="M22 21c-2-5-1-10 3-14 2 5 2 10-1 14M28 17c0-3 2-6 5-7"/><circle cx="34.5" cy="18.5" r=".6"/><path class="a" d="M10 38c4 2 9 3 14 2"/>',
  houlette: '<path d="M12 44V14a6 6 0 1 1 12 0v2"/><path class="a" d="M24.5 35a4 4 0 0 1 1.5-7.5 4.5 4.5 0 0 1 8-2 4 4 0 0 1 6.5 3.5 3.5 3.5 0 0 1-1.5 6z"/><path d="M40 27.5c2.2-.3 4 .9 4 2.8s-1.6 2.9-3.6 2.7M28.5 35v5M36.5 35v5M6 44h36"/>',
  lune: '<path class="a" d="M30 8a14 14 0 1 0 10 22A12 12 0 0 1 30 8z"/><path d="M8 40h32M12 34h10M30 14l1 2 2 1-2 1-1 2-1-2-2-1 2-1z"/>',
  aigle: '<path d="M4 41l12-15 8 8 6-7 14 14"/><path class="a" d="M12 17c3-3.5 7-4.5 12-1.5 5-3 9-2 12 1.5M24 15.5v2"/><circle cx="37" cy="9" r="2.6"/>',
  guerison: '<path class="a" d="M24 40S9 31 9 19a8 8 0 0 1 15-4 8 8 0 0 1 15 4c0 12-15 21-15 21z"/><path d="M24 20v10M19 25h10"/>',
  barque: '<path d="M8 28h32l-5 8H13z"/><path d="M24 28V9l11 15H24"/><path class="a" d="M4 41c3-2 6-2 9 0s6 2 9 0 6-2 9 0 6 2 9 0"/><path class="a" d="M8 14c2-1 4-1 6 0"/>',
  coeur: '<path class="a" d="M24 31S12.5 24.5 12.5 16.5A5.8 5.8 0 0 1 24 13.6a5.8 5.8 0 0 1 11.5 2.9C35.5 24.5 24 31 24 31z"/><path d="M5 33c4.5-.5 9 1.2 12.5 4.5H24M43 33c-4.5-.5-9 1.2-12.5 4.5H24M8 41h32"/>',
  graine: '<path d="M24 42V24"/><path class="a" d="M24 26c0-7-5-12-13-12 0 7 5 12 13 12zM24 30c0-6 4-10 11-10 0 6-4 10-11 10z"/><path d="M14 42h20"/><circle cx="24" cy="9" r="1.6"/>',
  bouclier: '<path d="M24 6l14 5v11c0 9-6 16-14 20-8-4-14-11-14-20V11z"/><path class="a" d="M17 24l5 5 9-10"/>',
  chaine: '<path d="M14 26l-4 4a6 6 0 0 0 8 8l4-4M20 20l4-4a6 6 0 0 1 8 8l-4 4"/><path class="a" d="M22 26l4-4M8 14l3 3M14 8l2 4M37 34l-3-3M33 40l-2-4"/>',
  pain: '<path d="M8 28c0-7 7-12 16-12s16 5 16 12v4c0 2-2 4-4 4H12c-2 0-4-2-4-4z"/><path class="a" d="M17 21l3 4M24 19l2 5M31 21l1 4"/><path d="M14 40h20"/>',
  lampe: '<path d="M8 30c4 4 10 5 16 5h8c5 0 8-3 8-7l-6 2H14"/><path d="M14 30c-3 0-6-2-6-5"/><path class="a" d="M38 14c2 2 3 4 3 6a3 3 0 0 1-6 0c0-2 1-4 3-6z"/><path d="M38 23v5M18 40h14"/>',
  flamme: '<path class="a" d="M24 6c6 6 11 11 11 19a11 11 0 0 1-22 0c0-5 3-8 5-10 0 4 2 6 4 6 0-5-1-9 2-15z"/><path d="M24 40a5 5 0 0 1-5-5c0-3 3-5 5-8 2 3 5 5 5 8a5 5 0 0 1-5 5z"/>',
  encens: '<path d="M16 34h16l-2 8H18z"/><path d="M14 34h20"/><path class="a" d="M22 30c-3-3 3-5 0-8s3-5 0-8M28 30c-3-3 3-5 0-8s3-5 0-8"/>',
  couronne: '<path d="M8 34l-2-18 10 8 8-12 8 12 10-8-2 18z"/><path d="M8 40h32"/><circle class="a" cx="24" cy="12" r="2"/><circle class="a" cx="6" cy="16" r="1.6"/><circle class="a" cx="42" cy="16" r="1.6"/>',
  ancre: '<circle cx="24" cy="10" r="4"/><path d="M24 14v28M16 20h16"/><path class="a" d="M8 28c0 8 7 14 16 14s16-6 16-14M8 28l-3 3M8 28l3 3M40 28l-3 3M40 28l3 3"/>',
  maison: '<path d="M8 22L24 8l16 14"/><path d="M12 19v21h24V19"/><path class="a" d="M20 40V30h8v10"/><path class="a" d="M24 23v-6M21 20h6"/>',
};
const dessin = (n, t = 48) => `<svg class="ic dessin" width="${t}" height="${t}" viewBox="0 0 48 48" aria-hidden="true">${MED_DESSINS[n] ?? ''}</svg>`;
const lirePassage = (r) => { const m = r.match(/^(\w+) (\d+)\.(\d+)(?:-(\d+))?$/); return m ? { code: m[1], c: +m[2], a: +m[3], b: +(m[4] ?? m[3]) } : null; };
async function texteDuPassage(v, p) {
  const livre = await livreJSON(v, p.code, p.c).catch(() => null); const ch = livre?.[p.c - 1] ?? [];
  const t = []; for (let k = p.a; k <= p.b; k++) if (ch[k - 1]) t.push(plat(ch[k - 1]));
  return t.join(' ');
}
async function pageThemeMed(id) {
  const th = MED_THEMES.find((x) => x.id === id); if (!th) return aller('#/meditation');
  app.innerHTML = `<div class="page med-theme">
    <a class="lien-retour" href="#/meditation">← Tous les thèmes</a>
    <header class="med-theme-tete"><span class="med-theme-ill">${dessin(th.ico, 64)}</span><div><span class="surtitre">Méditer sur</span><h1 class="h2">${esc(th.titre)}</h1><p>${esc(th.sous)} · ${th.passages.length} passages</p></div></header>
    <div class="med-passages">${th.passages.map((r, i) => { const p = lirePassage(r); const v = versionMed(pref.v, p.code); const vs = []; for (let k = p.a; k <= p.b; k++) vs.push(k);
      return `<a class="med-passage" href="${lienMed(v, p.code, p.c, vs)}"><span class="med-num">${String(i + 1).padStart(2, '0')}</span><span class="med-p-corps"><b>${esc(refTxt(p.code, p.c, vs))}</b><span class="med-p-texte" data-p="${r}">…</span></span><span class="med-p-go">Méditer</span></a>`; }).join('')}</div>
  </div>`;
  for (const el of $$('.med-p-texte', app)) {
    const p = lirePassage(el.dataset.p); const t = await texteDuPassage(versionMed(pref.v, p.code), p);
    if (!el.isConnected) return;
    el.textContent = t.length > 170 ? t.slice(0, 165).replace(/\s+\S*$/, '') + '…' : t;
  }
}

// ======================================================================
// CHERCHEUR DE VERSETS (référence ou contenu, même approximatif)
// ======================================================================
const INDEX = {};
const jetons = (s) => norm(s).replace(/œ/g, 'oe').replace(/æ/g, 'ae').match(/[a-z0-9]+/g) ?? [];
const versionTexte = (v) => (PAR_V[v] && !PAR_V[v].direct && v !== 'org' ? v : 'lsg');
function indexVersets(v) {
  return (INDEX[v] ??= (async () => {
    const lignes = (await charger(`data/bibles/${v}/recherche.txt`)).split('\n').filter(Boolean).map((l) => { const i = l.indexOf('\t'); return [l.slice(0, i), l.slice(i + 1)]; });
    const mots = new Map();
    lignes.forEach(([, t], i) => { for (const m of new Set(jetons(t))) { const p = mots.get(m); if (p) p.push(i); else mots.set(m, [i]); } });
    return { lignes, mots };
  })().catch((e) => { delete INDEX[v]; throw e; }));
}
// Une lettre d'écart au plus (oubliée, ajoutée ou changée)
function presque(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  let j = 0; while (j < Math.min(a.length, b.length) - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
  return Math.max(a.length, b.length) - i - j <= 1;
}
async function chercherVersets(q, v0, { max = 8, frappe = false } = {}) {
  const v = versionTexte(v0); const { lignes, mots } = await indexVersets(v);
  const suite = jetons(q); const uniques = [...new Set(suite)]; if (!uniques.length) return [];
  const N = lignes.length; const notes = new Float32Array(N); let total = 0;
  for (const m of uniques) {
    let post = mots.get(m); let force = 1;
    if (frappe && m === suite.at(-1) && m.length > 1) { const s = new Set(post); for (const [k, p] of mots) if (k !== m && k.startsWith(m)) p.forEach((i) => s.add(i)); if (s.size) post = s; }
    const voisins = new Set(); // formes proches : aimer / aimé, faute de frappe
    if (m.length >= 4) { const racine = m.slice(0, Math.max(4, m.length - 2)); for (const [k, p] of mots) if (k !== m && (presque(k, m) || k.startsWith(racine))) p.forEach((i) => voisins.add(i)); }
    if (!post && voisins.size) { post = voisins; force = 0.8; }
    const n = post ? post.size ?? post.length : 0;
    const poids = n ? Math.log(1 + N / n) : 4; total += poids;
    if (n) for (const i of post) notes[i] += poids * force;
    if (post && post !== voisins && uniques.length > 1) { const deja = new Set(post); for (const i of voisins) if (!deja.has(i)) notes[i] += poids * 0.7; }
  }
  if (uniques.length === 1) { const r = []; for (let i = 0; i < N && r.length < max; i++) if (notes[i]) r.push([i, 1]); return r.map(([i, note]) => versetTrouve(lignes[i], v, note)); }
  let rangs = []; for (let i = 0; i < N; i++) if (notes[i] / total >= 0.38) rangs.push(i);
  rangs = rangs.sort((a, b) => notes[b] - notes[a]).slice(0, 80);
  const paires = suite.slice(1).map((m, k) => suite[k] + ' ' + m);
  return rangs.map((i) => { // l'ordre des mots départage les versets proches
    const t = jetons(lignes[i][1]); const p = new Set(t.slice(1).map((m, k) => t[k] + ' ' + m));
    return [i, 0.65 * (notes[i] / total) + 0.35 * (paires.filter((x) => p.has(x)).length / paires.length) - t.length / 4000];
  }).sort((a, b) => b[1] - a[1]).slice(0, max).map(([i, note]) => versetTrouve(lignes[i], v, note));
}
const versetTrouve = ([ref, t], v, note) => { const [code, cv] = ref.split(' '); const [c, k] = cv.split(':').map(Number); return { code, c, vs: [k], v, t, note }; };
function surligner(t, q) {
  const s = new Set(jetons(q).filter((m) => m.length > 2)); if (!s.size) return esc(t);
  return t.split(/([\p{L}\p{N}]+)/u).map((x) => (s.has(jetons(x)[0]) && jetons(x).length === 1 ? `<mark>${esc(x)}</mark>` : esc(x))).join('');
}
// Champ + résultats au fil de la frappe. choisir(verset) reçoit { code, c, vs, v }.
function brancherChercheur(zone, { choisir, global = false }) {
  const champ = $('input', zone), liste = $('.cv-liste', zone); let tour = 0, minuterie, courants = [];
  const montrer = (vers, tete, q) => {
    courants = vers;
    liste.innerHTML = `<p class="cv-tete">${tete}</p>` + vers.map((x, i) => `<button type="button" class="cv-res" data-i="${i}"><b>${esc(refTxt(x.code, x.c, x.vs))}</b><span>${surligner(x.t, q)}</span></button>`).join('')
      + (global && !lireRef(q) ? `<button type="button" class="cv-tout">Voir tous les résultats →</button>` : '');
  };
  const lancer = async () => {
    const q = champ.value.trim(); const moi = ++tour; courants = [];
    if (q.length < 2) { liste.innerHTML = ''; return; }
    if (global && /^[GHgh]\s?\d{1,4}$/.test(q)) { liste.innerHTML = '<button type="button" class="cv-tout">Ouvrir la fiche Strong →</button>'; return; }
    const v = versionTexte(pref.v); const r = lireRef(q);
    try {
      if (r && (!r.chapSeul || livreDe(r.code) && cle(q).length >= 3 && cle(livreDe(r.code).nom) === cle(q))) {
        const vr = PAR_V[v].livres[r.code] ? v : versionLecture(r.code); const ch = (await livreJSON(vr, r.code, r.c))?.[r.c - 1] ?? [];
        if (moi !== tour) return;
        const nums = r.v1 ? Array.from({ length: Math.max(1, Math.min((r.v2 ?? r.v1) - r.v1 + 1, 12)) }, (_, i) => r.v1 + i).filter((k) => ch[k - 1]) : [];
        if (nums.length) return montrer([{ code: r.code, c: r.c, vs: nums, v: vr, t: nums.map((k) => plat(ch[k - 1])).join(' ') }], PAR_V[vr].nom, q);
        if (!r.v1 && ch.length) return montrer(ch.map((x, i) => ({ code: r.code, c: r.c, vs: [i + 1], v: vr, t: plat(x) })).filter((x) => x.t), `${esc(refTxt(r.code, r.c))} · choisissez un verset`, q);
        liste.innerHTML = '<p class="cv-tete">Ce verset n’existe pas dans cette version.</p>'; return;
      }
      if (!INDEX[v]) liste.innerHTML = '<p class="cv-tete">Recherche…</p>';
      const res = await chercherVersets(q, v, { frappe: true }); if (moi !== tour) return;
      if (res.length) montrer(res, `${esc(PAR_V[v].nom)}`, q);
      else liste.innerHTML = '<p class="cv-tete">Aucun verset trouvé. Essayez d’autres mots du verset.</p>';
    } catch { if (moi === tour) liste.innerHTML = '<p class="cv-tete">La recherche ne répond pas. Vérifiez la connexion.</p>'; }
  };
  champ.addEventListener('input', () => { clearTimeout(minuterie); minuterie = setTimeout(lancer, 220); });
  liste.addEventListener('click', (e) => { const b = e.target.closest('.cv-res'); if (b) choisir(courants[+b.dataset.i]); else if (e.target.closest('.cv-tout')) { const q = champ.value; fermerFeuille(); chercherGlobal(q); } });
  return { lancer: () => { clearTimeout(minuterie); return lancer(); }, premier: () => courants[0] };
}
$('#btn-chercher')?.addEventListener('click', () => feuilleRecherche());

// ======================================================================
// BARRE AUDIO : déplaçable, réductible
// ======================================================================
const CLE_ECO = 'umb-ecoute-place';
function rendreMobile(d) {
  const etat = { mini: false, x: null, y: null, ...stockEco() };
  function stockEco() { try { return JSON.parse(localStorage.getItem(CLE_ECO)) ?? {}; } catch { return {}; } }
  const garder = () => { try { localStorage.setItem(CLE_ECO, JSON.stringify(etat)); } catch { /* stockage bloqué */ } };
  const poser = () => {
    const libre = etat.x != null;
    d.classList.toggle('mini', etat.mini); d.classList.toggle('libre', libre); document.body.classList.toggle('eco-libre', libre || etat.mini);
    const b = $('.eco-mini', d); b.setAttribute('aria-label', etat.mini ? 'Agrandir le lecteur' : 'Réduire le lecteur'); b.title = etat.mini ? 'Agrandir' : 'Réduire';
    if (!libre) { d.style.left = d.style.top = ''; return; }
    const bas = $('#onglets')?.offsetHeight ?? 0; const X = Math.max(8, document.documentElement.clientWidth - d.offsetWidth - 8), Y = Math.max(8, innerHeight - bas - d.offsetHeight - 8);
    d.style.left = Math.min(Math.max(8, etat.x), X) + 'px'; d.style.top = Math.min(Math.max(8, etat.y), Y) + 'px';
  };
  let g = null, taire = false;
  d.addEventListener('pointerdown', (e) => {
    if (e.button || e.target.closest('input, select')) return;
    const r = d.getBoundingClientRect(); taire = false; g = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, bouge: false };
  });
  addEventListener('pointermove', (e) => {
    if (!g || e.pointerId !== g.id) return;
    if (!g.bouge) { if (Math.hypot(e.clientX - g.x, e.clientY - g.y) < 6) return; g.bouge = true; d.classList.add('tire'); try { d.setPointerCapture(g.id); } catch { /* pointeur déjà relâché */ } }
    etat.x = e.clientX - g.dx; etat.y = e.clientY - g.dy; poser();
  });
  const lacher = (e) => {
    if (!g || e.pointerId !== g.id) return;
    const b = g.bouge; g = null; if (!b) return;
    d.classList.remove('tire'); taire = true; setTimeout(() => { taire = false; }, 80);
    const r = d.getBoundingClientRect(); etat.x = r.left; etat.y = r.top;
    if (etat.mini) etat.x = r.left + r.width / 2 < innerWidth / 2 ? 8 : 99999; // la pastille se range contre le bord
    poser(); garder();
  };
  addEventListener('pointerup', lacher); addEventListener('pointercancel', lacher);
  d.addEventListener('click', (e) => { if (taire) { e.preventDefault(); e.stopPropagation(); } }, true); // un glissement n'est pas un toucher
  d.addEventListener('dragstart', (e) => e.preventDefault());
  $('.eco-mini', d).addEventListener('click', () => { etat.mini = !etat.mini; poser(); garder(); });
  $('.eco-poignee', d).addEventListener('dblclick', () => { etat.x = etat.y = null; poser(); garder(); });
  addEventListener('resize', poser); new ResizeObserver(() => { if (!g) poser(); }).observe(d);
  poser();
}

// ======================================================================
// MA BIBLE · surlignages, notes, favoris, historique (sur l'appareil, sans compte)
// ======================================================================
const CLE_MB = 'umb-mabible';
const MB = (() => { const vide = { surl: {}, notes: {}, fav: {}, hist: [] }; try { return { ...vide, ...JSON.parse(localStorage.getItem(CLE_MB) || '{}') }; } catch { return vide; } })();
let mbPersiste = false;
const lireStock = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
// traces des suppressions (carnet, parcours, plan), pour que la synchronisation ne fasse rien revenir
const otes = () => lireStock('umb-otes', {});
const sauverOtes = (o) => localStorage.setItem('umb-otes', JSON.stringify(o));
function remplacerMB(n) { for (const k of Object.keys(MB)) delete MB[k]; Object.assign(MB, { surl: {}, notes: {}, fav: {}, hist: [] }, n); }
// ---------- compte facultatif et synchronisation (module chargé seulement si un compte est ouvert) ----------
let moduleCptp = null;
const moduleCompte = () => (moduleCptp ??= import('./compte.js?v=2').catch((e) => { moduleCptp = null; throw e; }));
const aUnCompte = () => !!localStorage.getItem('umb-session') || localStorage.getItem('umb-banc') === '1';
const ctxCompte = () => ({ ...ctxMB(), CONFIG, remplacerMB, rafraichir: rafraichirApresSynchro, ICO });
let minuteurSync = null;
function planifierSynchro() { if (!localStorage.getItem('umb-session')) return; clearTimeout(minuteurSync); minuteurSync = setTimeout(() => moduleCompte().then((m) => m.synchroniser(ctxCompte())).catch(() => {}), 4000); }
function rafraichirApresSynchro() { const p = lireURL(location).route[0]; if (['ma-bible', 'plan', 'parcours', 'meditation', 'compte'].includes(p) || (p === 'bible' && $('.lecteur'))) { if (p === 'bible') marquerMB(); else route(); } }
function synchroAuDemarrage() {
  if (!localStorage.getItem('umb-session')) return;
  const go = () => moduleCompte().then((m) => m.synchroniser(ctxCompte())).catch(() => {});
  setTimeout(go, 1500);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') go(); });
}
function sauverMB() {
  try { noterChangementsMB(lireStock(CLE_MB, {}), MB); localStorage.setItem(CLE_MB, JSON.stringify(MB)); planifierSynchro(); } catch { toast('L’appareil est plein : téléchargez une sauvegarde de Ma Bible'); }
  // demande au navigateur de ne pas effacer ces données quand il manque de place
  if (!mbPersiste && navigator.storage?.persist) { mbPersiste = true; navigator.storage.persist().catch(() => {}); }
}
const idPassage = (code, c, vs) => { const s = [...vs].sort((a, b) => a - b); return `${code}.${c}.${s[0]}${s.length > 1 ? '-' + s[s.length - 1] : ''}`; };
const favDe = (code, c, vs) => MB.fav[idPassage(code, c, vs)];
let moduleMBp = null;
const moduleMB = () => (moduleMBp ??= import('./mabible.js?v=4').catch((e) => { moduleMBp = null; toast('Vérifiez votre connexion'); throw e; }));
const ctxMB = () => ({ parcoursEnCours, $, $$, esc, ic, ICO, toast, copier, ouvrirFeuille, fermerFeuille, aller, norm, slug, livreDe, livreJSON, plat, refTxt, PAR_V, VERSIONS, LIVRES, MB, sauverMB, planActif, carnet, idbMed, app, pref, ouvrirNote });

function marquerMB() {
  const z = $('#c1'); if (!z || !LEC) return;
  $$('.v', z).forEach((e) => { e.className = e.className.replace(/\s?hl-[a-z]+|\s?a-fav/g, ''); });
  $$('.marque-note', z).forEach((e) => e.remove());
  const pre = `${LEC.code}.${LEC.c}.`;
  for (const [k, s] of Object.entries(MB.surl)) if (k.startsWith(pre)) $$(`.v[data-v="${k.slice(pre.length)}"]`, z).forEach((e) => e.classList.add('hl-' + s.c));
  for (const [id, f] of Object.entries(MB.fav)) if (f.code === LEC.code && f.c === LEC.c) for (const k of f.vs) $$(`.v[data-v="${k}"]`, z).forEach((e) => e.classList.add('a-fav'));
  for (const [id, n] of Object.entries(MB.notes)) if (n.code === LEC.code && n.c === LEC.c) {
    const e = $(`.v[data-v="${n.vs[n.vs.length - 1]}"]`, z); if (!e) continue;
    const b = document.createElement('button'); b.className = 'marque-note'; b.dataset.note = id; b.setAttribute('aria-label', 'Ma note sur ' + refTxt(n.code, n.c, n.vs)); b.title = n.t.slice(0, 120);
    b.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h14v12l-4 4H5z" fill="currentColor"/></svg>';
    e.append(b);
  }
}
function viderSelection() { LEC.sel.clear(); $$('.v.sel').forEach((x) => x.classList.remove('sel')); majSelection(); }
function paletteSurlignage(vs) {
  const s = $('#selection'); const deja = vs.some((k) => MB.surl[`${LEC.code}.${LEC.c}.${k}`]);
  s.innerHTML = `<span class="ref">Surligner</span>${[['or', 'Or'], ['braise', 'Braise'], ['menthe', 'Menthe'], ['ciel', 'Ciel'], ['lilas', 'Lilas']].map(([c, n]) => `<button class="pt hl-${c}" data-c="${c}" aria-label="${n}" title="${n}"></button>`).join('')}
    ${deja ? '<button id="s-sans">Retirer</button>' : ''}<button class="x" id="s-retour" aria-label="Retour">${ICO.x}</button>`;
  $$('[data-c]', s).forEach((b) => (b.onclick = () => {
    const d = new Date().toISOString();
    for (const k of vs) MB.surl[`${LEC.code}.${LEC.c}.${k}`] = { c: b.dataset.c, v: LEC.v, d };
    sauverMB(); marquerMB(); viderSelection(); toast(vs.length > 1 ? 'Versets surlignés' : 'Verset surligné');
  }));
  $('#s-sans', s) && ($('#s-sans', s).onclick = () => { for (const k of vs) delete MB.surl[`${LEC.code}.${LEC.c}.${k}`]; sauverMB(); marquerMB(); viderSelection(); toast('Surlignage retiré'); });
  $('#s-retour', s).onclick = majSelection;
  $('[data-c]', s).focus();
}
function basculerFavori(vs) {
  const id = idPassage(LEC.code, LEC.c, vs);
  if (MB.fav[id]) { delete MB.fav[id]; toast('Retiré des favoris'); }
  else { MB.fav[id] = { code: LEC.code, c: LEC.c, vs: [...vs].sort((a, b) => a - b), v: LEC.v, d: new Date().toISOString() }; toast('Ajouté aux favoris · Ma Bible'); }
  sauverMB(); marquerMB(); majSelection();
}
function ouvrirNote(n, apres) {
  const id = idPassage(n.code, n.c, n.vs); const existe = !!MB.notes[id];
  const f = ouvrirFeuille(`<div class="feuille-tete"><h2>Note · ${esc(refTxt(n.code, n.c, n.vs))}</h2><button class="ico-btn" id="n-x" aria-label="Fermer">${ICO.x}</button></div>
    <div class="feuille-corps note-feuille"><p class="note-verset" id="n-v"></p>
      <textarea id="n-t" rows="7" placeholder="Ce que ce verset me dit, une idée de message, une prière…" aria-label="Ma note">${esc(n.t ?? '')}</textarea>
      <div class="mb-boutons"><button class="btn btn-braise" id="n-ok">Enregistrer</button>${existe ? '<button class="btn" id="n-suppr">Supprimer la note</button>' : ''}<a class="lien-fleche" href="#/ma-bible/notes">Toutes mes notes</a></div>
      <p class="note-aide">Votre note reste sur cet appareil.</p></div>`);
  const v = PAR_V[n.v] && !PAR_V[n.v].direct && PAR_V[n.v].livres[n.code] ? n.v : 'lsg';
  livreJSON(v, n.code, n.c).then((l) => { const ch = l[n.c - 1] ?? []; $('#n-v', f).textContent = n.vs.map((k) => plat(ch[k - 1])).join(' '); }).catch(() => {});
  const ta = $('#n-t', f); setTimeout(() => ta.focus(), 50);
  $('#n-x', f).onclick = fermerFeuille;
  const fin = () => { sauverMB(); fermerFeuille(); if ($('.lecteur')) { marquerMB(); if (LEC?.sel.size) viderSelection(); } apres?.(); };
  $('#n-ok', f).onclick = () => {
    const t = ta.value.trim();
    if (!t) { if (existe) delete MB.notes[id]; fin(); return; }
    const maint = new Date().toISOString();
    MB.notes[id] = { code: n.code, c: n.c, vs: [...n.vs].sort((a, b) => a - b), v: n.v, t, d: MB.notes[id]?.d ?? maint, m: maint };
    fin(); toast('Note enregistrée');
  };
  $('#n-suppr', f) && ($('#n-suppr', f).onclick = () => { const avant = MB.notes[id]; delete MB.notes[id]; fin(); toast('Note supprimée', { annuler: () => { MB.notes[id] = avant; sauverMB(); if ($('.lecteur')) marquerMB(); apres?.(); } }); });
  ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) $('#n-ok', f).click(); });
}
function noterLecture(v, code, c) {
  const h = MB.hist[0];
  if (h && h.code === code && h.c === c) { if (h.v !== v) { h.v = v; sauverMB(); } return; }
  MB.hist = [{ code, c, v, d: new Date().toISOString() }, ...MB.hist.filter((x) => !(x.code === code && x.c === c))].slice(0, 300);
  sauverMB();
}

// ---------- minuterie de l'audio ----------
const MINUT = { fin: 0, chap: false, t: null };
function arreterMinuterie() { clearInterval(MINUT.t); Object.assign(MINUT, { fin: 0, chap: false, t: null }); majMinuterie(); }
function majMinuterie() {
  const b = ECO.el && $('.eco-minut', ECO.el); if (!b) return;
  const reste = MINUT.fin ? Math.max(0, Math.ceil((MINUT.fin - Date.now()) / 60000)) : 0;
  $('span', b).textContent = MINUT.chap ? 'fin' : reste ? reste + ' min' : '';
  b.classList.toggle('actif', MINUT.chap || !!MINUT.fin);
  b.setAttribute('aria-label', MINUT.chap ? 'Arrêt en fin de chapitre' : reste ? `Arrêt dans ${reste} minutes` : 'Minuterie d’arrêt');
}
function basculerMinuterie() {
  const etapes = [['chap'], [15], [30], [60], [0]];
  const cur = MINUT.chap ? 0 : MINUT.fin ? [15, 30, 60].indexOf(MINUT.duree) + 1 : 4;
  const [n] = etapes[(cur + 1) % etapes.length];
  clearInterval(MINUT.t); Object.assign(MINUT, { fin: 0, chap: false, t: null, duree: 0 });
  if (n === 'chap') { MINUT.chap = true; toast('Arrêt à la fin du chapitre'); }
  else if (n) {
    Object.assign(MINUT, { fin: Date.now() + n * 60000, duree: n });
    MINUT.t = setInterval(() => {
      majMinuterie(); if (Date.now() < MINUT.fin) return;
      const au = $('audio', ECO.el); let vol = 1; const f = setInterval(() => { vol -= 0.1; au.volume = Math.max(0, vol); if (vol <= 0) { clearInterval(f); au.pause(); au.volume = 1; } }, 250);
      arreterMinuterie(); toast('Minuterie : lecture arrêtée');
    }, 10000);
    toast(`Arrêt dans ${n} minutes`);
  } else toast('Minuterie désactivée');
  majMinuterie();
}

// ======================================================================
// PARCOURS GUIDÉS · progression sur l'appareil
// ======================================================================
const CLE_PARC = 'umb-parcours';
const progParc = () => { try { return JSON.parse(localStorage.getItem(CLE_PARC) || '{}'); } catch { return {}; } };
const sauverParc = (p) => { try { const o = otes(); o.parcours ??= {}; marquerObjet(lireStock(CLE_PARC, {}), p, o.parcours); sauverOtes(o); localStorage.setItem(CLE_PARC, JSON.stringify(p)); planifierSynchro(); } catch { /* stockage plein */ } };
let PARCOURS = null;
const chargerParcours = async () => (PARCOURS ??= await charger('data/parcours.json').catch(() => []));
function parcoursEnCours() {
  const pr = progParc(); const id = Object.keys(pr).sort((a, b) => ((pr[a].maj ?? '') < (pr[b].maj ?? '') ? 1 : -1))[0];
  if (!id) return ''; const n = Object.keys(pr[id].faits ?? {}).length; const p = PARCOURS?.find((x) => x.id === id);
  return p ? (n >= p.duree ? `${p.titre} · terminé` : `${p.titre} · jour ${n + 1} sur ${p.duree}`) : '';
}
async function pageParcoursApp([id, n]) {
  const liste = await chargerParcours(); const url = (r) => versURL(r);
  const p = id && liste.find((x) => x.id === id && x.jours);
  if (id && !p) { entete('autre', [], { index: false }); return pageIntrouvable(); }
  if (!p) { entete('parcours', [], { index: true }); if (!app.dataset.fabrique) app.innerHTML = pageListeParcours(liste, url); marquerListeParcours(liste); return; }
  const j = n ? p.jours[+n - 1] : null;
  if (n && !j) { entete('autre', [], { index: false }); return pageIntrouvable(); }
  entete('parcours', [p, j], { index: !p.brouillon });
  if (!j) { if (!app.dataset.fabrique) app.innerHTML = pageParcours(p, url); marquerParcours(p); return; }
  const capsule = MOTS.find((m) => m.id === j.mot.capsule && publie(m));
  if (!app.dataset.fabrique) app.innerHTML = pageJourParcours(p, j, url, { capsule });
  marquerJour(p, j);
}
function marquerListeParcours(liste) {
  const pr = progParc();
  for (const p of liste) { const e = pr[p.id]; const c = $(`[data-parcours="${p.id}"] .pc-etat`); if (!e || !c || p.bientot) continue; const k = Object.keys(e.faits ?? {}).length; c.textContent = k >= p.duree ? 'Terminé ✓' : `Jour ${k + 1} sur ${p.duree}`; c.classList.add('en-cours'); }
}
function marquerParcours(p) {
  const e = progParc()[p.id]; const faits = e?.faits ?? {};
  $$('.pc-jours-liste [data-jour]').forEach((li) => li.classList.toggle('fait', !!faits[li.dataset.jour]));
  const k = p.jours.find((j) => !faits[j.n]); const a = $('#pc-actions');
  if (!a || !e) return;
  a.innerHTML = k ? `<a class="btn btn-braise" href="#/parcours/${p.id}/${k.n}">Continuer : jour ${k.n}</a><button class="btn" id="pc-reprendre">Recommencer</button>` : `<span class="pc-bravo">Parcours terminé. Bravo !</span><button class="btn" id="pc-reprendre">Recommencer</button>`;
  $('#pc-reprendre').onclick = () => { const pr = progParc(); delete pr[p.id]; sauverParc(pr); toast('Parcours remis à zéro'); pageParcoursApp([p.id]); };
}
function marquerJour(p, j) {
  const e = progParc()[p.id]; const faits = e?.faits ?? {};
  $$('.pj-progres [data-jour]').forEach((i) => i.classList.toggle('fait', !!faits[i.dataset.jour]));
  const m = $('[data-mediter]'); if (m) { m.hidden = false; m.onclick = () => aller('#/' + m.dataset.mediter); }
  const b = $('[data-fini]'); if (!b) return; b.hidden = false;
  if (faits[j.n]) { b.textContent = j.n < p.duree ? `Jour ${j.n} fait ✓ · Aller au jour ${j.n + 1}` : 'Parcours terminé ✓'; b.classList.add('fait'); }
  b.onclick = () => {
    const pr = progParc(); const x = (pr[p.id] ??= { debut: new Date().toISOString(), faits: {} });
    x.faits[j.n] ??= new Date().toISOString(); x.maj = new Date().toISOString(); sauverParc(pr); navigator.storage?.persist?.().catch(() => {});
    if (j.n < p.duree) { toast(`Jour ${j.n} terminé`); aller(`#/parcours/${p.id}/${j.n + 1}`); }
    else { toast('Parcours terminé. Que Dieu te garde !'); aller(`#/parcours/${p.id}`); }
  };
}
