import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    // Production optimizations
    sourcemap: mode === "development",
    minify: "esbuild",
    target: "esnext",

    // Code splitting configuration
    rollupOptions: {
      output: {
        manualChunks: {
          // Vendor chunks - split large dependencies
          "vendor-react": ["react", "react-dom", "react-router-dom"],
          "vendor-ui": [
            "@radix-ui/react-dialog",
            "@radix-ui/react-dropdown-menu",
            "@radix-ui/react-tabs",
            "@radix-ui/react-tooltip",
            "@radix-ui/react-popover",
            "@radix-ui/react-select",
          ],
          "vendor-three": ["three", "@react-three/fiber", "@react-three/drei"],
          "vendor-livekit": ["livekit-client"],
          "vendor-charts": ["recharts"],
          "vendor-animation": ["framer-motion"],
          "vendor-query": ["@tanstack/react-query"],
          "vendor-utils": ["zod", "date-fns", "clsx", "tailwind-merge"],
        },
        // Chunk naming
        chunkFileNames: (chunkInfo) => {
          const facadeModuleId = chunkInfo.facadeModuleId
            ? chunkInfo.facadeModuleId.split("/").pop()?.split(".")[0]
            : "chunk";
          return `assets/${facadeModuleId}-[hash].js`;
        },
      },
    },

    // Chunk size warning limit (KB)
    chunkSizeWarningLimit: 500,
  },

  // Optimize dependencies
  optimizeDeps: {
    include: [
      "react",
      "react-dom",
      "react-router-dom",
      "framer-motion",
      "livekit-client",
      "three",
    ],
  },
}));
