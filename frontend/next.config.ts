import { configHeader } from '@/utils/constants';
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Imagen Docker liviana para producción (frontend/Dockerfile)
  output: "standalone",
  reactStrictMode: true,
  typescript: {
    ignoreBuildErrors: false,
  },
  images: {
    // Next bloquea imágenes que resuelven a IPs locales/privadas (anti-SSRF). Se permite:
    // - en desarrollo (backend en localhost);
    // - en producción con IMAGES_ALLOW_LOCAL_IP=1: el contenedor resuelve ADMIN_DOMINIO a la
    //   IP privada del servidor (extra_hosts en docker-compose.prod.yml). El riesgo queda
    //   acotado porque remotePatterns sólo acepta el dominio del backend.
    dangerouslyAllowLocalIP:
      process.env.IMAGES_ALLOW_LOCAL_IP === "1" ||
      /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(
        process.env.NEXT_PUBLIC_BAGISTO_ENDPOINT ?? "",
      ),
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 86400,
    remotePatterns: [
      ...(process.env.NEXT_PUBLIC_BAGISTO_ENDPOINT
        ? (() => {
          try {
            const url = new URL(process.env.NEXT_PUBLIC_BAGISTO_ENDPOINT);
            return [
              {
                protocol: url.protocol.replace(":", "") as "https" | "http",
                hostname: url.hostname,
              },
            ];
          } catch {
            console.warn(
              "Invalid NEXT_PUBLIC_BAGISTO_ENDPOINT URL:",
              process.env.NEXT_PUBLIC_BAGISTO_ENDPOINT,
            );
            return [];
          }
        })()
        : []),
      { protocol: "https", hostname: "**.bagisto.com" },
    ],
  },

  async headers() {
    // En desarrollo no se envían las cabeceras de caché largas (immutable de 1 año):
    // el navegador se quedaba con JavaScript viejo y no se veían los cambios.
    if (process.env.NODE_ENV !== "production") {
      return configHeader.filter((h) => !h.headers.some((x) => x.key === "Cache-Control"));
    }
    return configHeader;
  },
  compress: true,
  experimental: {
    useCache: true,
    optimizePackageImports: [
      "@heroui/react",
      "framer-motion",
      "@apollo/client",
      "@reduxjs/toolkit",
      "lucide-react",
    ],
    serverActions: {
      bodySizeLimit: "2mb",
    },
  },
};

export default nextConfig;
