import { NextResponse } from 'next/server';
import { cnpjSchema } from '@/lib/cnpj';
import { lookupCnpj } from '@/lib/lookup/cnpj-service';

export async function GET(
  _request: Request,
  context: { params: Promise<{ cnpj: string }> },
) {
  const { cnpj } = await context.params;
  const parsed = cnpjSchema.safeParse(cnpj);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? 'CNPJ inválido.' },
      { status: 400 },
    );
  }

  const result = await lookupCnpj(parsed.data);
  if (!result) {
    return NextResponse.json(
      { ok: false, error: 'CNPJ não encontrado.' },
      { status: 404 },
    );
  }

  return NextResponse.json({ ok: true, data: result });
}
