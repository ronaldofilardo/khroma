import { prisma } from '@/lib/prisma';

export type CepCacheRecord = {
  readonly cep: string;
  readonly status: 'FOUND' | 'NO_COORDS' | 'NOT_FOUND';
  readonly latitude: number | null;
  readonly longitude: number | null;
  readonly city: string | null;
  readonly state: string | null;
  readonly expiresAt: Date;
};

export type CepUpsertInput = {
  readonly cep: string;
  readonly status: 'FOUND' | 'NO_COORDS' | 'NOT_FOUND';
  readonly latitude: number | null;
  readonly longitude: number | null;
  readonly city: string | null;
  readonly state: string | null;
  readonly provider: string;
  readonly expiresAt: Date;
};

export async function findCachedCepCoordinates(ceps: readonly string[]): Promise<CepCacheRecord[]> {
  if (ceps.length === 0) return [];
  const rows = await prisma.cepCoordinate.findMany({
    where: { cep: { in: [...ceps] } },
    select: { cep: true, status: true, latitude: true, longitude: true, city: true, state: true, expiresAt: true },
  });
  return rows.map((row) => ({
    cep: row.cep.trim(),
    status: row.status,
    latitude: row.latitude != null ? Number(row.latitude) : null,
    longitude: row.longitude != null ? Number(row.longitude) : null,
    city: row.city,
    state: row.state,
    expiresAt: row.expiresAt,
  }));
}

export async function upsertCepCoordinates(records: readonly CepUpsertInput[]): Promise<void> {
  if (records.length === 0) return;
  const now = new Date();
  await prisma.$transaction(
    records.map((rec) =>
      prisma.cepCoordinate.upsert({
        where: { cep: rec.cep },
        create: {
          cep: rec.cep, status: rec.status, latitude: rec.latitude, longitude: rec.longitude,
          city: rec.city, state: rec.state, provider: rec.provider, fetchedAt: now, expiresAt: rec.expiresAt,
        },
        update: {
          status: rec.status, latitude: rec.latitude, longitude: rec.longitude,
          city: rec.city, state: rec.state, provider: rec.provider, fetchedAt: now, expiresAt: rec.expiresAt,
        },
      }),
    ),
  );
}
