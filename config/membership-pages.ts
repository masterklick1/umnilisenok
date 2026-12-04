import { readFile, copyFile } from 'node:fs/promises';
import path from 'node:path';
import type { Plugin, ResolvedConfig } from 'vite';

// Publish the new public offer only with the matching checkout feature flag.
// Merely merging/deploying the code must not advertise an unconfigured plan.
export function membershipPages(enabled: boolean): Plugin {
  let config: ResolvedConfig;
  const pages = new Set(['pricing.html', 'terms.html', 'refunds.html']);
  return {
    name: 'membership-pages',
    configResolved(value) { config = value; },
    configureServer(server) {
      if (!enabled) return;
      server.middlewares.use(async (request, response, next) => {
        const filename = request.url?.split('?')[0]?.slice(1);
        if (!filename || !pages.has(filename)) return next();
        try {
          const html = await readFile(path.join(config.root, 'config/membership-pages', filename), 'utf8');
          response.setHeader('Content-Type', 'text/html; charset=utf-8');
          response.end(html);
        } catch (error) { next(error); }
      });
    },
    async writeBundle() {
      if (!enabled) return;
      for (const filename of pages) {
        await copyFile(path.join(config.root, 'config/membership-pages', filename),
          path.resolve(config.root, config.build.outDir, filename));
      }
    },
  };
}
