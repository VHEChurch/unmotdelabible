// Fabrique toutes les pages du site pour Google et les partages : chapitres, mots, capsules, thèmes, pages fixes.
//   node outils/pages.mjs <dossier du site> [--date AAAA-MM-JJ]      (clé du coffre : variable COFFRE_CLE)
// Lancé à chaque publication (outils/construire.mjs) et chaque nuit par GitHub (.github/workflows/jour.yml).
// Ne dépend que du dossier du site : il peut être relancé autant de fois qu'on veut.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { pathToFileURL } from 'node:url';
const R = path.resolve(process.argv[2] ?? '.');
const iD = process.argv.indexOf('--date');
const AUJ = iD > 0 ? process.argv[iD + 1] : new Date().toISOString().slice(0, 10);
const { creerAdresses, TITRES, titreComplet, SITE, slug, couper } = await import(pathToFileURL(path.join(R, 'js/adresses.js')).href);
const { pageCapsule, pageLivres, capsulesDuChapitre, vignette, videoWeb, heros, suiteAccueil, pageListeParcours, pageParcours, pageJourParcours } = await import(pathToFileURL(path.join(R, 'js/gabarits.js')).href);
const lire = (f) => JSON.parse(fs.readFileSync(path.join(R, f), 'utf8'));
let ecrits = 0, pages = 0;
const ecrire = (f, c) => {
  const p = path.join(R, f); const b = Buffer.isBuffer(c) ? c : Buffer.from(c);
  if (fs.existsSync(p) && fs.readFileSync(p).equals(b)) return;
  fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, b); ecrits++;
};
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// ---------- 1. Les capsules sortent du coffre le jour venu ----------
const CLE = Buffer.from(process.env.COFFRE_CLE ?? '', 'hex');
if (CLE.length !== 32) { console.error('Clé du coffre absente (COFFRE_CLE).'); process.exit(1); }
const coffre = path.join(R, '.outils/coffre');
const toutes = fs.readdirSync(coffre).filter((f) => f.endsWith('.bin')).map((f) => {
  const b = fs.readFileSync(path.join(coffre, f));
  const d = crypto.createDecipheriv('aes-256-gcm', CLE, b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28));
  return JSON.parse(zlib.gunzipSync(Buffer.concat([d.update(b.subarray(28)), d.final()])));
}).sort((a, b) => (a.fiche.sortie === b.fiche.sortie ? (a.fiche.id < b.fiche.id ? -1 : 1) : a.fiche.sortie < b.fiche.sortie ? -1 : 1));
const sorties = toutes.filter((x) => x.fiche.sortie <= AUJ);
const nbFutures = toutes.length - sorties.length;
const CAPS = sorties.map((x) => { const { texte, ...f } = x.fiche; return f; });
const TEXTES = Object.fromEntries(sorties.map((x) => [x.fiche.id, x.fiche.texte]));
for (const x of sorties) {
  ecrire(`media/affiches/${x.fiche.id.toLowerCase()}.jpg`, Buffer.from(x.affiche, 'base64'));
  ecrire(`media/og/${x.fiche.slug}.jpg`, Buffer.from(x.og, 'base64'));
}
ecrire('data/capsules.json', JSON.stringify({ capsules: CAPS, avenir: { nb: nbFutures } }));
ecrire('data/capsules-textes.json', JSON.stringify(TEXTES));

// ---------- 2. Données ----------
const LIVRES = lire('data/bibles/livres.json');
const LSG = lire('data/bibles/versions.json').find((v) => v.id === 'lsg');
const FICHES = {};
for (const f of fs.readdirSync(path.join(R, 'data/strong')).filter((f) => /^[GH]\d+\.json$/.test(f))) Object.assign(FICHES, lire('data/strong/' + f));
const DEFINIS = Object.keys(FICHES).filter((n) => FICHES[n].df).sort((a, b) => (a[0] === b[0] ? a.slice(1) - b.slice(1) : a < b ? -1 : 1));
const strong = Object.fromEntries(DEFINIS.map((n) => [n, slug(FICHES[n].x)]));
ecrire('data/adresses-strong.json', JSON.stringify(strong));
const app = fs.readFileSync(path.join(R, 'js/app.js'), 'utf8');
const THEMES = new Function('return ' + app.match(/const MED_THEMES = (\[[\s\S]*?\n\]);/)[1])();
const { versURL: url } = creerAdresses(LIVRES, { strong, capsules: CAPS, themes: THEMES.map((t) => t.id) });
const nomL = Object.fromEntries(LIVRES.map((l) => [l.code, l.nom]));
const abr = Object.fromEntries(LIVRES.map((l) => [l.code, l.abr]));
const livre = new Map();
const lsg = (c) => { if (!livre.has(c)) livre.set(c, lire(`data/bibles/lsg/${c}.json`)); return livre.get(c); };
const plat = (x) => (typeof x === 'string' ? x : x?.t ?? '').replace(/[⟨⟩]/g, '');

// ---------- 3. Fabrication d'une page ----------
const COQUILLE = fs.readFileSync(path.join(R, 'app.html'), 'utf8').replace(/\r\n/g, '\n');
const plan = []; // plan du site
const rempl = (t, re, v) => { if (!re.test(t)) throw new Error('repère absent : ' + re); return t.replace(re, () => v); };
function habiller(chemin, { titre, desc, html, image = '/media/og/accueil.jpg', index = true, ld = [], classe = '', type = 'website', canonique = chemin }) {
  const u = SITE + canonique; let t = COQUILLE;
  t = rempl(t, /<title>[^<]*<\/title>/, `<title>${esc(titreComplet(titre))}</title>`);
  t = rempl(t, /<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(desc)}">`);
  t = rempl(t, /<meta name="robots" content="[^"]*">/, `<meta name="robots" content="${index ? 'index, follow, max-image-preview:large' : 'noindex, follow'}">`);
  t = rempl(t, /<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${u}">`);
  for (const [p, v] of [['title', titre], ['description', desc], ['url', u], ['image', SITE + image], ['type', type]]) t = rempl(t, new RegExp(`<meta property="og:${p}" content="[^"]*">`), `<meta property="og:${p}" content="${esc(v)}">`);
  if (ld.length) t = t.replace('</head>', () => ld.map((x) => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...x }).replace(/</g, '\\u003c')}</script>`).join('\n') + '\n</head>');
  if (classe) t = t.replace('<body>', `<body class="${classe}">`);
  return rempl(t, /<main id="app" tabindex="-1"><\/main>/, `<main id="app" tabindex="-1" data-fabrique="1">${html}</main>`);
}
function page(chemin, o) {
  ecrire(chemin.slice(1) + 'index.html', habiller(chemin, o)); pages++;
  if (o.index !== false) plan.push([chemin, o.date]);
}
const fil = (...l) => ({ '@type': 'BreadcrumbList', itemListElement: l.map(([name, c], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + c })) });

// Chapitres (Louis Segond 1910)
const CODES = LIVRES.map((l) => l.code).filter((c) => LSG.livres[c]);
const SUITE = CODES.flatMap((c) => LSG.livres[c].map((_, i) => [c, i + 1]));
SUITE.forEach(([code, c], k) => {
  const ch = lsg(code)[c - 1]; const l = nomL[code]; const r = `bible/lsg/${code}/${c}`;
  const titres = ch.filter((x) => x?.h).map((x) => x.h);
  const mise = ch.some((x) => x?.p) ? 'par' : 'lignes';
  const lien = (x, avant, apres) => (x ? `<a href="${url(`bible/lsg/${x[0]}/${x[1]}`)}">${avant}${esc(nomL[x[0]])} ${x[1]}${apres}</a>` : '<span></span>');
  const vers = ch.map((x, i) => `${x?.h ? `<h2 class="t-section">${esc(x.h)}</h2>` : ''}<span class="v${x?.p ? ' p' : ''}" data-v="${i + 1}" id="v${i + 1}"><sup class="vn">${i + 1}</sup>${esc(typeof x === 'string' ? x : x?.t).replace(/⟨/g, '<span class="wj">').replace(/⟩/g, '</span>')}</span> `).join('');
  const [titre, desc] = TITRES.chapitre(l, c, LSG.nom, titres);
  page(url(r), {
    titre, desc, classe: 'lecture', type: 'article', image: `/media/og/livre-${slug(l)}.jpg`, ld: [fil(['La Bible', '/bible/lsg/'], [`${l} ${c}`, url(r)])],
    html: `<div class="lecteur"><div class="barre barre-attente"></div><div id="texte-zone"><article class="page-texte">
<header class="tete-chapitre"><h1 class="titre-chapitre"><span class="livre-nom">${esc(l)}</span> <span class="num">${c}</span></h1><div class="version">${esc(LSG.nom)}</div></header>
<div class="texte ${mise}" id="c1">${vers}</div>
${capsulesDuChapitre(CAPS, code, c, url)}
<nav class="pied-chap">${lien(SUITE[k - 1], '← ', '')}${lien(SUITE[k + 1], '', ' →')}</nav>
<p class="credit">${esc(LSG.nom)} · ${esc(LSG.licence)} · <a href="/bible/lsg/">Tous les livres de la Bible</a></p></article></div></div>`,
  });
});
{
  const [titre, desc] = TITRES.livres(LSG.nom); const html = pageLivres(LSG, LIVRES, url);
  page('/bible/lsg/', { titre, desc, html, ld: [fil(['La Bible', '/bible/lsg/'])] });
  page('/bible/', { titre, desc, html, index: false, canonique: '/bible/lsg/' }); // ouvre le dernier chapitre lu
}

// Mots du lexique définis en français
const parNum = {}; for (const m of CAPS) for (const n of m.strong) (parNum[n] ??= []).push(m);
const bloc = (h, c) => `<div class="p-bloc"><h2 class="p-h">${h}</h2>${c}</div>`;
for (const n of DEFINIS) {
  const f = FICHES[n]; const heb = n[0] === 'H'; const g = heb ? 'hebreu' : 'grec'; const c = url('strong/' + n);
  const [titre, desc] = TITRES.strong(n, f);
  const refs = f.r.filter((r) => LSG.livres[r.split('.')[0]]).slice(0, 15);
  const origine = esc(f.of).replace(/\b([GH]\d{1,4})\b/g, (m) => (strong[m] ? `<a href="${url('strong/' + m)}">${m}</a>` : m));
  page(c, {
    titre, desc, type: 'article',
    ld: [{ '@type': 'DefinedTerm', name: f.l, alternateName: f.x, termCode: n, description: f.df, inDefinedTermSet: SITE + '/lexique/' }, fil(['Lexique', '/lexique/'], [f.l, c])],
    html: `<div class="page"><a class="lien-fleche" href="/lexique/" style="flex-direction:row-reverse">Lexique</a><div id="ps" style="max-width:760px;margin:28px auto 0"><span class="surtitre">${n} · ${heb ? 'Hébreu' : 'Grec'}</span><h1 class="p-lemme ${g}">${esc(f.l)}</h1>
<div class="p-ligne"><span class="p-translit">${esc(f.x)}</span>${f.t ? `<span class="p-nature">${esc(f.t)}</span>` : ''}</div>${f.g ? `<div class="p-sens">${esc(f.g)}</div>` : ''}
${bloc('Définition', `<p class="p-def">${esc(f.df)}</p>`)}
${f.fr?.length ? bloc('Généralement traduit par', `<div class="puces">${f.fr.map(([w, k]) => `<span>${esc(w)}<em>${k}</em></span>`).join('')}</div><p class="p-note">Dans la traduction Darby.</p>`) : ''}
${f.of ? bloc('Origine du mot', `<p class="p-def p-origine">${origine}</p>`) : ''}
${parNum[n] ? bloc(parNum[n].length > 1 ? 'Les capsules sur ce mot' : 'La capsule sur ce mot', parNum[n].map((m) => `<p><a class="lien-fleche" href="${url('capsule/' + m.id)}">${esc(m.mot)} : ${esc(m.sensMin)}</a></p>`).join('')) : ''}
${refs.length ? bloc(`${f.n.toLocaleString('fr-FR')} fois dans ${f.nv.toLocaleString('fr-FR')} verset${f.nv > 1 ? 's' : ''}`, `<div class="occ">${refs.map((r) => { const [b, k, v] = r.split('.'); return `<a href="${url(`bible/lsg/${b}/${k}/${v}`)}"><b>${esc(abr[b])} ${k}.${v}</b> <span>${esc(plat(lsg(b)?.[k - 1]?.[v - 1]))}</span></a>`; }).join('')}</div>`) : ''}</div></div>`,
  });
}
{
  const [titre, desc] = TITRES.lexique();
  page('/lexique/', {
    titre, desc, ld: [fil(['Lexique', '/lexique/'])],
    html: `<div class="page"><span class="surtitre">Lexique</span><h1 class="h2">Les mots <span class="or">de l’hébreu et du grec</span></h1><p class="chapo">Les 14 197 mots du dictionnaire de Strong. Les mots grecs les plus courants du Nouveau Testament ont déjà leur définition en français ; pour les autres, vous voyez comment la Darby les traduit. Cherchez en français, en grec, en hébreu ou par numéro.</p><div class="lexique">${DEFINIS.map((n) => `<a class="lex" href="${url('strong/' + n)}"><span class="n">${n}</span><span class="l ${n[0] === 'H' ? 'hebreu' : 'grec'}" style="text-align:left">${esc(FICHES[n].l)}<small>${esc(FICHES[n].x)}</small></span><span class="f">${esc(FICHES[n].g)}</span></a>`).join('')}</div></div>`,
  });
}

// Capsules
CAPS.forEach((m, i) => {
  const mots = m.strong.filter((n) => FICHES[n]).map((n) => ({ n, l: FICHES[n].l, g: FICHES[n].g ?? FICHES[n].fr?.[0]?.[0] ?? '' }));
  const autres = [...CAPS.slice(i + 1), ...CAPS.slice(0, i).reverse()].slice(0, 4);
  const [titre, desc] = TITRES.capsule(m); const c = url('capsule/' + m.id);
  const texte = TEXTES[m.id].map((b) => [b.texte, b.sous].filter(Boolean).join(' ')).filter(Boolean).join(' ');
  page(c, {
    titre, desc, type: 'article', image: `/media/og/${m.slug}.jpg`, date: m.sortie,
    html: pageCapsule(m, { texte: TEXTES[m.id], url, mots, autres, prec: CAPS[i - 1], suiv: CAPS[i + 1] }),
    ld: [{
      '@type': 'VideoObject', name: titre, description: desc, thumbnailUrl: [`${SITE}/media/affiches/${m.id.toLowerCase()}.jpg`, `${SITE}/media/og/${m.slug}.jpg`],
      uploadDate: `${m.sortie}T06:00:00Z`, ...(m.duree ? { duration: `PT${m.duree}S` } : {}), contentUrl: videoWeb(m.video), transcript: texte, inLanguage: 'fr',
      publisher: { '@type': 'Organization', name: 'Un mot de la Bible', logo: { '@type': 'ImageObject', url: SITE + '/img/icone-512.png' } },
    }, fil(['Les capsules', '/capsules/'], [m.mot, c])],
  });
});
{
  const [titre, desc] = TITRES.mots(CAPS.length);
  page('/capsules/', {
    titre, desc, date: CAPS.at(-1)?.sortie, ld: [fil(['Les capsules', '/capsules/'])],
    html: `<div class="page"><span class="surtitre">Les capsules</span><h1 class="h2">Un mot. <span class="or">Une minute.</span></h1><p class="chapo">Chaque capsule explique un mot hébreu ou grec : son sens, un verset, et ce qu’il change pour toi. <b>${CAPS.length} capsules à voir</b>, une nouvelle chaque jour, ${nbFutures} à venir.</p><div class="grille-vignettes">${[...CAPS].reverse().map((m) => vignette(m, url)).join('')}</div></div>`,
  });
}

// Thèmes de méditation
for (const t of THEMES) {
  const [titre, desc] = TITRES.theme(t); const c = `/meditation/${t.id}/`;
  const passage = (r, i) => {
    const [, b, ch, a, z] = r.match(/^(\w+) (\d+)\.(\d+)(?:-(\d+))?$/); const f = z ? '-' + z : '';
    return `<a class="med-passage" href="${url(`bible/lsg/${b}/${ch}/${a}${f}`)}"><span class="med-num">${String(i + 1).padStart(2, '0')}</span><span class="med-p-corps"><b>${esc(b === 'PSA' ? 'Psaume' : nomL[b])} ${ch}.${a}${f}</b><span class="med-p-texte">${esc(couper(lsg(b)[ch - 1].slice(a - 1, z ?? a).map(plat).join(' '), 170))}</span></span></a>`;
  };
  page(c, { titre, desc, ld: [fil(['Méditation', '/meditation/'], [t.titre, c])], html: `<div class="page med-theme"><a class="lien-retour" href="/meditation/">← Tous les thèmes</a><header class="med-theme-tete"><div><span class="surtitre">Méditer sur</span><h1 class="h2">${esc(t.titre)}</h1><p>${esc(t.sous)} · ${t.passages.length} passages</p></div></header><div class="med-passages">${t.passages.map(passage).join('')}</div></div>` });
}

// Pages fixes, photographiées dans l'application (outils/photos.mjs)
for (const p of ['projet', 'soutenir', 'versions', 'contact', 'confidentialite', 'plan', 'meditation']) {
  const f = path.join(R, '.outils/fixes', p + '.html'); const [titre, desc] = TITRES[p]();
  page(`/${p}/`, { titre, desc, html: fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : `<div class="page"><h1 class="h2">${esc(titre)}</h1><p class="chapo">${esc(desc)}</p></div>` });
}

// Parcours guidés : la liste, et les pages des parcours validés (un brouillon n'est jamais fabriqué)
{
  // on repart de zéro : un parcours retiré ou repassé en brouillon ne doit laisser aucune page
  fs.rmSync(path.join(R, 'parcours'), { recursive: true, force: true });
  const liste = fs.existsSync(path.join(R, 'data/parcours.json')) ? lire('data/parcours.json').filter((p) => !p.brouillon) : [];
  const [titre, desc] = TITRES.parcours();
  page('/parcours/', { titre, desc, html: pageListeParcours(liste, url) });
  for (const p of liste.filter((x) => x.jours)) {
    const c = `/parcours/${p.id}/`; const [t1, d1] = TITRES.parcours(p);
    page(c, { titre: t1, desc: d1, ld: [fil(['Parcours guidés', '/parcours/'], [p.titre, c])], html: pageParcours(p, url) });
    for (const j of p.jours) {
      const cj = `${c}${j.n}/`; const [t2, d2] = TITRES.parcours(p, j);
      const capsule = CAPS.find((m) => m.id === j.mot.capsule);
      page(cj, { titre: t2, desc: d2, ld: [fil(['Parcours guidés', '/parcours/'], [p.titre, c], ['Jour ' + j.n, cj])], html: pageJourParcours(p, j, url, { capsule }) });
    }
  }
}

// Accueil
{
  const j = CAPS.at(-1); const [titre, desc] = TITRES.accueil();
  const org = { '@type': 'Organization', name: 'Un mot de la Bible', url: SITE + '/', logo: SITE + '/img/icone-512.png', sameAs: ['https://www.youtube.com/@pasteurhamed', 'https://www.instagram.com/un_mot_de_la_bible/', 'https://www.tiktok.com/@hamedorouzime', 'https://www.facebook.com/1499728966553646'] };
  page('/', {
    titre, desc, date: j?.sortie, ld: [{ '@type': 'WebSite', name: 'Un mot de la Bible', url: SITE + '/', inLanguage: 'fr', description: desc, publisher: org }],
    html: heros(j, { url }) + suiteAccueil({ capsules: CAPS, avenir: nbFutures, nbVersions: 16, nbVersets: lire('data/bibles/versions.json').filter((v) => v.id !== 'org').reduce((x, v) => x + v.versets, 0), url, vision: '' }),
  });
}

// ---------- 4. Page de secours, plan du site ----------
ecrire('404.html', rempl(COQUILLE, /<meta name="robots" content="[^"]*">/, '<meta name="robots" content="noindex, follow">'));
// Ma Bible : page personnelle, dessinée sur l'appareil (jamais indexée, absente du plan du site)
for (const p of ['ma-bible', 'compte']) ecrire(p + '/index.html', rempl(COQUILLE, /<meta name="robots" content="[^"]*">/, '<meta name="robots" content="noindex, follow">'));
ecrire('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${plan.map(([c, d]) => `<url><loc>${SITE}${c}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`);
ecrire('robots.txt', `User-agent: *\nDisallow: /recherche/\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`${AUJ} · ${pages} pages · ${CAPS.length} capsules sorties, ${nbFutures} au coffre · ${DEFINIS.length} mots définis · ${ecrits} fichiers écrits`);
