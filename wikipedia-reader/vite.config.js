import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: { port: 5173, host: true },
  build: {
    rollupOptions: {
      input: {
        main: "index.html",
        app: "app.html",
      },
      // Landing page loads Three.js from CDN via importmap — keep the bare
      // specifier untouched instead of bundling it.
      external: ["three"],
    },
  },
});
