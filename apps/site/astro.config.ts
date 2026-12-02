import { defineConfig } from 'astro/config';
import type { Plugin } from 'vite';

// The site has two pages (T-184). `/` is the Noventra landing page; every other address is the
// guest booking page (S39; T-113), which reads the hotel from the address: hosts send those
// paths to /book/ (public/_redirects), and so does this dev server.
const everyOtherPathIsBooking: Plugin = {
  name: 'every-other-path-is-booking',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      const path = (req.url ?? '/').split('?')[0] ?? '/';
      const asset = path.includes('.') || /^\/(@|src\/|node_modules\/|_astro\/)/.test(path);
      if (!asset && path !== '/') req.url = '/book/';
      next();
    });
  },
};

export default defineConfig({
  output: 'static',
  server: { port: 4321 },
  devToolbar: { enabled: false },
  build: { inlineStylesheets: 'never' },
  vite: {
    // Scripts stay in their own files so the Content-Security-Policy can stay strict.
    // The landing page's 3D scene (three.js, about 540 KB, 130 KB zipped) is its own chunk,
    // loaded only after the page is up and only where it is welcome (src/landing/config.ts).
    build: { assetsInlineLimit: 0, chunkSizeWarningLimit: 600 },
    plugins: [everyOtherPathIsBooking],
    // The repo's hoisted `cookie` is older than the one Astro needs: bundle Astro's own.
    environments: { prerender: { resolve: { noExternal: ['cookie'] } } },
  },
});
