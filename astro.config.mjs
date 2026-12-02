// @ts-check
import { defineConfig } from 'astro/config';
import node from '@astrojs/node';

// Pages statiques par défaut ; une route passe en serveur avec `export const prerender = false`
// (CV privés, formulaire de contact).
export default defineConfig({
  site: 'https://princejeanluc.work',
  adapter: node({ mode: 'standalone' }),
  trailingSlash: 'ignore',
});
