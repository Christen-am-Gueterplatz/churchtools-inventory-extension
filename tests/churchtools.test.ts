import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ChurchToolsError,
  parseChunk,
  parseFileMeta,
  parseInstance,
  parseLabel,
  parseLocation,
  parseProduct
} from '../src/lib/churchtools.ts';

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

test('KV record parsers validate and normalize stored JSON payloads', () => {
  const loc = parseLocation({
    id: 1,
    value: JSON.stringify({ id: 'loc-1', assetId: '000-036', name: ' Großer Saal ', description: '', parentId: '', icon: 'users' })
  });
  assert.deepEqual(loc, {
    recordId: 1,
    id: 'loc-1',
    assetId: '000-036',
    name: 'Großer Saal',
    description: '',
    parentId: null,
    icon: 'users'
  });

  const lbl = parseLabel({
    id: 2,
    value: JSON.stringify({ id: 'lbl-1', name: 'Tontechnik', color: '#fe4bc4', description: '' })
  });
  assert.equal(lbl?.name, 'Tontechnik');

  const prod = parseProduct({
    id: 3,
    value: JSON.stringify({
      id: 'p-1',
      assetId: '000-034',
      name: ' Behringer UCA202 ',
      totalQuantity: 2,
      purchasePrice: 29.9,
      labelIds: ['lbl-1'],
      links: [{ label: 'Info', url: 'https://example.com' }, { label: 'Leer', url: '' }]
    })
  });
  assert.equal(prod?.name, 'Behringer UCA202');
  assert.equal(prod?.assetId, '000-034');
  assert.equal(prod?.totalQuantity, 2);
  assert.equal(prod?.purchasePrice, 29.9);
  assert.equal(prod?.links.length, 1);

  const inst = parseInstance({
    id: 4,
    value: JSON.stringify({ id: 'i-1', productId: 'p-1', assetId: '000-034', quantity: 2.4, status: 'unknown' })
  });
  assert.equal(inst?.quantity, 2);
  assert.equal(inst?.status, 'active');

  const file = parseFileMeta({
    id: 5,
    value: JSON.stringify({ id: 'f-1', productId: 'p-1', kind: 'photo', name: 'Geraet.webp', chunkRecordIds: [11, 12] })
  });
  assert.deepEqual(file?.chunkRecordIds, [11, 12]);
  assert.equal(file?.kind, 'photo');
  assert.equal(
    parseFileMeta({ id: 6, value: JSON.stringify({ id: 'f-2', productId: 'p-1', kind: 'document', name: 'Alt.pdf' }) }),
    undefined
  );

  const chunk = parseChunk({ id: 11, value: JSON.stringify({ fileId: 'f-1', index: 0, data: 'abc' }) });
  assert.equal(chunk?.data, 'abc');

  assert.equal(parseProduct({ id: 99, value: 'not-json' }), undefined);
  assert.equal(parseLocation({ id: 99, value: JSON.stringify({ id: 'x', name: '   ' }) }), undefined);
});
