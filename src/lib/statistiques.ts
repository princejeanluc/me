import { getDb } from './db';
import { DOMAINES } from '../data/domaines';

// Statistiques du tableau de bord, lues dans Umami (conteneur umami-jln, joignable par le réseau interne).
// Compte Umami en lecture seule : UMAMI_USER / UMAMI_PASSWORD (credentials Jenkins). Site suivi : UMAMI_WEBSITE_ID.

// « a-definir » : valeur d'attente du credential Jenkins, avant la création du compte de lecture dans Umami.
const env = (k: string) => { const v = process.env[k]?.trim(); return v && v !== 'a-definir' ? v : undefined; };
const URL_API = () => env('UMAMI_URL') ?? 'http://umami:3000';
export const umamiConfigure = () => Boolean(env('UMAMI_USER') && env('UMAMI_PASSWORD') && env('UMAMI_WEBSITE_ID'));

export const PERIODES = {
  '7': { jours: 7, label: '7 jours', avant: 'semaine précédente' },
  '30': { jours: 30, label: '30 jours', avant: 'mois précédent' },
  '365': { jours: 365, label: '12 mois', avant: 'année précédente' },
} as const;
export type Periode = keyof typeof PERIODES;

type Valeurs = { pageviews: number; visitors: number; visits: number; bounces: number; totaltime: number };
type Point = { x: string; y: number };
type Ligne = { x: string | null; y: number };
type Ligne2 = { name: string; pageviews: number; visitors: number };

export type Kpi = { label: string; valeur: string; evolution?: { texte: string; baisse: boolean } };
export type Barre = { nom: string; valeur: number; texte: string };
export type PageVue = { titre: string; type: string; lien?: string; vues: number; visiteurs: number };
export type Statistiques = {
  kpis: Kpi[];
  serie: { date: string; n: number }[] | null;
  domaines: Barre[] | null;
  pages: PageVue[] | null;
  provenance: Barre[] | null;
  erreur?: string;
};

let jeton: string | undefined;
async function connexion(): Promise<string> {
  const r = await fetch(`${URL_API()}/api/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: env('UMAMI_USER'), password: env('UMAMI_PASSWORD') }),
    signal: AbortSignal.timeout(5000),
  });
  if (!r.ok) throw new Error(`connexion refusée (${r.status})`);
  const d = (await r.json()) as { token?: string; requiresTwoFactor?: boolean };
  if (!d.token) throw new Error(d.requiresTwoFactor ? 'le compte de lecture a la double authentification : désactivez-la pour ce compte' : 'pas de jeton');
  return d.token;
}

async function api<T>(chemin: string, params: Record<string, string | number>): Promise<T> {
  const url = `${URL_API()}/api/websites/${env('UMAMI_WEBSITE_ID')}/${chemin}?${new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]))}`;
  for (let essai = 0; essai < 2; essai++) {
    jeton ??= await connexion();
    const r = await fetch(url, { headers: { Authorization: `Bearer ${jeton}` }, signal: AbortSignal.timeout(8000) });
    if (r.status === 401 && essai === 0) { jeton = undefined; continue; }
    if (!r.ok) throw new Error(`${chemin} : ${r.status}`);
    return (await r.json()) as T;
  }
  throw new Error('accès refusé');
}

const nombre = new Intl.NumberFormat('fr-FR');
function evolution(maintenant: number, avant: number, enPoints = false): Kpi['evolution'] {
  if (enPoints) {
    const d = maintenant - avant;
    return { texte: `${d >= 0 ? '+' : '−'}${nombre.format(Math.abs(d))}`, baisse: d < 0 };
  }
  if (!avant) return undefined;
  const p = Math.round(((maintenant - avant) / avant) * 100);
  return { texte: `${p >= 0 ? '+' : '−'}${Math.abs(p)} %`, baisse: p < 0 };
}
const avecPeriode = (e: Kpi['evolution'], p: Periode) => e && { ...e, texte: `${e.texte} vs ${PERIODES[p].avant}` };
const duree = (s: number) => `${Math.floor(s / 60)} min ${String(Math.round(s % 60)).padStart(2, '0')}`;

function messagesRecus(jours: number): [number, number] {
  const q = getDb().prepare("SELECT count(*) AS n FROM messages WHERE recu > datetime('now', ?) AND recu <= datetime('now', ?)");
  const n = (a: number, b: number) => (q.get(`-${a} days`, `-${b} days`) as { n: number }).n;
  return [n(jours, 0), n(2 * jours, jours)];
}

// Une adresse de page → son titre, son type et ses domaines, d'après la base du site.
function decrireChemin(chemin: string): { titre: string; type: string; lien?: string; domaines: string[] } {
  const c = chemin.replace(/\/+$/, '') || '/';
  const m = c.match(/^\/(projets|contenus|domaines)\/([^/]+)$/);
  if (m) {
    if (m[1] === 'domaines') {
      const d = DOMAINES.find((x) => x.slug === m[2]);
      return { titre: d ? `Domaine ${d.nom}` : c, type: 'Domaine', lien: c, domaines: d ? [d.nom] : [] };
    }
    const type = m[1] === 'projets' ? 'projet' : 'article';
    const p = getDb().prepare('SELECT titre, donnees FROM pages WHERE type = ? AND slug = ?').get(type, m[2]) as { titre: string; donnees: string } | undefined;
    if (p) {
      const d = JSON.parse(p.donnees) as { domaines?: string[]; domaine?: string };
      return { titre: p.titre, type: type === 'projet' ? 'Projet' : 'Article', lien: c, domaines: d.domaines ?? (d.domaine ? [d.domaine] : []) };
    }
  }
  const SIMPLES: Record<string, string> = { '/': 'Accueil', '/projets': 'Projets', '/modeles': 'Modèles', '/contenus': 'Contenus', '/demarche': 'Démarche', '/a-propos': 'À propos', '/contact': 'Contact', '/recherche': 'Recherche' };
  return { titre: SIMPLES[c] ?? c, type: 'Page simple', lien: SIMPLES[c] ? c : undefined, domaines: [] };
}

const SOURCES: [string, RegExp][] = [
  ['LinkedIn', /(^|\.)(linkedin\.com|lnkd\.in)$/],
  ['Recherche', /(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|qwant\.com|ecosia\.org|yahoo\.[a-z.]+|search\.brave\.com|yandex\.[a-z.]+)$/],
  ['YouTube', /(^|\.)(youtube\.com|youtu\.be)$/],
  ['TikTok', /(^|\.)tiktok\.com$/],
  ['GitHub', /(^|\.)github\.com$/],
];

const cache = new Map<string, { t: number; s: Statistiques }>();

export async function statistiques(periode: Periode): Promise<Statistiques> {
  const { jours } = PERIODES[periode];
  const [msg, msgAvant] = messagesRecus(jours);
  const kpiMessages: Kpi = { label: 'Messages reçus', valeur: nombre.format(msg), evolution: evolution(msg, msgAvant, true) };
  const vide = (erreur: string): Statistiques => ({
    kpis: [{ label: 'Visiteurs', valeur: '—' }, { label: 'Pages vues', valeur: '—' }, { label: 'Lecture moyenne', valeur: '—' }, kpiMessages],
    serie: null, domaines: null, pages: null, provenance: null, erreur,
  });
  if (!umamiConfigure()) return vide('non-configure');

  const enCache = cache.get(periode);
  if (enCache && Date.now() - enCache.t < 5 * 60_000) return { ...enCache.s, kpis: [...enCache.s.kpis.slice(0, 3), kpiMessages] };

  const endAt = Date.now();
  const startAt = endAt - jours * 86_400_000;
  const base = { startAt, endAt };
  try {
    const [stats, vues, chemins, sources] = await Promise.all([
      api<Valeurs & { comparison?: Valeurs }>('stats', base),
      api<{ sessions: Point[] }>('pageviews', { ...base, unit: jours > 31 ? 'month' : 'day', timezone: 'Africa/Douala' }),
      api<Ligne2[]>('metrics/expanded', { ...base, type: 'path', limit: 200 }),
      api<Ligne[]>('metrics', { ...base, type: 'referrer', limit: 100 }),
    ]);
    const prec = stats.comparison;
    const lecture = stats.visits ? stats.totaltime / stats.visits : 0;
    const lectureAvant = prec?.visits ? prec.totaltime / prec.visits : 0;

    // Intérêt par domaine : pages vues des projets, articles et pages domaine rattachés à chacun des six domaines.
    const parDomaine = new Map<string, number>(DOMAINES.map((d) => [d.nom, 0]));
    const pages: PageVue[] = [];
    for (const l of chemins) {
      const d = decrireChemin(l.name);
      for (const nom of d.domaines) parDomaine.set(nom, (parDomaine.get(nom) ?? 0) + l.pageviews);
      pages.push({ titre: d.titre, type: d.type, lien: d.lien, vues: l.pageviews, visiteurs: l.visitors });
    }
    const domaines = [...parDomaine].map(([nom, valeur]) => ({ nom, valeur, texte: nombre.format(valeur) })).sort((a, b) => b.valeur - a.valeur);

    // Provenance : part des visiteurs par source (Umami compte des visiteurs) ; « Direct » = visiteurs sans site d'origine.
    const groupes = new Map<string, number>();
    let referees = 0;
    for (const l of sources) {
      if (!l.x) continue;
      referees += l.y;
      const nom = SOURCES.find(([, re]) => re.test(l.x!))?.[0] ?? 'Autres sites';
      groupes.set(nom, (groupes.get(nom) ?? 0) + l.y);
    }
    groupes.set('Direct', Math.max(0, stats.visitors - referees));
    const total = [...groupes.values()].reduce((a, b) => a + b, 0) || 1;
    const provenance = [...groupes].filter(([, n]) => n > 0).map(([nom, n]) => {
      const p = Math.round((n / total) * 100);
      return { nom, valeur: p, texte: `${p} %` };
    }).sort((a, b) => b.valeur - a.valeur);

    const s: Statistiques = {
      kpis: [
        { label: 'Visiteurs', valeur: nombre.format(stats.visitors), evolution: prec && avecPeriode(evolution(stats.visitors, prec.visitors), periode) },
        { label: 'Pages vues', valeur: nombre.format(stats.pageviews), evolution: prec && evolution(stats.pageviews, prec.pageviews) },
        { label: 'Lecture moyenne', valeur: stats.visits ? duree(lecture) : '—', evolution: prec && lecture ? evolution(lecture, lectureAvant) : undefined },
        kpiMessages,
      ],
      serie: vues.sessions.map((p) => ({ date: p.x, n: p.y })),
      domaines,
      pages: pages.sort((a, b) => b.vues - a.vues).slice(0, 6),
      provenance,
    };
    cache.set(periode, { t: Date.now(), s });
    return s;
  } catch (e) {
    console.error('[statistiques] Umami :', e);
    return vide(e instanceof Error ? e.message : String(e));
  }
}
