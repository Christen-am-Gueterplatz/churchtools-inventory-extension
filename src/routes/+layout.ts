// ChurchTools embeds the page in its own document and serves index.html for
// subpaths under /ccm/cagt-inventar/. Use pure client-side SPA routing.
export const ssr = false;
export const prerender = false;
export const trailingSlash = 'always';
