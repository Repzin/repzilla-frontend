# syntax=docker/dockerfile:1

FROM node:24-bookworm-slim AS build
WORKDIR /app

# Keep dependency installation cached until a workspace manifest changes.
COPY package.json package-lock.json ./
COPY apps/portal/package.json apps/portal/package.json
COPY apps/console/package.json apps/console/package.json
COPY packages/api/package.json packages/api/package.json
COPY packages/auth/package.json packages/auth/package.json
COPY packages/business-admin/package.json packages/business-admin/package.json
COPY packages/lib/package.json packages/lib/package.json
COPY packages/test-utils/package.json packages/test-utils/package.json
COPY packages/ui/package.json packages/ui/package.json
RUN npm ci

COPY . .

# Public values compiled into both apps. Supply these with --build-arg.
ARG VITE_API_ORIGIN
ARG VITE_WORKOS_CLIENT_ID
ARG VITE_WORKOS_API_HOSTNAME
ARG VITE_SUPPORT_EMAIL=support@example.com
ARG HOSTING_HSTS=0
ARG CI_PREVIEW=0
ARG ALLOW_HTTP_API=0

RUN npm run build && npm run check:dist && node docker/nginx-headers.mjs

FROM nginx:stable-alpine AS runtime
COPY docker/default.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/docker/generated/ /etc/nginx/app-headers/
COPY --from=build /app/apps/portal/dist/ /usr/share/nginx/portal/
COPY --from=build /app/apps/console/dist/ /usr/share/nginx/console/

# One Nginx process serves both apps, each at its own origin.
EXPOSE 8080 8081
CMD ["nginx", "-g", "daemon off;"]
