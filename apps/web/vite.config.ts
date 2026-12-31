/**
 * Configuración de Vite para la PWA, que se publica como sitio estático.
 *
 * `BASE_PATH` es la ruta bajo la que queda el sitio: vacía con dominio propio
 * y `/<repositorio>` en `usuario.github.io`. La pone el workflow de
 * publicación.
 *
 * La app se guarda completa para abrir sin conexión; del contenido, el índice
 * y las secciones que ya se abrieron (se pide la red primero, así una
 * corrección publicada se ve enseguida).
 *
 * `theme_color` es el primario (`colors.primary` de `@titivox-edu/ui`): el
 * color de la barra del sistema con la app instalada.
 */

import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

const pkg = (name: string) => fileURLToPath(new URL(`../../packages/${name}/src/index.ts`, import.meta.url));

const base = `${(process.env.BASE_PATH ?? "").replace(/\/+$/, "")}/`;

const extensiones = [".web.tsx", ".web.ts", ".web.jsx", ".web.js", ".tsx", ".ts", ".jsx", ".js", ".json"];

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["apple-touch-icon.png", "icon-192.png"],
      manifest: {
        name: "Titivox Edu",
        short_name: "Titivox Edu",
        description: "Practica inglés y sigue tu avance",
        lang: "es",
        start_url: base,
        scope: base,
        display: "standalone",
        orientation: "portrait",
        background_color: "#F9FAFB",
        theme_color: "#3A83F7",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,png,svg,woff2}", "datos/indice.json"],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.includes("/datos/"),
            handler: "NetworkFirst",
            options: { cacheName: "edu-contenido", networkTimeoutSeconds: 4 },
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      "react-native": "react-native-web",
      "@titivox-edu/api": pkg("api"),
      "@titivox-edu/core": pkg("core"),
      "@titivox-edu/ui": pkg("ui"),
    },
    extensions: extensiones,
  },
  define: {
    global: "globalThis",
  },
  optimizeDeps: {
    esbuildOptions: {
      resolveExtensions: extensiones,
    },
  },
});
