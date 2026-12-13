// Grammaire des mots hébreux (codes OSHB/ETCBC de STEPBible) et grecs (codes Robinson), en français.
const CAS = { N: 'nominatif', G: 'génitif', D: 'datif', A: 'accusatif', V: 'vocatif' };
const NB = { S: 'singulier', P: 'pluriel' };
const GEN = { M: 'masculin', F: 'féminin', N: 'neutre' };
const TPS = { P: 'présent', I: 'imparfait', F: 'futur', A: 'aoriste', R: 'parfait', L: 'plus-que-parfait', '2A': 'aoriste second', '2R': 'parfait second', '2F': 'futur second', '2L': 'plus-que-parfait second' };
const VOIX = { A: 'actif', M: 'moyen', P: 'passif', E: 'moyen ou passif', D: 'moyen (déponent)', O: 'passif (déponent)', N: 'moyen ou passif (déponent)', X: '' };
const MODE = { I: 'indicatif', S: 'subjonctif', O: 'optatif', M: 'impératif', N: 'infinitif', P: 'participe', R: 'participe impératif' };
const PERS = { 1: '1re personne', 2: '2e personne', 3: '3e personne' };
const casNbGen = (s) => { const m = (s || '').match(/^([NGDAV])([SP])([MFN])?/); return m ? [CAS[m[1]], NB[m[2]], GEN[m[3]]].filter(Boolean).join(', ') : ''; };
const PRO = { P: 'pronom personnel', R: 'pronom relatif', C: 'pronom réciproque', D: 'pronom démonstratif', K: 'pronom corrélatif', I: 'pronom interrogatif', X: 'pronom indéfini', Q: 'pronom corrélatif ou interrogatif', F: 'pronom réfléchi', S: 'pronom possessif' };
function grec(code) {
  const c = code.replace(/\s*\+.*$/, '');
  const [t, a, b] = c.split('-');
  if (t === 'V') {
    const m = (a || '').match(/^(2?[PIFARL])([AMPEDONX])([ISOMNPR])$/);
    if (!m) return 'verbe';
    const base = ['verbe', TPS[m[1]], VOIX[m[2]], MODE[m[3]]].filter(Boolean);
    if (b && /^\d/.test(b)) base.push(`${PERS[b[0]]} du ${NB[b[1]]}`);
    else if (b) base.push(casNbGen(b));
    return base.join(', ');
  }
  if (t === 'N') return ['nom', casNbGen(a), b === 'PRI' || a === 'PRI' ? 'nom propre' : b === 'T' ? 'titre' : b === 'L' ? 'lieu' : b === 'P' ? 'personne' : ''].filter(Boolean).join(', ');
  if (t === 'A') return ['adjectif', casNbGen(a), b === 'C' ? 'comparatif' : b === 'S' ? 'superlatif' : '', a === 'NUI' ? 'nombre' : ''].filter(Boolean).join(', ');
  if (t === 'T') return ['article', casNbGen(a)].filter(Boolean).join(', ');
  if (PRO[t]) {
    const per = (a || '').match(/^([123])([NGDAV])([SP])$/) ?? (a || '').match(/^([123])([NGDAV][SP][MFN]?)/);
    if (per && per[3]) return [PRO[t], PERS[per[1]], casNbGen(per[2] + per[3])].join(', ');
    if (per) return [PRO[t], PERS[per[1]], casNbGen(per[2])].join(', ');
    return [PRO[t], casNbGen(a) || casNbGen(b)].filter(Boolean).join(', ');
  }
  return { ADV: 'adverbe', CONJ: 'conjonction', PREP: 'préposition', PRT: a === 'N' ? 'particule de négation' : a === 'I' ? 'particule interrogative' : 'particule', INJ: 'interjection', COND: 'conjonction conditionnelle', HEB: 'mot hébreu', ARAM: 'mot araméen' }[t] ?? '';
}
const SOUCHE = { q: 'qal', N: 'niphal', p: 'piel', P: 'pual', h: 'hiphil', H: 'hophal', t: 'hitpael', o: 'polel', O: 'polal', r: 'hitpolel', m: 'poel', M: 'poal', k: 'palel', K: 'pulal', Q: 'qal passif', l: 'pilpel', L: 'polpal', f: 'hitpalpel', D: 'nitpael', j: 'pealal', i: 'pilel', u: 'hotpaal', c: 'tiphil', v: 'hishtaphel', w: 'nitpalel', y: 'nitpoel', z: 'hitpoel' };
const SOUCHE_A = { q: 'peal', Q: 'peil', u: 'hitpeel', p: 'pael', P: 'itpaal', M: 'hitpaal', a: 'aphel', h: 'haphel', s: 'saphel', e: 'shaphel', H: 'hophal', i: 'itpeel', t: 'hishtaphel', v: 'ishtaphel', w: 'hitaphel', o: 'polel', z: 'itpoel', r: 'hitpolel', f: 'hitpalpel', b: 'hephal', c: 'tiphel', m: 'poel', l: 'palpel', L: 'itpalpel', O: 'itpolel', G: 'ittaphal' };
const FORME = { p: 'accompli (parfait)', q: 'accompli avec waw', i: 'inaccompli (imparfait)', w: 'inaccompli avec waw consécutif', h: 'cohortatif', j: 'jussif', v: 'impératif', r: 'participe actif', s: 'participe passif', a: 'infinitif absolu', c: 'infinitif construit' };
const HG = { m: 'masculin', f: 'féminin', c: 'commun', b: 'masculin ou féminin' };
const HN = { s: 'singulier', p: 'pluriel', d: 'duel' };
const ETAT = { a: 'état absolu', c: 'état construit', d: 'déterminé' };
const gne = (s) => [HG[s?.[0]], HN[s?.[1]], ETAT[s?.[2]]].filter(Boolean).join(', ');
function hebreu(code) {
  const lang = code[0]; const c = code.slice(1); const t = c[0];
  const ar = lang === 'A' ? ' (araméen)' : '';
  if (t === 'V') {
    const s = (lang === 'A' ? SOUCHE_A : SOUCHE)[c[1]]; const f = FORME[c[2]]; const r = c.slice(3);
    const parts = ['verbe' + ar, s, f];
    if (/^[123]/.test(r)) parts.push(`${{ 1: '1re', 2: '2e', 3: '3e' }[r[0]]} personne`, HG[r[1]], HN[r[2]]);
    else if (r) parts.push(gne(r));
    return parts.filter(Boolean).join(', ');
  }
  if (t === 'N') return [{ c: 'nom', g: 'nom de peuple', p: 'nom propre', x: 'nom' }[c[1]] ?? 'nom', gne(c.slice(2))].filter(Boolean).join(', ') + ar;
  if (t === 'A') return [{ a: 'adjectif', c: 'nombre cardinal', g: 'adjectif de peuple', o: 'nombre ordinal' }[c[1]] ?? 'adjectif', gne(c.slice(2))].filter(Boolean).join(', ') + ar;
  if (t === 'P') return ({ d: 'pronom démonstratif', f: 'pronom indéfini', i: 'pronom interrogatif', p: 'pronom personnel', r: 'pronom relatif' }[c[1]] ?? 'pronom') + ar;
  if (t === 'T') return ({ a: 'particule d’affirmation', d: 'article défini', e: 'particule d’exhortation', i: 'particule interrogative', j: 'interjection', m: 'particule démonstrative', n: 'négation', o: 'marque de l’objet direct', r: 'particule relative' }[c[1]] ?? 'particule') + ar;
  return ({ R: 'préposition', C: 'conjonction', D: 'adverbe', S: 'suffixe' }[t] ?? '') + ar;
}
export function morphFr(code) {
  if (!code) return '';
  return /^[HA][A-Z]/.test(code) && !/^(ADV|ARAM|A-)/.test(code) ? hebreu(code) : grec(code);
}
