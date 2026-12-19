import { morphFr } from './morph.js?v=3';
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
const publie = (m) => m.video && m.sortie <= AUJ;

async function init() {
  [VERSIONS, LIVRES, MOTS, CONFIG] = await Promise.all([charger('data/bibles/versions.json'), charger('data/bibles/livres.json'), charger('data/mots.json'), charger('config.json').catch(() => ({}))]);
  if (CONFIG.youversion) { const bds = await versionSemeur().catch(() => null); if (bds) VERSIONS = [...VERSIONS, bds]; }
  PAR_V = Object.fromEntries(VERSIONS.map((v) => [v.id, v]));
  PAR_L = Object.fromEntries(LIVRES.map((l) => [l.code, l]));
  for (const m of MOTS) for (const n of m.strong) (MOTS_PAR_NUM[n] ??= []).push(m);
  window.addEventListener('hashchange', route);
  route();
}

// ---------- Préférences ----------
const PREF_DEF = { v: 'lsg', v2: null, v3: null, livre: 'JHN', chap: 1, strong: false, numeros: false, theme: 'papier', taille: 1.22, mise: 'auto', jesus: true, copieNum: true, copieRef: 'fin', copieGuil: true, strongSrc: 'org' };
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
async function versionSemeur() {
  const [meta, idx] = await Promise.all([yv('/bibles/21'), yv('/bibles/21/index')]);
  const livres = {}; let versets = 0;
  for (const b of idx.books ?? []) { if (!PAR_L[b.id] && !LIVRES.some((l) => l.code === b.id)) continue; livres[b.id] = (b.chapters ?? []).map((ch) => (ch.verses ?? []).length); versets += livres[b.id].reduce((a, n) => a + n, 0); }
  if (!Object.keys(livres).length) return null;
  return { id: 'bds', yvId: 21, direct: true, nom: 'Bible du Semeur', court: 'BDS', annee: 2015, famille: 'Moderne',
    desc: 'Une traduction moderne et fidèle, en français courant soigné, avec ses notes. Lue en direct avec l’autorisation de Biblica.',
    licence: 'Utilisée avec la permission de Biblica', credit: (meta.copyright || meta.promotional_content || '').replace(/\s*\n\s*/g, ' '),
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
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('vu'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('vu'), 2200); }
async function copier(txt, msg = 'Copié') {
  try { await navigator.clipboard.writeText(txt); }
  catch { const ta = document.createElement('textarea'); ta.value = txt; document.body.append(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
  toast(msg);
}
function ouvrirFeuille(html, { large = false } = {}) {
  const f = $('#feuille'); f.innerHTML = html; f.hidden = false; f.style.width = large ? 'min(1100px, calc(100vw - 24px))' : '';
  $('#voile').hidden = false; f.scrollTop = 0;
  return f;
}
function fermerFeuille() { $('#feuille').hidden = true; if ($('#panneau').hidden) $('#voile').hidden = true; }
function fermerPanneau() { $('#panneau').hidden = true; $$('.w.actif').forEach((w) => w.classList.remove('actif')); $$('#panneau video').forEach((v) => v.pause()); if ($('#feuille').hidden) $('#voile').hidden = true; }
$('#voile').addEventListener('click', () => { fermerFeuille(); fermerPanneau(); });
$('#btn-menu').addEventListener('click', (e) => { const n = $('.tete-nav'); const o = !n.classList.contains('ouvert'); n.classList.toggle('ouvert', o); e.currentTarget.setAttribute('aria-expanded', o); });
document.addEventListener('click', (e) => { if (e.target.closest('.tete-nav a')) { $('.tete-nav').classList.remove('ouvert'); $('#btn-menu').setAttribute('aria-expanded', 'false'); } });
let observateur;
function animer() {
  observateur?.disconnect();
  observateur = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('vu'); observateur.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.apparait').forEach((el) => observateur.observe(el));
}

// ---------- Routeur ----------
function route() {
  const h = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
  const [page, ...rest] = h.split('/');
  fermerFeuille(); fermerPanneau(); $('#selection').hidden = true;
  document.body.classList.toggle('lecture', page === 'bible' || page === 'recherche');
  $$('.tete-nav a, .tete-don').forEach((a) => a.classList.toggle('actif', a.dataset.nav === (page === 'recherche' ? 'bible' : page)));
  const onglet = ['recherche'].includes(page) ? 'bible' : ['strong'].includes(page) ? 'lexique' : ['projet', 'versions', 'soutenir'].includes(page) ? 'plus' : page;
  $$('#onglets [data-onglet]').forEach((a) => { const on = a.dataset.onglet === onglet; a.classList.toggle('actif', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  document.body.classList.remove('barres-cachees');
  const vues = { '': () => { accueil(); carteInstaller(); }, bible: lecteur, recherche: recherche, strong: pageStrong, lexique: pageLexique, mots: pageMots, projet: pageProjet, soutenir: pageSoutenir, versions: pageVersions };
  (vues[page] ?? accueil)(rest);
  if (page !== 'bible') window.scrollTo(0, 0);
}
const aller = (h) => { if (location.hash === h) route(); else location.hash = h; };

// ======================================================================
// ACCUEIL
// ======================================================================
function vignette(m) {
  const ok = publie(m);
  return `<a class="vignette${ok ? '' : ' verrou'}" href="#/mots" data-mot="${m.id}">
    <img src="media/affiches/${m.id.toLowerCase()}.jpg" alt="" loading="lazy" onerror="this.style.opacity=0">
    ${ok ? '' : `<span class="pastille bientot">${dateFr(m.sortie)}</span>`}
    <span class="bas"><span class="grec">${esc(m.mot)}</span><small>${esc(m.sens)}</small></span></a>`;
}
const motDuJour = () => MOTS.filter(publie).sort((a, b) => (a.sortie === b.sortie ? (a.id < b.id ? 1 : -1) : a.sortie < b.sortie ? 1 : -1))[0];
function accueil() {
  const jour = motDuJour();
  const sortis = MOTS.filter(publie).sort((a, b) => (a.sortie < b.sortie ? 1 : -1));
  const avenir = MOTS.filter((m) => !publie(m)).sort((a, b) => (a.sortie > b.sortie ? 1 : -1)).slice(0, 6);
  const nbVersets = VERSIONS.reduce((a, v) => a + v.versets, 0);
  const mur = 'λόγος ἀγάπη χάρις πίστις ἐλπίς ζωή φῶς εἰρήνη δόξα ἀλήθεια πνεῦμα σωτηρία καρδία ὁδός ἐκκλησία βασιλεία ἄφεσις τέκνον υἱός καινός ἄνωθεν κύριος Χριστός'.split(' ');
  app.innerHTML = `
  <section class="section heros">
    <div class="heros-fond"><div class="lueur"></div><div class="mur" aria-hidden="true">${Array.from({ length: 16 }, (_, i) => mur.slice(i % 7).concat(mur.slice(0, i % 7)).join(' ')).join('<br>')}</div></div>
    <div class="heros-in">
      <div>
        <span class="surtitre">La Bible en français, mot à mot</span>
        <h1 class="h1"><span class="ligne">Chaque mot</span><span class="ligne or">compte.</span></h1>
        <p class="chapo">Lisez la Bible dans ${NB_FR()} versions françaises, ouvrez chaque mot en hébreu ou en grec, et découvrez en une minute ce qu’il veut vraiment dire.</p>
        <div class="heros-actions">
          <a class="btn btn-braise" href="#/projet">Découvrir le projet</a>
          <a class="btn" href="#/bible">Ouvrir la Bible</a>
        </div>
        <form class="recherche-heros" id="f-heros" role="search">
          ${ICO.loupe}<input name="q" placeholder="Jean 3.16, Romains 8, amour, grâce…" aria-label="Chercher un passage ou un mot" autocomplete="off">
          <button class="btn btn-clair btn-petit" type="submit">Chercher</button>
        </form>
        <p class="exemples">Essayez : <button data-q="Jean 1">Jean 1</button> <button data-q="Psaume 23">Psaume 23</button> <button data-q="1 Corinthiens 13">1 Corinthiens 13</button> <button data-q="grâce">grâce</button></p>
      </div>
      ${jour ? `<div class="carte-jour" id="carte-jour">
        <span class="pastille etiquette"><i></i>Le mot du jour</span>
        <img src="media/affiches/${jour.id.toLowerCase()}.jpg" alt="${esc(jour.mot)} · ${esc(jour.sens)}">
        <button class="jouer" aria-label="Lire la capsule ${esc(jour.mot)}"><span>${ICO.jouer}</span></button>
        <div class="legende"><p><b>${esc(jour.sens)}</b> · ${esc(jour.libelle)}</p></div>
      </div>` : ''}
    </div>
  </section>
  <div class="chiffres">
    <div><b>${NB_FR()}</b><span>versions françaises</span></div>
    <div><b>${(14197).toLocaleString('fr-FR')}</b><span>mots hébreux et grecs</span></div>
    <div><b>${nbVersets.toLocaleString('fr-FR')}</b><span>versets à lire et comparer</span></div>
    <div><b>${MOTS.length}</b><span>capsules vidéo</span></div>
  </div>
  <section class="section">
    <div class="contenu grille-2">
      <div class="apparait">
        <span class="surtitre">La Bible, mot à mot</span>
        <h2 class="h2">Derrière le français, <span class="or">le texte original.</span></h2>
        <p class="chapo">Touchez un mot : son original hébreu ou grec s’ouvre, avec sa définition, ses traductions et tous les versets où il apparaît. Si nous lui avons consacré une capsule, elle est là.</p>
        <ul class="points">
          <li><span class="ico">13</span><div><h3>Toutes les versions libres</h3><p>Louis Segond 1910, Darby, Martin, Ostervald, Crampon et bien d’autres, à comparer côte à côte.</p></div></li>
          <li><span class="ico grec">α</span><div><h3>Le Strong, en un toucher</h3><p>Les numéros Strong hébreux et grecs, reliés à chaque mot de la Darby.</p></div></li>
          <li><span class="ico">⧉</span><div><h3>Pensé pour préparer un message</h3><p>Sélectionnez des versets, copiez-les avec leur référence, comparez-les dans toutes les versions.</p></div></li>
        </ul>
      </div>
      <div class="demo apparait" id="demo"><div class="chargement" style="padding:40px 0"></div></div>
    </div>
  </section>
  <section class="section teinte">
    <div class="contenu">
      <div style="display:flex;align-items:end;justify-content:space-between;gap:20px;flex-wrap:wrap">
        <div><span class="surtitre">Les capsules</span><h2 class="h2">Un mot. Une minute.</h2></div>
        <a class="lien-fleche" href="#/mots">Toutes les capsules</a>
      </div>
      <div class="rail" style="margin-top:28px">${sortis.slice(0, 10).map(vignette).join('')}${avenir.map(vignette).join('')}</div>
    </div>
  </section>
  ${blocVision()}
  <section class="section appel-don">
    <div class="contenu apparait">
      <span class="surtitre">Soutenir</span>
      <h2 class="h2">Mettez la Parole <span class="or">à la portée de tous.</span></h2>
      <p class="chapo">Ce site est gratuit, sans publicité. Votre don finance les capsules, la Bible en ligne et les émissions à venir.</p>
      <a class="btn btn-braise" href="#/soutenir">Je soutiens le projet</a>
    </div>
  </section>`;
  $('#f-heros').addEventListener('submit', (e) => { e.preventDefault(); chercherGlobal(e.target.q.value); });
  $$('.exemples button').forEach((b) => b.addEventListener('click', () => chercherGlobal(b.dataset.q)));
  $('#carte-jour .jouer')?.addEventListener('click', () => ouvrirCapsule(jour));
  brancherVignettes(app);
  demoAccueil();
  animer();
}
async function demoAccueil() {
  const d = $('#demo'); if (!d) return;
  const jn = await livreJSON('jnd', 'JHN');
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
  if (!v || !PAR_V[v]) { aller(`#/bible/${pref.v}/${pref.livre}/${pref.chap}`); return; }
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
  if (!memeChap) {
    app.innerHTML = `<div class="lecteur">${barreLecteur()}<div id="texte-zone"><div class="chargement">Chargement…</div></div></div>`;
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
    <button class="choix livre" id="b-livre" aria-haspopup="dialog" aria-label="${esc(l.nom)} ${c}, changer de livre ou de chapitre"><span class="nom-long">${esc(l.nom)} ${c}</span><span class="nom-court">${esc(l.abr ?? l.nom)} ${c}</span> ${ICO.bas}</button>
    <button class="choix" id="b-version" aria-haspopup="dialog" title="${esc(ver.nom)}">${esc(ver.court)} <small>${esc(ver.nom.replace(/ · .*/, ''))}</small> ${ICO.bas}</button>
    <button class="bascule" id="b-comparer" aria-pressed="${!!pref.v2}" title="Comparer des versions"><span aria-hidden="true">⫴</span><span class="txt">Comparer</span></button>
    <button class="bascule" id="b-strong" aria-pressed="${pref.strong}" title="Afficher le grec et l’hébreu (Strong)"><span class="g">α</span><span class="txt">Strong</span></button>
    <button class="bascule" id="b-ecouter" title="Écouter ce chapitre"${AUDIOS && LEC && audiosPour(LEC.code, LEC.c).length ? '' : ' hidden'}>${ICO.casque}<span class="txt">Écouter</span></button>
    <span class="espace"></span>
    <button class="ico-btn mobile-seul" id="b-chercher" aria-label="Chercher dans la Bible">${ICO.loupe}</button>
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
  $('#b-chercher').addEventListener('click', feuilleRecherche);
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
    const h = typeof x === 'object' && x.h ? `<h3>${esc(x.h)}</h3>` : '';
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
      const h = typeof a === 'object' && a?.h ? `<h3 class="rang-titre">${esc(a.h)}</h3>` : '';
      rangs += `${h}<div class="${cls} cel-a">${a ? vers(sansH(a), k, strongA) : ''}</div>` + autres.map((x, i) => {
        const chx = chs[i]; const b = chx?.[k - 1];
        return `<div class="${cls} cel-b cel-${lettres[i]}" data-court="${esc(PAR_V[x].court)}">${b ? vers(sansH(b), k, pref.strong && x === 'jnd') : (chx ? '' : k === 1 ? `<p class="vide-livre">Ce livre n’est pas dans la ${esc(PAR_V[x].nom)}.</p>` : '')}</div>`;
      }).join('');
    }
    corps = `<div class="colonnes" id="c1" style="--nc:${autres.length + 1}">${rangs}</div>`;
  }
  const prec = chapVoisin(-1), suiv = chapVoisin(1);
  zone.innerHTML = `<article class="page-texte${v2 ? ' double' : ''}${autres.length > 1 ? ' triple' : ''}">
    <header class="tete-chapitre"><div class="livre-nom">${esc(l.nom)}</div><div class="num">${c}</div><div class="version">${esc(ver.nom)}${autres.length ? ` · comparée à ${autres.map((x) => esc(PAR_V[x].nom)).join(' et ')}` : ''}</div></header>
    ${ch.length ? corps : '<p class="vide-livre">Ce chapitre n’existe pas dans cette version.</p>'}
    ${htmlExternes(code, c)}
    <nav class="pied-chap">${prec ? `<a href="${prec.h}">← ${esc(prec.t)}</a>` : '<span></span>'}${suiv ? `<a href="${suiv.h}">${esc(suiv.t)} →</a>` : '<span></span>'}</nav>
    <p class="credit">${esc(ver.nom)} · ${esc(ver.licence)} · ${esc(ver.credit)}${mentionDirecte(v)}${autres.map((x) => `<br>${esc(PAR_V[x].nom)} · ${esc(PAR_V[x].licence)}${PAR_V[x].direct ? ' · ' + esc(PAR_V[x].credit) + mentionDirecte(x) : ''}`).join('')}</p>
  </article>
  ${prec ? `<a class="nav-chap prec" href="${prec.h}" aria-label="Chapitre précédent">${ICO.g}</a>` : ''}${suiv ? `<a class="nav-chap suiv" href="${suiv.h}" aria-label="Chapitre suivant">${ICO.d}</a>` : ''}`;
  $$('[data-chg]', zone).forEach((b) => b.addEventListener('click', () => choisirVersion(b.dataset.chg)));
  $$('[data-ajouter]', zone).forEach((b) => b.addEventListener('click', () => choisirVersion('v3')));
  $$('[data-retirer]', zone).forEach((b) => b.addEventListener('click', () => { pref.v3 = null; sauver(); rendreChapitre(); majSelection(); }));
  zone.onclick = clicTexte;
  for (const k of LEC.sel) $$(`[data-v="${k}"]`, zone).forEach((e) => e.classList.add('sel'));
  majSelection();
  majEcouter();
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
    <button id="s-toutes">Toutes les versions</button><button id="s-lien">Lien</button>
    <button class="x" id="s-x" aria-label="Annuler la sélection">${ICO.x}</button>`;
  s.hidden = false;
  $('#s-copier').onclick = async () => copier(await texteCopie(LEC.v, vs), 'Versets copiés');
  $('#s-copier2') && ($('#s-copier2').onclick = async () => { const blocs = []; for (const x of [LEC.v, ...autres]) blocs.push(await texteCopie(x, vs)); copier(blocs.join('\n\n'), `${blocs.length} versions copiées`); });
  $('#s-toutes').onclick = () => toutesVersions(vs);
  $('#s-lien').onclick = () => copier(`${location.origin}${location.pathname}#/bible/${LEC.v}/${LEC.code}/${LEC.c}/${vs[0]}${vs.length > 1 ? '-' + vs[vs.length - 1] : ''}`, 'Lien copié');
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
  if (!CONFIG.youversion) return (AUDIOS = []);
  try {
    const j = await yv('/audio-bibles?language_ranges[]=fr&page_size=99');
    AUDIOS = (await Promise.all((j.data ?? []).map(async (a) => {
      const idx = await yv(`/audio-bibles/${encodeURIComponent(a.id)}/index`).catch(() => null);
      const livres = {};
      for (const b of idx?.books ?? []) livres[b.id] = new Set((b.chapters ?? []).map((ch) => +ch.id));
      return { ...a, livres, nb: Object.keys(livres).length };
    }))).filter((a) => a.nb).sort((a, b) => b.nb - a.nb);
  } catch { AUDIOS = []; }
  return AUDIOS;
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
  d.innerHTML = `<audio preload="none"></audio>
    <button class="eco-jouer" aria-label="Lecture">${ICO.play ?? '▶'}</button>
    <div class="eco-info"><a class="eco-ref" href="#"></a><small class="eco-nom"></small></div>
    <div class="eco-piste"><input type="range" class="eco-barre" min="0" max="1000" value="0" aria-label="Position"><span class="eco-temps">0:00</span></div>
    <select class="eco-choix" aria-label="Enregistrement" hidden></select>
    <button class="eco-x" aria-label="Fermer le lecteur">${ICO.x}</button>
    <p class="eco-credit"></p>`;
  document.body.append(d);
  const au = $('audio', d);
  $('.eco-jouer', d).onclick = () => (au.paused ? au.play() : au.pause());
  $('.eco-x', d).onclick = fermerEcoute;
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
    const ch = await yv(`/audio-bibles/${encodeURIComponent(rec.id)}/books/${code}/chapters/${c}`);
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
  const [v0, ...q0] = rest; const v0b = PAR_V[v0] ? v0 : pref.v; const v = v0b === 'org' || PAR_V[v0b]?.direct ? 'lsg' : v0b; const q = decodeURIComponent(q0.join('/'));
  app.innerHTML = `<div class="lecteur"><div class="resultats" id="res"><div class="chargement">Recherche dans la ${esc(PAR_V[v].nom)}…</div></div></div>`;
  const txt = await charger(`data/bibles/${v}/recherche.txt`);
  const phrase = q.match(/^"(.+)"$/);
  const mots = phrase ? [phrase[1]] : q.split(/\s+/).filter((w) => w.length > 1 || /\d/.test(w));
  const res = $('#res');
  if (!mots.length) { res.innerHTML = '<p>Entrez au moins un mot.</p>'; return; }
  const regs = mots.map((w) => new RegExp(`(^|[^\\p{L}])(${motifMot(w)})`, 'iu'));
  const surl = new RegExp(`(${mots.map(motifMot).join('|')})`, 'giu');
  let filtre = 'tout';
  const lignes = txt.split('\n');
  const trouves = [];
  for (const ligne of lignes) { const i = ligne.indexOf('\t'); const t = ligne.slice(i + 1); if (regs.every((r) => r.test(t))) trouves.push([ligne.slice(0, i), t]); }
  const dessiner = () => {
    const f = trouves.filter(([r]) => filtre === 'tout' || livreDe(r.split(' ')[0]).groupe === filtre);
    res.innerHTML = `<h2>« ${esc(q)} »</h2><p class="meta">${f.length.toLocaleString('fr-FR')} verset${f.length > 1 ? 's' : ''} dans la ${esc(PAR_V[v].nom)}${f.length > 300 ? ' · 300 premiers affichés' : ''}</p>
      <div class="filtres">${[['tout', 'Toute la Bible'], ['at', 'Ancien Testament'], ['nt', 'Nouveau Testament'], ['dc', 'Deutérocanoniques']].map(([k, t]) => `<button data-f="${k}" aria-pressed="${filtre === k}">${t}</button>`).join('')}
      <select id="r-v" aria-label="Version" style="margin-left:auto;border-radius:999px;padding:6px 12px;border:1px solid var(--l-filet);background:var(--l-fond-2);color:var(--l-texte);font:600 .82rem var(--sans)">${VERSIONS.filter((x) => !x.direct).map((x) => `<option value="${x.id}" ${x.id === v ? 'selected' : ''}>${esc(x.nom)}</option>`).join('')}</select></div>
      ${f.slice(0, 300).map(([r, t]) => { const [code, cv] = r.split(' '); const [c, vv] = cv.split(':'); return `<a class="res" href="#/bible/${v}/${code}/${c}/${vv}"><b>${esc(livreDe(code).nom)} ${c}.${vv}</b><p>${esc(t).replace(surl, '<mark>$1</mark>')}</p></a>`; }).join('')}
      ${f.length ? '' : '<p>Aucun verset ne contient tous ces mots. Essayez un autre mot ou une autre version.</p>'}`;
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
    ${ok ? `<video controls playsinline preload="none" poster="${aff}" src="${esc(m.video)}"></video>`
      : `<div class="affiche"><img src="${aff}" alt="" onerror="this.style.opacity=0"><div class="msg"><span class="pastille"><i></i>Bientôt</span><p style="margin:10px 0 0;font-weight:700">Cette capsule sort le ${dateFr(m.sortie)}.</p></div></div>`}
    <div class="infos"><div class="sens">${esc(m.sens)}</div>
      ${m.verset ? `<p>« ${esc(m.verset.texte)} »</p><p class="ref">${esc(m.verset.ref)}</p>` : ''}
      ${m.orateur ? `<p style="font-family:var(--sans);font-size:.82rem;color:var(--clair-3)">Extrait : ${esc(m.orateur)}${m.eglise ? ' · ' + esc(m.eglise) : ''}</p>` : ''}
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
  const heb = n[0] === 'H';
  const autresBtns = (autres ?? []).filter((x) => x !== n);
  p.innerHTML = `<div class="p-tete"><span class="num">${n}</span><span class="langue">${heb ? 'Hébreu · Ancien Testament' : 'Grec · Nouveau Testament'}</span>
    <button id="p-x" aria-label="Fermer">${ICO.x}</button></div><div class="p-corps"><div class="chargement" style="padding:60px 0"></div></div>`;
  $('#p-x', p).onclick = fermerPanneau;
  const corps = $('.p-corps', p);
  corps.innerHTML = (autresBtns.length ? `<div class="puces" style="margin-bottom:12px">${[n, ...autresBtns].map((x) => `<a href="#" data-s="${x}" class="btn btn-petit" style="height:30px">${x}</a>`).join('')}</div>` : '') + (await htmlFiche(n, { focus, forme }))
    + `<div class="p-actions"><a class="btn btn-petit" href="#/strong/${n}">Ouvrir la fiche complète</a><button class="btn btn-petit" id="p-cop">Copier la fiche</button></div>`;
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
  app.innerHTML = `<div class="page"><a class="lien-fleche" href="#/lexique" style="flex-direction:row-reverse">Lexique</a><div id="ps" style="max-width:760px;margin:28px auto 0"><div class="chargement"></div></div></div>`;
  const f = await fiche(n);
  const ps = $('#ps');
  if (!f) { ps.innerHTML = '<p>Ce numéro Strong n’existe pas.</p>'; return; }
  ps.innerHTML = `<span class="surtitre">${n} · ${n[0] === 'H' ? 'Hébreu' : 'Grec'}</span>` + (await htmlFiche(n));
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
    <p class="chapo">Les 14 197 mots du dictionnaire de Strong, avec leurs traductions françaises dans la Darby. Cherchez par mot français, par mot grec ou hébreu, ou par numéro.</p>
    <div class="outils-liste"><input id="lx-q" placeholder="amour, ἀγάπη, agapê, G26, H157…" aria-label="Chercher dans le lexique" autocomplete="off">
    <div class="puces-filtre" id="lx-f"><button data-f="cap" aria-pressed="true">Avec une capsule</button><button data-f="G" aria-pressed="false">Grec</button><button data-f="H" aria-pressed="false">Hébreu</button></div></div>
    <div class="lexique" id="lx"><div class="chargement"></div></div></div>`;
  const liste = await charger('data/strong/liste.json');
  let filtre = 'cap';
  const lx = $('#lx'), q = $('#lx-q');
  const dessiner = () => {
    const k = norm(q.value.trim()).replace(/ς/g, 'σ');
    const num = k.match(/^([gh])\s?0*(\d+)$/);
    let r = liste;
    if (num) r = r.filter((e) => e[0] === num[1].toUpperCase() + num[2]);
    else if (k) r = r.filter((e) => norm(e[1]).replace(/ς/g, 'σ').includes(k) || norm(e[2]).includes(k) || norm(e[3]).split(', ').some((w) => w.startsWith(k)));
    if (filtre === 'cap') r = r.filter((e) => MOTS_PAR_NUM[e[0]]); else r = r.filter((e) => e[0][0] === filtre);
    if (k) r = [...r].sort((a, b) => b[4] - a[4]);
    lx.innerHTML = r.slice(0, 200).map(([n, l, x, fr, c]) => `<a class="lex" href="#/strong/${n}" data-s="${n}"><span class="n">${n}</span><span class="l ${n[0] === 'H' ? 'hebreu' : 'grec'}" style="text-align:left">${esc(l)}<small>${esc(x)}</small></span><span class="f">${esc(fr)}${MOTS_PAR_NUM[n] ? ' <span class="vid">▶ capsule</span>' : ''}</span><span class="c">${c ? c.toLocaleString('fr-FR') + ' v.' : ''}</span></a>`).join('')
      || '<p style="color:var(--clair-2)">Aucun mot. Essayez « Grec » ou « Hébreu » pour chercher dans tout le lexique.</p>';
  };
  q.oninput = dessiner;
  $$('#lx-f button').forEach((b) => (b.onclick = () => { filtre = b.dataset.f; $$('#lx-f button').forEach((x) => x.setAttribute('aria-pressed', x === b)); dessiner(); }));
  lx.addEventListener('click', (e) => { const a = e.target.closest('.lex'); if (a) { e.preventDefault(); ouvrirStrong(a.dataset.s); } });
  dessiner();
}

// ======================================================================
// CAPSULES
// ======================================================================
function brancherVignettes(racine) {
  racine.addEventListener('click', (e) => { const a = e.target.closest('[data-mot]'); if (!a) return; e.preventDefault(); ouvrirCapsule(MOTS.find((m) => m.id === a.dataset.mot)); });
}
function pageMots() {
  const series = [...new Map(MOTS.map((m) => [m.serie, m.libelle])).entries()];
  app.innerHTML = `<div class="page"><span class="surtitre">Les capsules</span><h1 class="h2">${MOTS.length} mots. <span class="or">Une minute chacun.</span></h1>
    <p class="chapo">Chaque capsule explique un mot hébreu ou grec : son sens, un verset, et ce qu’il change pour toi. Les prochaines sortent chaque jour.</p>
    <div class="outils-liste"><input id="m-q" placeholder="Chercher : grâce, χάρις, Jean 3…" aria-label="Chercher une capsule" autocomplete="off"></div>
    <div class="puces-filtre" id="m-f" style="margin-bottom:26px"><button data-f="" aria-pressed="true">Toutes</button><button data-f="sortie" aria-pressed="false">Déjà sorties</button>${series.map(([s, l]) => `<button data-f="${s}" aria-pressed="false">${esc(l.replace(/ · .*/, ''))}</button>`).join('')}</div>
    <div class="grille-vignettes" id="m-g"></div></div>`;
  let f = '';
  const g = $('#m-g'), q = $('#m-q');
  const dessiner = () => {
    const k = norm(q.value.trim());
    let r = MOTS.filter((m) => !f || (f === 'sortie' ? publie(m) : m.serie === f));
    if (k) r = r.filter((m) => [m.mot, m.translit, m.sens, m.verset?.ref, m.verset?.texte, m.orateur].some((x) => norm(x).includes(k)));
    r = [...r].sort((a, b) => (publie(a) !== publie(b) ? (publie(a) ? -1 : 1) : a.sortie < b.sortie ? (publie(a) ? 1 : -1) : (publie(a) ? -1 : 1)));
    g.innerHTML = r.map(vignette).join('') || '<p style="color:var(--clair-2)">Aucune capsule.</p>';
  };
  q.oninput = dessiner;
  $$('#m-f button').forEach((b) => (b.onclick = () => { f = b.dataset.f; $$('#m-f button').forEach((x) => x.setAttribute('aria-pressed', x === b)); dessiner(); }));
  brancherVignettes(g);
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
      <div class="carte apparait"><div class="ico">✦</div><h3>Christ au centre</h3><p>Chaque mot nous ramène à Jésus et à ce qu’il a fait pour nous.</p></div>
      <div class="carte apparait"><div class="ico grec">α</div><h3>La rigueur</h3><p>Le grec et l’hébreu exacts, des versets vérifiés, aucun raccourci trompeur.</p></div>
      <div class="carte apparait"><div class="ico">⏱</div><h3>Une minute</h3><p>Court, clair et beau, pour être vu, compris et partagé.</p></div>
    </div>
  </div></section>
  <section class="section" style="padding-top:0"><div class="contenu">
    <span class="surtitre">Déjà</span><h2 class="h2">${MOTS.length} capsules <span class="or">et ce n’est qu’un début.</span></h2>
    <div class="chiffres" style="margin-top:34px;border-radius:22px;border:1px solid var(--filet)">
      <div><b>${nbSorties}</b><span>capsules déjà publiées</span></div>
      <div><b>${MOTS.length - nbSorties}</b><span>prêtes, à paraître</span></div>
      <div><b>4</b><span>réseaux chaque jour</span></div>
      <div><b>${NB_FR()}</b><span>Bibles sur ce site</span></div>
    </div>
    <ul class="affecte" style="grid-template-columns:1fr 1fr;display:grid">
      <li><span class="ico">①</span><div><h3>Saison 1 · La nouvelle naissance</h3><p>Vingt mots pour naître de nouveau : τέκνον, υἱός, χάρις…</p></div></li>
      <li><span class="ico">✶</span><div><h3>En route vers Noël · Spécial Noël</h3><p>Les mots de l’attente et de la venue du Sauveur.</p></div></li>
      <li><span class="ico">②</span><div><h3>Les saisons « Grandis » et « Les voix »</h3><p>Des serviteurs de Dieu expliquent un mot, puis nous l’ouvrons ensemble.</p></div></li>
      <li><span class="ico">Ω</span><div><h3>De l’Alpha à l’Oméga, les jeudis, les quiz</h3><p>Des rendez-vous chaque semaine pour apprendre en s’amusant.</p></div></li>
    </ul>
  </div></section>
  ${blocVision()}
  <section class="section appel-don"><div class="contenu apparait">
    <h2 class="h2">Construisons-le <span class="or">ensemble.</span></h2>
    <p class="chapo">Chaque don fait avancer la vision : plus de capsules, une Bible plus complète, des émissions et une chaîne en continu.</p>
    <a class="btn btn-braise" href="#/soutenir">Soutenir le projet</a>
  </div></section>`;
  animer();
}
function zeffyEmbed(url) {
  const m = String(url || '').match(/^https:\/\/www\.zeffy\.com\/(?:([a-z]{2}-[A-Za-z]{2})\/)?(?:embed\/)?(donation-form|ticketing|peer-to-peer)\/([\w-]+)/);
  return m ? `https://www.zeffy.com/${m[1] || 'fr-CA'}/embed/${m[2]}/${m[3]}` : null;
}
function pageSoutenir() {
  app.innerHTML = `
  <section class="bandeau-page"><div class="contenu grille-2" style="align-items:start">
    <div><span class="surtitre">Soutenir</span>
      <h1 class="h1">Semez <span class="or">dans la Parole.</span></h1>
      <p class="chapo" style="margin-top:26px">« Un mot de la Bible » est gratuit pour tous, sans publicité. Il vit grâce à ceux qui croient que la Parole doit être comprise, partagée et vécue partout.</p>
      <ul class="affecte">
        <li><span class="ico">▶</span><div><h3>Une capsule chaque jour</h3><p>Voix, musique, montage, recherche : chaque minute demande des heures de travail.</p></div></li>
        <li><span class="ico grec">α</span><div><h3>Une Bible plus complète</h3><p>Un lexique Strong en français, de nouvelles versions sous licence, des plans de lecture.</p></div></li>
        <li><span class="ico">◉</span><div><h3>Des émissions</h3><p>Tournages, invités, séries sur les personnages et les lieux de la Bible.</p></div></li>
        <li><span class="ico">∞</span><div><h3>Une chaîne 24 h sur 24</h3><p>Une chaîne en ligne qui diffuse la Parole jour et nuit, partout dans le monde.</p></div></li>
      </ul>
    </div>
    <div class="don-carte" id="don">
      <h3>Faire un don</h3>
      <div class="frequence" style="margin-top:20px"><button data-fq="1" aria-pressed="false">Une fois</button><button data-fq="m" aria-pressed="true">Chaque mois</button></div>
      <div class="montants">${[10, 25, 50, 100, 250].map((m, i) => `<button data-m="${m}" aria-pressed="${i === 1}">${m} $</button>`).join('')}<button data-m="autre" aria-pressed="false">Autre</button></div>
      <button class="btn btn-braise" id="don-go">Je donne 25 $ par mois</button>
      <p class="avis" hidden id="don-avis">Le don en ligne ouvre très bientôt. Merci de votre générosité : revenez dans quelques jours, ou suivez-nous pour être prévenu.</p>
      <p class="note">Paiement sécurisé. Vous pourrez arrêter un don mensuel à tout moment.</p>
    </div>
  </div></section>
  <section class="section" style="padding-top:0"><div class="contenu">
    <span class="surtitre">Autres façons d’aider</span><h2 class="h2">Tout le monde <span class="or">peut porter le projet.</span></h2>
    <div class="cartes-3">
      <div class="carte"><div class="ico">🙏</div><h3>Priez</h3><p>Pour que chaque capsule touche un cœur et ouvre la Bible à quelqu’un.</p></div>
      <div class="carte"><div class="ico">↗</div><h3>Partagez</h3><p>Envoyez une capsule à quelqu’un qui en a besoin. C’est le plus beau des cadeaux.</p></div>
      <div class="carte"><div class="ico">＋</div><h3>Abonnez-vous</h3><p>Sur YouTube, Instagram, TikTok et Facebook : chaque abonné aide la Parole à aller plus loin.</p></div>
    </div>
  </div></section>`;
  let m = 25, fq = 'm';
  const maj = () => { $('#don-go').textContent = m === 'autre' ? 'Je choisis mon montant' : `Je donne ${m} $${fq === 'm' ? ' par mois' : ''}`; };
  $$('[data-m]').forEach((b) => (b.onclick = () => { m = b.dataset.m === 'autre' ? 'autre' : +b.dataset.m; $$('[data-m]').forEach((x) => x.setAttribute('aria-pressed', x === b)); maj(); }));
  $$('[data-fq]').forEach((b) => (b.onclick = () => { fq = b.dataset.fq; $$('[data-fq]').forEach((x) => x.setAttribute('aria-pressed', x === b)); maj(); }));
  $('#don-go').onclick = () => { $('#don-avis').hidden = false; };
  const z = zeffyEmbed(CONFIG.zeffy);
  if (z) {
    $('#don').classList.add('don-zeffy');
    $('#don').innerHTML = `<h3>Faire un don</h3>
      <iframe title="Formulaire de don sécurisé (Zeffy)" src="${esc(z)}" allowpaymentrequest allow="payment" loading="lazy"></iframe>
      <p class="note">Paiement sécurisé par Zeffy. Reçu envoyé par courriel. <a href="${esc(CONFIG.zeffy)}" target="_blank" rel="noopener">Ouvrir le formulaire dans une page</a></p>`;
  }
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
    <p style="color:var(--clair-3);font-size:.85rem;margin-top:28px">Numéros Strong de la Darby : module SWORD FreJND (CrossWire). Dictionnaire de Strong (1890) : Open Scriptures, CC BY-SA. Néo-Crampon Libre : © 2022 Fraternité de Tibériade, CC BY-SA 4.0.</p>
  </div>`;
}

// ---------- Clavier ----------
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { $('.bulle')?.remove(); if (!$('#feuille').hidden) fermerFeuille(); else if (!$('#panneau').hidden) fermerPanneau(); else if (LEC?.sel.size) { $('#s-x')?.click(); } return; }
  if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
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

function menuPlus() {
  const f = ouvrirFeuille(`<div class="feuille-tete"><h2>Un mot de la Bible</h2><button class="ico-btn" id="m-x" aria-label="Fermer">${ICO.x}</button></div>
    <div class="feuille-corps menu-plus">
      ${estInstallee() ? '' : `<button class="ligne-menu mise-avant" id="m-installer"><img src="img/icone-192.png" alt="" width="44" height="44"><span><b>Installer l’application</b><small>Sur l’écran d’accueil, en plein écran</small></span></button>`}
      <a class="ligne-menu" href="#/projet"><span class="pastille-ico">✦</span><span><b>Le projet</b><small>La vision et ce qui arrive</small></span></a>
      <a class="ligne-menu" href="#/versions"><span class="pastille-ico">§</span><span><b>Les versions</b><small>${NB_FR()} Bibles françaises et leurs sources</small></span></a>
      <a class="ligne-menu" href="#/soutenir"><span class="pastille-ico">♥</span><span><b>Soutenir</b><small>Porter le projet avec nous</small></span></a>
      <div class="reseaux-menu">
        <a href="https://www.youtube.com/@pasteurhamed" target="_blank" rel="noopener">YouTube</a><a href="https://www.instagram.com/un_mot_de_la_bible/" target="_blank" rel="noopener">Instagram</a><a href="https://www.tiktok.com/@hamedorouzime" target="_blank" rel="noopener">TikTok</a><a href="https://www.facebook.com/1499728966553646" target="_blank" rel="noopener">Facebook</a>
      </div>
    </div>`);
  $('#m-x', f).onclick = fermerFeuille;
  $('#m-installer', f) && ($('#m-installer', f).onclick = () => { fermerFeuille(); installer(); });
  $$('a.ligne-menu', f).forEach((a) => a.addEventListener('click', fermerFeuille));
}
$('#onglet-plus')?.addEventListener('click', menuPlus);

function feuilleRecherche() {
  const f = ouvrirFeuille(`<form class="feuille-tete" id="fr-form" role="search">${ICO.loupe}<input name="q" placeholder="Jean 3.16, amour, G26…" aria-label="Chercher" autocomplete="off" enterkeyhint="search"><button class="ico-btn" type="button" id="fr-x" aria-label="Fermer">${ICO.x}</button></form>
    <div class="feuille-corps"><p class="aide-recherche">Un passage (<b>Rm 8.28</b>), un ou plusieurs mots (<b>berger</b>), ou un numéro Strong (<b>G26</b>).</p></div>`);
  $('#fr-x', f).onclick = fermerFeuille;
  $('#fr-form', f).onsubmit = (e) => { e.preventDefault(); const q = e.target.q.value.trim(); if (!q) return; fermerFeuille(); chercherGlobal(q); };
  setTimeout(() => $('input', f).focus(), 60);
}
function optionsLecture() {
  const f = ouvrirFeuille(`<div class="feuille-tete"><h2>Lecture</h2><button class="ico-btn" id="o-x" aria-label="Fermer">${ICO.x}</button></div>
    <div class="feuille-corps menu-plus">
      <button class="ligne-menu" id="o-comparer"><span class="pastille-ico">⫴</span><span><b>${pref.v2 ? 'Arrêter la comparaison' : 'Comparer des versions'}</b><small>Deux ou trois versions côte à côte</small></span></button>
      <button class="ligne-menu" id="o-reglages"><span class="pastille-ico">Aa</span><span><b>Réglages de lecture</b><small>Taille, thème, mise en page, copie</small></span></button>
      <button class="ligne-menu" id="o-chercher"><span class="pastille-ico">⌕</span><span><b>Chercher</b><small>Un passage, un mot, un numéro Strong</small></span></button>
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
  $('.heros')?.after(b);
}
