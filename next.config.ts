import type { NextConfig } from "next";

/**
 * La app es completamente dinámica y autenticada: cada página depende de la
 * sesión del usuario, así que no usamos Cache Components ni el prefetch parcial
 * (multiplicaría las llamadas a la API, que limita a 100 peticiones por minuto).
 */
const nextConfig: NextConfig = {
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
