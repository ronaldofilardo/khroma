import { scopeFromRole, type Session } from '@/server/session';
import { vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  revalidatePath: vi.fn(),
  authenticateRequest: vi.fn(),
  tryAuthenticateRequest: vi.fn(),
  createCompany: vi.fn(),
  updateCompany: vi.fn(),
  createFullProduct: vi.fn(),
  updateFullProduct: vi.fn(),
  createLicensePrice: vi.fn(),
  createDelinquencyPolicy: vi.fn(),
  approveParticipation: vi.fn(),
  createParticipation: vi.fn(),
  updateParticipation: vi.fn(),
  createProductLink: vi.fn(),
  endProductLink: vi.fn(),
}));

vi.mock('next/cache', () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock('@/server/authenticate', () => ({
  authenticateRequest: mocks.authenticateRequest,
  tryAuthenticateRequest: mocks.tryAuthenticateRequest,
}));
vi.mock('@/modules/catalog/server/company-create-service', () => ({
  createCompany: mocks.createCompany,
}));
vi.mock('@/modules/catalog/server/company-update-service', () => ({
  updateCompany: mocks.updateCompany,
}));
vi.mock('@/modules/catalog/server/product-full-create-service', () => ({
  createFullProduct: mocks.createFullProduct,
}));
vi.mock('@/modules/catalog/server/product-full-update-service', () => ({
  updateFullProduct: mocks.updateFullProduct,
}));
vi.mock('@/modules/catalog/server/license-price-service', () => ({
  createLicensePrice: mocks.createLicensePrice,
}));
vi.mock('@/modules/catalog/server/delinquency-policy-service', () => ({
  createDelinquencyPolicy: mocks.createDelinquencyPolicy,
}));
vi.mock('@/modules/catalog/server/participation-create-service', () => ({
  createParticipation: mocks.createParticipation,
}));
vi.mock('@/modules/catalog/server/participation-approval-service', () => ({
  approveParticipation: mocks.approveParticipation,
}));
vi.mock('@/modules/catalog/server/participation-update-service', () => ({
  updateParticipation: mocks.updateParticipation,
}));
vi.mock('@/modules/catalog/server/product-link-create-service', () => ({
  createProductLink: mocks.createProductLink,
}));
vi.mock('@/modules/catalog/server/product-link-end-service', () => ({
  endProductLink: mocks.endProductLink,
}));

export const SESSION: Session = {
  sessionId: 'session-test',
  userId: 'actor-1',
  organizationId: 'org-1',
  role: 'SUPORTE',
  scope: scopeFromRole('SUPORTE'),
  email: 'teste@khroma.app',
  expiresAt: new Date('2027-01-01T00:00:00.000Z'),
};

type FormEntries = Readonly<Record<string, string | readonly string[]>>;

export function buildForm(entries: FormEntries): FormData {
  const formData = new FormData();
  for (const [key, value] of Object.entries(entries)) {
    if (typeof value === 'string') {
      formData.set(key, value);
    } else {
      for (const entry of value) formData.append(key, entry);
    }
  }
  return formData;
}

export function resetActionMocks(): void {
  vi.clearAllMocks();
  mocks.authenticateRequest.mockResolvedValue(SESSION);
}
