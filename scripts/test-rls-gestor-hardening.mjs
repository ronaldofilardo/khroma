import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { PrismaClient } from '@prisma/client';

const fileUrl = ['.env.local', '.env']
  .filter(existsSync)
  .map((path) => readFileSync(path, 'utf8').match(/^DATABASE_TEST_URL=["']?([^"'\r\n]+)["']?\s*$/m)?.[1])
  .find(Boolean);
const url = process.env.DATABASE_TEST_URL?.trim() || fileUrl;
if (!url || decodeURIComponent(new URL(url).pathname.slice(1)) !== 'khroma_db_test') {
  throw new Error('DATABASE_TEST_URL must point to the isolated khroma_db_test database.');
}

const prisma = new PrismaClient({ datasources: { db: { url } } });
const passed = [];
const check = (condition, name) => {
  if (!condition) throw new Error(`RLS assertion failed: ${name}`);
  passed.push(name);
};
const count = async (tx, table, predicate = 'true') => {
  const [row] = await tx.$queryRawUnsafe(`SELECT count(*)::int AS count FROM "${table}" WHERE ${predicate}`);
  return row.count;
};
const expectThrows = async (tx, name, fn) => {
  await tx.$executeRawUnsafe('SAVEPOINT rls_expect_throw');
  let threw = false;
  try {
    await fn();
  } catch {
    threw = true;
  } finally {
    await tx.$executeRawUnsafe('ROLLBACK TO SAVEPOINT rls_expect_throw');
    await tx.$executeRawUnsafe('RELEASE SAVEPOINT rls_expect_throw');
  }
  check(threw, name);
};

const setCtx = (tx, scope, orgId, actorId) =>
  tx.$executeRaw`SELECT set_config('app.current_scope', ${scope}, true), set_config('app.current_organization_id', ${orgId}, true), set_config('app.current_actor_id', ${actorId}, true)`;

async function main() {
  const [role] = await prisma.$queryRaw`
    SELECT rolsuper, rolbypassrls FROM pg_roles WHERE rolname = 'khroma_rls_test'
  `;
  if (!role || role.rolsuper || role.rolbypassrls) {
    throw new Error('khroma_rls_test must be NOSUPERUSER and NOBYPASSRLS.');
  }
  const [f] = await prisma.$queryRawUnsafe(`
    SELECT
      (SELECT id FROM products WHERE is_hardware AND active AND deleted_at IS NULL LIMIT 1)::text product,
      (SELECT id FROM responsible_companies WHERE active AND deleted_at IS NULL LIMIT 1)::text supplier
  `);
  if (!f?.product || !f.supplier) {
    throw new Error('Seed khroma_db_test with a hardware product and supplier first.');
  }

  const gestorAOrg = randomUUID(), gestorBOrg = randomUUID();
  const gestorAUser = randomUUID(), gestorBUser = randomUUID(), coordAUser = randomUUID();
  const intOrg = randomUUID(), intUser = randomUUID(), outsiderOrg = randomUUID(), outsiderIntOrg = randomUUID();
  const newIntOrg = randomUUID(), newIntUser = randomUUID(), badUser = randomUUID();
  const consumer = randomUUID(), contractItem = randomUUID();
  const batch = randomUUID(), inv = randomUUID(), outInv = randomUUID();
  const req = randomUUID(), outReq = randomUUID(), doc = randomUUID(), outDoc = randomUUID();
  const comCharge = randomUUID(), comInst = randomUUID(), comWithdraw = randomUUID();
  const asaasAcct = randomUUID(), asaasCust = randomUUID();
  const coordSession = randomUUID();
  const procUser = randomUUID(), procOrg = randomUUID();

  await prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe('SAVEPOINT gestor_hardening_rls_test');
    try {
      await tx.$executeRaw`
        INSERT INTO organizations (id, name, kind, is_distributor, manager_id, updated_at) VALUES
          (${gestorAOrg}::uuid, ${`Gestor A ${gestorAOrg}`}, 'PARCEIRA'::organization_kind, false, NULL, now()),
          (${gestorBOrg}::uuid, ${`Gestor B ${gestorBOrg}`}, 'PARCEIRA'::organization_kind, false, NULL, now()),
          (${outsiderOrg}::uuid, ${`Outsider Gestor ${outsiderOrg}`}, 'PARCEIRA'::organization_kind, false, NULL, now()),
          (${procOrg}::uuid, ${`Proc Org ${procOrg}`}, 'OPERADORA'::organization_kind, false, NULL, now())
      `;
      await tx.$executeRaw`
        INSERT INTO organizations (id, name, kind, manager_id, updated_at) VALUES
          (${intOrg}::uuid, ${`Int A ${intOrg}`}, 'PARCEIRA'::organization_kind, ${gestorAOrg}::uuid, now()),
          (${newIntOrg}::uuid, ${`New Int A ${newIntOrg}`}, 'PARCEIRA'::organization_kind, ${gestorAOrg}::uuid, now()),
          (${outsiderIntOrg}::uuid, ${`Int Out ${outsiderIntOrg}`}, 'PARCEIRA'::organization_kind, ${outsiderOrg}::uuid, now())
      `;
      await tx.$executeRaw`
        INSERT INTO users (id, organization_id, email, full_name, password_hash, role, status, updated_at) VALUES
          (${gestorAUser}::uuid, ${gestorAOrg}::uuid, ${`ga-${gestorAUser}@example.test`}, 'Gestor A', 'hash', 'GESTOR'::user_role, 'ACTIVE'::user_status, now()),
          (${gestorBUser}::uuid, ${gestorBOrg}::uuid, ${`gb-${gestorBUser}@example.test`}, 'Gestor B', 'hash', 'GESTOR'::user_role, 'ACTIVE'::user_status, now()),
          (${coordAUser}::uuid, ${gestorAOrg}::uuid, ${`ca-${coordAUser}@example.test`}, 'Coord A', 'hash', 'COORDENADOR'::user_role, 'ACTIVE'::user_status, now()),
          (${intUser}::uuid, ${intOrg}::uuid, ${`ia-${intUser}@example.test`}, 'Int A', 'hash', 'INTEGRADOR'::user_role, 'ACTIVE'::user_status, now()),
          (${procUser}::uuid, ${procOrg}::uuid, ${`pr-${procUser}@example.test`}, 'Proc', 'hash', 'PROCESSADOR'::user_role, 'ACTIVE'::user_status, now())
      `;
      await tx.$executeRaw`
        INSERT INTO sessions (id, user_id, token_hash, expires_at) VALUES
          (${coordSession}::uuid, ${coordAUser}::uuid, ${`tok-${coordSession}`}, now() + interval '1 day')
      `;
      await tx.$executeRaw`
        INSERT INTO consumer_accounts (id, organization_id, name, kind, due_day, updated_at) VALUES
          (${consumer}::uuid, ${intOrg}::uuid, 'Cliente Teste', 'EMPRESA'::consumer_account_kind, 10, now())
      `;
      await tx.$executeRaw`
        INSERT INTO contract_items (id, organization_id, consumer_account_id, product_id, description, serial_number, status, activation_status, updated_at) VALUES
          (${contractItem}::uuid, ${intOrg}::uuid, ${consumer}::uuid, ${f.product}::uuid, 'Camera Teste', ${`SER-CI-${contractItem.slice(0, 8)}`}, 'LIGADO'::asset_license_status, 'ATIVO'::activation_status, now())
      `;
      await tx.$executeRaw`
        INSERT INTO equipment_batches (id, code, supplier_id, product_id, updated_at) VALUES
          (${batch}::uuid, ${`BAT-${batch.slice(0, 8)}`}, ${f.supplier}::uuid, ${f.product}::uuid, now())
      `;
      await tx.$executeRaw`
        INSERT INTO equipment_inventories (id, serial_number, product_id, assigned_org_id, distributor_org_id, status, updated_at, batch_id) VALUES
          (${inv}::uuid, ${`SN-A-${inv.slice(0, 8)}`}, ${f.product}::uuid, ${intOrg}::uuid, NULL, 'CONSIGNADO_INTEGRADOR'::equipment_status, now(), ${batch}::uuid),
          (${outInv}::uuid, ${`SN-O-${outInv.slice(0, 8)}`}, ${f.product}::uuid, ${outsiderIntOrg}::uuid, NULL, 'CONSIGNADO_INTEGRADOR'::equipment_status, now(), NULL)
      `;
      await tx.$executeRaw`
        INSERT INTO equipment_requests (id, requester_org_id, destination, product_id, quantity, updated_at) VALUES
          (${req}::uuid, ${intOrg}::uuid, 'SUPORTE_CENTRAL'::equipment_request_destination, ${f.product}::uuid, 1, now()),
          (${outReq}::uuid, ${outsiderIntOrg}::uuid, 'SUPORTE_CENTRAL'::equipment_request_destination, ${f.product}::uuid, 1, now())
      `;
      await tx.$executeRaw`
        INSERT INTO equipment_request_fulfillments (id, request_id, inventory_id) VALUES
          (${randomUUID()}::uuid, ${req}::uuid, ${inv}::uuid),
          (${randomUUID()}::uuid, ${outReq}::uuid, ${outInv}::uuid)
      `;
      await tx.$executeRaw`
        INSERT INTO equipment_dispatch_documents (id, document_number, issuer_org_id, recipient_org_id, dispatch_type, updated_at) VALUES
          (${doc}::uuid, ${`NF-A-${doc.slice(0, 6)}`}, ${procOrg}::uuid, ${intOrg}::uuid, 'COM_PEDIDO'::equipment_dispatch_type, now()),
          (${outDoc}::uuid, ${`NF-O-${outDoc.slice(0, 6)}`}, ${procOrg}::uuid, ${outsiderIntOrg}::uuid, 'COM_PEDIDO'::equipment_dispatch_type, now())
      `;
      await tx.$executeRaw`
        INSERT INTO equipment_movements (id, inventory_id, to_status, from_org_id, to_org_id, request_id, dispatch_document_id) VALUES
          (${randomUUID()}::uuid, ${inv}::uuid, 'CONSIGNADO_INTEGRADOR'::equipment_status, ${procOrg}::uuid, ${intOrg}::uuid, ${req}::uuid, ${doc}::uuid),
          (${randomUUID()}::uuid, ${outInv}::uuid, 'CONSIGNADO_INTEGRADOR'::equipment_status, ${procOrg}::uuid, ${outsiderIntOrg}::uuid, ${outReq}::uuid, ${outDoc}::uuid)
      `;
      await tx.$executeRaw`
        INSERT INTO comodato_charges (id, organization_id, manager_id, product_id, quantity, total_amount, installments_count, updated_at) VALUES
          (${comCharge}::uuid, ${intOrg}::uuid, ${gestorAOrg}::uuid, ${f.product}::uuid, 1, 100.00, 1, now())
      `;
      await tx.$executeRaw`
        INSERT INTO comodato_installments (id, comodato_charge_id, organization_id, manager_id, installment_number, total_installments, due_date, amount, updated_at) VALUES
          (${comInst}::uuid, ${comCharge}::uuid, ${intOrg}::uuid, ${gestorAOrg}::uuid, 1, 1, now() + interval '30 days', 100.00, now())
      `;
      await tx.$executeRaw`
        INSERT INTO comodato_charge_inventories (id, comodato_charge_id, inventory_id, status) VALUES
          (${randomUUID()}::uuid, ${comCharge}::uuid, ${inv}::uuid, 'ACTIVE'::comodato_inventory_link_status)
      `;
      await tx.$executeRaw`
        INSERT INTO comodato_withdrawals (id, organization_id, manager_id, inventory_id, comodato_charge_id, remaining_installments, installment_amount, return_deadline_at, updated_at) VALUES
          (${comWithdraw}::uuid, ${intOrg}::uuid, ${gestorAOrg}::uuid, ${inv}::uuid, ${comCharge}::uuid, 1, 100.00, now() + interval '30 days', now())
      `;
      await tx.$executeRaw`
        INSERT INTO integrator_asaas_accounts (id, organization_id, webhook_slug, status, updated_at) VALUES
          (${asaasAcct}::uuid, ${intOrg}::uuid, ${`slug-${asaasAcct}`}, 'CONNECTED'::integrator_asaas_status, now())
      `;
      await tx.$executeRaw`
        INSERT INTO integrator_asaas_customers (id, organization_id, asaas_account_id, consumer_account_id, asaas_customer_id, updated_at) VALUES
          (${asaasCust}::uuid, ${intOrg}::uuid, ${asaasAcct}::uuid, ${consumer}::uuid, ${`cus_${asaasCust.slice(0, 8)}`}, now())
      `;

      // Grant EXECUTE on SECURITY DEFINER helper inside SAVEPOINT before SET LOCAL ROLE
      await tx.$executeRawUnsafe('GRANT EXECUTE ON FUNCTION public.current_actor_is_org_admin(UUID), public.current_actor_is_integrator_owner(UUID) TO khroma_rls_test');
      await tx.$executeRawUnsafe('SET LOCAL ROLE khroma_rls_test');

      // S1.1: GESTOR inserts INTEGRADOR in own PARCEIRA org; denied for SUPORTE or outsider org
      await setCtx(tx, 'GESTOR', gestorAOrg, gestorAUser);
      await tx.$executeRaw`
        INSERT INTO users (id, organization_id, email, full_name, password_hash, role, status, updated_at)
        VALUES (${newIntUser}::uuid, ${newIntOrg}::uuid, ${`ni-${newIntUser}@example.test`}, 'New Int', 'hash', 'INTEGRADOR'::user_role, 'ACTIVE'::user_status, now())
      `;
      check(await count(tx, 'users', `id = '${newIntUser}'::uuid`) === 1, 'S1.1 GESTOR inserts INTEGRADOR in portfolio org');
      await expectThrows(tx, 'S1.1 GESTOR denied inserting SUPORTE role', () =>
        tx.$executeRaw`INSERT INTO users (id, organization_id, email, full_name, password_hash, role, status, updated_at) VALUES (${badUser}::uuid, ${newIntOrg}::uuid, ${`bad-${badUser}@example.test`}, 'Bad', 'hash', 'SUPORTE'::user_role, 'ACTIVE'::user_status, now())`,
      );
      await expectThrows(tx, 'S1.1 GESTOR denied inserting INTEGRADOR outside portfolio', () =>
        tx.$executeRaw`INSERT INTO users (id, organization_id, email, full_name, password_hash, role, status, updated_at) VALUES (${badUser}::uuid, ${outsiderIntOrg}::uuid, ${`bad2-${badUser}@example.test`}, 'Bad2', 'hash', 'INTEGRADOR'::user_role, 'ACTIVE'::user_status, now())`,
      );

      // S1.4: non-distributor GESTOR reads portfolio equipment requests/fulfillments/movements/docs/batches
      check(await count(tx, 'equipment_requests', `id = '${req}'::uuid`) === 1, 'S1.4 non-dist GESTOR reads portfolio request');
      check(await count(tx, 'equipment_requests', `id = '${outReq}'::uuid`) === 0, 'S1.4 non-dist GESTOR blocked from outsider request');
      check(await count(tx, 'equipment_request_fulfillments', `request_id = '${req}'::uuid`) === 1, 'S1.4 non-dist GESTOR reads portfolio fulfillment');
      check(await count(tx, 'equipment_request_fulfillments', `request_id = '${outReq}'::uuid`) === 0, 'S1.4 non-dist GESTOR blocked from outsider fulfillment');
      check(await count(tx, 'equipment_movements', `inventory_id = '${inv}'::uuid`) === 1, 'S1.4 non-dist GESTOR reads portfolio movement');
      check(await count(tx, 'equipment_movements', `inventory_id = '${outInv}'::uuid`) === 0, 'S1.4 non-dist GESTOR blocked from outsider movement');
      check(await count(tx, 'equipment_dispatch_documents', `id = '${doc}'::uuid`) === 1, 'S1.4 non-dist GESTOR reads portfolio dispatch doc');
      check(await count(tx, 'equipment_dispatch_documents', `id = '${outDoc}'::uuid`) === 0, 'S1.4 non-dist GESTOR blocked from outsider dispatch doc');
      check(await count(tx, 'equipment_batches', `id = '${batch}'::uuid`) === 1, 'S1.4 non-dist GESTOR reads portfolio batch');

      // S1.5: GESTOR revokes COORDENADOR session
      check(await count(tx, 'sessions', `id = '${coordSession}'::uuid`) === 1, 'S1.5 GESTOR reads COORDENADOR session');
      check(await tx.$executeRaw`UPDATE sessions SET revoked_at = now() WHERE id = ${coordSession}::uuid` === 1, 'S1.5 GESTOR revokes COORDENADOR session');

      // S1.6: GESTOR reads & deletes integrator_asaas_customers in portfolio
      check(await count(tx, 'integrator_asaas_customers', `id = '${asaasCust}'::uuid`) === 1, 'S1.6 GESTOR reads portfolio asaas customer');
      check(await tx.$executeRaw`DELETE FROM integrator_asaas_customers WHERE id = ${asaasCust}::uuid` === 1, 'S1.6 GESTOR deletes portfolio asaas customer');

      // S2.6: GESTOR cannot DELETE organizations, equipment_inventories, or integrator_asaas_accounts
      check(await tx.$executeRaw`DELETE FROM organizations WHERE id = ${intOrg}::uuid` === 0, 'S2.6 GESTOR cannot DELETE organization');
      check(await tx.$executeRaw`DELETE FROM equipment_inventories WHERE id = ${inv}::uuid` === 0, 'S2.6 GESTOR cannot DELETE equipment inventory');
      check(await tx.$executeRaw`DELETE FROM integrator_asaas_accounts WHERE id = ${asaasAcct}::uuid` === 0, 'S2.6 GESTOR cannot DELETE asaas account');

      // S2.6: contract_items column trigger blocks protected column edits and allows return deactivation
      await expectThrows(tx, 'S2.6 GESTOR blocked from editing contract_items.description', () =>
        tx.$executeRaw`UPDATE contract_items SET description = 'Hacked' WHERE id = ${contractItem}::uuid`,
      );
      check(
        await tx.$executeRaw`UPDATE contract_items SET status = 'DESLIGADO'::asset_license_status, activation_status = 'DESATIVADO'::activation_status, disabled_at = now(), serial_number = NULL WHERE id = ${contractItem}::uuid` === 1,
        'S2.6 GESTOR allowed to deactivate contract_item on return',
      );

      // S1.3: transfer portfolio from Gestor A to Gestor B (leaving denormalized comodato*.manager_id stale on A)
      await tx.$executeRawUnsafe('RESET ROLE');
      await tx.$executeRaw`UPDATE organizations SET manager_id = ${gestorBOrg}::uuid WHERE id = ${intOrg}::uuid`;
      await tx.$executeRawUnsafe('SET LOCAL ROLE khroma_rls_test');

      await setCtx(tx, 'GESTOR', gestorAOrg, gestorAUser);
      check(await count(tx, 'comodato_charges', `id = '${comCharge}'::uuid`) === 0, 'S1.3 old GESTOR blinded on comodato_charges');
      check(await count(tx, 'comodato_installments', `id = '${comInst}'::uuid`) === 0, 'S1.3 old GESTOR blinded on comodato_installments');
      check(await count(tx, 'comodato_withdrawals', `id = '${comWithdraw}'::uuid`) === 0, 'S1.3 old GESTOR blinded on comodato_withdrawals');
      check(await tx.$executeRaw`UPDATE comodato_withdrawals SET status = 'DEVOLVIDO'::comodato_withdrawal_status WHERE id = ${comWithdraw}::uuid` === 0, 'S1.3 old GESTOR blocked from updating comodato_withdrawals');

      await setCtx(tx, 'GESTOR', gestorBOrg, gestorBUser);
      check(await count(tx, 'comodato_charges', `id = '${comCharge}'::uuid`) === 1, 'S1.3 new GESTOR reads comodato_charges');
      check(await count(tx, 'comodato_installments', `id = '${comInst}'::uuid`) === 1, 'S1.3 new GESTOR reads comodato_installments');
      check(await count(tx, 'comodato_withdrawals', `id = '${comWithdraw}'::uuid`) === 1, 'S1.3 new GESTOR reads comodato_withdrawals');
      check(await tx.$executeRaw`UPDATE comodato_withdrawals SET status = 'DEVOLVIDO'::comodato_withdrawal_status WHERE id = ${comWithdraw}::uuid` === 1, 'S1.3 new GESTOR updates comodato_withdrawals');

      // S1.3: INTEGRADOR still reads comodato_charge_inventories
      await setCtx(tx, 'INTEGRADOR', intOrg, intUser);
      check(await count(tx, 'comodato_charge_inventories', `comodato_charge_id = '${comCharge}'::uuid`) === 1, 'S1.3 INTEGRADOR retains SELECT on comodato_charge_inventories');

      // S1.5: COORDENADOR reads legal_documents/versions and inserts audit_logs
      await setCtx(tx, 'COORDENADOR', gestorAOrg, coordAUser);
      await tx.$executeRaw`SELECT id FROM legal_documents LIMIT 1`;
      await tx.$executeRaw`SELECT id FROM legal_document_versions LIMIT 1`;
      passed.push('S1.5 COORDENADOR reads legal_documents and versions');
      await tx.$executeRaw`INSERT INTO audit_logs (id, actor_id, action, entity_type, correlation_id) VALUES (${randomUUID()}::uuid, ${coordAUser}::uuid, 'COORD_TEST', 'User', 'rls-test')`;
      passed.push('S1.5 COORDENADOR appends audit_logs');

      // S1.5: PROCESSADOR still appends audit_logs
      await setCtx(tx, 'PROCESSADOR', procOrg, procUser);
      await tx.$executeRaw`INSERT INTO audit_logs (id, actor_id, action, entity_type, correlation_id) VALUES (${randomUUID()}::uuid, ${procUser}::uuid, 'PROC_TEST', 'User', 'rls-test')`;
      passed.push('S1.5 PROCESSADOR retains audit_logs INSERT');
    } finally {
      await tx.$executeRawUnsafe('ROLLBACK TO SAVEPOINT gestor_hardening_rls_test');
    }
  }, { timeout: 30_000 });

  console.log(`RLS gestor hardening checks passed (${passed.length} assertions).`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
