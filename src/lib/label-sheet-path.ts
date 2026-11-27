import type { InstanceStatus } from './inventory';

export function labelSheetPath({ query, status, labelId, locationId }: {
  query: string;
  status: InstanceStatus | 'all';
  labelId?: string | null;
  locationId?: string | null;
}): '/etiketten' | `/etiketten?${string}` {
  const params = new URLSearchParams();
  if (locationId) params.set('standort', locationId);
  if (labelId) params.set('label', labelId);
  if (status !== 'all') params.set('status', status);
  if (query.trim()) params.set('suche', query.trim());
  return params.size ? `/etiketten?${params}` : '/etiketten';
}
