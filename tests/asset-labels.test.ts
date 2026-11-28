import assert from 'node:assert/strict';
import test from 'node:test';
import { findLabelFormatByProduct, getLabelFormat, LABEL_FORMATS } from '../src/lib/label-formats.ts';

test('LABEL_FORMATS includes manufacturer, templateCode, and compatible product numbers', () => {
  assert.equal(LABEL_FORMATS.length, 6);
  for (const format of LABEL_FORMATS) {
    assert.equal(format.manufacturer, 'Avery Zweckform');
    assert.ok(format.templateCode.length > 0);
    assert.ok(format.compatibleProducts.includes(format.templateCode));
    assert.equal(getLabelFormat(format.id).id, format.id);
  }
});

test('findLabelFormatByProduct resolves template codes and compatible article numbers', () => {
  assert.equal(findLabelFormatByProduct('3657-200')?.id, 'avery-3657');
  assert.equal(findLabelFormatByProduct('4780')?.id, 'avery-3657');
  assert.equal(findLabelFormatByProduct('6126')?.id, 'avery-3657');
  assert.equal(findLabelFormatByProduct('6605')?.id, 'avery-3474');
  assert.equal(findLabelFormatByProduct('6602')?.id, 'avery-3475');
  assert.equal(findLabelFormatByProduct('unknown'), undefined);
});
