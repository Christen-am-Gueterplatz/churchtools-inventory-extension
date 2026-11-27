const rawInitialTitle = typeof document !== 'undefined' ? document.title.trim() : '';
const instanceShortName = rawInitialTitle
  ? rawInitialTitle.replace(/\s*-\s*$/, '').split(/\s+-\s+/)[0].trim()
  : '';

/**
 * Formats the browser tab title with the ChurchTools instance short name prefix
 * (e.g. "GP4U - Inventar") when running inside ChurchTools.
 */
export function formatPageTitle(pageTitle: string): string {
  return instanceShortName ? `${instanceShortName} - ${pageTitle}` : pageTitle;
}
