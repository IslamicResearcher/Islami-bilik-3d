// Təhlükəsizlik: hər hazır səhifəyə Content-Security-Policy yazır. Brauzer yalnız saytın öz fayllarını
// və burada kontrol cəmi (sha256) olan daxili skriptləri işlədir; kənardan yeridilmiş skript işləmir.
// GitHub Pages HTTP başlığı qoymağa icazə vermir, ona görə qayda <meta> ilə verilir.
import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DAXILI = /<script(?![^>]*\ssrc=)(?![^>]*application\/ld\+json)[^>]*>([\s\S]*?)<\/script>/g;
export const hash = (s) => `'sha256-${createHash('sha256').update(s).digest('base64')}'`;
export const daxiliSkriptler = (html) => [...html.matchAll(DAXILI)].map((m) => m[1]);

export function qayda(html) {
  // Şərh xidməti (Giscus) qoşulan səhifədə onun ünvanına da icazə verilir
  const g = html.includes('class="giscus"') ? ' https://giscus.app' : '';
  return [
    "default-src 'self'",
    `script-src 'self' 'wasm-unsafe-eval' ${[...new Set(daxiliSkriptler(html).map(hash))].join(' ')}${g}`, // wasm: Pagefind axtarışı
    `style-src 'self' 'unsafe-inline'${g}`,
    "img-src 'self' data: blob:",
    `frame-src ${g.trim() || "'none'"}`,
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
  ].join('; ');
}

export default function csp() {
  return {
    name: 'csp',
    hooks: {
      'astro:build:done': async ({ dir }) => {
        const kok = fileURLToPath(dir);
        for (const f of await readdir(kok, { recursive: true })) {
          if (!f.endsWith('.html')) continue;
          const yol = join(kok, f), html = await readFile(yol, 'utf8');
          await writeFile(yol, html.replace(/<meta charset="utf-8"\s*\/?>/i, (m) => `${m}<meta http-equiv="Content-Security-Policy" content="${qayda(html)}">`));
        }
      },
    },
  };
}
