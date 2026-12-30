import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// "npm run build" writes into Spring Boot's static folder, so one Java app serves everything.
// npm run build           for the Java app on this computer
// npm run build:online    for Vercel
// publish.mjs             for the GitHub Pages copy, which lives under /ieeecsau/ (--mode static)
const OUT = { static: "../public-site", online: "dist" };

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  base: mode === "static" ? "/ieeecsau/" : "/",
  build: { outDir: OUT[mode] ?? "../backend/src/main/resources/static", emptyOutDir: true },
  server: { proxy: { "/api": "http://localhost:8090", "/uploads": "http://localhost:8090" } }
}));
