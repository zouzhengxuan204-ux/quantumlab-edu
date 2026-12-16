FROM node:24-bookworm-slim AS build
WORKDIR /lab
COPY package*.json ./
COPY packages/engine/package.json ./packages/engine/package.json
RUN npm ci --omit=dev --no-fund --no-audit
COPY . .
RUN npm run build

FROM node:24-bookworm-slim
WORKDIR /lab
COPY --from=build /lab/node_modules node_modules
COPY --from=build /lab/packages packages
COPY --from=build /lab/dist dist
COPY package.json auth-policy.ts auth-server.ts crypto.ts hosting.ts server.ts web-gateway.ts ./
ENV NODE_ENV=production QL_HOSTED=1
USER node
CMD ["node","--import","tsx","server.ts"]
