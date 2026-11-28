import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import metadata from './package.json' with { type: 'json' };

const shorty = process.env.CT_MODULE_SHORTY || metadata.churchtools.shorty;
if (!/^[a-z0-9][a-z0-9_-]*$/u.test(shorty)) {
  throw new Error('Invalid ChurchTools module shorty.');
}

export default defineConfig({
  define: { __CT_MODULE_SHORTY__: JSON.stringify(shorty) },
  build: { license: { fileName: 'THIRD-PARTY-LICENSES.md' } },
  plugins: [
    sveltekit({
      adapter: adapter({ pages: 'dist', assets: 'dist', fallback: 'index.html' }),
      paths: { base: `/ccm/${shorty}`, relative: false }
    })
  ]
});
