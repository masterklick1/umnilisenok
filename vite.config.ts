import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { membershipPages } from './config/membership-pages';

// Membership rollout is on after the verified Live catalogue and webhook check; set the env var to 'false' to roll back.
process.env.VITE_PADDLE_MEMBERSHIP_ENABLED ??= 'true';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [react(), membershipPages(loadEnv(mode, process.cwd(), 'VITE_').VITE_PADDLE_MEMBERSHIP_ENABLED === 'true'), mode === "development" && componentTagger()].filter(Boolean),
  build: {
    rollupOptions: {
      output: {
        // Tesseract requests each model by its language code and fixed extension.
        assetFileNames: ({ names, name }) => (names ?? [name ?? ""]).some((name) => name.endsWith(".traineddata.gz"))
          ? "assets/ocr-v1/[name][extname]"
          : "assets/[name]-[hash][extname]",
      },
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
