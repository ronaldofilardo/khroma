import { NextResponse } from 'next/server';
import { cepSchema } from '@/lib/cep';
import { lookupCep } from '@/lib/lookup/cep-service';

export async function GET(
  _request: Request,
  context: { params: Promise<{ cep: string }> },
) {
  const { cep } = await context.params;
  const parsed = cepSchema.safeParse(cep);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? 'CEP inválido.' },
      { status: 400 },
    );
  }

  const result = await lookupCep(parsed.data);
  if (!result) {
    return NextResponse.json(
      { ok: false, error: 'CEP não encontrado.' },
      { status: 404 },
    );
  }

  return NextResponse.json({ ok: true, data: result });
}
