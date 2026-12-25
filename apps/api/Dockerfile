# The API for production. GitHub builds it from the repo root (.github/workflows/main.yml).
FROM node:26-slim AS dependencies
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
# The temporary copy (deploy/docker-compose.preview.yml) installs the development packages too.
ARG INSTALL=--prod
RUN npm install -g "$(node -p 'require("./package.json").packageManager')" \
  && pnpm install --frozen-lockfile $INSTALL --filter ankitmart --filter @ankitmart/api

FROM node:26-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=dependencies /app ./
COPY shared shared
COPY apps/api/src apps/api/src
USER node
WORKDIR /app/apps/api
CMD ["node", "src/server.ts"]
