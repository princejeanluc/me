// @ts-check
import { defineConfig } from 'astro/config';
import node from '@astrojs/node';

// Pages statiques par défaut ; une route passe en serveur avec `export const prerender = false`
// (CV privés, formulaire de contact).
export default defineConfig({
  site: 'https://princejeanluc.work',
  adapter: node({ mode: 'standalone' }),
  trailingSlash: 'ignore',
  // Derrière Traefik : faire confiance à X-Forwarded-Host/Proto pour ce domaine seulement
  // (sinon la vérification d'origine des formulaires voit « http » et refuse les envois).
  security: { allowedDomains: [{ hostname: 'princejeanluc.work', protocol: 'https' }] },
});
