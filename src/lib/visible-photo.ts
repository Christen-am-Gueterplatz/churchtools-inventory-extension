import { inventoryStore } from './store.svelte';

export function loadVisiblePhoto(node: HTMLElement, photoId: string | null | undefined) {
  let observer: IntersectionObserver | undefined;

  function observe(id: typeof photoId) {
    observer?.disconnect();
    if (!id) return;
    if (typeof IntersectionObserver === 'undefined') {
      void inventoryStore.loadPhoto(id, true);
      return;
    }
    observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer?.disconnect();
      void inventoryStore.loadPhoto(id, true);
    });
    observer.observe(node);
  }

  observe(photoId);
  return { update: observe, destroy: () => observer?.disconnect() };
}
