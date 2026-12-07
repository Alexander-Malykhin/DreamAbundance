FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .

# Public data only. This snapshot is needed at build time; the browser uses /api.
ARG CATALOG_SNAPSHOT_FILE=deploy/catalog.snapshot.json
ARG VITE_SITE_URL=
ENV CATALOG_SNAPSHOT_FILE=${CATALOG_SNAPSHOT_FILE} \
    VITE_SITE_URL=${VITE_SITE_URL} \
    VITE_API_URL=/api
RUN npm run build && npm run check

FROM nginx/nginx-unprivileged:1.30-alpine AS runtime
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD wget -q --spider http://127.0.0.1:8080/healthz || exit 1
CMD ["nginx", "-g", "daemon off;"]
