# Tienda Next.js para producción (salida "standalone").
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-alpine AS build
WORKDIR /app
ARG NEXT_PUBLIC_BAGISTO_ENDPOINT
ARG NEXT_PUBLIC_CURRENCY_CODE=PEN
# Clave de la API sólo para prerenderizar al compilar. Es un ARG (no ENV) y sin
# prefijo NEXT_PUBLIC_: no queda en el JavaScript del navegador ni en la imagen final.
ARG BAGISTO_STOREFRONT_KEY
# 1 = permitir optimizar imágenes del backend aunque resuelva a IP privada (ver next.config.ts)
ARG IMAGES_ALLOW_LOCAL_IP=0
ENV NEXT_PUBLIC_BAGISTO_ENDPOINT=$NEXT_PUBLIC_BAGISTO_ENDPOINT \
    NEXT_PUBLIC_CURRENCY_CODE=$NEXT_PUBLIC_CURRENCY_CODE \
    IMAGES_ALLOW_LOCAL_IP=$IMAGES_ALLOW_LOCAL_IP \
    NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:22-alpine AS run
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
RUN addgroup -S next && adduser -S next -G next
COPY --from=build --chown=next:next /app/.next/standalone ./
COPY --from=build --chown=next:next /app/.next/static ./.next/static
COPY --from=build --chown=next:next /app/public ./public
USER next
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD wget -q --spider http://127.0.0.1:3000/robots.txt || exit 1
CMD ["node", "server.js"]
