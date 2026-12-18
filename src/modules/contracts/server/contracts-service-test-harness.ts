import { vi } from 'vitest';

type ModelMock = {
  findMany: ReturnType<typeof vi.fn>;
  findUnique: ReturnType<typeof vi.fn>;
  findFirst: ReturnType<typeof vi.fn>;
  create: ReturnType<typeof vi.fn>;
  createMany: ReturnType<typeof vi.fn>;
  update: ReturnType<typeof vi.fn>;
  updateMany: ReturnType<typeof vi.fn>;
  delete: ReturnType<typeof vi.fn>;
  deleteMany: ReturnType<typeof vi.fn>;
  aggregate: ReturnType<typeof vi.fn>;
  count: ReturnType<typeof vi.fn>;
};

type FakeTx = {
  $queryRaw: ReturnType<typeof vi.fn>;
  consumerAccount: ModelMock;
  product: ModelMock;
  contractItem: ModelMock;
  auditLog: ModelMock;
  productServiceLink: ModelMock;
  equipmentInventory: ModelMock;
  equipmentRequest: ModelMock;
  equipmentKit: ModelMock;
  charge: ModelMock;
  chargeItem: ModelMock;
  organization: ModelMock;
};

const hoistedHarness = vi.hoisted(() => {
  const createModel = () => ({
    findMany: vi.fn().mockResolvedValue([]),
    findUnique: vi.fn().mockResolvedValue(null),
    findFirst: vi.fn().mockResolvedValue(null),
    create: vi.fn(),
    createMany: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
    aggregate: vi.fn(),
    count: vi.fn(),
  });
  const createTx = () => ({
    $queryRaw: vi.fn(),
    consumerAccount: createModel(),
    product: createModel(),
    contractItem: createModel(),
    auditLog: createModel(),
    productServiceLink: createModel(),
    equipmentInventory: createModel(),
    equipmentRequest: createModel(),
    equipmentKit: createModel(),
    charge: createModel(),
    chargeItem: createModel(),
    organization: createModel(),
  });
  return { createTx, tx: createTx() as FakeTx, permissions: [] as string[] };
});

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn(
    (
      session: unknown,
      permission: string,
      callback: (tx: unknown, session: unknown) => Promise<unknown>,
    ) => {
      hoistedHarness.permissions.push(permission);
      return callback(hoistedHarness.tx, session);
    },
  ),
  executeSystemTransaction: vi.fn(),
  executeAuthTransaction: vi.fn(),
  executeOperatorTransaction: vi.fn(),
  newCorrelationId: vi.fn(() => 'correlation-fixed'),
}));

export const harness = {
  get tx(): FakeTx {
    return hoistedHarness.tx;
  },
  set tx(tx: FakeTx) {
    hoistedHarness.tx = tx;
  },
  permissions: hoistedHarness.permissions,
};

export function resetContractsHarness(): void {
  harness.tx = hoistedHarness.createTx() as FakeTx;
  harness.permissions.length = 0;
}
