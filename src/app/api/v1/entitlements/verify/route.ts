import { NextResponse } from 'next/server';
import { z } from 'zod';
import { executeSystemTransaction } from '@/server/tenant-transaction';
import { isXeqmateApiAuthorized } from '@/modules/equipment/server/entitlement-signature';
import { verifyRealEntitlement } from '@/modules/equipment/server/entitlement-verify-service';

const querySchema = z
  .object({
    serial: z.string().trim().min(1).max(100).optional(),
    contractItemId: z.string().uuid().optional(),
  })
  .refine((data) => Boolean(data.serial || data.contractItemId), {
    message: 'Informe serial ou contractItemId.',
  });

export async function GET(request: Request): Promise<NextResponse> {
  const tokenHeader = request.headers.get('x-xeqmate-token');
  if (!isXeqmateApiAuthorized(tokenHeader)) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const url = new URL(request.url);
  const parsed = querySchema.safeParse({
    serial: url.searchParams.get('serial') ?? undefined,
    contractItemId: url.searchParams.get('contractItemId') ?? undefined,
  });
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'validation_error', details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const result = await executeSystemTransaction(async (tx) => {
    return verifyRealEntitlement(tx, {
      serialNumber: parsed.data.serial,
      contractItemId: parsed.data.contractItemId,
    });
  });

  return NextResponse.json(result, {
    status: 200,
    headers: { 'Cache-Control': 'no-store' },
  });
}
