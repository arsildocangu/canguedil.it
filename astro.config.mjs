import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://canguedil.it',
  output: 'static',
  compressHTML: true,
  integrations: [sitemap()],
  prefetch: {
    prefetchAll: false
  }
});

// Note: `format: 'directory'` rimosso. Combinato con @astrojs/sitemap 3.7+
// causa errore "Cannot read properties of undefined (reading 'reduce')".
// Default Astro 4 è già 'directory'. Con sitemap 3.4.0 il default funziona.
