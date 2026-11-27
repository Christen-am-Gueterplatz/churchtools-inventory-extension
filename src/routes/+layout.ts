// ChurchTools embeds the page in its own document. Render the inventory UI
// once on the client, without hydrating pre-rendered form markup.
export const ssr = false;
export const prerender = true;
export const trailingSlash = 'always';
