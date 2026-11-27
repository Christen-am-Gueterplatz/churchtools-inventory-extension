import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canCreateInventoryCategories,
  canViewInventory,
  canWriteCoreInventory,
  getCategoryPermissions
} from '../src/lib/permissions.ts';
import type { CustomModulePermissions } from '../src/lib/permissions.ts';

test('permission helpers evaluate ChurchTools custom module grants accurately', () => {
  const perms: CustomModulePermissions = {
    view: true,
    'create custom category': false,
    'view custom data': [10, 11, 12],
    'create custom data': [10, 11],
    'edit custom data': [10, 11],
    'delete custom data': [10]
  };

  assert.equal(canViewInventory(perms), true);
  assert.equal(canCreateInventoryCategories(perms), false);
  assert.deepEqual(getCategoryPermissions(perms, 10), {
    canView: true,
    canCreate: true,
    canEdit: true,
    canDelete: true
  });
  assert.deepEqual(getCategoryPermissions(perms, 12), {
    canView: true,
    canCreate: false,
    canEdit: false,
    canDelete: false
  });
  assert.equal(canWriteCoreInventory(perms, { products: 10, instances: 11 }), true);
  assert.equal(canWriteCoreInventory(perms, { products: 10, instances: 12 }), false);
  assert.equal(canViewInventory(undefined), false);
});
