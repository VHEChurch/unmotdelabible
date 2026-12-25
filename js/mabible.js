// Un mot de la Bible · « Ma Bible » : surlignages, notes, favoris, historique, sauvegarde, hors connexion, image d'un verset.
// Tout reste sur l'appareil. Module chargé seulement quand on en a besoin ; les outils de l'application arrivent par « x ».

export const COULEURS = [
  ['or', 'Or'], ['braise', 'Braise'], ['menthe', 'Menthe'], ['ciel', 'Ciel'], ['lilas', 'Lilas'],
];
const NOM_COULEUR = Object.fromEntries(COULEURS);
const dateFr = (iso) => { try { return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }); } catch { return ''; } };
const tri = (a, b) => (a.d < b.d ? 1 : -1);

// ---------- les entrées, regroupées en passages ----------
// surlignages : un verset = une entrée ; on regroupe les versets qui se suivent, de même couleur
function passagesSurlignes(MB) {
  const par = new Map();
  for (const [k, s] of Object.entries(MB.surl)) {
    const [code, c, v] = k.split('.'); const g = `${code}.${c}.${s.c}`;
    if (!par.has(g)) par.set(g, { code, c: +c, couleur: s.c, v: s.v, vs: [], d: s.d });
    const p = par.get(g); p.vs.push(+v); if (s.d > p.d) p.d = s.d;
  }
  const out = [];
  for (const p of par.values()) {
    p.vs.sort((a, b) => a - b);
    let cur = null;
    for (const k of p.vs) { if (cur && k === cur.vs[cur.vs.length - 1] + 1) cur.vs.push(k); else { cur = { ...p, vs: [k] }; out.push(cur); } }
  }
  return out.sort(tri);
}

async function texteDe(x, { code, c, vs, v }) {
  const ver = x.PAR_V[v] && !x.PAR_V[v].direct && !x.PAR_V[v].original && x.PAR_V[v].livres[code] ? v : 'lsg';
  try { const l = await x.livreJSON(ver, code, c); const ch = l[c - 1] ?? []; return { t: vs.map((k) => x.plat(ch[k - 1])).filter(Boolean).join(' '), ver }; } catch { return { t: '', ver }; }
}

// ---------- la page ----------
export async function pageMaBible(x, rest) {
  const { $, $$, esc, ic, MB } = x;
  const onglet = ['surlignages', 'notes', 'favoris', 'historique'].includes(rest[0]) ? rest[0] : 'surlignages';
  const plan = x.planActif(); const carnet = x.carnet();
  const nb = { surlignages: passagesSurlignes(MB).length, notes: Object.keys(MB.notes).length, favoris: Object.keys(MB.fav).length, historique: MB.hist.length };
  x.app.innerHTML = `<div class="page ma-bible">
    <span class="surtitre">Ma Bible</span><h1 class="h2">Ce que la Parole <span class="or">a touché en vous.</span></h1>
    <p class="chapo">Vos surlignages, vos notes, vos favoris et votre lecture, ${localStorage.getItem('umb-session') ? 'réunis au même endroit et synchronisés avec votre compte.' : 'gardés sur cet appareil. Pour les retrouver partout, ouvrez un compte gratuit, ou sauvegardez-les dans un fichier.'}</p>
    <div class="mb-cartes">
      <a class="mb-carte" href="#/plan">${ic('plan', 26)}<span><b>${plan ? esc(plan.titre) : 'Plan de lecture'}</b><small>${plan ? 'Continuer mon plan' : 'Créer mon plan, à mon rythme'}</small></span></a>
      <a class="mb-carte" href="#/meditation/carnet">${ic('meditation', 26)}<span><b>Carnet de méditation</b><small>${carnet.length ? `${carnet.length} méditation${carnet.length > 1 ? 's' : ''}` : 'Vos méditations guidées'}</small></span></a>
      <a class="mb-carte" href="#/parcours">${ic('nt', 26)}<span><b>Parcours guidés</b><small>${x.parcoursEnCours() || 'Découvrir Jésus en 7 jours'}</small></span></a>
      <a class="mb-carte" href="#/compte">${ic('bouclier', 26)}<span><b>Mes appareils</b><small>${localStorage.getItem('umb-session') ? 'Synchronisé avec mon compte' : 'Retrouver Ma Bible partout'}</small></span></a>
      <button class="mb-carte" id="mb-sauver">${ic('copier', 26)}<span><b>Sauvegarder</b><small>${MB.export ? 'Dernière sauvegarde : ' + dateFr(MB.export) : 'Jamais sauvegardé'}</small></span></button>
    </div>
    <div class="puces-filtre mb-onglets">${[['surlignages', 'Surlignages'], ['notes', 'Notes'], ['favoris', 'Favoris'], ['historique', 'Historique']].map(([k, t]) => `<button data-o="${k}" aria-pressed="${k === onglet}">${t} <span class="nb">${nb[k]}</span></button>`).join('')}</div>
    <div class="outils-liste mb-outils"><input id="mb-q" placeholder="Chercher dans ${onglet === 'historique' ? 'l’historique' : 'mes ' + onglet}" aria-label="Chercher" autocomplete="off"></div>
    <div class="mb-liste" id="mb-liste"><div class="chargement"></div></div>
    <section class="mb-section">
      <h2 class="h3">Sauvegarde et restauration</h2>
      <p>Le fichier contient vos surlignages, notes, favoris, historique, plan de lecture, carnet de méditation et réglages. Gardez-le dans un endroit sûr (Drive, courriel, ordinateur). Il vous permet aussi de passer à un autre appareil.</p>
      <label class="mb-coche"><input type="checkbox" id="mb-audio"> Ajouter mes prières enregistrées (fichier plus lourd)</label>
      <div class="mb-boutons"><button class="btn btn-braise" id="mb-exporter">Télécharger ma sauvegarde</button><button class="btn" id="mb-importer">Restaurer une sauvegarde</button><input type="file" id="mb-fichier" accept=".json,application/json" hidden></div>
    </section>
    <section class="mb-section">
      <h2 class="h3">Lire sans connexion</h2>
      <p>Les chapitres déjà lus restent sur l’appareil. Pour avoir une Bible entière, même dans l’avion ou sans données, gardez-la ici.</p>
      <div id="mb-hors"></div>
    </section>
    <p class="mb-pied">Tout effacer de cet appareil : <a href="#/confidentialite">Confidentialité</a>.</p>
  </div>`;
  $$('[data-o]').forEach((b) => (b.onclick = () => x.aller('#/ma-bible/' + b.dataset.o)));
  $('#mb-sauver').onclick = () => $('#mb-exporter').scrollIntoView({ behavior: 'smooth', block: 'center' });
  $('#mb-exporter').onclick = () => exporter(x, $('#mb-audio').checked);
  $('#mb-importer').onclick = () => $('#mb-fichier').click();
  $('#mb-fichier').onchange = (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) importer(x, f); };
  horsConnexion(x, $('#mb-hors'));
  const q = $('#mb-q');
  const dessiner = async () => {
    const k = x.norm(q.value.trim());
    const l = $('#mb-liste');
    let items;
    if (onglet === 'surlignages') items = passagesSurlignes(MB);
    else if (onglet === 'notes') items = Object.entries(MB.notes).map(([id, n]) => ({ ...n, id })).sort((a, b) => ((a.m ?? a.d) < (b.m ?? b.d) ? 1 : -1));
    else if (onglet === 'favoris') items = Object.entries(MB.fav).map(([id, n]) => ({ ...n, id })).sort(tri);
    else items = MB.hist.map((h) => ({ ...h, vs: [] }));
    if (!items.length) { l.innerHTML = vide(x, onglet); return; }
    const avecTexte = onglet !== 'historique';
    const textes = avecTexte ? await Promise.all(items.map((it) => texteDe(x, it))) : [];
    let html = items.map((it, i) => {
      const ref = x.refTxt(it.code, it.c, it.vs);
      const t = textes[i]?.t ?? '';
      if (k && !x.norm(`${ref} ${t} ${it.t ?? ''}`).includes(k)) return '';
      const lien = `#/bible/${x.PAR_V[it.v] ? it.v : 'lsg'}/${it.code}/${it.c}${it.vs.length ? '/' + it.vs[0] : ''}`;
      if (onglet === 'historique') return `<div class="mb-item mb-hist"><a class="mb-ref" href="${lien}">${esc(ref)}</a><small>${esc(x.PAR_V[it.v]?.court ?? '')} · ${dateFr(it.d)}</small></div>`;
      return `<article class="mb-item${it.couleur ? ' hl-' + it.couleur : ''}">
        <div class="mb-tete"><a class="mb-ref" href="${lien}">${esc(ref)}</a>${it.couleur ? `<span class="mb-pastille hl-${it.couleur}">${NOM_COULEUR[it.couleur]}</span>` : ''}<small>${dateFr(it.m ?? it.d)}</small></div>
        ${t ? `<p class="mb-texte">${esc(t)}</p>` : ''}
        ${it.t ? `<p class="mb-note">${esc(it.t)}</p>` : ''}
        <div class="mb-actions">${onglet === 'notes' ? `<button data-modifier="${esc(it.id)}">Modifier</button>` : ''}<button data-image="${i}">Image</button><button data-copier="${i}">Copier</button><button data-suppr="${i}" class="danger">Supprimer</button></div>
      </article>`;
    }).join('');
    if (onglet === 'historique' && !k) html += `<p class="mb-effacer"><button class="btn btn-petit" id="mb-hist-x">Effacer l’historique</button></p>`;
    l.innerHTML = html || '<p class="mb-vide">Rien ne correspond à cette recherche.</p>';
    $$('[data-copier]', l).forEach((b) => (b.onclick = () => { const it = items[b.dataset.copier]; const tx = textes[b.dataset.copier]; x.copier(`« ${tx.t} »\n— ${x.refTxt(it.code, it.c, it.vs)} (${x.PAR_V[tx.ver].court})`, 'Verset copié'); }));
    $$('[data-image]', l).forEach((b) => (b.onclick = () => { const it = items[b.dataset.image]; carteVerset(x, { code: it.code, c: it.c, vs: it.vs, v: it.v }); }));
    $$('[data-modifier]', l).forEach((b) => (b.onclick = () => x.ouvrirNote(MB.notes[b.dataset.modifier], dessiner)));
    $$('[data-suppr]', l).forEach((b) => (b.onclick = () => {
      const it = items[b.dataset.suppr];
      const avant = JSON.stringify({ surl: MB.surl, notes: MB.notes, fav: MB.fav });
      if (onglet === 'surlignages') for (const v of it.vs) delete MB.surl[`${it.code}.${it.c}.${v}`];
      else if (onglet === 'notes') delete MB.notes[it.id];
      else delete MB.fav[it.id];
      x.sauverMB(); dessiner();
      x.toast('Supprimé', { annuler: () => { Object.assign(MB, JSON.parse(avant)); x.sauverMB(); dessiner(); } });
    }));
    $('#mb-hist-x', l) && ($('#mb-hist-x', l).onclick = () => { MB.hist = []; x.sauverMB(); x.aller('#/ma-bible/historique'); });
  };
  q.oninput = dessiner;
  dessiner();
}
function vide(x, o) {
  const m = {
    surlignages: ['Aucun surlignage', 'Dans la Bible, touchez un verset, puis « Surligner » et choisissez une couleur.'],
    notes: ['Aucune note', 'Touchez un verset, puis « Note » : écrivez ce que Dieu vous dit, une idée de message, une prière.'],
    favoris: ['Aucun favori', 'Touchez un verset, puis l’étoile : il vous attendra ici.'],
    historique: ['Rien lu pour l’instant', 'Les chapitres que vous ouvrez s’ajoutent ici.'],
  }[o];
  return `<div class="mb-vide"><b>${m[0]}</b><p>${m[1]}</p><a class="btn btn-braise btn-petit" href="#/bible">Ouvrir la Bible</a></div>`;
}

// ---------- sauvegarde ----------
// propres à l'appareil : jamais dans une sauvegarde, jamais effacés par une restauration
const PROPRES = ['umb-install-vu', 'umb-ecoute-place', 'umb-session', 'umb-synchro', 'umb-profil', 'umb-pkce', 'umb-banc', 'umb-banc-serveur'];
async function audiosMed(x) {
  try {
    const db = await x.idbMed();
    return await new Promise((ok) => {
      const out = {}; const st = db.transaction('audio').objectStore('audio'); const r = st.openCursor();
      r.onsuccess = async () => { const c = r.result; if (!c) return ok(out); out[c.key] = c.value; c.continue(); };
      r.onerror = () => ok(out);
    }).then(async (o) => { const res = {}; for (const [k, b] of Object.entries(o)) res[k] = { type: b.type, b64: await versB64(b) }; return res; });
  } catch { return {}; }
}
const versB64 = (b) => new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.readAsDataURL(b); });
const depuisB64 = (s, type) => { const bin = atob(s); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], { type }); };

async function exporter(x, avecAudio) {
  x.MB.export = new Date().toISOString(); x.sauverMB();
  const donnees = {};
  for (const k of Object.keys(localStorage)) if (k.startsWith('umb-') && !PROPRES.includes(k)) donnees[k] = localStorage.getItem(k);
  const f = { app: 'unmotdelabible', format: 1, date: x.MB.export, donnees, audios: avecAudio ? await audiosMed(x) : {} };
  const blob = new Blob([JSON.stringify(f)], { type: 'application/json' });
  const nom = `ma-bible-${x.MB.export.slice(0, 10)}.json`;
  const fichier = new File([blob], nom, { type: 'application/json' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [fichier] })) {
    try { await navigator.share({ files: [fichier], title: 'Ma Bible · sauvegarde' }); x.toast('Sauvegarde prête'); return; } catch (e) { if (e?.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nom; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  x.toast(`Sauvegarde téléchargée : ${nom}`);
}

async function importer(x, fichier) {
  let f;
  try { f = JSON.parse(await fichier.text()); } catch { return x.toast('Ce fichier n’est pas une sauvegarde lisible'); }
  if (f?.app !== 'unmotdelabible' || !f.donnees) return x.toast('Ce fichier n’est pas une sauvegarde d’Un mot de la Bible');
  let mb = {}; try { mb = JSON.parse(f.donnees['umb-mabible'] || '{}'); } catch { /* vide */ }
  let car = []; try { car = JSON.parse(f.donnees['umb-carnet'] || '[]'); } catch { /* vide */ }
  const n = (o) => Object.keys(o ?? {}).length;
  const resume = [[n(mb.surl), 'verset surligné', 'versets surlignés'], [n(mb.notes), 'note', 'notes'], [n(mb.fav), 'favori', 'favoris'], [car.length, 'méditation', 'méditations'], [n(f.audios), 'prière enregistrée', 'prières enregistrées']].filter(([k]) => k).map(([k, s, p]) => `${k} ${k > 1 ? p : s}`);
  const fe = x.ouvrirFeuille(`<div class="feuille-tete"><h2>Restaurer la sauvegarde du ${dateFr(f.date)}</h2></div>
    <div class="feuille-corps"><p>${resume.length ? 'Elle contient ' + resume.join(', ') + (f.donnees['umb-plan'] ? ', un plan de lecture' : '') + '.' : 'Elle ne contient ni surlignage, ni note, ni favori.'}</p>
    <p><b>Ajouter</b> garde ce qui est déjà sur cet appareil et y ajoute la sauvegarde. <b>Remplacer</b> remet l’appareil exactement comme dans la sauvegarde.</p>
    <div class="mb-boutons"><button class="btn btn-braise" id="im-ajouter">Ajouter</button><button class="btn" id="im-remplacer">Remplacer</button><button class="btn" id="im-non">Annuler</button></div></div>`);
  x.$('#im-non', fe).onclick = x.fermerFeuille;
  const audios = async () => { try { const db = await x.idbMed(); const tr = db.transaction('audio', 'readwrite'); for (const [k, a] of Object.entries(f.audios ?? {})) tr.objectStore('audio').put(depuisB64(a.b64, a.type), k); await new Promise((ok) => { tr.oncomplete = tr.onerror = ok; }); } catch { /* pas d'enregistrement */ } };
  x.$('#im-remplacer', fe).onclick = async () => {
    for (const k of Object.keys(localStorage)) if (k.startsWith('umb-') && k in f.donnees === false && !PROPRES.includes(k)) localStorage.removeItem(k);
    for (const [k, v] of Object.entries(f.donnees)) if (k.startsWith('umb-') && !PROPRES.includes(k)) localStorage.setItem(k, v);
    await audios(); location.reload();
  };
  x.$('#im-ajouter', fe).onclick = async () => {
    const MB = x.MB;
    for (const cle of ['surl', 'notes', 'fav']) for (const [k, v] of Object.entries(mb[cle] ?? {})) if (!MB[cle][k] || (v.m ?? v.d) > (MB[cle][k].m ?? MB[cle][k].d)) MB[cle][k] = v;
    const vus = new Set(MB.hist.map((h) => `${h.code}.${h.c}.${h.d}`));
    MB.hist = [...MB.hist, ...(mb.hist ?? []).filter((h) => !vus.has(`${h.code}.${h.c}.${h.d}`))].sort(tri).slice(0, 300);
    x.sauverMB();
    const ici = x.carnet(); const ids = new Set(ici.map((e) => e.id));
    localStorage.setItem('umb-carnet', JSON.stringify([...ici, ...car.filter((e) => !ids.has(e.id))]));
    for (const [k, v] of Object.entries(f.donnees)) if (k.startsWith('umb-') && !['umb-mabible', 'umb-carnet'].includes(k) && localStorage.getItem(k) == null) localStorage.setItem(k, v);
    await audios(); location.reload();
  };
}

// ---------- lire sans connexion : une Bible entière dans le cache de l'appareil ----------
const CACHE = 'umb-textes-1';
async function horsConnexion(x, el) {
  if (!('caches' in window)) { el.innerHTML = '<p>Ce navigateur ne permet pas de garder la Bible hors connexion.</p>'; return; }
  const libres = x.VERSIONS.filter((v) => !v.direct && !v.original && v.id !== 'org');
  const cache = await caches.open(CACHE);
  const etat = async (v) => { const codes = Object.keys(v.livres); let n = 0; for (const c of codes) if (await cache.match(new URL(`data/bibles/${v.id}/${c}.json`, document.baseURI).href)) n++; return { n, t: codes.length }; };
  const ids = ['lsg', 'jnd', 'mar', x.pref.v].filter((id, i, a) => x.PAR_V[id] && libres.some((v) => v.id === id) && a.indexOf(id) === i);
  const dessiner = async (sel = ids[0]) => {
    const v = x.PAR_V[sel]; const e = await etat(v);
    el.innerHTML = `<div class="mb-hors"><select id="hc-v" class="choix-liste" aria-label="Version à garder">${libres.map((w) => `<option value="${w.id}"${w.id === sel ? ' selected' : ''}>${x.esc(w.nom)}</option>`).join('')}</select>
      ${e.n === e.t ? `<span class="mb-ok">✓ ${x.esc(v.nom)} est sur l’appareil (${e.t} livres)</span>` : `<button class="btn btn-braise" id="hc-go">Garder sur l’appareil</button><small>${e.n ? `${e.n} livres sur ${e.t} déjà gardés · ` : ''}environ ${Math.round(e.t * 0.075 * 10) / 10} Mo</small>`}</div>
      <div class="mb-progres" id="hc-p" hidden><i></i></div>`;
    x.$('#hc-v', el).onchange = (ev) => dessiner(ev.target.value);
    const go = x.$('#hc-go', el); if (!go) return;
    go.onclick = async () => {
      go.disabled = true; navigator.storage?.persist?.().catch(() => {});
      const codes = Object.keys(v.livres); const p = x.$('#hc-p', el); p.hidden = false; let fait = 0, rate = 0;
      const file = [...codes];
      const travail = async () => { while (file.length) { const c = file.shift(); const u = new URL(`data/bibles/${v.id}/${c}.json`, document.baseURI).href; try { if (!(await cache.match(u))) { const r = await fetch(u); if (!r.ok) throw 0; await cache.put(u, r.clone()); } } catch { rate++; } fait++; x.$('i', p).style.width = (fait / codes.length * 100) + '%'; go.textContent = `${fait} / ${codes.length} livres`; } };
      await Promise.all([travail(), travail(), travail(), travail()]);
      x.toast(rate ? `${rate} livre${rate > 1 ? 's' : ''} n’ont pas pu être gardés : réessayez avec une connexion` : `${v.nom} est sur l’appareil`);
      dessiner(sel);
    };
  };
  dessiner();
}

// ---------- image d'un verset à partager ----------
const STYLES = {
  encre: { fond: ['#1E1726', '#14101C'], texte: '#F3EFE6', ref: '#F4BE4F', doux: 'rgba(243,239,230,.62)', lueur: 'rgba(255,91,46,.30)', logo: 'img/logo-clair.svg' },
  papier: { fond: ['#FBF8F3', '#F3ECE0'], texte: '#17121F', ref: '#BC3812', doux: 'rgba(23,18,31,.6)', lueur: 'rgba(244,190,79,.35)', logo: 'img/logo-encre.svg' },
  braise: { fond: ['#E8461A', '#B8320E'], texte: '#FFFFFF', ref: '#FFE2A8', doux: 'rgba(255,255,255,.75)', lueur: 'rgba(244,190,79,.45)', logo: 'img/logo-clair.svg' },
};
const chargerImg = (src) => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });
function lignes(ctx, texte, largeur) {
  const mots = texte.split(/\s+/); const out = []; let l = '';
  for (const m of mots) { const t = l ? l + ' ' + m : m; if (ctx.measureText(t).width > largeur && l) { out.push(l); l = m; } else l = t; }
  if (l) out.push(l); return out;
}
async function dessinerCarte({ texte, ref, version, style, format }) {
  const S = STYLES[style]; const W = 1080, H = format === 'story' ? 1920 : 1350;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
  const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, S.fond[0]); g.addColorStop(1, S.fond[1]); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const r = c.createRadialGradient(W * 0.85, H * 0.12, 0, W * 0.85, H * 0.12, W * 0.8); r.addColorStop(0, S.lueur); r.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = r; c.fillRect(0, 0, W, H);
  await Promise.all(['500 60px Literata', 'italic 500 60px Literata', '700 30px Montserrat', '800 30px Montserrat'].map((f) => document.fonts.load(f).catch(() => {})));
  // guillemet décoratif
  c.fillStyle = S.ref; c.globalAlpha = 0.9; c.font = '500 220px Literata'; c.fillText('«', 96, format === 'story' ? 560 : 330); c.globalAlpha = 1;
  // le verset, à la plus grande taille qui tient
  const haut = format === 'story' ? 600 : 380, bas = H - 330, larg = W - 200;
  let taille = 76, ls;
  for (; taille >= 30; taille -= 2) { c.font = `500 ${taille}px Literata`; ls = lignes(c, texte, larg); if (ls.length * taille * 1.38 <= bas - haut) break; }
  c.fillStyle = S.texte; c.font = `500 ${taille}px Literata`; c.textBaseline = 'alphabetic';
  const total = ls.length * taille * 1.38; let y = haut + Math.max(0, (bas - haut - total) / 2) + taille;
  for (const l of ls) { c.fillText(l, 100, y); y += taille * 1.38; }
  // référence et version
  y = Math.min(y + 34, bas + 60);
  c.fillStyle = S.ref; c.fillRect(100, y - 12, 64, 6);
  c.font = '800 40px Montserrat'; c.fillText(ref.toUpperCase(), 186, y + 2);
  c.fillStyle = S.doux; c.font = '600 28px Montserrat'; c.fillText(version, 186, y + 46);
  // signature
  try { const logo = await chargerImg(S.logo); const lw = 300, lh = lw * (logo.height / logo.width || 0.3); c.drawImage(logo, 100, H - 110 - lh, lw, lh); } catch { /* sans logo */ }
  c.fillStyle = S.doux; c.font = '600 28px Montserrat'; c.textAlign = 'right'; c.fillText('unmotdelabible.com', W - 100, H - 116); c.textAlign = 'left';
  return cv;
}
export async function carteVerset(x, { code, c, vs, v }) {
  // texte libre seulement : jamais la Bible du Semeur (lue en direct, sous licence) ni le texte original
  const libre = x.PAR_V[v] && !x.PAR_V[v].direct && !x.PAR_V[v].original && v !== 'org' && x.PAR_V[v].livres[code];
  const ver = libre ? v : 'lsg';
  const { t } = await texteDe(x, { code, c, vs, v: ver });
  if (!t) return x.toast('Ce verset est introuvable dans cette version');
  if (t.length > 700) return x.toast('Passage trop long pour une image : choisissez quelques versets');
  const ref = x.refTxt(code, c, vs); const version = x.PAR_V[ver].nom;
  const etat = { style: 'encre', format: 'carre' };
  const f = x.ouvrirFeuille(`<div class="feuille-tete"><h2>Image · ${x.esc(ref)}</h2><button class="ico-btn" id="ci-x" aria-label="Fermer">${x.ICO.x}</button></div>
    <div class="feuille-corps carte-image">
      ${libre ? '' : `<p class="mb-info">L’image utilise la Louis Segond 1910 : ${x.esc(x.PAR_V[v]?.nom ?? 'cette version')} ne peut pas être reproduite en image.</p>`}
      <div class="ci-apercu"><img id="ci-img" alt="Aperçu de l’image du verset"></div>
      <div class="ci-choix"><span>Fond</span>${Object.keys(STYLES).map((s) => `<button data-style="${s}" class="ci-pastille ci-${s}" aria-label="Fond ${s}" aria-pressed="${s === etat.style}"></button>`).join('')}
        <span>Format</span><button data-format="carre" aria-pressed="true">Publication</button><button data-format="story" aria-pressed="false">Story</button></div>
      <div class="mb-boutons"><button class="btn btn-braise" id="ci-partager">Partager</button><button class="btn" id="ci-telecharger">Télécharger</button></div>
    </div>`, { large: true });
  x.$('#ci-x', f).onclick = x.fermerFeuille;
  let blob = null;
  const rendre = async () => {
    const cv = await dessinerCarte({ texte: t, ref, version, ...etat });
    blob = await new Promise((ok) => cv.toBlob(ok, 'image/png'));
    const img = x.$('#ci-img', f); if (img.src) URL.revokeObjectURL(img.src); img.src = URL.createObjectURL(blob);
  };
  x.$$('[data-style]', f).forEach((b) => (b.onclick = () => { etat.style = b.dataset.style; x.$$('[data-style]', f).forEach((y) => y.setAttribute('aria-pressed', y === b)); rendre(); }));
  x.$$('[data-format]', f).forEach((b) => (b.onclick = () => { etat.format = b.dataset.format; x.$$('[data-format]', f).forEach((y) => y.setAttribute('aria-pressed', y === b)); rendre(); }));
  const nom = () => `${x.slug(ref)}.png`;
  x.$('#ci-telecharger', f).onclick = () => { if (!blob) return; const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nom(); document.body.append(a); a.click(); a.remove(); x.toast('Image téléchargée'); };
  x.$('#ci-partager', f).onclick = async () => {
    if (!blob) return; const fichier = new File([blob], nom(), { type: 'image/png' });
    if (navigator.canShare?.({ files: [fichier] })) { try { await navigator.share({ files: [fichier], text: `${ref} · unmotdelabible.com` }); } catch { /* annulé */ } }
    else x.$('#ci-telecharger', f).click();
  };
  await rendre();
}
