import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import metadata from './package.json' with { type: 'json' };

export default defineConfig({
  build: { license: { fileName: 'THIRD-PARTY-LICENSES.md' } },
  plugins: [
    sveltekit({
      adapter: adapter({ pages: 'dist', assets: 'dist', fallback: 'index.html' }),
      paths: { base: `/ccm/${metadata.churchtools.shorty}`, relative: false }
    })
  ]
});
