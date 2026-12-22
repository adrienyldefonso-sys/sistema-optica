# Se construye desde la raíz del repositorio:
#   docker build -f apps/api/Dockerfile .
FROM node:22-slim AS base
WORKDIR /repo
RUN npm install -g pnpm@10.28.0

FROM base AS construccion
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
RUN pnpm install --frozen-lockfile --filter @aresvision/api
COPY apps/api apps/api
RUN pnpm --filter @aresvision/api build

# Aplica las migraciones y crea el primer administrador; se ejecuta antes que la API.
FROM construccion AS migrar
WORKDIR /repo/apps/api
USER node
CMD ["sh", "-c", "node_modules/.bin/prisma migrate deploy && node dist/seed.js"]

FROM base AS dependencias
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
RUN pnpm install --frozen-lockfile --prod --filter @aresvision/api

FROM node:22-slim AS api
ENV NODE_ENV=production
WORKDIR /repo/apps/api
COPY --from=dependencias /repo /repo
COPY --from=construccion /repo/apps/api/dist dist
USER node
EXPOSE 4000
HEALTHCHECK --interval=10s --timeout=3s --start-period=10s \
  CMD ["node", "-e", "fetch(`http://localhost:${process.env.PORT ?? 4000}/api/health`).then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "dist/main.js"]
