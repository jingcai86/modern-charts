# ==============================================================================
# Stage 1: Base & Dependencies
# ==============================================================================
FROM node:22-alpine AS base
WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci --ignore-scripts

# ==============================================================================
# Stage 2: Development Server (Hot Reload on Port 5173)
# Usage: docker compose --profile dev up
#    or: docker build --target dev -t modern-charts:dev . && docker run -p 5173:5173 modern-charts:dev
# ==============================================================================
FROM base AS dev
COPY . .
EXPOSE 5173
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--port", "5173"]

# ==============================================================================
# Stage 3: Builder (Builds Studio + all demo apps)
# ==============================================================================
FROM base AS builder
COPY . .
# vite.apps.config.ts aliases "modern-charts" to src/index.ts, so the library
# build (tsc + declaration emit) is not needed here. The Angular demo builds
# with --base-href /angular/ and the Next.js demo as a static export with
# basePath /next so all four sites work under one origin (see deploy/nginx.conf).
RUN npm run build:apps \
 && cd apps/examples/angular && npm ci --ignore-scripts && ./node_modules/.bin/ng build --base-href /angular/ \
 && cd ../nextjs-react && npm ci --ignore-scripts && ./node_modules/.bin/next build

# ==============================================================================
# Stage 4: Production Static Site Server (Nginx on Port 8080)
# Serves Studio at /, demos at /html/, /angular/, /next/ (deploy/nginx.conf).
# Usage: docker compose up --build  (or: npm run demo:serve)
#    or: docker build -t modern-charts . && docker run -p 8080:8080 modern-charts
# ==============================================================================
FROM nginxinc/nginx-unprivileged:alpine AS prod
USER 101
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist-examples /srv/studio
COPY --from=builder /app/apps/examples/angular/dist/demo-angular/browser /srv/angular
COPY --from=builder /app/apps/examples/nextjs-react/out /srv/next
COPY --from=builder /app/apps/examples/html /srv/html
EXPOSE 8080
CMD ["nginx", "-g", "daemon off;"]
