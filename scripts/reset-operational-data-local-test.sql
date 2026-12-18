-- Khroma operational-data reset for local/test PostgreSQL.
-- Run only after verifying the backup and the selected database.
-- This intentionally deletes operational records, including the append-only
-- fee ledger and Asaas webhook-idempotency history, as explicitly requested.
-- The transaction commits at the end. Replace COMMIT with ROLLBACK for a dry run.

BEGIN;

DO $$
DECLARE
  table_name text;
  missing_tables text[] := ARRAY[]::text[];
  required_tables text[] := ARRAY[
    'access_blocks',
    'asaas_events',
    'charge_item_contract_items',
    'charge_items',
    'charges',
    'closing_complement_charges',
    'closing_report_disputes',
    'closing_report_lines',
    'closing_reports',
    'comodato_charge_inventories',
    'comodato_charges',
    'comodato_installments',
    'contract_items',
    'distribution_lines',
    'distribution_runs',
    'equipment_batches',
    'equipment_combos',
    'equipment_dispatch_documents',
    'equipment_inventories',
    'equipment_movements',
    'equipment_request_fulfillments',
    'equipment_requests',
    'operational_fee_entries'
  ];
BEGIN
  IF current_database() NOT IN ('khroma_db', 'khroma_db_test') THEN
    RAISE EXCEPTION 'Wrong database: %. Expected khroma_db or khroma_db_test.', current_database();
  END IF;

  FOREACH table_name IN ARRAY required_tables LOOP
    IF to_regclass(format('public.%I', table_name)) IS NULL THEN
      missing_tables := array_append(missing_tables, table_name);
    END IF;
  END LOOP;

  IF cardinality(missing_tables) > 0 THEN
    RAISE EXCEPTION 'Schema mismatch; missing required tables: %', array_to_string(missing_tables, ', ');
  END IF;
END $$;

SELECT 'BEFORE' AS phase, table_name, row_count
FROM (
  SELECT 'access_blocks' AS table_name, count(*) AS row_count FROM public.access_blocks
  UNION ALL SELECT 'asaas_events', count(*) FROM public.asaas_events
  UNION ALL SELECT 'charge_item_contract_items', count(*) FROM public.charge_item_contract_items
  UNION ALL SELECT 'charge_items', count(*) FROM public.charge_items
  UNION ALL SELECT 'charges', count(*) FROM public.charges
  UNION ALL SELECT 'closing_complement_charges', count(*) FROM public.closing_complement_charges
  UNION ALL SELECT 'closing_report_disputes', count(*) FROM public.closing_report_disputes
  UNION ALL SELECT 'closing_report_lines', count(*) FROM public.closing_report_lines
  UNION ALL SELECT 'closing_reports', count(*) FROM public.closing_reports
  UNION ALL SELECT 'comodato_charge_inventories', count(*) FROM public.comodato_charge_inventories
  UNION ALL SELECT 'comodato_charges', count(*) FROM public.comodato_charges
  UNION ALL SELECT 'comodato_installments', count(*) FROM public.comodato_installments
  UNION ALL SELECT 'contract_items', count(*) FROM public.contract_items
  UNION ALL SELECT 'distribution_lines', count(*) FROM public.distribution_lines
  UNION ALL SELECT 'distribution_runs', count(*) FROM public.distribution_runs
  UNION ALL SELECT 'equipment_batches', count(*) FROM public.equipment_batches
  UNION ALL SELECT 'equipment_combos', count(*) FROM public.equipment_combos
  UNION ALL SELECT 'equipment_dispatch_documents', count(*) FROM public.equipment_dispatch_documents
  UNION ALL SELECT 'equipment_inventories', count(*) FROM public.equipment_inventories
  UNION ALL SELECT 'equipment_movements', count(*) FROM public.equipment_movements
  UNION ALL SELECT 'equipment_request_fulfillments', count(*) FROM public.equipment_request_fulfillments
  UNION ALL SELECT 'equipment_requests', count(*) FROM public.equipment_requests
  UNION ALL SELECT 'operational_fee_entries', count(*) FROM public.operational_fee_entries
) AS counts
ORDER BY table_name;

SELECT 'PRESERVED BEFORE' AS phase, table_name, row_count
FROM (
  SELECT 'users' AS table_name, count(*) AS row_count FROM public.users
  UNION ALL SELECT 'organizations', count(*) FROM public.organizations
  UNION ALL SELECT 'consumer_accounts', count(*) FROM public.consumer_accounts
  UNION ALL SELECT 'products', count(*) FROM public.products
  UNION ALL SELECT 'responsible_companies', count(*) FROM public.responsible_companies
  UNION ALL SELECT 'license_prices', count(*) FROM public.license_prices
  UNION ALL SELECT 'comodato_price_versions', count(*) FROM public.comodato_price_versions
  UNION ALL SELECT 'comodato_price_entries', count(*) FROM public.comodato_price_entries
) AS preserved
ORDER BY table_name;

DELETE FROM public.closing_report_disputes;
DELETE FROM public.closing_complement_charges;
DELETE FROM public.closing_report_lines;
DELETE FROM public.closing_reports;
DELETE FROM public.distribution_lines;
DELETE FROM public.distribution_runs;

DELETE FROM public.charge_item_contract_items;
DELETE FROM public.operational_fee_entries;
DELETE FROM public.charge_items;
DELETE FROM public.comodato_charge_inventories;
DELETE FROM public.comodato_installments;
DELETE FROM public.comodato_charges;
DELETE FROM public.charges;
DELETE FROM public.access_blocks;

DELETE FROM public.equipment_request_fulfillments;
DELETE FROM public.equipment_movements;
DELETE FROM public.equipment_requests;
DELETE FROM public.equipment_dispatch_documents;
DELETE FROM public.equipment_inventories;
DELETE FROM public.equipment_batches;
DELETE FROM public.contract_items;
DELETE FROM public.equipment_combos;
DELETE FROM public.asaas_events;

SELECT 'AFTER' AS phase, table_name, row_count
FROM (
  SELECT 'access_blocks' AS table_name, count(*) AS row_count FROM public.access_blocks
  UNION ALL SELECT 'asaas_events', count(*) FROM public.asaas_events
  UNION ALL SELECT 'charge_item_contract_items', count(*) FROM public.charge_item_contract_items
  UNION ALL SELECT 'charge_items', count(*) FROM public.charge_items
  UNION ALL SELECT 'charges', count(*) FROM public.charges
  UNION ALL SELECT 'closing_complement_charges', count(*) FROM public.closing_complement_charges
  UNION ALL SELECT 'closing_report_disputes', count(*) FROM public.closing_report_disputes
  UNION ALL SELECT 'closing_report_lines', count(*) FROM public.closing_report_lines
  UNION ALL SELECT 'closing_reports', count(*) FROM public.closing_reports
  UNION ALL SELECT 'comodato_charge_inventories', count(*) FROM public.comodato_charge_inventories
  UNION ALL SELECT 'comodato_charges', count(*) FROM public.comodato_charges
  UNION ALL SELECT 'comodato_installments', count(*) FROM public.comodato_installments
  UNION ALL SELECT 'contract_items', count(*) FROM public.contract_items
  UNION ALL SELECT 'distribution_lines', count(*) FROM public.distribution_lines
  UNION ALL SELECT 'distribution_runs', count(*) FROM public.distribution_runs
  UNION ALL SELECT 'equipment_batches', count(*) FROM public.equipment_batches
  UNION ALL SELECT 'equipment_combos', count(*) FROM public.equipment_combos
  UNION ALL SELECT 'equipment_dispatch_documents', count(*) FROM public.equipment_dispatch_documents
  UNION ALL SELECT 'equipment_inventories', count(*) FROM public.equipment_inventories
  UNION ALL SELECT 'equipment_movements', count(*) FROM public.equipment_movements
  UNION ALL SELECT 'equipment_request_fulfillments', count(*) FROM public.equipment_request_fulfillments
  UNION ALL SELECT 'equipment_requests', count(*) FROM public.equipment_requests
  UNION ALL SELECT 'operational_fee_entries', count(*) FROM public.operational_fee_entries
) AS counts
ORDER BY table_name;

SELECT 'PRESERVED AFTER' AS phase, table_name, row_count
FROM (
  SELECT 'users' AS table_name, count(*) AS row_count FROM public.users
  UNION ALL SELECT 'organizations', count(*) FROM public.organizations
  UNION ALL SELECT 'consumer_accounts', count(*) FROM public.consumer_accounts
  UNION ALL SELECT 'products', count(*) FROM public.products
  UNION ALL SELECT 'responsible_companies', count(*) FROM public.responsible_companies
  UNION ALL SELECT 'license_prices', count(*) FROM public.license_prices
  UNION ALL SELECT 'comodato_price_versions', count(*) FROM public.comodato_price_versions
  UNION ALL SELECT 'comodato_price_entries', count(*) FROM public.comodato_price_entries
) AS preserved
ORDER BY table_name;

COMMIT;
