FROM node:22-bookworm-slim AS base
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package*.json ./
COPY api/package.json api/package.json
COPY web/package.json web/package.json
COPY api/prisma.config.ts api/prisma.config.ts
COPY api/prisma api/prisma

FROM base AS build
RUN npm ci --workspace api --include-workspace-root=false
COPY api/src api/src
COPY api/tsconfig*.json api/
RUN npm run build -w api && npm prune --omit=dev --workspace api --include-workspace-root=false

FROM base AS runtime
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/api/dist ./api/dist
USER node
EXPOSE 3000
CMD ["sh", "-c", "npm run db:migrate -w api && cd api && exec node dist/server.js"]
