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

async function main() {
  const [role] = await prisma.$queryRaw`
    SELECT rolsuper, rolbypassrls FROM pg_roles WHERE rolname = 'khroma_rls_test'
  `;
  if (!role || role.rolsuper || role.rolbypassrls) {
    throw new Error('khroma_rls_test must be NOSUPERUSER and NOBYPASSRLS.');
  }
  const [f] = await prisma.$queryRawUnsafe(`SELECT (SELECT id FROM organizations LIMIT 1)::text org, (SELECT id FROM users LIMIT 1)::text actor, (SELECT id FROM products WHERE is_hardware AND active AND deleted_at IS NULL LIMIT 1)::text product, (SELECT id FROM responsible_companies WHERE active AND deleted_at IS NULL LIMIT 1)::text supplier`);
  if (!f?.org || !f.actor || !f.product || !f.supplier) {
    throw new Error('Seed khroma_db_test with an organization, user, hardware product, and supplier first.');
  }

  const child = randomUUID(), outsider = randomUUID(), lead = randomUUID(), otherLead = randomUUID(), event = randomUUID();
  const batch = randomUUID(), cancelled = randomUUID(), inventory = randomUUID(), movement = randomUUID();
  const funcUser = randomUUID(), procUser = randomUUID(), coordUser = randomUUID(), estUser = randomUUID();
  const consumer = randomUUID(), contractItem = randomUUID(), loc = randomUUID(), sub = randomUUID(), pt = randomUUID();
  const charge = randomUUID(), marginCfg = randomUUID(), closingRep = randomUUID(), badUser = randomUUID();
  await prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe('SAVEPOINT role_scope_rls_test');
    try {
      await tx.$executeRaw`INSERT INTO organizations (id, name, kind, manager_id, updated_at) VALUES (${child}::uuid, ${`RLS Region ${child}`}, 'PARCEIRA'::organization_kind, ${f.org}::uuid, now()), (${outsider}::uuid, ${`RLS Outside ${outsider}`}, 'PARCEIRA'::organization_kind, NULL, now())`;
      await tx.$executeRaw`INSERT INTO users (id, organization_id, email, full_name, password_hash, role, status, updated_at) VALUES (${funcUser}::uuid, ${child}::uuid, ${`func-${funcUser}@example.test`}, 'Func RLS', 'hash', 'FUNCIONARIO'::user_role, 'ACTIVE'::user_status, now()), (${procUser}::uuid, ${f.org}::uuid, ${`proc-${procUser}@example.test`}, 'Proc RLS', 'hash', 'PROCESSADOR'::user_role, 'ACTIVE'::user_status, now()), (${coordUser}::uuid, ${f.org}::uuid, ${`coord-${coordUser}@example.test`}, 'Coord RLS', 'hash', 'COORDENADOR'::user_role, 'ACTIVE'::user_status, now()), (${estUser}::uuid, ${f.org}::uuid, ${`est-${estUser}@example.test`}, 'Est RLS', 'hash', 'ESTOQUISTA'::user_role, 'ACTIVE'::user_status, now())`;
      await tx.$executeRaw`INSERT INTO consumer_accounts (id, organization_id, name, kind, due_day, updated_at) VALUES (${consumer}::uuid, ${child}::uuid, 'Cliente Func RLS', 'EMPRESA'::consumer_account_kind, 10, now())`;
      await tx.$executeRaw`INSERT INTO contract_items (id, organization_id, consumer_account_id, product_id, description, status, activation_status, updated_at) VALUES (${contractItem}::uuid, ${child}::uuid, ${consumer}::uuid, ${f.product}::uuid, 'Item RLS', 'LIGADO'::asset_license_status, 'AGUARDANDO_LOCALIZACAO'::activation_status, now())`;
      await tx.$executeRaw`INSERT INTO installation_locations (id, organization_id, consumer_account_id, name, updated_at) VALUES (${loc}::uuid, ${child}::uuid, ${consumer}::uuid, 'Local RLS', now())`;
      await tx.$executeRaw`INSERT INTO location_subdivisions (id, organization_id, location_id, name, updated_at) VALUES (${sub}::uuid, ${child}::uuid, ${loc}::uuid, 'Torre RLS', now())`;
      await tx.$executeRaw`INSERT INTO installation_points (id, organization_id, location_id, subdivision_id, name, updated_at) VALUES (${pt}::uuid, ${child}::uuid, ${loc}::uuid, ${sub}::uuid, 'Portaria RLS', now())`;
      await tx.$executeRaw`INSERT INTO charges (id, organization_id, consumer_account_id, period, due_date, total_amount, channel, status, updated_at) VALUES (${charge}::uuid, ${child}::uuid, ${consumer}::uuid, '2026-12', now() + interval '10 days', 100.00, 'OWN'::charge_channel, 'EMITIDA'::charge_status, now())`;
      await tx.$executeRaw`INSERT INTO integrator_margin_configs (id, organization_id, consumer_account_id, product_id, khroma_license_price, margin_percent, margin_amount, final_client_amount, updated_at) VALUES (${marginCfg}::uuid, ${child}::uuid, ${consumer}::uuid, ${f.product}::uuid, 100.00, 20.00, 20.00, 120.00, now())`;
      await tx.$executeRaw`INSERT INTO closing_reports (id, organization_id, period, version, status, updated_at) VALUES (${closingRep}::uuid, ${child}::uuid, '2026-12', 1, 'GERADO'::closing_report_status, now())`;
      await tx.$executeRaw`INSERT INTO leads (id, origin, name, email, phone, ddd, status, assigned_org_id, updated_at) VALUES (${lead}::uuid, 'rls-test', 'Region Lead', ${`region-${lead}@example.test`}, '+5511999999999', '11', 'NEW'::lead_status, ${child}::uuid, now()), (${otherLead}::uuid, 'rls-test', 'Outside Lead', ${`outside-${otherLead}@example.test`}, '+5511888888888', '21', 'NEW'::lead_status, ${outsider}::uuid, now())`;
      await tx.$executeRaw`INSERT INTO lead_events (id, lead_id, action) VALUES (${event}::uuid, ${lead}::uuid, 'CREATED')`;
      await tx.$executeRaw`INSERT INTO equipment_batches (id, code, supplier_id, product_id, updated_at) VALUES (${batch}::uuid, ${`RLS-${batch}`}, ${f.supplier}::uuid, ${f.product}::uuid, now()), (${cancelled}::uuid, ${`RLS-${cancelled}`}, ${f.supplier}::uuid, ${f.product}::uuid, now())`;
      await tx.$executeRaw`UPDATE equipment_batches SET status = 'CANCELADO'::equipment_batch_status WHERE id = ${cancelled}::uuid`;
      await tx.$executeRawUnsafe('GRANT EXECUTE ON FUNCTION public.current_actor_is_org_admin(UUID), public.current_actor_is_integrator_owner(UUID) TO khroma_rls_test');
      await tx.$executeRawUnsafe('SET LOCAL ROLE khroma_rls_test');
      await tx.$executeRaw`SELECT set_config('app.current_scope', 'ESTOQUISTA', true), set_config('app.current_organization_id', ${f.org}, true), set_config('app.current_actor_id', ${estUser}, true), set_config('app.current_equipment_batch_id', ${batch}, true)`;
      check(await count(tx, 'products') > 0, 'Estoquista reads hardware catalog');
      check(await count(tx, 'organizations', `id = '${f.org}'::uuid`) === 1, 'Estoquista reads own organization');
      check(await count(tx, 'organizations', `id IN ('${child}'::uuid, '${outsider}'::uuid)`) === 0, 'Estoquista cannot read portfolio');
      check(await count(tx, 'equipment_batches', `id = '${batch}'::uuid`) === 1, 'Estoquista reads selected open batch');
      check(await tx.$executeRaw`UPDATE users SET onboarding_dismissed_at = now() WHERE id = ${estUser}::uuid` === 1, 'Estoquista updates own onboarding');
      check(await count(tx, 'users', `id = '${estUser}'::uuid`) === 1, 'Estoquista reads own user row');
      check(await count(tx, 'users', `id <> '${estUser}'::uuid`) === 0, 'Estoquista blocked from other operadora users (f47)');
      await tx.$executeRaw`INSERT INTO outbox_events (id, event_type, target_system, payload, status) VALUES (${randomUUID()}::uuid, 'USER_ERROR_REPORT', 'SUPPORT_QUEUE', '{"msg":"ok"}'::jsonb, 'PENDING')`;
      check(true, 'Estoquista inserts USER_ERROR_REPORT into outbox_events (f47)');
      await expectThrows(tx, 'Estoquista cannot change own role', () =>
        tx.$executeRaw`UPDATE users SET role = 'SUPORTE'::user_role WHERE id = ${estUser}::uuid`,
      );
      await expectThrows(tx, 'Estoquista cannot change own status', () =>
        tx.$executeRaw`UPDATE users SET status = 'SUSPENDED'::user_status WHERE id = ${estUser}::uuid`,
      );
      await tx.$executeRaw`SELECT set_config('app.current_equipment_batch_id', ${cancelled}, true)`;
      check(await count(tx, 'equipment_batches', `id = '${cancelled}'::uuid`) === 0, 'Estoquista cannot read cancelled batch');
      await tx.$executeRaw`SELECT set_config('app.current_equipment_batch_id', ${batch}, true)`;
      await tx.$executeRaw`INSERT INTO equipment_inventories (id, serial_number, product_id, status, created_by, updated_at, batch_id) VALUES (${inventory}::uuid, ${`RLS-${inventory}`}, ${f.product}::uuid, 'EM_ESTOQUE'::equipment_status, ${estUser}::uuid, now(), ${batch}::uuid)`;
      await tx.$executeRaw`INSERT INTO equipment_movements (id, inventory_id, from_status, to_status, to_org_id, actor_id) VALUES (${movement}::uuid, ${inventory}::uuid, NULL, 'EM_ESTOQUE'::equipment_status, ${f.org}::uuid, ${estUser}::uuid)`;
      check(await count(tx, 'equipment_inventories', `id = '${inventory}'::uuid`) === 1, 'Estoquista inserts inventory in selected batch');
      await tx.$executeRaw`DELETE FROM equipment_movements WHERE id = ${movement}::uuid`;
      await tx.$executeRaw`DELETE FROM equipment_inventories WHERE id = ${inventory}::uuid`;
      await tx.$executeRaw`UPDATE equipment_batches SET status = 'EM_RECEBIMENTO'::equipment_batch_status, updated_by = ${estUser}::uuid WHERE id = ${batch}::uuid`;
      await tx.$executeRaw`UPDATE equipment_batches SET status = 'CONCLUIDO'::equipment_batch_status, updated_by = ${estUser}::uuid WHERE id = ${batch}::uuid`;
      check(await count(tx, 'equipment_batches', `id = '${batch}'::uuid`) === 1, 'Estoquista completes selected batch');

      await tx.$executeRaw`SELECT set_config('app.current_scope', 'COORDENADOR', true), set_config('app.current_actor_id', ${coordUser}, true), set_config('app.current_equipment_batch_id', '', true)`;
      check(await count(tx, 'organizations', `id IN ('${child}'::uuid, '${outsider}'::uuid)`) === 1, 'Coordinator reads regional organization only');
      check(await count(tx, 'leads', `id IN ('${lead}'::uuid, '${otherLead}'::uuid)`) === 1, 'Coordinator reads regional lead only');
      check(await count(tx, 'lead_events', `lead_id IN ('${lead}'::uuid, '${otherLead}'::uuid)`) === 1, 'Coordinator reads events for regional leads');
      check(await count(tx, 'products') === 0, 'Coordinator cannot read product catalog');
      check(await tx.$executeRaw`UPDATE leads SET name = name WHERE id = ${lead}::uuid` === 0, 'Coordinator cannot update leads');
      check(await tx.$executeRaw`UPDATE users SET onboarding_dismissed_at = now() WHERE id = ${coordUser}::uuid` === 1, 'Coordinator updates own onboarding');
      check(await count(tx, 'users', `id = '${coordUser}'::uuid`) === 1, 'Coordinator reads own user row');
      check(await count(tx, 'users', `id <> '${coordUser}'::uuid`) === 0, 'Coordinator blocked from other operadora users (f47)');
      await tx.$executeRaw`INSERT INTO outbox_events (id, event_type, target_system, payload, status) VALUES (${randomUUID()}::uuid, 'USER_ERROR_REPORT', 'SUPPORT_QUEUE', '{"msg":"ok"}'::jsonb, 'PENDING')`;
      check(true, 'Coordinator inserts USER_ERROR_REPORT into outbox_events (f47)');
      await expectThrows(tx, 'Coordinator blocked from non-error-report outbox_events (f47)', () =>
        tx.$executeRaw`INSERT INTO outbox_events (id, event_type, target_system, payload, status) VALUES (${randomUUID()}::uuid, 'CUSTOM', 'XEQMATE', '{}'::jsonb, 'PENDING')`,
      );
      await expectThrows(tx, 'Coordinator cannot change own role', () =>
        tx.$executeRaw`UPDATE users SET role = 'SUPORTE'::user_role WHERE id = ${coordUser}::uuid`,
      );
      await expectThrows(tx, 'Coordinator cannot change own status', () =>
        tx.$executeRaw`UPDATE users SET status = 'SUSPENDED'::user_status WHERE id = ${coordUser}::uuid`,
      );

      // F44: FUNCIONARIO isolated from financial/leads tables, allowed technical + own onboarding
      await tx.$executeRaw`SELECT set_config('app.current_scope', 'FUNCIONARIO', true), set_config('app.current_organization_id', ${child}, true), set_config('app.current_actor_id', ${funcUser}, true)`;
      check(await count(tx, 'consumer_accounts', `id = '${consumer}'::uuid`) === 1, 'Funcionario reads own consumer account');
      check(await count(tx, 'contract_items', `id = '${contractItem}'::uuid`) === 1, 'Funcionario reads own contract item');
      check(await count(tx, 'installation_locations', `id = '${loc}'::uuid`) === 1, 'Funcionario reads own installation location');
      check(await count(tx, 'location_subdivisions', `id = '${sub}'::uuid`) === 1, 'Funcionario reads own location subdivision');
      check(await count(tx, 'installation_points', `id = '${pt}'::uuid`) === 1, 'Funcionario reads own installation point');
      check(await count(tx, 'charges', `id = '${charge}'::uuid`) === 0, 'Funcionario blocked from charges');
      check(await count(tx, 'integrator_margin_configs', `id = '${marginCfg}'::uuid`) === 0, 'Funcionario blocked from margins');
      check(await count(tx, 'closing_reports', `id = '${closingRep}'::uuid`) === 0, 'Funcionario blocked from closing reports');
      check(await count(tx, 'leads', `id = '${lead}'::uuid`) === 0, 'Funcionario blocked from leads');
      check(await tx.$executeRaw`UPDATE users SET onboarding_dismissed_at = now() WHERE id = ${funcUser}::uuid` === 1, 'Funcionario updates own onboarding');
      await expectThrows(tx, 'Funcionario blocked from editing contract_items.description', () =>
        tx.$executeRaw`UPDATE contract_items SET description = 'Hacked' WHERE id = ${contractItem}::uuid`,
      );
      await expectThrows(tx, 'Funcionario blocked from editing contract_items.status', () =>
        tx.$executeRaw`UPDATE contract_items SET status = 'DESLIGADO'::asset_license_status WHERE id = ${contractItem}::uuid`,
      );

      // F44: PROCESSADOR zero-PII (own users row + onboarding only; blocked from others and business tables)
      await tx.$executeRaw`SELECT set_config('app.current_scope', 'PROCESSADOR', true), set_config('app.current_organization_id', ${f.org}, true), set_config('app.current_actor_id', ${procUser}, true)`;
      check(await count(tx, 'users', `id = '${procUser}'::uuid`) === 1, 'Processor reads own user row');
      check(await count(tx, 'users', `id <> '${procUser}'::uuid`) === 0, 'Processor blocked from other operadora users');
      check(await count(tx, 'consumer_accounts') === 0, 'Processor blocked from consumer_accounts');
      check(await count(tx, 'charges') === 0, 'Processor blocked from charges');
      check(await tx.$executeRaw`UPDATE users SET onboarding_dismissed_at = now() WHERE id = ${procUser}::uuid` === 1, 'Processor updates own onboarding');

      // F44 (Decision 7B): GESTOR reads portfolio location_subdivisions/points & blocked from SUPORTE insert
      await tx.$executeRaw`SELECT set_config('app.current_scope', 'GESTOR', true), set_config('app.current_organization_id', ${f.org}, true), set_config('app.current_actor_id', ${f.actor}, true)`;
      check(await count(tx, 'location_subdivisions', `id = '${sub}'::uuid`) === 1, 'Gestor reads portfolio location subdivisions (7B)');
      check(await count(tx, 'installation_points', `id = '${pt}'::uuid`) === 1, 'Gestor reads portfolio installation points (7B)');
      await expectThrows(tx, 'Gestor blocked from inserting SUPORTE via users_tenant_insert', () =>
        tx.$executeRaw`INSERT INTO users (id, organization_id, email, full_name, password_hash, role, status, updated_at) VALUES (${badUser}::uuid, ${f.org}::uuid, ${`bad-${badUser}@example.test`}, 'Bad', 'hash', 'SUPORTE'::user_role, 'ACTIVE'::user_status, now())`,
      );
    } finally {
      await tx.$executeRawUnsafe('ROLLBACK TO SAVEPOINT role_scope_rls_test');
    }
  }, { timeout: 30_000 });
  console.log(`RLS role-scope checks passed (${passed.length} assertions).`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
