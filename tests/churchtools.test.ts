import assert from 'node:assert/strict';
import test from 'node:test';
import { ChurchToolsError } from '../src/lib/churchtools.ts';

test('ChurchToolsError formats localized messages by status code', () => {
  const unauth = new ChurchToolsError(401);
  assert.equal(unauth.status, 401);
  assert.match(unauth.message, /angemeldeten ChurchTools-Sitzung/);

  const forbidden = new ChurchToolsError(403);
  assert.equal(forbidden.status, 403);
  assert.match(forbidden.message, /ChurchTools-Berechtigungen/);

  const server = new ChurchToolsError(500);
  assert.equal(server.status, 500);
  assert.match(server.message, /HTTP 500/);
});
