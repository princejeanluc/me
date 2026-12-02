import { DatabaseSync, backup } from 'node:sqlite';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { parse as parseYaml } from 'yaml';
import { SCHEMAS, type TypePage } from './schemas';

// Base SQLite unique du site : contenu, sessions de l'espace privé, tentatives de connexion.
// Elle vit dans DATA_DIR (volume Docker sur le VPS), jamais dans le dépôt.
const DATA_DIR = process.env.DATA_DIR ?? './data';
const SEED_DIR = process.env.SEED_DIR ?? './contenu-initial';
const GARDER_SAUVEGARDES = 14;

let db: DatabaseSync | undefined;

export function getDb(): DatabaseSync {
  if (db) return db;
  mkdirSync(DATA_DIR, { recursive: true });
  db = new DatabaseSync(join(DATA_DIR, 'site.db'));
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
  migrer(db);
  importerContenuInitial(db);
  planifierSauvegardes(db);
  return db;
}

function migrer(d: DatabaseSync) {
  d.exec(`
    CREATE TABLE IF NOT EXISTS pages (
      type     TEXT NOT NULL,
      slug     TEXT NOT NULL,
      titre    TEXT NOT NULL,
      statut   TEXT NOT NULL CHECK (statut IN ('publie', 'brouillon')),
      donnees  TEXT NOT NULL,
      corps    TEXT NOT NULL DEFAULT '',
      cree     TEXT NOT NULL DEFAULT (datetime('now')),
      modifie  TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (type, slug)
    );
    CREATE TABLE IF NOT EXISTS sessions (
      id      TEXT PRIMARY KEY,
      cree    INTEGER NOT NULL,
      expire  INTEGER NOT NULL,
      ip      TEXT
    );
    CREATE TABLE IF NOT EXISTS tentatives (
      ip  TEXT NOT NULL,
      ts  INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS tentatives_ip ON tentatives (ip, ts);
    CREATE TABLE IF NOT EXISTS reglages (
      cle     TEXT PRIMARY KEY,
      valeur  TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS cv_offres (
      code                TEXT PRIMARY KEY,
      entreprise          TEXT NOT NULL,
      poste               TEXT NOT NULL,
      pitch               TEXT NOT NULL DEFAULT '',
      projets             TEXT NOT NULL DEFAULT '[]',
      cle_pdf             TEXT NOT NULL,
      expire              TEXT NOT NULL,
      actif               INTEGER NOT NULL DEFAULT 1,
      ouvertures          INTEGER NOT NULL DEFAULT 0,
      telechargements     INTEGER NOT NULL DEFAULT 0,
      derniere_ouverture  TEXT,
      cree                TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS tags (
      nom  TEXT PRIMARY KEY COLLATE NOCASE
    );
    CREATE TABLE IF NOT EXISTS messages (
      id       INTEGER PRIMARY KEY,
      profil   TEXT NOT NULL,
      nom      TEXT NOT NULL,
      email    TEXT NOT NULL,
      objet    TEXT NOT NULL,
      message  TEXT NOT NULL,
      ip       TEXT NOT NULL,
      envoye   INTEGER NOT NULL DEFAULT 0,
      essais   INTEGER NOT NULL DEFAULT 0,
      recu     TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS messages_ip ON messages (ip, recu);
    CREATE TABLE IF NOT EXISTS commentaires (
      id       INTEGER PRIMARY KEY,
      type     TEXT NOT NULL,
      slug     TEXT NOT NULL,
      nom      TEXT NOT NULL,
      email    TEXT NOT NULL,
      texte    TEXT NOT NULL,
      statut   TEXT NOT NULL DEFAULT 'attente' CHECK (statut IN ('attente', 'publie', 'rejete')),
      ip       TEXT NOT NULL,
      recu     TEXT NOT NULL DEFAULT (datetime('now')),
      reponse  TEXT,
      repondu  TEXT
    );
    CREATE INDEX IF NOT EXISTS commentaires_page ON commentaires (type, slug, statut);
    CREATE TABLE IF NOT EXISTS reactions (
      type    TEXT NOT NULL,
      slug    TEXT NOT NULL,
      cle     TEXT NOT NULL,
      votant  TEXT NOT NULL,
      PRIMARY KEY (type, slug, cle, votant)
    );
  `);
}

const DOSSIERS: Record<string, TypePage> = { projets: 'projet', articles: 'article', modeles: 'modele' };

// Au premier démarrage (base vide), reprend les fiches Markdown livrées avec le site.
function importerContenuInitial(d: DatabaseSync) {
  const { n } = d.prepare('SELECT count(*) AS n FROM pages').get() as { n: number };
  if (n > 0 || !existsSync(SEED_DIR)) return;
  const ins = d.prepare('INSERT INTO pages (type, slug, titre, statut, donnees, corps) VALUES (?, ?, ?, ?, ?, ?)');
  d.exec('BEGIN');
  try {
    for (const [dossier, type] of Object.entries(DOSSIERS)) {
      const chemin = join(SEED_DIR, dossier);
      if (!existsSync(chemin)) continue;
      for (const f of readdirSync(chemin).filter((f) => f.endsWith('.md'))) {
        const brut = readFileSync(join(chemin, f), 'utf8');
        const m = brut.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
        if (!m) throw new Error(`Fiche sans en-tête : ${dossier}/${f}`);
        const { brouillon, ...champs } = parseYaml(m[1]) ?? {};
        const donnees = SCHEMAS[type].parse(champs);
        ins.run(type, f.replace(/\.md$/, ''), donnees.titre, brouillon ? 'brouillon' : 'publie', JSON.stringify(donnees), m[2].trim());
      }
    }
    d.exec('COMMIT');
  } catch (e) {
    d.exec('ROLLBACK');
    throw e;
  }
}

// Sauvegarde quotidienne dans DATA_DIR/sauvegardes, 14 jours conservés.
function planifierSauvegardes(d: DatabaseSync) {
  if (process.env.SAUVEGARDES === 'non') return;
  const dossier = join(DATA_DIR, 'sauvegardes');
  mkdirSync(dossier, { recursive: true });
  const fichiers = () => readdirSync(dossier).filter((f) => /^site-\d{4}-\d{2}-\d{2}\.db$/.test(f)).sort();
  const sauvegarder = async () => {
    try {
      const jour = new Date().toISOString().slice(0, 10);
      await backup(d, join(dossier, `site-${jour}.db`));
      for (const f of fichiers().slice(0, -GARDER_SAUVEGARDES)) unlinkSync(join(dossier, f));
    } catch (e) {
      console.error('[sauvegarde] échec :', e);
    }
  };
  const derniere = fichiers().at(-1);
  const age = derniere ? Date.now() - statSync(join(dossier, derniere)).mtimeMs : Infinity;
  if (age > 20 * 3600_000) void sauvegarder();
  setInterval(sauvegarder, 24 * 3600_000).unref();
}
