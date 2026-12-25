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

// ---------- Accueil (le haut de page est identique à l'avance et dans l'application : il n'est jamais redessiné) ----------
const LOUPE = '<svg width="17" height="17" viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="6" fill="none" stroke="currentColor" stroke-width="2"/><path d="m13 13 5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const JOUER = '<svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>';
const MUR = 'λόγος ἀγάπη χάρις πίστις ἐλπίς ζωή φῶς εἰρήνη δόξα ἀλήθεια πνεῦμα σωτηρία καρδία ὁδός ἐκκλησία βασιλεία ἄφεσις τέκνον υἱός καινός ἄνωθεν κύριος Χριστός'.split(' ');
const tuile = (d) => `<svg class="ic" viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const TUILE = {
  lire: tuile('<path d="M12 7.5C10 6 7.2 5.5 4 5.8v12.5c3.2-.3 6 .2 8 1.7 2-1.5 4.8-2 8-1.7V5.8c-3.2-.3-6 .2-8 1.7zM12 7.5V20"/><path class="a" d="M15.3 5.9v4.6l1.5-1.1 1.5 1.1V5.6"/>'),
  plan: tuile('<rect x="4" y="5.5" width="16" height="14.5" rx="2.4"/><path d="M4 10h16"/><path class="a" d="M8.5 3.5v4M15.5 3.5v4M9.2 14.8l1.9 1.9 3.8-3.9"/>'),
  parcours: tuile('<path d="M5 19.5c5 0 3-7 7-7s2-7 7-7"/><circle class="a" cx="19" cy="5.5" r="1.8"/><circle class="a" cx="5" cy="19.5" r="1.3"/>'),
  mediter: tuile('<path d="M9 11.5h6V20H9zM6.5 20h11"/><path class="a" d="M12 2.8c1.7 1.9 2.5 3.4 2.5 4.7a2.5 2.5 0 0 1-5 0c0-1.3.8-2.8 2.5-4.7z"/>'),
};
export function heros(jour, { nbVersions = 16, url }) {
  return `<section class="section heros">
    <div class="heros-fond"><div class="lueur"></div><div class="mur" aria-hidden="true">${Array.from({ length: 16 }, (_, i) => MUR.slice(i % 7).concat(MUR.slice(0, i % 7)).join(' ')).join('<br>')}</div></div>
    <div class="heros-in">
      <div>
        <p class="salut" id="h-salut" hidden></p>
        <span class="surtitre">Lire. Comprendre. Vivre.</span>
        <h1 class="h1"><span class="ligne">Chaque mot</span><span class="ligne or">compte.</span></h1>
        <p class="chapo">Lisez la Bible dans ${nbVersions} versions françaises, ouvrez chaque mot en hébreu ou en grec, et découvrez en une minute ce qu’il veut vraiment dire.</p>
        <div class="heros-actions">
          <a class="btn btn-braise" id="h-lire" href="${url('bible')}">Ouvrir la Bible</a>
          <a class="btn" href="${url('projet')}">Découvrir le projet</a>
        </div>
        <form class="recherche-heros" id="f-heros" role="search" action="/recherche/lsg/">
          ${LOUPE}<input name="q" placeholder="Un passage, un verset, un mot" aria-label="Chercher un passage, un verset ou un mot" autocomplete="off" enterkeyhint="search">
          <button class="btn btn-clair btn-petit" type="submit">Chercher</button>
        </form>
        <nav class="tuiles" aria-label="Raccourcis">
          <a class="tuile" id="t-lire" href="${url('bible')}">${TUILE.lire}<b>Lire</b><small>La Bible</small></a>
          <a class="tuile" id="t-plan" href="${url('plan')}">${TUILE.plan}<b>Plan</b><small>À votre rythme</small></a>
          <a class="tuile" id="t-parcours" href="${url('parcours')}">${TUILE.parcours}<b>Parcours</b><small>Jour après jour</small></a>
          <a class="tuile" id="t-mediter" href="${url('meditation')}">${TUILE.mediter}<b>Méditer</b><small>Un verset, 5 min</small></a>
        </nav>
      </div>
      ${jour ? `<div class="carte-jour" id="carte-jour">
        <span class="pastille etiquette"><i></i>Le mot du jour</span>
        <img src="${affiche(jour)}" alt="${esc(jour.mot)} · ${esc(jour.sensMin ?? jour.sens)}" width="432" height="768" fetchpriority="high">
        <a class="jouer" href="${url('capsule/' + jour.id)}" aria-label="Voir la capsule ${esc(jour.mot)}"><span>${JOUER}</span></a>
        <div class="legende"><p><b>${esc(jour.sens)}</b> · ${esc(jour.libelle)}</p></div>
      </div>` : ''}
    </div>
  </section>`;
}
// Le reste de l'accueil, dans l'ordre : chiffres, dernières capsules, la Bible mot à mot, la vision
export function suiteAccueil({ capsules, avenir, nbVersions, nbVersets, url, vision }) {
  return `<div class="chiffres">
    <div><b>${nbVersions}</b><span>versions françaises</span></div>
    <div><b>${(14197).toLocaleString('fr-FR')}</b><span>mots hébreux et grecs</span></div>
    <div><b>${nbVersets.toLocaleString('fr-FR')}</b><span>versets à lire et comparer</span></div>
    <div><b>${capsules.length}</b><span>capsules à voir, ${avenir} à venir</span></div>
  </div>
  <section class="section teinte">
    <div class="contenu">
      <div class="tete-rail"><div><span class="surtitre">Les capsules</span><h2 class="h2">Un mot. Une minute.</h2></div><a class="lien-fleche" href="${url('mots')}">Toutes les capsules</a></div>
      <div class="rail">${[...capsules].sort((a, b) => (a.sortie < b.sortie ? 1 : -1)).slice(0, 16).map((m) => vignette(m, url)).join('')}</div>
    </div>
  </section>
  <section class="section">
    <div class="contenu grille-2">
      <div class="apparait">
        <span class="surtitre">La Bible, mot à mot</span>
        <h2 class="h2">Derrière le français, <span class="or">le texte original.</span></h2>
        <p class="chapo">Touchez un mot : son original hébreu ou grec s’ouvre, avec sa définition, ses traductions et tous les versets où il apparaît. Si nous lui avons consacré une capsule, elle est là.</p>
        <ul class="points">
          <li><span class="ico grec">α</span><div><h3>Toutes les versions libres</h3><p>Louis Segond 1910, Darby, Martin, Ostervald, Crampon et bien d’autres, à comparer côte à côte.</p></div></li>
          <li><span class="ico grec">β</span><div><h3>Le Strong, en un toucher</h3><p>Les numéros Strong hébreux et grecs, reliés à chaque mot de la Darby.</p></div></li>
          <li><span class="ico grec">γ</span><div><h3>Pensé pour préparer un message</h3><p>Sélectionnez des versets, copiez-les avec leur référence, comparez-les dans toutes les versions.</p></div></li>
        </ul>
      </div>
      <div class="demo apparait" id="demo"><div class="ref">Jean 3.16 · Darby avec Strong</div><p class="verset-demo texte">Car Dieu a tant aimé le monde, qu’il a donné son Fils unique, afin que quiconque croit en lui ne périsse pas, mais qu’il ait la vie éternelle.</p></div>
    </div>
  </section>
  ${vision}
  <section class="section appel-don">
    <div class="contenu apparait">
      <span class="surtitre">Soutenir</span>
      <h2 class="h2">Mettez la Parole <span class="or">à la portée de tous.</span></h2>
      <p class="chapo">Ce site est gratuit, sans publicité. Priez pour lui, partagez une capsule, abonnez-vous : c’est ainsi qu’il avance.</p>
      <a class="btn btn-braise" href="${url('soutenir')}">Je soutiens le projet</a>
    </div>
  </section>`;
}

// ---------- Parcours guidés ----------
export function pageListeParcours(liste, url) {
  return `<div class="page page-parcours"><span class="surtitre">Parcours guidés</span>
    <h1 class="h2">Avancer avec Dieu, <span class="or">un jour à la fois.</span></h1>
    <p class="chapo">Chaque jour : un passage à lire, un mot hébreu ou grec qui l’éclaire, une question pour toi et une prière. Ta progression reste sur ton appareil.</p>
    <div class="pc-grille">${liste.map((p) => `<${p.bientot ? 'div' : 'a'} class="pc-carte${p.bientot ? ' bientot' : ''}"${p.bientot ? '' : ` href="${url('parcours/' + p.id)}"`} data-parcours="${esc(p.id)}">
      <span class="pc-jours"><b>${p.duree}</b>jours</span>
      <span class="pc-txt"><b>${esc(p.titre)}</b><small>${esc(p.sous)}</small><span>${esc(p.intro)}</span></span>
      <span class="pc-etat">${p.bientot ? 'Bientôt' : `${p.minutes} min par jour`}</span></${p.bientot ? 'div' : 'a'}>`).join('')}</div>
  </div>`;
}
export function pageParcours(p, url) {
  return `<div class="page page-parcours"><nav class="fil" aria-label="Fil d’Ariane"><a href="${url('parcours')}">Parcours guidés</a> <span aria-hidden="true">›</span> <span>${esc(p.titre)}</span></nav>
    <span class="surtitre">${p.duree} jours · ${p.minutes} min par jour</span>
    <h1 class="h2">${esc(p.titre)}. <span class="or">${esc(p.sous)}.</span></h1>
    <p class="chapo">${esc(p.intro)}</p>
    <div class="pc-actions" id="pc-actions"><a class="btn btn-braise" href="${url(`parcours/${p.id}/1`)}">Commencer le jour 1</a></div>
    <ol class="pc-jours-liste">${p.jours.map((j) => `<li data-jour="${j.n}"><a href="${url(`parcours/${p.id}/${j.n}`)}"><span class="pc-n">${j.n}</span><span><b>${esc(j.titre)}</b><small>${esc(j.lecture.ref)} · <span ${motLang(j.mot.strong)}>${esc(j.mot.l)}</span></small></span><i class="pc-coche" aria-hidden="true"></i></a></li>`).join('')}</ol>
  </div>`;
}
// capsule : la fiche publiée de la capsule du jour, s'il y en a une (sinon le mot renvoie au lexique)
// mot du jour : grec, ou hébreu (de droite à gauche)
const motLang = (s) => (s?.[0] === 'H' ? 'class="grec hebreu" lang="he" dir="rtl"' : 'class="grec" lang="el"');
export function pageJourParcours(p, j, url, { capsule } = {}) {
  const [code, c] = [j.lecture.code, j.lecture.c];
  return `<div class="page page-jour"><nav class="fil" aria-label="Fil d’Ariane"><a href="${url('parcours')}">Parcours guidés</a> <span aria-hidden="true">›</span> <a href="${url('parcours/' + p.id)}">${esc(p.titre)}</a> <span aria-hidden="true">›</span> <span>Jour ${j.n}</span></nav>
    <div class="pj-progres" aria-hidden="true">${p.jours.map((x) => `<i data-jour="${x.n}" class="${x.n === j.n ? 'ici' : ''}"></i>`).join('')}</div>
    <span class="surtitre">${esc(p.titre)} · Jour ${j.n} sur ${p.duree}</span>
    <h1 class="h2">${esc(j.titre)}</h1>
    <section class="pj-bloc pj-lire"><h2><span>1</span>Lire</h2>
      <p class="pj-ref"><b>${esc(j.lecture.ref)}</b> · Louis Segond 1910 · <a href="${url(`bible/lsg/${code}/${c}/${j.lecture.de}-${j.lecture.a}`)}">Ouvrir dans la Bible</a></p>
      <details class="pj-passage"><summary>Afficher le passage</summary><div class="texte par">${j.passage.map(([k, t]) => `<span class="v"><sup class="vn">${k}</sup>${esc(t)} </span>`).join('')}</div></details>
      <figure class="pj-cle"><blockquote>« ${esc(j.cle.t)} »</blockquote><figcaption>${esc(j.cle.ref)}</figcaption></figure>
    </section>
    <section class="pj-bloc"><h2><span>2</span>Comprendre</h2>${j.texte.map((t) => `<p>${esc(t)}</p>`).join('')}</section>
    <section class="pj-bloc pj-mot"><h2><span>3</span>Le mot</h2>
      ${capsule ? `<div class="pj-cap">${vignette(capsule, url)}<div><p class="pj-grec"><span ${motLang(j.mot.strong)}>${esc(j.mot.l)}</span> <i>${esc(j.mot.x)}</i></p><p>${esc(j.mot.g)}</p><a class="lien-fleche" href="${url('capsule/' + capsule.id)}">Voir la capsule en une minute</a> <a class="lien-fleche" href="${url('strong/' + j.mot.strong)}">Le mot dans le lexique</a></div></div>`
      : `<a class="pj-lex" href="${url('strong/' + j.mot.strong)}"><span ${motLang(j.mot.strong)}>${esc(j.mot.l)}</span><span><i>${esc(j.mot.x)}</i><b>${esc(j.mot.g)}</b><small>Ouvrir la fiche du lexique</small></span></a>`}
    </section>
    <section class="pj-bloc"><h2><span>4</span>Réfléchir</h2><ul class="pj-questions">${j.questions.map((q) => `<li>${esc(q)}</li>`).join('')}</ul></section>
    <section class="pj-bloc pj-priere"><h2><span>5</span>Prier</h2><p>${esc(j.priere)}</p></section>
    <div class="pj-fin" id="pj-fin">
      <button class="btn btn-braise" data-fini="${j.n}" hidden>J’ai fini le jour ${j.n}</button>
      <button class="btn" data-mediter="meditation/lsg/${code}/${j.cle.c}/${j.cle.v}" hidden>Méditer ce verset</button>
    </div>
    <nav class="pied-chap pj-pied">${j.n > 1 ? `<a href="${url(`parcours/${p.id}/${j.n - 1}`)}">← Jour ${j.n - 1}</a>` : `<a href="${url('parcours/' + p.id)}">← Le parcours</a>`}${j.n < p.duree ? `<a href="${url(`parcours/${p.id}/${j.n + 1}`)}">Jour ${j.n + 1} →</a>` : '<span></span>'}</nav>
  </div>`;
}
