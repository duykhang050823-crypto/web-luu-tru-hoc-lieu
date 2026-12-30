import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
  server: { port: 5173 },
  preview: { port: 4173 },
  build: {
    chunkSizeWarningLimit: 1000,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: "vendor-react", test: /node_modules[\\/](react|react-dom|react-router|scheduler)/ },
            { name: "vendor-motion", test: /node_modules[\\/]framer-motion/ },
            { name: "vendor-supabase", test: /node_modules[\\/]@supabase/ },
            { name: "vendor-radix", test: /node_modules[\\/](radix-ui|@radix-ui|lucide-react)/ },
          ],
        },
      },
    },
  },
});
