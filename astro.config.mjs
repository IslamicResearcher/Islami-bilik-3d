import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import remarkDirective from 'remark-directive';
import csp from './plugins/csp.mjs';
import remarkIslami from './plugins/remark-islami.mjs';

// GitHub Pages ünvanı: https://islamicresearcher.github.io/Islami-bilik-3d/
// `base` repo adının dəqiq yazılışı ilə eyni olmalıdır.
const base = '/Islami-bilik-3d';

export default defineConfig({
  site: 'https://islamicresearcher.github.io',
  base,
  trailingSlash: 'always',
  build: { format: 'directory' },
  // Yazıların əsas ünvanı köhnə nəşrdir (src/lib/site.ts → esasUnvan), ona görə xəritədə yalnız bu nəşrə aid səhifələr var
  integrations: [sitemap({ filter: (page) => /^(|mexfilik\/|sertler\/|suallar\/)$/.test(page.split(`${base}/`)[1]) }), csp()],
  markdown: {
    remarkPlugins: [remarkDirective, [remarkIslami, { base }]],
  },
});
