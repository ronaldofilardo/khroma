UPDATE contract_items AS item
SET product_id = crm_product.id
FROM products AS old_product
JOIN products AS crm_product
  ON crm_product.code = 'KMC-0101'
 AND crm_product.deleted_at IS NULL
WHERE item.product_id = old_product.id
  AND old_product.code = 'KMS-0101'
  AND item.parent_item_id IS NULL
  AND item.deleted_at IS NULL
  AND item.description = 'Licença de Uso CRM / App Khroma';
