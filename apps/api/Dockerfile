# The API for production. Built from the repo root by deploy/docker-compose.yml.
FROM node:26-slim AS dependencies
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
RUN npm install -g "$(node -p 'require("./package.json").packageManager')" \
  && pnpm install --frozen-lockfile --prod --filter ankitmart --filter @ankitmart/api

FROM node:26-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=dependencies /app ./
COPY shared shared
COPY apps/api/src apps/api/src
# Uploaded images. A new volume mounted here keeps this owner.
RUN mkdir /data && chown node:node /data
USER node
WORKDIR /app/apps/api
CMD ["node", "src/server.ts"]
