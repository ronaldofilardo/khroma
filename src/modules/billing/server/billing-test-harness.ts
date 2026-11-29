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
};

type FakeTx = {
  charge: ModelMock;
  closingReport: ModelMock;
  consumerAccount: ModelMock;
  delinquencyPolicy: ModelMock;
  accessBlock: ModelMock;
  organization: ModelMock;
  operationalFeeEntry: ModelMock;
  asaasEvent: ModelMock;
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
  });
  const createTx = () => ({
    charge: createModel(),
    closingReport: createModel(),
    consumerAccount: createModel(),
    delinquencyPolicy: createModel(),
    accessBlock: createModel(),
    organization: createModel(),
    operationalFeeEntry: createModel(),
    asaasEvent: createModel(),
    auditLog: createModel(),
  });
  return {
    createTx,
    tx: createTx() as FakeTx,
    permissions: [] as string[],
    systemCalls: 0,
  };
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
  executeSystemTransaction: vi.fn(
    async (callback: (tx: unknown) => Promise<unknown>) => {
      mocks.systemCalls += 1;
      return callback(mocks.tx);
    },
  ),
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
  get systemCalls(): number {
    return mocks.systemCalls;
  },
  set systemCalls(value: number) {
    mocks.systemCalls = value;
  },
};
