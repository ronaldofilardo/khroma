/**
 * Diagnóstico somente leitura (F41): lista serviços vinculados a hardwares não-câmera
 * e serviços compartilhados em kits sem câmera, separando itens já faturados vs não faturados.
 * Uso: pnpm exec tsx scripts/diagnose-non-camera-services.ts
 */
import { PrismaClient } from '@prisma/client';

async function runDiagnostics() {
  const prisma = new PrismaClient();
  try {
    const childServices = await prisma.contractItem.findMany({
      where: {
        deletedAt: null,
        parentItemId: { not: null },
        parentItem: {
          is: {
            OR: [
              { isThirdPartyHardware: true, thirdPartyCategory: { not: 'CAMERA' } },
              {
                isThirdPartyHardware: false,
                product: { is: { isHardware: true, hardwareCategory: { not: 'CAMERA' } } },
              },
            ],
          },
        },
      },
      select: {
        id: true,
        organizationId: true,
        consumerAccountId: true,
        description: true,
        status: true,
        product: { select: { code: true, name: true } },
        parentItem: {
          select: {
            id: true,
            serialNumber: true,
            isThirdPartyHardware: true,
            thirdPartyCategory: true,
            product: { select: { code: true, name: true, hardwareCategory: true } },
          },
        },
        chargeItemLinks: { select: { id: true }, take: 1 },
      },
    });

    const billed = childServices.filter((row) => row.chargeItemLinks.length > 0);
    const unbilled = childServices.filter((row) => row.chargeItemLinks.length === 0);

    console.info(JSON.stringify({
      summary: {
        totalNonCameraServices: childServices.length,
        billedCount: billed.length,
        unbilledCount: unbilled.length,
      },
      billedSample: billed.slice(0, 20).map((row) => ({
        contractItemId: row.id,
        consumerAccountId: row.consumerAccountId,
        serviceCode: row.product?.code ?? null,
        parentCode: row.parentItem?.product?.code ?? 'THIRD_PARTY',
        parentCategory: row.parentItem?.thirdPartyCategory ?? row.parentItem?.product?.hardwareCategory ?? null,
      })),
      unbilledSample: unbilled.slice(0, 20).map((row) => ({
        contractItemId: row.id,
        consumerAccountId: row.consumerAccountId,
        serviceCode: row.product?.code ?? null,
        parentCode: row.parentItem?.product?.code ?? 'THIRD_PARTY',
        parentCategory: row.parentItem?.thirdPartyCategory ?? row.parentItem?.product?.hardwareCategory ?? null,
      })),
    }, null, 2));
  } finally {
    await prisma.$disconnect();
  }
}

void runDiagnostics();
