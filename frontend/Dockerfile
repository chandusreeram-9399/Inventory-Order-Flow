FROM node:20-slim AS builder

WORKDIR /app

RUN npm install -g pnpm

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml tsconfig.base.json tsconfig.json ./
COPY lib/ ./lib/
COPY artifacts/inventory-app/ ./artifacts/inventory-app/

RUN pnpm install --frozen-lockfile

ENV BASE_PATH=/
ENV PORT=3000

RUN pnpm --filter @workspace/api-spec run codegen && \
    pnpm --filter @workspace/inventory-app run build

FROM nginx:alpine

COPY --from=builder /app/artifacts/inventory-app/dist/public /usr/share/nginx/html

COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
