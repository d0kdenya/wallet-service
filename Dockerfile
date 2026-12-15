FROM node:24.15.0-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json ./
COPY prisma ./prisma
COPY prisma.config.ts ./

RUN npm ci

COPY . .

RUN npm run build


FROM builder AS migrator

USER node

CMD ["./node_modules/.bin/prisma", "migrate", "deploy"]


FROM builder AS production-dependencies

RUN npm prune --omit=dev


FROM node:24.15.0-alpine AS runtime

WORKDIR /app

ENV NODE_ENV=production

COPY --from=production-dependencies --chown=node:node /app/package.json ./
COPY --from=production-dependencies --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/dist ./dist
COPY --from=builder --chown=node:node /app/scripts/healthcheck.mjs ./scripts/healthcheck.mjs

USER node

EXPOSE 3000

CMD ["node", "dist/main.js"]
