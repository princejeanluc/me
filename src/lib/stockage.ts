import { AwsClient } from 'aws4fetch';

// Fichiers (images, PDF, documents) dans Garage, via l'API S3 standard.
// Changer de stockage (SeaweedFS, R2…) = changer les variables S3_* du .env.
//   - compartiment public : médias des pages, servis par /media/<clé>
//   - compartiment privé  : CV par offre (étape 6), jamais servis directement
export type Compartiment = 'public' | 'prive';

const ENDPOINT = (process.env.S3_ENDPOINT ?? 'http://garage:3900').replace(/\/$/, '');
const BUCKETS: Record<Compartiment, string> = {
  public: process.env.S3_BUCKET_PUBLIC ?? 'site-public',
  prive: process.env.S3_BUCKET_PRIVE ?? 'site-prive',
};

let client: AwsClient | undefined;
function s3(): AwsClient {
  if (client) return client;
  const accessKeyId = process.env.S3_ACCESS_KEY;
  const secretAccessKey = process.env.S3_SECRET_KEY;
  if (!accessKeyId || !secretAccessKey) throw new Error('Stockage non configuré : S3_ACCESS_KEY et S3_SECRET_KEY manquent.');
  client = new AwsClient({ accessKeyId, secretAccessKey, service: 's3', region: process.env.S3_REGION ?? 'garage' });
  return client;
}

// Une clé ne contient que des segments sûrs (pas de « .. », pas de caractères de contrôle).
export function cleValide(cle: string): boolean {
  return cle.length > 0 && cle.length <= 512 && cle.split('/').every((s) => /^[\w.-]+$/.test(s) && s !== '.' && s !== '..');
}

function url(compartiment: Compartiment, cle: string): string {
  if (!cleValide(cle)) throw new Error(`Clé de fichier invalide : ${cle}`);
  return `${ENDPOINT}/${BUCKETS[compartiment]}/${cle.split('/').map(encodeURIComponent).join('/')}`;
}

export async function deposer(compartiment: Compartiment, cle: string, contenu: ArrayBuffer | Uint8Array<ArrayBuffer>, type: string): Promise<void> {
  const r = await s3().fetch(url(compartiment, cle), { method: 'PUT', body: contenu, headers: { 'Content-Type': type } });
  if (!r.ok) throw new Error(`Dépôt refusé par le stockage (${r.status}) : ${await r.text()}`);
}

// Renvoie la réponse brute du stockage (corps en flux), ou null si le fichier n'existe pas.
export async function lire(compartiment: Compartiment, cle: string, entetes: HeadersInit = {}): Promise<Response | null> {
  const r = await s3().fetch(url(compartiment, cle), { headers: entetes });
  if (r.status === 404) return null;
  if (!r.ok && r.status !== 304) throw new Error(`Lecture refusée par le stockage (${r.status})`);
  return r;
}

export async function supprimer(compartiment: Compartiment, cle: string): Promise<void> {
  const r = await s3().fetch(url(compartiment, cle), { method: 'DELETE' });
  if (!r.ok && r.status !== 404) throw new Error(`Suppression refusée par le stockage (${r.status})`);
}
