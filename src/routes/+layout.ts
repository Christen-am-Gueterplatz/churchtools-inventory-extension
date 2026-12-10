// ChurchTools embeds the page in its own document and serves index.html for
// subpaths under /ccm/inventar/. Use pure client-side SPA routing.
export const ssr = false;
export const prerender = import.meta.env.INVENTORY_DEMO === true;
export const trailingSlash = 'always';
