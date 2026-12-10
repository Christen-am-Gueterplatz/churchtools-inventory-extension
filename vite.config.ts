import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import metadata from './package.json' with { type: 'json' };
import { entries, labels, locations } from './src/lib/demo/data.ts';

const shorty = process.env.CT_MODULE_SHORTY || metadata.churchtools.shorty;
if (!/^[a-z0-9][a-z0-9_-]*$/u.test(shorty)) {
  throw new Error('Invalid ChurchTools module shorty.');
}

export default defineConfig(() => {
  const demo = process.env.INVENTORY_DEMO === '1';
  const output = demo ? 'dist-demo' : 'dist';
  const base: `/${string}` = demo ? `/${metadata.name}` : `/ccm/${shorty}`;

  return {
    define: {
      __CT_MODULE_SHORTY__: JSON.stringify(shorty),
      'import.meta.env.INVENTORY_DEMO': JSON.stringify(demo)
    },
    build: { license: { fileName: 'THIRD-PARTY-LICENSES.md' } },
    plugins: [
      sveltekit({
        adapter: adapter({ pages: output, assets: output, fallback: demo ? '404.html' : 'index.html' }),
        paths: { base, relative: false },
        prerender: demo ? {
          entries: [
            '/', '/etiketten', '/standorte', '/labels',
            '/asset/neu', '/standorte/neu', '/labels/neu',
            ...entries.flatMap(({ id }) => [`/asset/${id}`, `/asset/${id}/bearbeiten`] as const),
            ...locations.flatMap(({ id, assetId }) => [`/standort/${assetId}`, `/standorte/${id}/bearbeiten`] as const),
            ...labels.flatMap(({ id }) => [`/labels/${id}`, `/labels/${id}/bearbeiten`] as const)
          ] satisfies `/${string}`[]
        } : undefined
      })
    ]
  };
});
