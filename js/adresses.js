// Un mot de la Bible · adresses et titres des pages.
// Module commun à l'application (app.js) et à la fabrique de pages (outils/pages.mjs) : une seule règle pour les deux.
// En interne, l'application garde des routes courtes (« #/bible/lsg/JHN/3/16 ») ;
// à l'écran et pour Google, elles deviennent de vraies adresses (« /bible/lsg/jean/3/#v16 »).
export const SITE = 'https://unmotdelabible.com';
export const slug = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const decoder = (s) => { try { return decodeURIComponent(s); } catch { return s; } };
const FIXES = { projet: 1, soutenir: 1, versions: 1, contact: 1, confidentialite: 1, plan: 1, 'ma-bible': 1, parcours: 1, compte: 1 };

export function creerAdresses(livres, { strong = {}, capsules = [], themes = [] } = {}) {
  const versSlug = Object.fromEntries(livres.map((l) => [l.code, slug(l.nom)]));
  const versCode = Object.fromEntries(livres.map((l) => [slug(l.nom), l.code]));
  const capParId = Object.fromEntries(capsules.map((c) => [c.id, c.slug]));
  const capParSlug = Object.fromEntries(capsules.map((c) => [c.slug, c.id]));
  const estTheme = new Set(themes);

  // route interne → adresse
  function versURL(route) {
    const [p, ...r] = String(route).replace(/^#?\/?/, '').split('/').map(decoder);
    if (!p) return '/';
    if (p === 'bible') {
      if (!r[0]) return '/bible/';
      if (!r[1]) return `/bible/${r[0]}/`;
      const l = versSlug[r[1]] ?? slug(r[1]);
      return `/bible/${r[0]}/${l}/${r[2] || 1}/${r[3] ? '#v' + r[3] : ''}`;
    }
    if (p === 'recherche') return `/recherche/${r[0] ? r[0] + '/' : ''}?q=${encodeURIComponent(r.slice(1).join('/'))}`;
    if (p === 'lexique') return '/lexique/';
    if (p === 'strong') { const n = String(r[0] ?? '').toUpperCase(); return `/lexique/${n[0] === 'H' ? 'hebreu' : 'grec'}/${n.toLowerCase()}${strong[n] ? '-' + strong[n] : ''}/`; }
    if (p === 'mots') return '/capsules/';
    if (p === 'capsule') return `/capsules/${capParId[r[0]] ?? r[0]}/`;
    if (p === 'meditation') {
      if (!r[0]) return '/meditation/';
      if (r[0] === 'theme') return `/meditation/${r[1]}/`;
      if (r[0] === 'carnet') return `/meditation/carnet/${r[1] ? r[1] + '/' : ''}`;
      return `/meditation/${r[0]}/${versSlug[r[1]] ?? slug(r[1])}/${r[2]}/${r[3]}/`;
    }
    return '/' + [p, ...r].map(encodeURIComponent).join('/') + '/';
  }

  // adresse → [page, ...morceaux]
  function lireURL({ pathname, search = '', hash = '' }) {
    const ancien = hash.match(/^#\/(.*)$/); // liens d'avant le 21.12.2026
    if (ancien) return { ancien: true, route: ancien[1].split('/').map(decoder) };
    const [p, ...r] = pathname.replace(/\/index\.html$/, '/').split('/').filter(Boolean).map(decoder);
    const route = (() => {
      if (!p) return [''];
      if (p === 'bible') {
        if (!r[0]) return ['bible'];
        if (!r[1]) return ['livres', r[0]];
        const v = hash.match(/^#v(\d+(?:-\d+)?)$/);
        return ['bible', r[0], versCode[slug(r[1])] ?? r[1].toUpperCase(), r[2] || '1', ...(v ? [v[1]] : [])];
      }
      if (p === 'recherche') return ['recherche', r[0] ?? '', new URLSearchParams(search).get('q') ?? ''];
      if (p === 'lexique') { if (!r[1]) return ['lexique']; return ['strong', r[1].split('-')[0].toUpperCase()]; }
      if (p === 'capsules') return r[0] ? ['capsule', capParSlug[r[0]] ?? r[0]] : ['mots'];
      if (p === 'meditation') {
        if (!r[0] || r[0] === 'carnet') return ['meditation', ...r];
        if (estTheme.has(r[0])) return ['meditation', 'theme', r[0]];
        return ['meditation', r[0], versCode[slug(r[1])] ?? r[1], r[2], r[3]];
      }
      return FIXES[p] ? [p, ...r] : ['introuvable'];
    })();
    return { ancien: false, route };
  }
  return { versURL, lireURL };
}

// ---------- Titres et descriptions ----------
const NOM = 'Un mot de la Bible';
const maj = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const couper = (s, n = 158) => { s = String(s).replace(/\s+/g, ' ').trim(); return s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, '').replace(/[ ,;:.]+$/, '') + '…'; };
export const TITRES = {
  accueil: () => [`${NOM} · La Bible en français, mot à mot`, 'Lisez la Bible dans 16 versions françaises, ouvrez chaque mot en hébreu ou en grec, et découvrez en une minute ce qu’il veut vraiment dire.'],
  chapitre: (livre, c, version, titres = []) => [`${livre} ${c} · ${version}`, couper(`${livre} ${c} en français (${version})${titres.length ? ' : ' + titres.join(', ') : ''}. À lire et à comparer dans 16 versions, avec le texte original.`)],
  livres: (version) => [`La Bible en ligne · ${version}`, `Tous les livres et les chapitres de la Bible en français (${version}), à lire gratuitement, à comparer et à étudier avec l’hébreu et le grec.`],
  strong: (n, f) => [`${f.l}${f.x ? ` (${f.x})` : ''} : ${f.g ?? 'sens et traductions'} · Strong ${n}`, couper(`Que veut dire ${f.l}${f.x ? ` (${f.x})` : ''} ? ${f.df ?? (f.g ?? '')} ${f.nv ? `${f.nv} versets de la Bible.` : ''}`)],
  capsule: (m) => [`Que veut dire ${m.mot} (${m.translit}) dans la Bible ? ${maj(m.sensMin ?? m.sens)}`, couper(`${m.mot} (${m.translit}) : ${(m.sensMin ?? m.sens)}. ${m.verset ? `${m.verset.refMin ?? m.verset.ref} : « ${m.verset.texte} »` : ''} Une capsule d’une minute.`)],
  theme: (t) => [`Méditer sur ${t.titre.charAt(0).toLowerCase() + t.titre.slice(1)} · ${t.passages.length} passages de la Bible`, `${t.titre} : ${t.passages.length} passages bibliques à méditer pas à pas, en 5, 10, 15 ou 20 minutes, avec un carnet pour vos notes.`],
  mots: (nb) => ['Les mots hébreux et grecs de la Bible expliqués en une minute', `${nb} capsules vidéo gratuites : un mot hébreu ou grec de la Bible, son sens, un verset et ce qu’il change pour vous.`],
  lexique: () => ['Lexique biblique hébreu et grec en français · numéros Strong', 'Les 14 197 mots hébreux et grecs de la Bible : sens en français, traductions, versets. Cherchez par mot français, grec, hébreu ou par numéro Strong.'],
  meditation: () => ['Méditation biblique guidée · 17 thèmes', 'Choisissez un thème ou un verset : sept étapes pour lire, s’arrêter sur un mot, se poser les bonnes questions et répondre à Dieu.'],
  projet: () => ['Le projet', '« Un mot de la Bible » prend un mot hébreu ou grec de l’Écriture et l’ouvre en une minute : son sens, un verset, et ce qu’il change pour ta vie.'],
  soutenir: () => ['Soutenir le projet', 'Priez, partagez, abonnez-vous : trois façons de porter la Parole avec nous.'],
  versions: () => ['16 versions de la Bible en français, sources et licences', 'Louis Segond 1910, Darby, Martin, Ostervald, Crampon, Semeur… Les Bibles françaises à lire et à comparer sur ce site, avec leurs sources et leurs licences.'],
  contact: () => ['Contact', 'Une question, une erreur à signaler, un témoignage ou un mot que vous aimeriez comprendre : écrivez-nous.'],
  confidentialite: () => ['Confidentialité', 'Ce que ce site garde sur votre appareil, ce qu’il n’enregistre pas, et les services qu’il utilise.'],
  parcours: (p, j) => (!p ? ['Parcours guidés pour lire la Bible jour après jour', 'Découvrir Jésus en 7 jours, le Saint-Esprit, la prière, ton identité en Christ : un passage, un mot grec ou hébreu, une question et une prière chaque jour.']
    : j ? [`${p.titre}, jour ${j.n} : ${j.titre}`, `${j.lecture.ref} : ${j.texte[0]}`.slice(0, 158).replace(/\s\S*$/, '…')]
    : [`${p.titre} · ${p.sous}`, p.intro.slice(0, 160)]),
  'ma-bible': () => ['Ma Bible', 'Vos surlignages, vos notes, vos favoris et votre historique de lecture, gardés sur votre appareil, avec une sauvegarde en fichier.'],
  compte: () => ['Mon compte', 'un compte gratuit et facultatif, avec Google ou un code par courriel, pour retrouver Ma Bible sur tous vos appareils.'],
  plan: () => ['Plan de lecture de la Bible personnalisé', 'Créez votre plan de lecture : toute la Bible, le Nouveau Testament, les Évangiles ou les livres de votre choix, en 30 jours ou en un an.'],
  bible: () => ['La Bible en français', 'Lisez la Bible en français.'],
  autre: () => ['Page introuvable', 'Cette page n’existe pas.'],
};
export const titreComplet = (t) => (t.includes(NOM) ? t : `${t} | ${NOM}`);
