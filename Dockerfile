# syntax=docker/dockerfile:1
FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Vite writes these into the public bundle, so never pass a secret here.
ARG VITE_API_BASE_URL
ARG VITE_CLOUDFLARE_TURNSTILE_SITE_KEY
RUN test -n "$VITE_API_BASE_URL" || { echo "Pass --build-arg VITE_API_BASE_URL"; exit 1; }
RUN npm run build && node docker/nginx-headers.mjs > headers.conf

FROM nginxinc/nginx-unprivileged:stable-alpine
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/headers.conf /etc/nginx/snippets/headers.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
