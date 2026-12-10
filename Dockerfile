# --- build ---
FROM node:22.23.5-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ENV ASTRO_TELEMETRY_DISABLED=1
RUN npm run build && npm test && npm prune --omit=dev

# --- exécution ---
FROM node:22.23.5-alpine
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4321 DATA_DIR=/data SEED_DIR=/app/contenu-initial \
    NODE_OPTIONS=--disable-warning=ExperimentalWarning
COPY --from=build /app/dist ./dist
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/package.json ./
COPY --from=build /app/contenu-initial ./contenu-initial
COPY --from=build /app/outils ./outils
RUN mkdir -p /data && chown node:node /data
USER node
EXPOSE 4321
HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- http://127.0.0.1:4321/ >/dev/null || exit 1
CMD ["node", "--disable-warning=ExperimentalWarning", "dist/server/entry.mjs"]
