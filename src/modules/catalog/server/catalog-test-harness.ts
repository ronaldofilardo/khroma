import { vi } from 'vitest';

type ModelMock = {
  findMany: ReturnType<typeof vi.fn>;
  findUnique: ReturnType<typeof vi.fn>;
  findFirst: ReturnType<typeof vi.fn>;
  create: ReturnType<typeof vi.fn>;
  createMany: ReturnType<typeof vi.fn>;
  update: ReturnType<typeof vi.fn>;
  deleteMany: ReturnType<typeof vi.fn>;
  aggregate: ReturnType<typeof vi.fn>;
  count: ReturnType<typeof vi.fn>;
};

type FakeTx = {
  product: ModelMock;
  responsibleCompany: ModelMock;
  productCompanyLink: ModelMock;
  licensePrice: ModelMock;
  productParticipation: ModelMock;
  delinquencyPolicy: ModelMock;
  comodatoPriceVersion: ModelMock;
  comodatoPriceEntry: ModelMock;
  productServiceLink: ModelMock;
  contractItem: ModelMock;
  equipmentInventory: ModelMock;
  equipmentBatch: ModelMock;
  equipmentRequest: ModelMock;
  auditLog: ModelMock;
};

const mocks = vi.hoisted(() => {
  const createModel = () => ({
    findMany: vi.fn(),
    findUnique: vi.fn(),
    findFirst: vi.fn(),
    create: vi.fn(),
    createMany: vi.fn(),
    update: vi.fn(),
    deleteMany: vi.fn(),
    aggregate: vi.fn(),
    count: vi.fn().mockResolvedValue(0),
  });
  const createTx = () => ({
    product: createModel(),
    responsibleCompany: createModel(),
    productCompanyLink: createModel(),
    licensePrice: createModel(),
    productParticipation: createModel(),
    delinquencyPolicy: createModel(),
    comodatoPriceVersion: createModel(),
    comodatoPriceEntry: createModel(),
    productServiceLink: createModel(),
    contractItem: createModel(),
    equipmentInventory: createModel(),
    equipmentBatch: createModel(),
    equipmentRequest: createModel(),
    auditLog: createModel(),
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
      mocks.permissions.push(permission);
      return callback(mocks.tx, session);
    },
  ),
  executeSystemTransaction: vi.fn(),
  executeAuthTransaction: vi.fn(),
  executeOperatorTransaction: vi.fn(),
  newCorrelationId: vi.fn(() => 'correlation-fixed'),
}));

export const harness = {
  get tx(): FakeTx {
    return mocks.tx;
  },
  set tx(value: FakeTx) {
    mocks.tx = value;
  },
  createTx: mocks.createTx,
  permissions: mocks.permissions,
};
