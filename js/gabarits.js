// Un mot de la Bible · gabarits communs à l'application et aux pages fabriquées à l'avance (outils/pages.mjs)
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const dateLongue = (d) => { const [a, m, j] = d.split('-').map(Number); return `${j === 1 ? '1er' : j} ${MOIS[m - 1]} ${a}`; };
export const videoWeb = (u) => 'https://vhechurch.github.io/unmotdelabible-videos/v/' + u.split('/').pop();
export const affiche = (m) => `media/affiches/${m.id.toLowerCase()}.jpg`;

const BLOC = {
  accroche: (b) => `<p>${esc(b.texte)}</p>`,
  extrait: (b, m) => `<blockquote class="cap-extrait"><p>${esc(b.texte)}</p><cite>${esc(m.orateurMin ?? '')}${m.eglise ? ' · ' + esc(m.eglise) : ''}</cite></blockquote>`,
  mot: (b) => `<p class="cap-mot"><span class="grec" lang="el">${esc(b.mot)}</span> <i>${esc(b.translit)}</i> : <b>${esc(b.sens)}</b></p>`,
  barre: (b) => `<p><s>${esc(b.barre)}</s> Non. <b>${esc(b.titre)}</b> ${esc(b.sous)}</p>`,
  phrase: (b) => `<p>${esc(b.texte)}</p>`,
  verset: (b) => `<p>« ${esc(b.texte)} » <small>${esc(b.ref)}</small></p>`,
  appel: (b) => `<p class="cap-appel">${esc(b.texte)}</p>`,
};
// m : fiche de la capsule · texte : blocs du texte · url(route) : adresse · mots : [{ n, l, g }] · autres : capsules proches
export function pageCapsule(m, { texte = [], url, mots = [], autres = [], prec, suiv }) {
  const verset = m.verset ? `<figure class="cap-verset"><blockquote>« ${esc(m.verset.texte)} »</blockquote><figcaption>${m.lieu ? `<a href="${url(`bible/lsg/${m.lieu[0]}/${m.lieu[1]}/${m.lieu[2]}${m.lieu[3] ? '-' + m.lieu[3] : ''}`)}">${esc(m.verset.refMin)}</a>` : esc(m.verset.refMin)} · Louis Segond 1910${m.verset.grec ? `<span class="grec" lang="el">${esc(m.verset.grec)}</span>` : ''}</figcaption></figure>` : '';
  const iAppel = texte.findIndex((b) => b.t === 'appel');
  const debut = iAppel < 0 ? texte : texte.slice(0, iAppel); const fin = iAppel < 0 ? [] : texte.slice(iAppel);
  const rendre = (l) => l.map((b) => BLOC[b.t]?.(b, m) ?? '').join('');
  return `<div class="page page-capsule"><nav class="fil" aria-label="Fil d’Ariane"><a href="${url('mots')}">Les capsules</a> <span aria-hidden="true">›</span> <span>${esc(m.libelle)}</span></nav>
    <div class="cap-grille">
      <div class="cap-video"><video controls playsinline preload="none" poster="${affiche(m)}" width="432" height="768"><source src="${esc(videoWeb(m.video))}" type="video/mp4"><source src="${esc(m.video)}" type="video/mp4"></video></div>
      <article class="cap-corps">
        <h1><span class="surtitre">Que veut dire ce mot dans la Bible ?</span><span class="grec" lang="el">${esc(m.mot)}</span><span class="cap-translit">${esc(m.translit)}</span><span class="cap-sens">${esc(m.sensMin)}</span></h1>
        <p class="cap-date">Capsule du <time datetime="${m.sortie}">${dateLongue(m.sortie)}</time>${m.duree ? ` · ${m.duree >= 60 ? '1 min' + (m.duree > 60 ? ' ' + String(m.duree - 60).padStart(2, '0') : '') : m.duree + ' s'}` : ''}</p>
        <div class="cap-actions"><button class="btn btn-braise" data-partager="${url('capsule/' + m.id)}">Partager</button>${m.lieu ? `<a class="btn" href="${url(`bible/lsg/${m.lieu[0]}/${m.lieu[1]}/${m.lieu[2]}`)}">Lire le passage</a>` : ''}</div>
        <h2>Le texte de la capsule</h2>
        <div class="cap-texte">${rendre(debut)}${verset}${rendre(fin)}</div>
        ${mots.length ? `<h2>${mots.length > 1 ? 'Les mots' : 'Le mot'} dans le lexique</h2><ul class="cap-mots">${mots.map((x) => `<li><a href="${url('strong/' + x.n)}"><span class="${x.n[0] === 'H' ? 'hebreu' : 'grec'}">${esc(x.l)}</span> <b>${esc(x.g)}</b> <small>Strong ${x.n}</small></a></li>`).join('')}</ul>` : ''}
      </article>
    </div>
    ${autres.length ? `<section class="cap-autres"><h2 class="h2">À découvrir <span class="or">ensuite.</span></h2><div class="grille-vignettes">${autres.map((x) => vignette(x, url)).join('')}</div></section>` : ''}
    <nav class="pied-chap cap-pied">${prec ? `<a href="${url('capsule/' + prec.id)}">← <span class="grec">${esc(prec.mot)}</span></a>` : '<span></span>'}${suiv ? `<a href="${url('capsule/' + suiv.id)}"><span class="grec">${esc(suiv.mot)}</span> →</a>` : '<span></span>'}</nav></div>`;
}
export const vignette = (m, url) => `<a class="vignette" href="${url('capsule/' + m.id)}">
    <img src="${affiche(m)}" alt="" width="216" height="384" loading="lazy">
    <span class="bas"><span class="grec">${esc(m.mot)}</span><small>${esc(m.sens)}</small></span></a>`;
// Capsules dont le verset se trouve dans ce chapitre
export const capsulesDuChapitre = (liste, code, c, url) => { const l = liste.filter((m) => m.lieu?.[0] === code && m.lieu[1] === c); return l.length ? `<aside class="cap-chapitre"><h2>Un mot de ce chapitre, en une minute</h2>${l.map((m) => `<a href="${url('capsule/' + m.id)}"><img src="${affiche(m)}" alt="" width="54" height="96" loading="lazy"><span><span class="grec" lang="el">${esc(m.mot)}</span><b>${esc(m.sensMin)}</b><small>${esc(m.verset.refMin)}</small></span></a>`).join('')}</aside>` : ''; };
// Tous les livres et chapitres d'une version
export function pageLivres(ver, livres, url) {
  const g = { at: 'Ancien Testament', nt: 'Nouveau Testament', dc: 'Livres deutérocanoniques' };
  const de = (k) => livres.filter((l) => ver.livres[l.code] && (k === 'dc' ? !['at', 'nt'].includes(l.groupe) : l.groupe === k));
  return `<div class="page page-livres"><span class="surtitre">${esc(ver.nom)}</span><h1 class="h2">Tous les livres <span class="or">de la Bible</span></h1><p class="chapo">Choisissez un livre et un chapitre. Vous pourrez ensuite comparer les versions et ouvrir chaque mot en hébreu ou en grec.</p>
    ${['at', 'nt', 'dc'].map((k) => { const l = de(k); return l.length ? `<h2>${g[k]}</h2><div class="livres-liste">${l.map((x) => `<section><h3>${esc(x.nom)}</h3><p>${ver.livres[x.code].map((_, i) => `<a href="${url(`bible/${ver.id}/${x.code}/${i + 1}`)}" aria-label="${esc(x.nom)} ${i + 1}">${i + 1}</a>`).join('')}</p></section>`).join('')}</div>` : ''; }).join('')}</div>`;
}
