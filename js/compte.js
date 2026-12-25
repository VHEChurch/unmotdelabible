// Un mot de la Bible · compte facultatif (sans mot de passe : un code par courriel),
// synchronisation de « Ma Bible » entre appareils, lettre du dimanche, remarques.
// Rien ne change pour qui n'ouvre pas de compte : tout reste sur l'appareil.
import { coffreDepuis, ecrituresDe, fusionner, memeCoffre, resume } from './synchro.js?v=1';

const CLE_SESSION = 'umb-session';
const CLE_ETAT = 'umb-synchro';
const lireJ = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const session = () => lireJ(CLE_SESSION, null);
export const connecte = () => !!session()?.refresh;
const etatSync = () => lireJ(CLE_ETAT, {});
const noterEtat = (o) => localStorage.setItem(CLE_ETAT, JSON.stringify({ ...etatSync(), ...o }));
const dateHeure = (iso) => (iso ? new Date(iso).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '');
const appareil = () => { const u = navigator.userAgent; const os = /iPhone|iPad/.test(u) ? 'iPhone' : /Android/.test(u) ? 'Android' : /Mac/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows' : 'Appareil'; const nav = /Edg\//.test(u) ? 'Edge' : /Chrome\//.test(u) ? 'Chrome' : /Firefox\//.test(u) ? 'Firefox' : /Safari\//.test(u) ? 'Safari' : ''; return `${os} ${nav}`.trim(); };

class Erreur extends Error { constructor(code, msg) { super(msg || code); this.code = code; } }
const MESSAGES = {
  reseau: 'Pas de connexion pour l’instant. Réessayez dans un moment.',
  envoi: 'Le courriel n’a pas pu partir. Ce n’est pas votre faute : réessayez dans quelques minutes.',
  code: 'Ce code ne correspond pas, ou il a expiré. Demandez-en un nouveau.',
  courriel: 'Cette adresse ne semble pas complète.',
  trop: 'Trop d’essais d’un coup. Patientez quelques minutes.',
  pas_configure: 'Cette partie ouvre très bientôt.',
  session: 'Votre session a pris fin. Reconnectez-vous avec un nouveau code.',
  vide: 'Écrivez quelques mots.',
  trop_long: 'Le message est trop long (3 000 caractères au plus).',
  trop_gros: 'Ma Bible est trop lourde pour être synchronisée. Téléchargez une sauvegarde.',
};
const msg = (e) => MESSAGES[e?.code] ?? 'Une erreur est survenue. Réessayez.';

// =====================================================================
// Serveur : Supabase (Auth + API), ou banc d'essai local (aucun envoi)
// =====================================================================
function serveur(CONFIG) {
  const banc = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && localStorage.getItem('umb-banc') === '1';
  if (banc) return bancEssai();
  const sb = CONFIG?.supabase;
  if (!sb?.url || !sb?.cle) return null;
  const appel = async (chemin, { methode = 'POST', corps, jeton } = {}) => {
    let r;
    try { r = await fetch(sb.url + chemin, { method: methode, headers: { apikey: sb.cle, 'Content-Type': 'application/json', ...(jeton ? { Authorization: `Bearer ${jeton}` } : {}) }, body: corps === undefined ? undefined : JSON.stringify(corps) }); }
    catch { throw new Erreur('reseau'); }
    const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch { /* texte */ }
    if (!r.ok) {
      const m = `${j?.message ?? ''} ${j?.msg ?? ''} ${j?.error_code ?? ''} ${j?.erreur ?? ''}`;
      if (r.status === 429 || /rate|trop/.test(m)) throw new Erreur('trop');
      if (/otp_expired|invalid|expired|token/i.test(m) && chemin.includes('/verify')) throw new Erreur('code');
      for (const c of ['conflit', 'trop_gros', 'vide', 'trop_long', 'courriel', 'pas_configure', 'non_connecte', 'session']) if (m.includes(c)) throw new Erreur(c === 'non_connecte' ? 'session' : c);
      if (r.status === 401 || r.status === 403) throw new Erreur('session');
      if (chemin.includes('/otp') && r.status >= 500) throw new Erreur('envoi', m);
      throw new Erreur('serveur', m);
    }
    return j;
  };
  const avecSession = async (f) => {
    let s = session(); if (!s) throw new Erreur('session');
    if (!s.access || Date.now() > s.exp - 60e3) s = await rafraichir();
    try { return await f(s.access); } catch (e) { if (e.code !== 'session') throw e; s = await rafraichir(); return f(s.access); }
  };
  const garder = (j) => { const s = { access: j.access_token, refresh: j.refresh_token, exp: Date.now() + (j.expires_in ?? 3600) * 1000, email: j.user?.email, id: j.user?.id }; localStorage.setItem(CLE_SESSION, JSON.stringify(s)); return s; };
  async function rafraichir() {
    const s = session(); if (!s?.refresh) throw new Erreur('session');
    try { return garder(await appel('/auth/v1/token?grant_type=refresh_token', { corps: { refresh_token: s.refresh } })); }
    catch (e) { if (e.code !== 'reseau') localStorage.removeItem(CLE_SESSION); throw e.code === 'reseau' ? e : new Erreur('session'); }
  }
  return {
    banc: false,
    envoyerCode: (email) => appel('/auth/v1/otp', { corps: { email, create_user: true } }),
    verifier: async (email, code) => garder(await appel('/auth/v1/verify', { corps: { type: 'email', email, token: code } })),
    deconnecter: async () => { const s = session(); localStorage.removeItem(CLE_SESSION); if (s?.access) await appel('/auth/v1/logout', { jeton: s.access }).catch(() => {}); },
    lire: () => avecSession(async (j) => (await appel('/rest/v1/umb_coffres?select=donnees,version,maj,appareil', { methode: 'GET', jeton: j }))?.[0] ?? null),
    ecrire: (donnees, version) => avecSession((j) => appel('/rest/v1/rpc/umb_ecrire', { corps: { p_donnees: donnees, p_version: version, p_appareil: appareil() }, jeton: j })),
    lettre: (action) => avecSession((j) => appel('/functions/v1/lettre', { corps: { action }, jeton: j })),
    remarque: (o) => { const s = session(); const envoi = (j) => appel('/rest/v1/rpc/umb_remarque', { corps: { p_texte: o.texte, p_page: o.page, p_sujet: o.sujet, p_email: o.email || null }, jeton: j }); return s ? avecSession(envoi) : envoi(); },
    supprimer: () => avecSession((j) => appel('/rest/v1/rpc/umb_supprimer_compte', { corps: {}, jeton: j })),
  };
}

// Banc d'essai : un faux serveur rangé dans le stockage local (localhost seulement, « umb-banc » = 1).
// Le code s'affiche à l'écran au lieu de partir par courriel.
function bancEssai() {
  const K = 'umb-banc-serveur';
  const db = () => lireJ(K, { users: {}, coffres: {}, codes: {}, lettre: {}, remarques: [] });
  const ecr = (d) => localStorage.setItem(K, JSON.stringify(d));
  const attendre = () => new Promise((r) => setTimeout(r, 250));
  const moi = () => { const s = session(); if (!s) throw new Erreur('session'); return s; };
  return {
    banc: true,
    envoyerCode: async (email) => { await attendre(); const d = db(); d.codes[email] = String(100000 + Math.floor(Math.random() * 900000)); ecr(d); return { banc: d.codes[email] }; },
    verifier: async (email, code) => { await attendre(); const d = db(); if (d.codes[email] !== code) throw new Erreur('code'); delete d.codes[email]; d.users[email] ??= { id: crypto.randomUUID() }; ecr(d); const s = { access: 'banc', refresh: 'banc', exp: Date.now() + 36e5, email, id: d.users[email].id }; localStorage.setItem(CLE_SESSION, JSON.stringify(s)); return s; },
    deconnecter: async () => localStorage.removeItem(CLE_SESSION),
    lire: async () => { await attendre(); return db().coffres[moi().id] ?? null; },
    ecrire: async (donnees, version) => { await attendre(); const d = db(); const id = moi().id; const c = d.coffres[id]; if ((c?.version ?? 0) !== version) throw new Erreur('conflit'); d.coffres[id] = { donnees, version: version + 1, maj: new Date().toISOString(), appareil: appareil() }; ecr(d); return version + 1; },
    lettre: async (action) => { await attendre(); const d = db(); const id = moi().id; if (action === 'abonner') d.lettre[id] = true; if (action === 'desabonner' || action === 'oublier') d.lettre[id] = false; ecr(d); return { abonne: !!d.lettre[id], email: moi().email }; },
    remarque: async (o) => { await attendre(); if ((o.texte ?? '').trim().length < 3) throw new Erreur('vide'); const d = db(); d.remarques.push({ ...o, user: session()?.email ?? null, cree: new Date().toISOString() }); ecr(d); return true; },
    supprimer: async () => { await attendre(); const d = db(); const s = moi(); delete d.coffres[s.id]; delete d.lettre[s.id]; delete d.users[s.email]; ecr(d); localStorage.removeItem(CLE_SESSION); return true; },
  };
}

// =====================================================================
// Synchronisation
// =====================================================================
function stockLocal() { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; }
function appliquer(x, c) {
  for (const [k, v] of Object.entries(ecrituresDe(c))) { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); }
  x.remplacerMB(c.mabible ?? { surl: {}, notes: {}, fav: {}, hist: [] });
}

let enCours = null;
export function synchroniser(x, { silencieux = true } = {}) {
  if (enCours) return enCours;
  enCours = (async () => {
    const S = serveur(x.CONFIG); if (!S || !connecte()) return { ok: false };
    noterEtat({ statut: 'cours' });
    try {
      for (let essai = 0; essai < 3; essai++) {
        const local = coffreDepuis(stockLocal());
        const distant = await S.lire();
        const fusion = fusionner(local, distant?.donnees?.format ? distant.donnees : null);
        const changeIci = !memeCoffre(fusion, local);
        if (changeIci) appliquer(x, fusion);
        if (!distant || !memeCoffre(fusion, distant.donnees)) {
          try { await S.ecrire(fusion, distant?.version ?? 0); } catch (e) { if (e.code === 'conflit') continue; throw e; }
        }
        noterEtat({ statut: 'ok', quand: new Date().toISOString(), erreur: null });
        if (changeIci) x.rafraichir?.();
        if (!silencieux) x.toast(changeIci ? 'Synchronisé : Ma Bible est à jour sur cet appareil' : 'Synchronisé');
        return { ok: true, change: changeIci };
      }
      throw new Erreur('conflit');
    } catch (e) {
      noterEtat({ statut: 'erreur', erreur: e.code });
      if (e.code === 'session') { localStorage.removeItem(CLE_SESSION); }
      if (!silencieux) x.toast(msg(e));
      return { ok: false, erreur: e.code };
    } finally { setTimeout(() => (enCours = null), 0); }
  })();
  return enCours;
}

// =====================================================================
// Page « Mon compte »
// =====================================================================
export async function pageCompte(x) {
  const { $, esc, ic } = x;
  const S = serveur(x.CONFIG);
  const s = session();
  const LETTRE = !!(S?.banc || x.CONFIG?.supabase?.lettre); // la lettre ne se montre qu'une fois reliée à Resend
  const dessin = (corps) => { x.app.innerHTML = `<div class="page texte-page compte">
    <span class="surtitre">Mon compte</span><h1 class="h2">Ma Bible, <span class="or">sur tous mes appareils.</span></h1>
    ${corps}
    <p class="mb-pied">Le compte est facultatif : sans compte, tout reste sur cet appareil. <a href="#/confidentialite">Confidentialité</a></p></div>`; };

  if (!S) { dessin(`<p class="chapo">Bientôt, vous pourrez retrouver vos surlignages, vos notes, vos méditations et vos parcours sur votre téléphone et votre ordinateur.</p><p>En attendant, <a href="#/ma-bible">Ma Bible</a> garde tout sur cet appareil, et une sauvegarde dans un fichier vous permet de changer d’appareil.</p>`); return; }

  if (!s) {
    dessin(`<p class="chapo">Sans mot de passe : vous recevez un code par courriel, vous le tapez, c’est tout.</p>
      <ul class="compte-plus">
        <li>${ic('etoile', 22)}<span><b>Vos surlignages, notes et favoris</b> sur le téléphone et l’ordinateur</span></li>
        <li>${ic('meditation', 22)}<span><b>Votre carnet de méditation, votre plan et vos parcours</b>, là où vous les avez laissés</span></li>
        ${LETTRE ? `<li>${ic('voix', 22)}<span><b>La lettre du dimanche</b>, si vous le souhaitez : les mots grecs et hébreux de la semaine</span></li>` : ''}
      </ul>
      <form class="compte-form" id="c-f1" novalidate>
        <label for="c-email">Votre adresse courriel</label>
        <input id="c-email" type="email" inputmode="email" autocomplete="email" required placeholder="prenom@exemple.com">
        ${LETTRE ? '<label class="mb-coche"><input type="checkbox" id="c-lettre"> Recevoir aussi la lettre du dimanche (vous pourrez vous désinscrire en un clic)</label>' : ''}
        <button class="btn btn-braise" id="c-envoyer">Recevoir mon code</button>
        <p class="compte-note">Votre adresse sert seulement à vous connecter${LETTRE ? ' et, si vous le cochez, à vous envoyer la lettre' : ''}. Elle n’est ni vendue, ni partagée.</p>
      </form>
      <form class="compte-form" id="c-f2" hidden novalidate>
        <p id="c-envoye"></p>
        <label for="c-code">Code reçu (6 chiffres)</label>
        <input id="c-code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" placeholder="123456" class="compte-code">
        <button class="btn btn-braise" id="c-verifier">Me connecter</button>
        <button type="button" class="btn" id="c-autre">Changer d’adresse</button>
        <p class="compte-note">Rien reçu ? Regardez dans les courriels indésirables, ou demandez un nouveau code dans une minute.</p>
      </form>
      <p class="compte-err" id="c-err" role="alert"></p>`);
    const err = (t) => ($('#c-err').textContent = t || '');
    let email = '';
    $('#c-f1').onsubmit = async (ev) => {
      ev.preventDefault(); err('');
      email = $('#c-email').value.trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) return err(MESSAGES.courriel);
      const b = $('#c-envoyer'); b.disabled = true; b.textContent = 'Envoi…';
      try {
        const r = await S.envoyerCode(email);
        sessionStorage.setItem('umb-lettre-voulue', $('#c-lettre')?.checked ? '1' : '');
        $('#c-f1').hidden = true; $('#c-f2').hidden = false;
        $('#c-envoye').innerHTML = `Un code vient de partir vers <b>${esc(email)}</b>.${r?.banc ? ` <span class="banc">Banc d’essai : ${r.banc}</span>` : ''}`;
        $('#c-code').focus();
      } catch (e) { err(msg(e)); } finally { b.disabled = false; b.textContent = 'Recevoir mon code'; }
    };
    $('#c-autre').onclick = () => { $('#c-f2').hidden = true; $('#c-f1').hidden = false; err(''); };
    $('#c-code').oninput = (ev) => { ev.target.value = ev.target.value.replace(/\D/g, '').slice(0, 6); if (ev.target.value.length === 6) $('#c-f2').requestSubmit(); };
    $('#c-f2').onsubmit = async (ev) => {
      ev.preventDefault(); err('');
      const code = $('#c-code').value; if (code.length !== 6) return err(MESSAGES.code);
      const b = $('#c-verifier'); b.disabled = true; b.textContent = 'Connexion…';
      try {
        await S.verifier(email, code);
        if (sessionStorage.getItem('umb-lettre-voulue')) await S.lettre('abonner').catch(() => {});
        sessionStorage.removeItem('umb-lettre-voulue');
        const avant = resume(coffreDepuis(stockLocal()));
        const r = await synchroniser(x, { silencieux: true });
        x.toast(r.ok ? (r.change ? 'Connecté : Ma Bible a été réunie depuis vos appareils' : `Connecté${avant ? ' : ' + avant + ' en sécurité' : ''}`) : msg({ code: r.erreur }));
        pageCompte(x);
      } catch (e) { err(msg(e)); b.disabled = false; b.textContent = 'Me connecter'; }
    };
    return;
  }

  const e = etatSync();
  const c = coffreDepuis(stockLocal());
  dessin(`<div class="compte-carte">
      <div class="compte-qui">${ic('bouclier', 26)}<span><small>Connecté avec</small><b>${esc(s.email ?? '')}</b></span></div>
      <p class="compte-etat" id="c-etat">${e.statut === 'ok' ? `Synchronisé ${dateHeure(e.quand)}` : e.statut === 'erreur' ? esc(msg({ code: e.erreur })) : 'Pas encore synchronisé'}</p>
      <p>${resume(c) ? 'Sur cet appareil : ' + esc(resume(c)) + '.' : 'Rien à synchroniser pour l’instant.'}</p>
      <div class="mb-boutons"><button class="btn btn-braise" id="c-sync">Synchroniser maintenant</button></div>
      <p class="compte-note">La synchronisation se fait d’elle-même quand vous ouvrez le site et après chaque changement. Les prières enregistrées au micro restent sur l’appareil où elles ont été faites.</p>
    </div>
    <section class="mb-section"${LETTRE ? '' : ' hidden'}>
      <h2 class="h3">La lettre du dimanche</h2>
      <p>Chaque dimanche matin, les mots de la semaine, leur verset et un lien vers chaque capsule. Gratuit, sans publicité.</p>
      <label class="interrupteur"><input type="checkbox" id="c-lettre2" disabled> <span id="c-lettre-t">Chargement…</span></label>
    </section>
    <section class="mb-section">
      <h2 class="h3">Mon compte</h2>
      <div class="mb-boutons"><button class="btn" id="c-sortir">Me déconnecter de cet appareil</button><button class="btn btn-danger" id="c-suppr">Supprimer mon compte</button></div>
    </section>`);
  $('#c-sync').onclick = async () => { const b = $('#c-sync'); b.disabled = true; b.textContent = 'Synchronisation…'; await synchroniser(x, { silencieux: false }); pageCompte(x); };
  const inter = $('#c-lettre2');
  if (LETTRE) S.lettre('etat').then((r) => { inter.checked = !!r.abonne; inter.disabled = false; $('#c-lettre-t').textContent = r.abonne ? 'Je reçois la lettre du dimanche' : 'Recevoir la lettre du dimanche'; })
    .catch((er) => { $('#c-lettre-t').textContent = er.code === 'pas_configure' ? 'La lettre ouvre très bientôt' : msg(er); });
  inter.onchange = async () => {
    inter.disabled = true;
    try { const r = await S.lettre(inter.checked ? 'abonner' : 'desabonner'); inter.checked = !!r.abonne; $('#c-lettre-t').textContent = r.abonne ? 'Je reçois la lettre du dimanche' : 'Recevoir la lettre du dimanche'; x.toast(r.abonne ? 'Inscrit à la lettre du dimanche' : 'Désinscrit de la lettre'); }
    catch (er) { inter.checked = !inter.checked; x.toast(msg(er)); } finally { inter.disabled = false; }
  };
  $('#c-sortir').onclick = () => {
    const f = x.ouvrirFeuille(`<div class="feuille-tete"><h2>Se déconnecter</h2></div><div class="feuille-corps">
      <p>Votre compte garde Ma Bible. Sur cet appareil, voulez-vous la garder aussi ?</p>
      <div class="mb-boutons"><button class="btn btn-braise" id="d-garder">Garder sur cet appareil</button><button class="btn" id="d-effacer">Effacer de cet appareil</button><button class="btn" id="d-non">Annuler</button></div></div>`);
    x.$('#d-non', f).onclick = x.fermerFeuille;
    x.$('#d-garder', f).onclick = async () => { await synchroniser(x); await S.deconnecter(); localStorage.removeItem(CLE_ETAT); x.fermerFeuille(); x.toast('Déconnecté'); pageCompte(x); };
    x.$('#d-effacer', f).onclick = async () => { const r = await synchroniser(x); if (!r.ok) { x.toast('Synchronisation impossible : rien n’a été effacé'); return; } await S.deconnecter(); effacerAppareil(x); x.fermerFeuille(); x.toast('Déconnecté, et Ma Bible effacée de cet appareil'); pageCompte(x); };
  };
  $('#c-suppr').onclick = () => {
    const f = x.ouvrirFeuille(`<div class="feuille-tete"><h2>Supprimer mon compte ?</h2></div><div class="feuille-corps">
      <p>Votre compte, votre adresse et la copie de Ma Bible gardée en ligne seront effacés tout de suite et pour de bon.${LETTRE ? ' Vous serez aussi désinscrit de la lettre.' : ''}</p>
      <p>Ce qui est sur cet appareil reste sur cet appareil, sauf si vous cochez la case.</p>
      <label class="mb-coche"><input type="checkbox" id="s-aussi"> Effacer aussi Ma Bible de cet appareil</label>
      <div class="mb-boutons"><button class="btn btn-danger" id="s-oui">Supprimer pour de bon</button><button class="btn" id="s-non">Annuler</button></div></div>`);
    x.$('#s-non', f).onclick = x.fermerFeuille;
    x.$('#s-oui', f).onclick = async () => {
      const b = x.$('#s-oui', f); b.disabled = true; b.textContent = 'Suppression…';
      try {
        await S.lettre('oublier').catch((er) => { if (er.code !== 'pas_configure') throw er; });
        await S.supprimer(); localStorage.removeItem(CLE_SESSION); localStorage.removeItem(CLE_ETAT);
        if (x.$('#s-aussi', f).checked) effacerAppareil(x);
        x.fermerFeuille(); x.toast('Compte supprimé'); pageCompte(x);
      } catch (er) { b.disabled = false; b.textContent = 'Supprimer pour de bon'; x.toast(msg(er)); }
    };
  };
}

function effacerAppareil(x) {
  for (const k of ['umb-mabible', 'umb-carnet', 'umb-plan', 'umb-parcours', 'umb-otes', CLE_ETAT]) localStorage.removeItem(k);
  x.remplacerMB({ surl: {}, notes: {}, fav: {}, hist: [] });
}

// =====================================================================
// « Une remarque ? » : coquille, question, témoignage, idée
// =====================================================================
export function ouvrirRemarque(x, { page = location.pathname + location.hash, ref = '' } = {}) {
  const S = serveur(x.CONFIG); const s = session();
  const f = x.ouvrirFeuille(`<div class="feuille-tete"><h2>Une remarque ?</h2><button class="ico-btn" id="r-x" aria-label="Fermer">${x.ICO.x}</button></div>
    <div class="feuille-corps"><form class="compte-form" id="r-f" novalidate>
      <div class="puces-filtre" role="radiogroup" aria-label="Sujet">${[['coquille', 'Une erreur'], ['question', 'Une question'], ['temoignage', 'Un témoignage'], ['idee', 'Une idée']].map(([k, t], i) => `<button type="button" role="radio" data-s="${k}" aria-pressed="${i === 0}">${t}</button>`).join('')}</div>
      <label for="r-t">Votre message</label>
      <textarea id="r-t" rows="5" maxlength="3000" placeholder="${ref ? 'À propos de ' + x.esc(ref) + '…' : 'Écrivez ici…'}"></textarea>
      ${s ? `<p class="compte-note">Envoyé avec votre compte (${x.esc(s.email ?? '')}), pour qu’on puisse vous répondre.</p>` : `<label for="r-e">Votre courriel, si vous voulez une réponse (facultatif)</label><input id="r-e" type="email" autocomplete="email" placeholder="prenom@exemple.com">`}
      <button class="btn btn-braise" id="r-env">Envoyer</button>
      <p class="compte-err" id="r-err" role="alert"></p>
      <p class="compte-note">Vous pouvez aussi écrire à <a href="mailto:info@unmotdelabible.com">info@unmotdelabible.com</a>.</p>
    </form></div>`);
  let sujet = 'coquille';
  x.$$('[data-s]', f).forEach((b) => (b.onclick = () => { sujet = b.dataset.s; x.$$('[data-s]', f).forEach((c) => c.setAttribute('aria-pressed', String(c === b))); }));
  x.$('#r-x', f).onclick = x.fermerFeuille;
  x.$('#r-t', f).focus();
  x.$('#r-f', f).onsubmit = async (ev) => {
    ev.preventDefault();
    const texte = x.$('#r-t', f).value.trim(); const email = x.$('#r-e', f)?.value.trim() ?? '';
    const err = (t) => (x.$('#r-err', f).textContent = t);
    if (texte.length < 3) return err(MESSAGES.vide);
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) return err(MESSAGES.courriel);
    if (!S) { location.href = `mailto:info@unmotdelabible.com?subject=${encodeURIComponent('Une remarque')}&body=${encodeURIComponent(texte + '\n\n' + location.href)}`; return; }
    const b = x.$('#r-env', f); b.disabled = true; b.textContent = 'Envoi…';
    try { await S.remarque({ texte: ref ? `[${ref}] ${texte}` : texte, page, sujet, email }); x.fermerFeuille(); x.toast('Merci ! Votre message est bien arrivé.'); }
    catch (e) { err(msg(e)); b.disabled = false; b.textContent = 'Envoyer'; }
  };
}
