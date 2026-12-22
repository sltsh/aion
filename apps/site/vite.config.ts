import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import { DOWNLOADS } from './src/downloads.js';
import { FLAGS } from './src/flags.js';
import { landing, palette } from './src/render/index.js';
import { themeBootstrap } from './src/theme.js';
import { measureIsland } from './src/measures.js';
import { schemeStyles } from './src/scheme.js';

const MARKERS: Record<string, () => string> = {
  '<!--@aion:landing-->': () => landing(FLAGS),
  '<!--@aion:palette-->': palette,
  '<!--@aion:theme-bootstrap-->': themeBootstrap,
  '<!--@aion:scheme-->': schemeStyles,
  '<!--@aion:measures-->': measureIsland,
};

const download = (source: string): Buffer => readFileSync(resolve(import.meta.dirname, '../..', source));

export default defineConfig({
  base: '/',
  server: { host: true, port: 8422 },
  build: {
    target: 'es2022',
    outDir: 'dist',
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        palette: resolve(import.meta.dirname, 'palette.html'),
      },
    },
  },
  plugins: [
    {
      name: 'aion-prerender',
      generateBundle() {
        for (const [fileName, source] of Object.entries(DOWNLOADS)) {
          this.emitFile({ type: 'asset', fileName, source: download(source) });
        }
      },
      configureServer(server) {
        for (const [fileName, source] of Object.entries(DOWNLOADS)) {
          server.middlewares.use(`/${fileName}`, (_req, res) => {
            res.setHeader('Content-Type', 'application/json');
            res.end(download(source));
          });
        }
      },
      transformIndexHtml(html: string): string {
        let out = html;
        for (const [marker, render] of Object.entries(MARKERS)) out = out.replace(marker, render());
        return out;
      },
    },
  ],
});
