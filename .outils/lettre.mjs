// Un mot de la Bible · la lettre du dimanche.
// Chaque dimanche, après la capsule du jour : les mots sortis dans les 7 derniers jours, leur verset et un lien.
// Envoyée par Resend (« Broadcast ») à la liste des abonnés ; chaque lettre porte le lien de désinscription en un clic.
//
//   node outils/lettre.mjs <dossier du site> --apercu   → écrit lettre-apercu.html, n'envoie rien
//   node .outils/lettre.mjs .                         → (GitHub, chaque dimanche) envoie, une seule fois par dimanche
//
// Secrets (dépôt public, Settings › Secrets) : RESEND_API_KEY, RESEND_SEGMENT. Sans eux : rien n'est envoyé.
import fs from 'node:fs';
import path from 'node:path';

const R = path.resolve(process.argv[2] ?? '.');
const APERCU = process.argv.includes('--apercu');
const SITE = 'https://unmotdelabible.com';
const DE = 'Un mot de la Bible <lettre@unmotdelabible.com>';
const jourEdm = (d = new Date()) => new Date(d.getTime() - 6 * 36e5).toISOString().slice(0, 10); // Edmonton, UTC−6
const AUJ = process.env.LETTRE_JOUR ?? jourEdm();
const moins = (j, n) => new Date(Date.parse(j + 'T12:00:00Z') - n * 864e5).toISOString().slice(0, 10);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const dateFr = (j) => new Date(j + 'T12:00:00Z').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

const { capsules } = JSON.parse(fs.readFileSync(path.join(R, 'data/capsules.json'), 'utf8'));
const semaine = capsules.filter((c) => c.sortie > moins(AUJ, 7) && c.sortie <= AUJ).sort((a, b) => (a.sortie < b.sortie ? -1 : 1));
if (!semaine.length) { console.log(`Aucune capsule sortie dans la semaine du ${AUJ} : pas de lettre.`); process.exit(0); }
const affiche = (c) => { const f = c.id.toLowerCase() + '.jpg'; return fs.readdirSync(path.join(R, 'media/affiches')).includes(f) ? `${SITE}/media/affiches/${f}` : null; };
const utm = (u) => `${u}${u.includes('?') ? '&' : '?'}utm_source=lettre&utm_medium=courriel`;

// ---------- le courriel (tableaux et styles en ligne : lisible dans Gmail, Outlook et Apple Mail) ----------
const carte = (c) => {
  const u = utm(`${SITE}/capsules/${c.slug}/`); const img = affiche(c);
  return `<tr><td style="padding:0 0 28px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;border:1px solid #EAE3D8;border-radius:16px">
    <tr>${img ? `<td width="132" valign="top" style="padding:16px 0 16px 16px"><a href="${u}"><img src="${img}" width="116" alt="${esc(c.mot)}" style="display:block;width:116px;height:auto;border-radius:10px;border:0"></a></td>` : ''}
    <td valign="top" style="padding:16px 18px">
      <div style="font:600 11px/1.4 Arial,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#BC3812">${esc(dateFr(c.sortie))} · ${esc(c.libelle)}</div>
      <div style="font:700 26px/1.25 Georgia,'Times New Roman',serif;color:#17121F;margin:6px 0 0">${esc(c.mot)}</div>
      <div style="font:400 13px/1.4 Arial,sans-serif;color:#6A6273">${esc(c.translit)}</div>
      <div style="font:800 15px/1.4 Arial,sans-serif;color:#85590A;margin:6px 0 10px;text-transform:uppercase">${esc(c.sensMin ?? c.sens)}</div>
      <div style="font:italic 400 15px/1.55 Georgia,serif;color:#3A3440">« ${esc(c.verset.texte)} »</div>
      <div style="font:600 12px/1.5 Arial,sans-serif;color:#6A6273;margin:4px 0 12px">${esc(c.verset.refMin ?? c.verset.ref)}</div>
      <a href="${u}" style="font:700 14px/1 Arial,sans-serif;color:#ffffff;background:#CF3B10;border-radius:999px;padding:11px 18px;text-decoration:none;display:inline-block">Regarder la capsule</a>
    </td></tr></table></td></tr>`;
};
const premier = semaine.at(-1);
const sujet = (() => { let t = 'Les mots de la semaine : ' + premier.mot; for (const c of [...semaine].reverse().slice(1)) { if ((t + ', ' + c.mot).length > 70) { t += '…'; break; } t += ', ' + c.mot; } return t; })();
const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(sujet)}</title></head>
<body style="margin:0;padding:0;background:#FBF8F3">
<div style="display:none;max-height:0;overflow:hidden">Les mots grecs et hébreux de la semaine, leur verset, et ce qu’ils changent pour toi.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FBF8F3"><tr><td align="center" style="padding:28px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px">
  <tr><td style="padding:0 0 22px"><a href="${utm(SITE + '/')}" style="text-decoration:none"><img src="${SITE}/img/icone-192.png" width="44" height="44" alt="Un mot de la Bible" style="vertical-align:middle;border-radius:10px;border:0"> <span style="font:800 18px/1 Arial,sans-serif;color:#17121F;vertical-align:middle;margin-left:8px">un mot de la Bible</span></a></td></tr>
  <tr><td style="padding:0 0 8px;font:600 12px/1.4 Arial,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#BC3812">La lettre du dimanche · ${esc(dateFr(AUJ))}</td></tr>
  <tr><td style="padding:0 0 24px;font:400 17px/1.6 Georgia,serif;color:#3A3440">Shalom,<br>voici les mots de la semaine. Prends un moment pour relire leur verset : un seul mot peut changer la façon dont tu lis toute une page.</td></tr>
  ${semaine.map(carte).join('')}
  <tr><td style="padding:4px 0 26px;font:400 15px/1.6 Georgia,serif;color:#3A3440">Pour aller plus loin, choisis un <a href="${utm(SITE + '/parcours/')}" style="color:#BC3812">parcours guidé</a> ou ouvre <a href="${utm(SITE + '/bible/')}" style="color:#BC3812">la Bible mot à mot</a>.<br><br>Chaque mot compte.<br><b>Pasteur Hamed Orou Zime</b></td></tr>
  <tr><td style="border-top:1px solid #EAE3D8;padding:18px 0 0;font:400 12px/1.6 Arial,sans-serif;color:#6A6273">
    Tu reçois cette lettre parce que tu l’as demandée sur unmotdelabible.com.<br>
    <a href="{{{RESEND_UNSUBSCRIBE_URL}}}" style="color:#6A6273">Se désinscrire en un clic</a> · <a href="${SITE}/confidentialite/" style="color:#6A6273">Confidentialité</a> · Une question ? Réponds à info@unmotdelabible.com<br>
    Vessels of Honor Edmonton Society · Edmonton (Alberta, Canada)</td></tr>
</table></td></tr></table></body></html>`;
const texte = `La lettre du dimanche · ${dateFr(AUJ)}\n\n` + semaine.map((c) => `${c.mot} (${c.translit}) : ${c.sensMin ?? c.sens}\n« ${c.verset.texte} » ${c.verset.refMin ?? c.verset.ref}\n${SITE}/capsules/${c.slug}/`).join('\n\n') + `\n\nChaque mot compte.\nPasteur Hamed Orou Zime\n\nSe désinscrire : {{{RESEND_UNSUBSCRIBE_URL}}}`;

if (APERCU) { fs.writeFileSync('lettre-apercu.html', html); console.log(`Aperçu écrit : lettre-apercu.html · « ${sujet} » · ${semaine.length} mots`); process.exit(0); }

// ---------- envoi (une seule fois par dimanche) ----------
const CLE = process.env.RESEND_API_KEY; const SEG = process.env.RESEND_SEGMENT;
if (!CLE || !SEG) { console.log('Secrets RESEND_API_KEY / RESEND_SEGMENT absents : rien n’est envoyé.'); process.exit(0); }
const api = async (chemin, init = {}) => { const r = await fetch('https://api.resend.com' + chemin, { ...init, headers: { Authorization: `Bearer ${CLE}`, 'Content-Type': 'application/json' } }); const j = await r.json().catch(() => null); if (!r.ok) throw new Error(`${chemin} ${r.status} ${JSON.stringify(j)}`); return j; };
const nom = `Lettre du ${AUJ}`;
const deja = await api('/broadcasts').catch(() => ({ data: [] }));
if ((deja.data ?? []).some((b) => b.name === nom)) { console.log(`${nom} : déjà envoyée.`); process.exit(0); }
const b = await api('/broadcasts', { method: 'POST', body: JSON.stringify({ segment_id: SEG, from: DE, subject: sujet, html, text: texte, name: nom, send: true }) });
console.log(`${nom} envoyée (${b.id}) · « ${sujet} » · ${semaine.length} mots`);
