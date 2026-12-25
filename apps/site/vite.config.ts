import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import { DOWNLOADS } from './src/downloads.js';
import { FLAGS } from './src/flags.js';
import { landing } from './src/render/home.js';
import { themeBootstrap } from './src/theme.js';
import { measureIsland } from './src/measures.js';
import { schemeStyles } from './src/scheme.js';

const MARKERS: Record<string, () => string> = {
  '<!--@aion:landing-->': () => landing(FLAGS),
  '<!--@aion:theme-bootstrap-->': themeBootstrap,
  '<!--@aion:scheme-->': schemeStyles,
  '<!--@aion:measures-->': measureIsland,
};

// The types GitHub Pages sends. Without one, Chromium and WebKit guess, and rename what they save.
const TYPES: Readonly<Record<string, string>> = { json: 'application/json', toml: 'application/toml', yaml: 'text/yaml', conf: 'text/plain' };
const downloadType = (fileName: string): string => TYPES[fileName.split('.').at(-1)!] ?? 'application/octet-stream';

const download = (source: string): Buffer => readFileSync(resolve(import.meta.dirname, '../..', source));

export default defineConfig({
  base: '/',
  server: { host: true, port: 8422 },
  build: {
    target: 'es2022',
    outDir: 'dist',
    // The C++ grammar is the largest, and only a visitor who picks it downloads it.
    chunkSizeWarningLimit: 900,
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
            res.setHeader('Content-Type', downloadType(fileName));
            res.end(download(source));
          });
        }
      },
      configurePreviewServer(server) {
        for (const fileName of Object.keys(DOWNLOADS)) {
          server.middlewares.use(`/${fileName}`, (_req, res, next) => {
            res.setHeader('Content-Type', downloadType(fileName));
            next();
          });
        }
      },
      transformIndexHtml(html: string): string {
        let out = html;
        for (const [marker, render] of Object.entries(MARKERS)) out = out.replace(marker, () => render());
        return out;
      },
    },
  ],
});
