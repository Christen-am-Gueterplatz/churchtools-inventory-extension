export interface CustomModulePermissions {
  view?: boolean;
  'view custom category'?: number[];
  'create custom category'?: boolean;
  'edit custom category'?: number[];
  'delete custom category'?: number[];
  'view custom data'?: number[];
  'create custom data'?: number[];
  'edit custom data'?: number[];
  'delete custom data'?: number[];
}

export interface CategoryPermissionFlags {
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
}

/** Evaluates read and write permissions for a single custom data category. */
export function getCategoryPermissions(
  permissions: CustomModulePermissions | undefined,
  categoryId: number | undefined
): CategoryPermissionFlags {
  if (!permissions || !categoryId) {
    return { canView: false, canCreate: false, canEdit: false, canDelete: false };
  }
  const has = (key: keyof CustomModulePermissions) => {
    const list = permissions[key];
    return Array.isArray(list) && list.includes(categoryId);
  };
  return {
    canView: has('view custom data'),
    canCreate: has('create custom data'),
    canEdit: has('edit custom data'),
    canDelete: has('delete custom data')
  };
}

/** Returns true when the user can view the inventory module at all. */
export function canViewInventory(permissions: CustomModulePermissions | undefined): boolean {
  return Boolean(permissions?.view);
}

/** Returns true when the user may create missing KV storage categories. */
export function canCreateInventoryCategories(permissions: CustomModulePermissions | undefined): boolean {
  return Boolean(permissions?.['create custom category']);
}

/** Returns true when the user can create and update items in the core inventory categories. */
export function canWriteCoreInventory(
  permissions: CustomModulePermissions | undefined,
  categoryIds: Partial<Record<'products' | 'instances' | 'locations' | 'labels', number>>
): boolean {
  const products = getCategoryPermissions(permissions, categoryIds.products);
  const instances = getCategoryPermissions(permissions, categoryIds.instances);
  return products.canCreate && products.canEdit && instances.canCreate && instances.canEdit;
}
