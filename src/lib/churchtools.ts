export interface CurrentUser {
  id: number;
  firstName: string;
  lastName: string;
  email?: string;
}

interface Envelope<T> {
  data: T;
}

/** Error raised for non-OK or unauthenticated ChurchTools API responses. */
export class ChurchToolsError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(
      status === 401
        ? 'Bitte öffne das Inventar in einer angemeldeten ChurchTools-Sitzung.'
        : status === 403
          ? 'Für diesen Vorgang fehlen dir die ChurchTools-Berechtigungen.'
          : `ChurchTools meldet einen Fehler (HTTP ${status}).`
    );
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<Envelope<T>> {
  const response = await fetch('/api' + path, { cache: 'no-store', ...init, credentials: 'same-origin' });
  if (!response.ok) throw new ChurchToolsError(response.status);
  if (response.status === 204) return { data: undefined as T };
  if (!response.headers.get('content-type')?.includes('json')) throw new ChurchToolsError(401);
  return response.json();
}

/** Fetches the currently authenticated ChurchTools user for the active browser session. */
export async function getCurrentUser(): Promise<CurrentUser> {
  const { data } = await request<CurrentUser>('/whoami');
  return data;
}
