// Un mot de la Bible · compte facultatif (Google, ou un code par courriel ; pas de mot de passe), profil, tableau de bord,
// synchronisation de « Ma Bible » entre appareils, lettre du dimanche, remarques.
// Rien ne change pour qui n'ouvre pas de compte : tout reste sur l'appareil.
import { coffreDepuis, ecrituresDe, fusionner, memeCoffre, resume } from './synchro.js?v=1';

const CLE_SESSION = 'umb-session';
const CLE_ETAT = 'umb-synchro';
const lireJ = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const session = () => lireJ(CLE_SESSION, null);
export const connecte = () => !!session()?.refresh;
const CLE_PROFIL = 'umb-profil', CLE_PKCE = 'umb-pkce';
const annoncer = () => dispatchEvent(new Event('umb-profil')); // l'application redessine la photo et le salut
function finSession() { localStorage.removeItem(CLE_SESSION); localStorage.removeItem(CLE_PROFIL); annoncer(); }
const profil = () => lireJ(CLE_PROFIL, {});
function garderProfil(p) { if (!p) return profil(); localStorage.setItem(CLE_PROFIL, JSON.stringify(p)); annoncer(); return p; }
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
  google: 'La connexion avec Google n’a pas abouti. Réessayez, ou recevez un code par courriel.',
  prenom: 'Écrivez votre prénom.',
  photo: 'Cette image ne peut pas être lue. Essayez-en une autre.',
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
      if (chemin.includes('grant_type=pkce')) throw new Erreur('google', m);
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
    catch (e) { if (e.code !== 'reseau') finSession(); throw e.code === 'reseau' ? e : new Erreur('session'); }
  }
  // Google (OAuth, PKCE) : on part chez Google, qui revient sur /compte/?code=…
  const b64u = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return {
    banc: false,
    google: async () => {
      const v = b64u(crypto.getRandomValues(new Uint8Array(48))); localStorage.setItem(CLE_PKCE, JSON.stringify({ v, t: Date.now() }));
      const defi = b64u(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v)));
      location.assign(`${sb.url}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(location.origin + '/compte/')}&code_challenge=${defi}&code_challenge_method=s256&prompt=select_account`);
      return null;
    },
    retourGoogle: async (code) => { const p = lireJ(CLE_PKCE, null); localStorage.removeItem(CLE_PKCE); if (!p || Date.now() - p.t > 15 * 60e3) throw new Erreur('google'); return garder(await appel('/auth/v1/token?grant_type=pkce', { corps: { auth_code: code, code_verifier: p.v } })); },
    profil: () => avecSession((j) => appel('/rest/v1/rpc/umb_profil', { corps: {}, jeton: j })),
    ecrireProfil: (o) => avecSession((j) => appel('/rest/v1/rpc/umb_profil_ecrire', { corps: { p: o }, jeton: j })),
    tableau: () => avecSession((j) => appel('/rest/v1/rpc/umb_tableau', { corps: {}, jeton: j })),
    marquer: (id, lu) => avecSession((j) => appel('/rest/v1/rpc/umb_remarque_lue', { corps: { p_id: id, p_lu: lu }, jeton: j })),
    envoyerCode: (email) => appel('/auth/v1/otp', { corps: { email, create_user: true } }),
    verifier: async (email, code) => garder(await appel('/auth/v1/verify', { corps: { type: 'email', email, token: code } })),
    deconnecter: async () => { const s = session(); finSession(); if (s?.access) await appel('/auth/v1/logout', { jeton: s.access }).catch(() => {}); },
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
  const mp = (d) => { const u = d.users[moi().email]; return { ...(u.profil ?? {}), email: moi().email, admin: true }; };
  return {
    banc: true,
    google: async () => { await attendre(); const d = db(); const email = 'hamed@exemple.test'; d.users[email] ??= { id: crypto.randomUUID(), cree: new Date().toISOString(), profil: { prenom: 'Hamed', nom: 'Orou Zime', pays: 'Canada', photo: '' } }; ecr(d); const s = { access: 'banc', refresh: 'banc', exp: Date.now() + 36e5, email, id: d.users[email].id }; localStorage.setItem(CLE_SESSION, JSON.stringify(s)); return s; },
    profil: async () => mp(db()),
    ecrireProfil: async (o) => { await attendre(); const d = db(); const u = d.users[moi().email]; u.profil = { ...(u.profil ?? {}), ...Object.fromEntries(Object.entries(o).filter(([, v]) => v != null)) }; ecr(d); return mp(d); },
    tableau: async () => { await attendre(); const d = db(); const J = 864e5, il = (n) => new Date(Date.now() - n * J).toISOString();
      const F = [['Merveille', 'Asante', 'Canada', 'google', 0.4], ['Patrick', 'Kouassi', 'Côte d’Ivoire', 'google', 2], ['Ruth', 'Mbala', 'RD Congo', 'courriel', 5], ['Serge', '', 'France', 'courriel', 12], ['Florence', 'Koné', 'Côte d’Ivoire', 'google', 31], ['', '', '', 'courriel', 44]];
      return { total: 6, nouveaux7: 3, nouveaux30: 4, actifs7: 4, semaines: [0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 1, 3].map((n, i) => ({ debut: il((11 - i) * 7 + 6).slice(0, 10), n })), pays: [{ pays: 'Côte d’Ivoire', n: 2 }, { pays: 'Canada', n: 1 }, { pays: 'RD Congo', n: 1 }, { pays: 'France', n: 1 }],
        gens: F.map(([prenom, nom, pays, moyen, j], i) => ({ prenom, nom, pays, moyen, email: `personne${i + 1}@exemple.test`, cree: il(j), vu: il(j / 3) })),
        remarques: d.remarques.map((x, i) => ({ id: i + 1, cree: x.cree, sujet: x.sujet, texte: x.texte, page: x.page, email: x.user ?? x.email, lu: !!x.lu })).reverse() }; },
    marquer: async (id, lu) => { const d = db(); d.remarques[id - 1].lu = lu; ecr(d); return true; },
    envoyerCode: async (email) => { await attendre(); const d = db(); d.codes[email] = String(100000 + Math.floor(Math.random() * 900000)); ecr(d); return { banc: d.codes[email] }; },
    verifier: async (email, code) => { await attendre(); const d = db(); if (d.codes[email] !== code) throw new Erreur('code'); delete d.codes[email]; d.users[email] ??= { id: crypto.randomUUID(), cree: new Date().toISOString() }; ecr(d); const s = { access: 'banc', refresh: 'banc', exp: Date.now() + 36e5, email, id: d.users[email].id }; localStorage.setItem(CLE_SESSION, JSON.stringify(s)); return s; },
    deconnecter: async () => finSession(),
    lire: async () => { await attendre(); return db().coffres[moi().id] ?? null; },
    ecrire: async (donnees, version) => { await attendre(); const d = db(); const id = moi().id; const c = d.coffres[id]; if ((c?.version ?? 0) !== version) throw new Erreur('conflit'); d.coffres[id] = { donnees, version: version + 1, maj: new Date().toISOString(), appareil: appareil() }; ecr(d); return version + 1; },
    lettre: async (action) => { await attendre(); const d = db(); const id = moi().id; if (action === 'abonner') d.lettre[id] = true; if (action === 'desabonner' || action === 'oublier') d.lettre[id] = false; ecr(d); return { abonne: !!d.lettre[id], email: moi().email }; },
    remarque: async (o) => { await attendre(); if ((o.texte ?? '').trim().length < 3) throw new Erreur('vide'); const d = db(); d.remarques.push({ ...o, user: session()?.email ?? null, cree: new Date().toISOString() }); ecr(d); return true; },
    supprimer: async () => { await attendre(); const d = db(); const s = moi(); delete d.coffres[s.id]; delete d.lettre[s.id]; delete d.users[s.email]; ecr(d); finSession(); return true; },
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
        S.profil().then(garderProfil).catch(() => {}); // sans bloquer la synchronisation
        noterEtat({ statut: 'ok', quand: new Date().toISOString(), erreur: null });
        if (changeIci) x.rafraichir?.();
        if (!silencieux) x.toast(changeIci ? 'Synchronisé : Ma Bible est à jour sur cet appareil' : 'Synchronisé');
        return { ok: true, change: changeIci };
      }
      throw new Erreur('conflit');
    } catch (e) {
      noterEtat({ statut: 'erreur', erreur: e.code });
      if (e.code === 'session') { finSession(); }
      if (!silencieux) x.toast(msg(e));
      return { ok: false, erreur: e.code };
    } finally { setTimeout(() => (enCours = null), 0); }
  })();
  return enCours;
}

// =====================================================================
// Pages « Mon compte » : entrer, profil, tableau de bord
// =====================================================================
const G = '<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
const CRAYON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4L16 5l3 3L8 19z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/></svg>';
const PERSONNE = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.6" r="3.7"/><path d="M4.8 19.6c.9-3.6 3.7-5.4 7.2-5.4s6.3 1.8 7.2 5.4"/></svg>';
const PAYS = ['Algérie', 'Allemagne', 'Belgique', 'Bénin', 'Burkina Faso', 'Burundi', 'Cameroun', 'Canada', 'Centrafrique', 'Congo', 'Côte d’Ivoire', 'Espagne', 'États-Unis', 'France', 'Gabon', 'Ghana', 'Guadeloupe', 'Guinée', 'Guyane', 'Haïti', 'Italie', 'La Réunion', 'Luxembourg', 'Madagascar', 'Mali', 'Maroc', 'Martinique', 'Maurice', 'Niger', 'Nigeria', 'RD Congo', 'Royaume-Uni', 'Rwanda', 'Sénégal', 'Suisse', 'Tchad', 'Togo', 'Tunisie', 'Autre'];
// Le navigateur caché dans TikTok, Instagram ou Facebook : Google y refuse la connexion
const dansUneAppli = () => /FBAN|FBAV|Instagram|musical_ly|Bytedance|TikTok|Line\//i.test(navigator.userAgent);
const avatar = (esc, p, taille) => `<span class="avatar ${taille} connecte">${p.photo ? `<img src="${esc(p.photo)}" alt="" referrerpolicy="no-referrer">` : p.prenom ? `<b>${esc([...p.prenom][0].toUpperCase())}</b>` : PERSONNE}</span>`;

export async function pageCompte(x) {
  const { $, esc } = x;
  const S = serveur(x.CONFIG);
  if (!S) { x.app.innerHTML = '<div class="page compte"><div class="entrer"><h1>Les comptes ouvrent bientôt.</h1><p class="sous">En attendant, <a href="#/ma-bible">Ma Bible</a> garde tout sur cet appareil.</p></div></div>'; return; }
  // retour de Google
  const q = new URLSearchParams(location.search); let erreur = '';
  if (q.has('code') || q.has('error')) {
    history.replaceState(null, '', '/compte/');
    x.app.innerHTML = '<div class="page compte"><div class="chargement">Connexion…</div></div>';
    try { if (!q.has('code')) throw new Erreur(q.get('error') === 'access_denied' ? 'annule' : 'google'); await S.retourGoogle(q.get('code')); return entree(x, S); }
    catch (e) { erreur = e.code === 'annule' ? '' : msg(e); }
  }
  return session() ? pageProfil(x, S) : pageEntrer(x, S, erreur);

  function pageEntrer() {
    const LETTRE = !!(S.banc || x.CONFIG?.supabase?.lettre);
    const google = !!(S.banc || x.CONFIG?.supabase?.google); const appli = dansUneAppli();
    let nouveau = !localStorage.getItem('umb-deja-inscrit'); let email = '';
    const dessiner = () => {
      x.app.innerHTML = `<div class="page compte"><div class="entrer">
        <h1 id="c-titre">${nouveau ? 'Créez votre compte' : 'Bon retour'}</h1>
        <p class="sous">${nouveau ? 'Vos notes, vos surlignages et vos parcours, sur tous vos appareils.' : 'Retrouvez Ma Bible là où vous l’avez laissée.'}</p>
        <div class="bascule-entree" role="tablist" aria-label="Compte"><button role="tab" aria-selected="${nouveau}" data-n="1">Créer un compte</button><button role="tab" aria-selected="${!nouveau}" data-n="">Me connecter</button></div>
        <div class="entrer-carte">
          ${google && appli ? '<p class="avis">Pour utiliser Google, ouvrez cette page dans Safari ou Chrome. Ici, le code par courriel fonctionne.</p>' : ''}
          ${google && !appli ? `<button class="btn-google" id="c-google">${G} Continuer avec Google</button><p class="ou">ou par courriel</p>` : ''}
          <form class="compte-form" id="c-f1" novalidate>
            ${nouveau ? '<label for="c-prenom">Votre prénom</label><input id="c-prenom" type="text" autocomplete="given-name" maxlength="40">' : ''}
            <label for="c-email">Votre adresse courriel</label>
            <input id="c-email" type="email" inputmode="email" autocomplete="email" required placeholder="prenom@exemple.com">
            ${LETTRE && nouveau ? '<label class="mb-coche"><input type="checkbox" id="c-lettre"> Recevoir la lettre du dimanche</label>' : ''}
            <button class="btn btn-braise" id="c-envoyer">Recevoir mon code</button>
            <p class="compte-note">Pas de mot de passe à retenir : un code à 6 chiffres arrive par courriel.</p>
          </form>
          <form class="compte-form" id="c-f2" hidden novalidate>
            <p id="c-envoye"></p>
            <label for="c-code">Code reçu (6 chiffres)</label>
            <input id="c-code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" placeholder="123456" class="compte-code">
            <button class="btn btn-braise" id="c-verifier">${nouveau ? 'Créer mon compte' : 'Me connecter'}</button>
            <button type="button" class="btn" id="c-autre">Changer d’adresse</button>
            <p class="compte-note">Rien reçu ? Regardez dans les courriels indésirables, ou demandez un nouveau code dans une minute.</p>
          </form>
          <p class="compte-err" id="c-err" role="alert"></p>
        </div>
        <p class="mb-pied" style="text-align:center">Le compte est gratuit et facultatif. <a href="#/confidentialite">Confidentialité</a></p>
      </div></div>`;
      brancher();
    };
    const err = (t) => ($('#c-err').textContent = t || '');
    const brancher = () => {
      x.$$('[data-n]').forEach((b) => (b.onclick = () => { if (nouveau !== !!b.dataset.n) { nouveau = !!b.dataset.n; dessiner(); x.$$('[data-n]').find((c) => !!c.dataset.n === nouveau).focus(); } }));
      if ($('#c-google')) $('#c-google').onclick = async () => { const b = $('#c-google'); b.disabled = true; err(''); try { if (await S.google()) await entree(x, S); } catch (e) { b.disabled = false; err(msg(e)); } };
      $('#c-f1').onsubmit = async (ev) => {
        ev.preventDefault(); err('');
        email = $('#c-email').value.trim().toLowerCase();
        const prenom = $('#c-prenom')?.value.trim() ?? '';
        if (nouveau && !prenom) { $('#c-prenom').focus(); return err(MESSAGES.prenom); }
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) return err(MESSAGES.courriel);
        const b = $('#c-envoyer'); b.disabled = true; b.textContent = 'Envoi…';
        try {
          const r = await S.envoyerCode(email);
          sessionStorage.setItem('umb-prenom', prenom); sessionStorage.setItem('umb-lettre-voulue', $('#c-lettre')?.checked ? '1' : '');
          x.$('#c-google')?.toggleAttribute('hidden', true); x.$('.ou')?.toggleAttribute('hidden', true);
          $('#c-f1').hidden = true; $('#c-f2').hidden = false;
          $('#c-envoye').innerHTML = `Un code vient de partir vers <b>${esc(email)}</b>.${r?.banc ? ` <span class="banc">Banc d’essai : ${r.banc}</span>` : ''}`;
          $('#c-code').focus();
        } catch (e) { err(msg(e)); } finally { b.disabled = false; b.textContent = 'Recevoir mon code'; }
      };
      $('#c-autre').onclick = dessiner;
      $('#c-code').oninput = (ev) => { ev.target.value = ev.target.value.replace(/\D/g, '').slice(0, 6); if (ev.target.value.length === 6) $('#c-f2').requestSubmit(); };
      $('#c-f2').onsubmit = async (ev) => {
        ev.preventDefault(); err('');
        const code = $('#c-code').value; if (code.length !== 6) return err(MESSAGES.code);
        const b = $('#c-verifier'); if (b.disabled) return; b.disabled = true; const t = b.textContent; b.textContent = 'Connexion…';
        try { await S.verifier(email, code); await entree(x, S); } catch (e) { err(msg(e)); b.disabled = false; b.textContent = t; }
      };
    };
    dessiner(); if (erreur) err(erreur);
  }
}

// Juste après la connexion, quelle que soit la porte : profil, lettre, puis réunion de Ma Bible
async function entree(x, S) {
  localStorage.setItem('umb-deja-inscrit', '1');
  let p = {}; try { p = garderProfil(await S.profil()); } catch { /* le profil viendra plus tard */ }
  const voulu = sessionStorage.getItem('umb-prenom'); sessionStorage.removeItem('umb-prenom');
  if (voulu && !p.prenom) { try { p = garderProfil(await S.ecrireProfil({ prenom: voulu })); } catch { /* modifiable dans le profil */ } }
  if (sessionStorage.getItem('umb-lettre-voulue')) await S.lettre('abonner').catch(() => {});
  sessionStorage.removeItem('umb-lettre-voulue');
  const r = await synchroniser(x, { silencieux: true });
  x.toast(r.ok ? `Shalom${p.prenom ? ', ' + p.prenom : ''} ! ${r.change ? 'Ma Bible est réunie.' : 'Vous êtes connecté.'}` : msg({ code: r.erreur }));
  return pageCompte(x);
}

async function reduirePhoto(f) {
  const u = URL.createObjectURL(f);
  try {
    const i = new Image(); i.src = u; await i.decode();
    const n = 192, c = document.createElement('canvas'); c.width = c.height = n; const k = Math.min(i.naturalWidth, i.naturalHeight);
    c.getContext('2d').drawImage(i, (i.naturalWidth - k) / 2, (i.naturalHeight - k) / 2, k, k, 0, 0, n, n);
    return c.toDataURL('image/jpeg', 0.82);
  } catch { throw new Erreur('photo'); } finally { URL.revokeObjectURL(u); }
}

function pageProfil(x, S) {
  const { $, esc, ic } = x; const s = session(); const e = etatSync(); const c = coffreDepuis(stockLocal());
  const LETTRE = !!(S.banc || x.CONFIG?.supabase?.lettre);
  const mb = c.mabible ?? {}; const nb = (o) => Object.keys(o ?? {}).length;
  let p = profil();
  x.app.innerHTML = `<div class="page compte">
    <div class="profil-tete"><button class="photo-btn" id="p-photo" aria-label="Changer ma photo">${avatar(esc, p, 'geant')}<i>${CRAYON}</i></button><input type="file" id="p-fichier" accept="image/*" hidden>
      <div><h1 id="p-nom">${esc([p.prenom, p.nom].filter(Boolean).join(' ') || 'Mon profil')}</h1><p>${esc(s.email ?? '')}</p></div></div>
    <div class="profil-chiffres"><a href="#/ma-bible/surlignages"><b>${nb(mb.surl)}</b><small>surlignages</small></a><a href="#/ma-bible/notes"><b>${nb(mb.notes)}</b><small>notes</small></a><a href="#/ma-bible/favoris"><b>${nb(mb.fav)}</b><small>favoris</small></a><a href="#/meditation/carnet"><b>${x.carnet().length}</b><small>méditations</small></a></div>
    ${p.admin ? `<h2 class="groupe-titre">Responsable du site</h2><div class="tg-groupe"><a class="tg-ligne" href="#/compte/tableau">${ic('comparer', 22)}<b>Tableau de bord</b>${x.ICO.d}</a></div>` : ''}
    <h2 class="groupe-titre">Mon compte</h2>
    <div class="tg-groupe">
      <button class="tg-ligne" id="p-modifier">${ic('reglages', 22)}<b>Mes informations</b><small>${esc(p.pays || '')}</small>${x.ICO.d}</button>
      <button class="tg-ligne" id="c-sync">${ic('partager', 22)}<b>Synchroniser</b><small id="c-etat">${e.statut === 'ok' ? jourCourt(e.quand) + ', ' + new Date(e.quand).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : e.statut === 'erreur' ? 'À réessayer' : ''}</small>${x.ICO.d}</button>
      <a class="tg-ligne" href="#/confidentialite">${ic('bouclier', 22)}<b>Confidentialité</b>${x.ICO.d}</a>
    </div>
    ${LETTRE ? '<h2 class="groupe-titre">La lettre du dimanche</h2><div class="tb-carte"><label class="interrupteur"><input type="checkbox" id="c-lettre2" disabled> <span id="c-lettre-t">Chargement…</span></label><p class="compte-note">Les mots de la semaine, leur verset et un lien vers chaque capsule.</p></div>' : ''}
    <h2 class="groupe-titre">Cet appareil</h2>
    <div class="tg-groupe"><button class="tg-ligne" id="c-sortir">${ic('arreter', 22)}<b>Me déconnecter</b>${x.ICO.d}</button><button class="tg-ligne rouge" id="c-suppr">${ic('arreter', 22)}<b>Supprimer mon compte</b>${x.ICO.d}</button></div>
    <p class="mb-pied">Ma Bible se synchronise d’elle-même. Les prières enregistrées au micro restent sur l’appareil où elles ont été faites.</p>
  </div>`;
  // le profil le plus frais, sans attendre pour afficher
  S.profil().then((n) => { if (JSON.stringify(n) !== JSON.stringify(p)) { garderProfil(n); if ($('#p-nom') && $('#feuille').hidden) pageProfil(x, S); } }).catch((er) => { if (er.code === 'session') pageCompte(x); });

  $('#p-photo').onclick = () => {
    if (!p.photo) return $('#p-fichier').click();
    const f = x.ouvrirFeuille(`<div class="feuille-tete"><h2>Ma photo</h2><button class="ico-btn" id="ph-x" aria-label="Fermer">${x.ICO.x}</button></div><div class="feuille-corps"><div class="mb-boutons"><button class="btn btn-braise" id="ph-c">Choisir une photo</button><button class="btn" id="ph-r">Retirer la photo</button></div></div>`);
    x.$('#ph-x', f).onclick = x.fermerFeuille; x.$('#ph-c', f).onclick = () => { x.fermerFeuille(); $('#p-fichier').click(); };
    x.$('#ph-r', f).onclick = () => { x.fermerFeuille(); enregistrer({ photo: '' }, 'Photo retirée'); };
  };
  const enregistrer = async (o, bien) => { try { p = garderProfil(await S.ecrireProfil(o)); x.toast(bien); pageProfil(x, S); return true; } catch (er) { x.toast(msg(er)); return false; } };
  $('#p-fichier').onchange = async (ev) => { const f = ev.target.files[0]; ev.target.value = ''; if (!f) return; try { await enregistrer({ photo: await reduirePhoto(f) }, 'Photo enregistrée'); } catch (er) { x.toast(msg(er)); } };
  $('#p-modifier').onclick = () => {
    const f = x.ouvrirFeuille(`<div class="feuille-tete"><h2>Mes informations</h2><button class="ico-btn" id="pi-x" aria-label="Fermer">${x.ICO.x}</button></div><div class="feuille-corps"><form class="compte-form" id="pi-f" novalidate>
      <div class="deux"><div><label for="pi-p">Prénom</label><input type="text" id="pi-p" maxlength="40" autocomplete="given-name" value="${esc(p.prenom ?? '')}"></div><div><label for="pi-n">Nom</label><input type="text" id="pi-n" maxlength="60" autocomplete="family-name" value="${esc(p.nom ?? '')}"></div></div>
      <label for="pi-c">Pays (facultatif)</label><select id="pi-c"><option value="">Choisir</option>${PAYS.map((y) => `<option${y === p.pays ? ' selected' : ''}>${y}</option>`).join('')}</select>
      <button class="btn btn-braise" id="pi-ok">Enregistrer</button></form></div>`);
    x.$('#pi-x', f).onclick = x.fermerFeuille;
    x.$('#pi-f', f).onsubmit = async (ev) => { ev.preventDefault(); const b = x.$('#pi-ok', f); b.disabled = true; const o = { prenom: x.$('#pi-p', f).value.trim(), nom: x.$('#pi-n', f).value.trim(), pays: x.$('#pi-c', f).value }; if (await enregistrer(o, 'Enregistré')) x.fermerFeuille(); else b.disabled = false; };
  };
  $('#c-sync').onclick = async () => { $('#c-sync').disabled = true; $('#c-etat').textContent = 'En cours…'; await synchroniser(x, { silencieux: false }); pageCompte(x); };
  const inter = $('#c-lettre2');
  if (inter) {
    const dire = (r) => { inter.checked = !!r.abonne; $('#c-lettre-t').textContent = r.abonne ? 'Je reçois la lettre du dimanche' : 'Recevoir la lettre du dimanche'; };
    S.lettre('etat').then((r) => { dire(r); inter.disabled = false; }).catch((er) => { $('#c-lettre-t').textContent = msg(er); });
    inter.onchange = async () => { inter.disabled = true; try { const r = await S.lettre(inter.checked ? 'abonner' : 'desabonner'); dire(r); x.toast(r.abonne ? 'Inscrit à la lettre du dimanche' : 'Désinscrit de la lettre'); } catch (er) { inter.checked = !inter.checked; x.toast(msg(er)); } finally { inter.disabled = false; } };
  }
  $('#c-sortir').onclick = () => {
    const f = x.ouvrirFeuille(`<div class="feuille-tete"><h2>Me déconnecter</h2></div><div class="feuille-corps">
      <p>Votre compte garde Ma Bible. Sur cet appareil, voulez-vous la garder aussi ?</p>
      <div class="mb-boutons"><button class="btn btn-braise" id="d-garder">Garder sur cet appareil</button><button class="btn" id="d-effacer">Effacer de cet appareil</button><button class="btn" id="d-non">Annuler</button></div></div>`);
    x.$('#d-non', f).onclick = x.fermerFeuille;
    x.$('#d-garder', f).onclick = async () => { await synchroniser(x); await S.deconnecter(); localStorage.removeItem(CLE_ETAT); x.fermerFeuille(); x.toast('Déconnecté'); pageCompte(x); };
    x.$('#d-effacer', f).onclick = async () => { const r = await synchroniser(x); if (!r.ok) { x.toast('Synchronisation impossible : rien n’a été effacé'); return; } await S.deconnecter(); effacerAppareil(x); x.fermerFeuille(); x.toast('Déconnecté, et Ma Bible effacée de cet appareil'); pageCompte(x); };
  };
  $('#c-suppr').onclick = () => {
    const f = x.ouvrirFeuille(`<div class="feuille-tete"><h2>Supprimer mon compte ?</h2></div><div class="feuille-corps">
      <p>Votre compte, votre profil et la copie de Ma Bible gardée en ligne seront effacés tout de suite et pour de bon.${LETTRE ? ' Vous serez aussi désinscrit de la lettre.' : ''}</p>
      <p>Ce qui est sur cet appareil reste sur cet appareil, sauf si vous cochez la case.</p>
      <label class="mb-coche"><input type="checkbox" id="s-aussi"> Effacer aussi Ma Bible de cet appareil</label>
      <div class="mb-boutons"><button class="btn btn-danger" id="s-oui">Supprimer pour de bon</button><button class="btn" id="s-non">Annuler</button></div></div>`);
    x.$('#s-non', f).onclick = x.fermerFeuille;
    x.$('#s-oui', f).onclick = async () => {
      const b = x.$('#s-oui', f); b.disabled = true; b.textContent = 'Suppression…';
      try {
        await S.lettre('oublier').catch((er) => { if (er.code !== 'pas_configure') throw er; });
        await S.supprimer(); finSession(); localStorage.removeItem(CLE_ETAT); localStorage.removeItem('umb-deja-inscrit');
        if (x.$('#s-aussi', f).checked) effacerAppareil(x);
        x.fermerFeuille(); x.toast('Compte supprimé'); pageCompte(x);
      } catch (er) { b.disabled = false; b.textContent = 'Supprimer pour de bon'; x.toast(msg(er)); }
    };
  };
}

// ---------- Tableau de bord (responsable du site seulement : la base vérifie) ----------
const SUJETS = { coquille: 'Une erreur', question: 'Une question', temoignage: 'Un témoignage', idee: 'Une idée', remarque: 'Une remarque' };
const jourCourt = (iso) => (iso ? new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : '');
export async function pageTableau(x) {
  const { $, esc } = x; const S = serveur(x.CONFIG);
  if (!S || !session()) return pageCompte(x);
  x.app.innerHTML = '<div class="page tableau"><div class="chargement">Chargement…</div></div>';
  let d; try { d = await S.tableau(); } catch (e) { x.app.innerHTML = `<div class="page tableau"><h1 class="h2">Page réservée.</h1><p>${e.code === 'reseau' ? esc(msg(e)) : 'Ce tableau est réservé au responsable du site.'}</p><p><a class="btn" href="#/compte">Mon compte</a></p></div>`; return; }
  const max = Math.max(1, ...d.semaines.map((w) => w.n)), mp = Math.max(1, ...d.pays.map((y) => y.n)); const neuves = d.remarques.filter((r) => !r.lu).length;
  x.app.innerHTML = `<div class="page tableau"><div class="profil-tete"><div><h1>Tableau de bord</h1><p>Visible par vous seul. Les notes et les prières des inscrits n’y figurent jamais.</p></div></div>
    <div class="tb-chiffres">${[['Inscrits', d.total], ['Nouveaux (7 j)', d.nouveaux7], ['Actifs (7 j)', d.actifs7], ['Remarques à lire', neuves]].map(([t, n]) => `<div class="tb-chiffre"><small>${t}</small><b>${n}</b></div>`).join('')}</div>
    <div class="tb-deux">
      <section class="tb-carte"><h2>Inscriptions par semaine</h2><div class="tb-barres" role="img" aria-label="Inscriptions des 12 dernières semaines : ${d.semaines.map((w) => w.n).join(', ')}">${d.semaines.map((w, i) => `<div title="Semaine du ${jourCourt(w.debut)} : ${w.n}"><b>${w.n || ''}</b><i style="height:${Math.round((w.n / max) * 82)}%"></i><span>${i % 4 === 3 ? jourCourt(w.debut) : '&nbsp;'}</span></div>`).join('')}</div></section>
      <section class="tb-carte"><h2>Pays</h2>${d.pays.length ? `<div class="tb-pays">${d.pays.map((y) => `<div><span>${esc(y.pays)}</span><b>${y.n}</b><i style="--p:${(y.n / mp) * 100}%"></i></div>`).join('')}</div>` : '<p class="compte-note">Personne n’a encore indiqué son pays.</p>'}</section>
    </div>
    <section class="tb-carte" style="margin-top:14px"><h2>Remarques</h2><div id="tb-rems"></div></section>
    <section class="tb-carte" style="margin-top:14px"><h2>Derniers inscrits</h2><div class="tb-outils"><input id="tb-q" type="search" placeholder="Chercher un nom, une adresse, un pays" aria-label="Chercher un inscrit"></div><div class="tb-gens" id="tb-gens"></div></section>
  </div>`;
  const rems = () => { $('#tb-rems').innerHTML = d.remarques.length ? d.remarques.map((r) => `<article class="tb-rem ${r.lu ? 'lu' : 'nouveau'}"><span class="t">${SUJETS[r.sujet] ?? 'Une remarque'}</span> <small>${dateHeure(r.cree)}${r.page ? ' · ' + esc(r.page) : ''}</small><p>${esc(r.texte)}</p><div class="act">${r.email ? `<a class="btn btn-petit" href="mailto:${esc(r.email)}?subject=${encodeURIComponent('Votre message sur Un mot de la Bible')}">Répondre</a>` : ''}<button class="btn btn-petit" data-lu="${r.id}">${r.lu ? 'Marquer à lire' : 'Marquer comme lue'}</button></div></article>`).join('') : '<p class="compte-note">Aucune remarque pour l’instant.</p>';
    x.$$('[data-lu]').forEach((b) => (b.onclick = async () => { const r = d.remarques.find((y) => String(y.id) === b.dataset.lu); b.disabled = true; try { await S.marquer(r.id, !r.lu); r.lu = !r.lu; rems(); x.$$('.tb-chiffre b')[3].textContent = d.remarques.filter((y) => !y.lu).length; } catch (er) { b.disabled = false; x.toast(msg(er)); } })); };
  const gens = () => { const k = x.norm($('#tb-q').value.trim()); const l = d.gens.filter((g) => !k || x.norm([g.prenom, g.nom, g.email, g.pays].join(' ')).includes(k)); $('#tb-gens').innerHTML = l.length ? l.map((g) => `<div class="g"><span><b>${esc([g.prenom, g.nom].filter(Boolean).join(' ') || 'Sans nom')}</b><small>${esc(g.email)}</small></span><span class="p">${esc(g.pays || '')}<small>${g.moyen === 'google' ? 'Google' : 'Code par courriel'}</small></span><span class="d">${jourCourt(g.cree)}<small>vu ${jourCourt(g.vu)}</small></span></div>`).join('') : '<p class="compte-note">Personne ne correspond.</p>'; };
  $('#tb-q').oninput = gens; rems(); gens();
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
