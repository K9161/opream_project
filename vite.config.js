import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  // In development, /api and /health are forwarded to the backend so the browser
  // talks to one origin (no CORS setup needed). Change VITE_PROXY_TARGET if the backend runs elsewhere.
  const target = env.VITE_PROXY_TARGET || "http://localhost:5000";
  return {
    plugins: [react(), tailwindcss()],
    server: {
      proxy: {
        "/api": { target, changeOrigin: true, ws: true },
        "/health": { target, changeOrigin: true },
      },
    },
  };
});
