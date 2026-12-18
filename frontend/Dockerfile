# Tienda Next.js para producción (salida "standalone").
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-alpine AS build
WORKDIR /app
ARG NEXT_PUBLIC_BAGISTO_ENDPOINT
ARG NEXT_PUBLIC_BAGISTO_STOREFRONT_KEY
ARG NEXT_PUBLIC_CURRENCY_CODE=PEN
ENV NEXT_PUBLIC_BAGISTO_ENDPOINT=$NEXT_PUBLIC_BAGISTO_ENDPOINT \
    NEXT_PUBLIC_BAGISTO_STOREFRONT_KEY=$NEXT_PUBLIC_BAGISTO_STOREFRONT_KEY \
    NEXT_PUBLIC_CURRENCY_CODE=$NEXT_PUBLIC_CURRENCY_CODE \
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
CMD ["node", "server.js"]
