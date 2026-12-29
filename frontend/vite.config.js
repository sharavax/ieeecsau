import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// "npm run build" writes into Spring Boot's static folder, so one Java app serves everything.
// "publish.mjs" uses --mode static to build the GitHub Pages copy, which lives under /ieeecsau/.
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  base: mode === "static" ? "/ieeecsau/" : "/",
  build: { outDir: mode === "static" ? "../public-site" : "../backend/src/main/resources/static", emptyOutDir: true },
  server: { proxy: { "/api": "http://localhost:8090", "/uploads": "http://localhost:8090" } }
}));
