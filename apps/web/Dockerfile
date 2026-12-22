# Se construye desde la raíz del repositorio:
#   docker build -f apps/web/Dockerfile .
FROM node:22-slim AS construccion
WORKDIR /repo
RUN npm install -g pnpm@10.28.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json apps/web/
RUN pnpm install --frozen-lockfile --filter @aresvision/web
COPY apps/web apps/web
RUN NEXT_OUTPUT=standalone pnpm --filter @aresvision/web build

FROM node:22-slim AS web
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000
WORKDIR /repo
COPY --from=construccion /repo/apps/web/.next/standalone ./
COPY --from=construccion /repo/apps/web/.next/static apps/web/.next/static
USER node
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
