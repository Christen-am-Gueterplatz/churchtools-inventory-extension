import assert from 'node:assert/strict';
import test from 'node:test';
import { getLabelFormat, LABEL_FORMATS } from '../src/lib/label-formats.ts';

test('LABEL_FORMATS defines valid sheet dimensions and resolves fallback format', () => {
  assert.equal(LABEL_FORMATS.length, 6);
  for (const format of LABEL_FORMATS) {
    assert.ok(format.width > 0 && format.height > 0);
    assert.ok(format.columns > 0 && format.rows > 0);
    assert.equal(getLabelFormat(format.id).id, format.id);
  }
  assert.equal(getLabelFormat('unknown').id, 'avery-3657');
});
