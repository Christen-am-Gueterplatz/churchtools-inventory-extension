export function labelSheetPath({ labelId, locationId }: {
  labelId?: string | null;
  locationId?: string | null;
}): '/etiketten' | `/etiketten?${string}` {
  const params = new URLSearchParams();
  if (locationId) params.set('standort', locationId);
  if (labelId) params.set('label', labelId);
  return params.size ? `/etiketten?${params}` : '/etiketten';
}
