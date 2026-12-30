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
  await prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe('SAVEPOINT role_scope_rls_test');
    try {
      await tx.$executeRaw`INSERT INTO organizations (id, name, kind, manager_id, updated_at) VALUES (${child}::uuid, ${`RLS Region ${child}`}, 'PARCEIRA'::organization_kind, ${f.org}::uuid, now()), (${outsider}::uuid, ${`RLS Outside ${outsider}`}, 'PARCEIRA'::organization_kind, NULL, now())`;
      await tx.$executeRaw`INSERT INTO leads (id, origin, name, email, phone, ddd, status, assigned_org_id, updated_at) VALUES (${lead}::uuid, 'rls-test', 'Region Lead', ${`region-${lead}@example.test`}, '+5511999999999', '11', 'NEW'::lead_status, ${child}::uuid, now()), (${otherLead}::uuid, 'rls-test', 'Outside Lead', ${`outside-${otherLead}@example.test`}, '+5511888888888', '21', 'NEW'::lead_status, ${outsider}::uuid, now())`;
      await tx.$executeRaw`INSERT INTO lead_events (id, lead_id, action) VALUES (${event}::uuid, ${lead}::uuid, 'CREATED')`;
      await tx.$executeRaw`INSERT INTO equipment_batches (id, code, supplier_id, product_id, updated_at) VALUES (${batch}::uuid, ${`RLS-${batch}`}, ${f.supplier}::uuid, ${f.product}::uuid, now()), (${cancelled}::uuid, ${`RLS-${cancelled}`}, ${f.supplier}::uuid, ${f.product}::uuid, now())`;
      await tx.$executeRaw`UPDATE equipment_batches SET status = 'CANCELADO'::equipment_batch_status WHERE id = ${cancelled}::uuid`;
      await tx.$executeRawUnsafe('SET LOCAL ROLE khroma_rls_test');
      await tx.$executeRaw`SELECT set_config('app.current_scope', 'ESTOQUISTA', true), set_config('app.current_organization_id', ${f.org}, true), set_config('app.current_actor_id', ${f.actor}, true), set_config('app.current_equipment_batch_id', ${batch}, true)`;
      check(await count(tx, 'products') > 0, 'Estoquista reads hardware catalog');
      check(await count(tx, 'organizations', `id = '${f.org}'::uuid`) === 1, 'Estoquista reads own organization');
      check(await count(tx, 'organizations', `id IN ('${child}'::uuid, '${outsider}'::uuid)`) === 0, 'Estoquista cannot read portfolio');
      check(await count(tx, 'equipment_batches', `id = '${batch}'::uuid`) === 1, 'Estoquista reads selected open batch');
      await tx.$executeRaw`SELECT set_config('app.current_equipment_batch_id', ${cancelled}, true)`;
      check(await count(tx, 'equipment_batches', `id = '${cancelled}'::uuid`) === 0, 'Estoquista cannot read cancelled batch');
      await tx.$executeRaw`SELECT set_config('app.current_equipment_batch_id', ${batch}, true)`;
      await tx.$executeRaw`INSERT INTO equipment_inventories (id, serial_number, product_id, status, created_by, updated_at, batch_id) VALUES (${inventory}::uuid, ${`RLS-${inventory}`}, ${f.product}::uuid, 'EM_ESTOQUE'::equipment_status, ${f.actor}::uuid, now(), ${batch}::uuid)`;
      await tx.$executeRaw`INSERT INTO equipment_movements (id, inventory_id, from_status, to_status, to_org_id, actor_id) VALUES (${movement}::uuid, ${inventory}::uuid, NULL, 'EM_ESTOQUE'::equipment_status, ${f.org}::uuid, ${f.actor}::uuid)`;
      check(await count(tx, 'equipment_inventories', `id = '${inventory}'::uuid`) === 1, 'Estoquista inserts inventory in selected batch');
      await tx.$executeRaw`DELETE FROM equipment_movements WHERE id = ${movement}::uuid`;
      await tx.$executeRaw`DELETE FROM equipment_inventories WHERE id = ${inventory}::uuid`;
      await tx.$executeRaw`UPDATE equipment_batches SET status = 'EM_RECEBIMENTO'::equipment_batch_status, updated_by = ${f.actor}::uuid WHERE id = ${batch}::uuid`;
      await tx.$executeRaw`UPDATE equipment_batches SET status = 'CONCLUIDO'::equipment_batch_status, updated_by = ${f.actor}::uuid WHERE id = ${batch}::uuid`;
      check(await count(tx, 'equipment_batches', `id = '${batch}'::uuid`) === 1, 'Estoquista completes selected batch');

      await tx.$executeRaw`SELECT set_config('app.current_scope', 'COORDENADOR', true), set_config('app.current_equipment_batch_id', '', true)`;
      check(await count(tx, 'organizations', `id IN ('${child}'::uuid, '${outsider}'::uuid)`) === 1, 'Coordinator reads regional organization only');
      check(await count(tx, 'leads', `id IN ('${lead}'::uuid, '${otherLead}'::uuid)`) === 1, 'Coordinator reads regional lead only');
      check(await count(tx, 'lead_events', `lead_id IN ('${lead}'::uuid, '${otherLead}'::uuid)`) === 1, 'Coordinator reads events for regional leads');
      check(await count(tx, 'products') === 0, 'Coordinator cannot read product catalog');
      check(await tx.$executeRaw`UPDATE leads SET name = name WHERE id = ${lead}::uuid` === 0, 'Coordinator cannot update leads');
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
