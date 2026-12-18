import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Referência canônica: CRM_ACCOUNT_SERVICE_CODE ('KMC-0101') em src/modules/contracts/domain/consumer-crm.ts
async function main() {
  const crmProduct = await prisma.product.findFirst({
    where: { code: 'KMC-0101', deletedAt: null },
    select: { id: true, code: true, name: true },
  });

  if (!crmProduct) {
    console.error('Produto KMC-0101 não encontrado no catálogo.');
    process.exit(1);
  }

  const consumersWithAssets = await prisma.consumerAccount.findMany({
    where: {
      deletedAt: null,
      items: {
        some: { deletedAt: null },
      },
    },
    select: {
      id: true,
      name: true,
      organizationId: true,
      items: {
        where: { deletedAt: null, productId: crmProduct.id },
        select: { id: true },
      },
    },
  });

  let addedCount = 0;

  for (const consumer of consumersWithAssets) {
    if (consumer.items.length === 0) {
      await prisma.contractItem.create({
        data: {
          organizationId: consumer.organizationId,
          consumerAccountId: consumer.id,
          productId: crmProduct.id,
          parentItemId: null,
          description: 'Licença de Uso CRM / App Khroma',
          status: 'LIGADO',
          enabledAt: new Date(),
        },
      });
      console.info(`[Backfill] Licença CRM adicionada para o consumidor: ${consumer.name} (${consumer.id})`);
      addedCount += 1;
    }
  }

  console.info(`[Backfill] Concluído! ${addedCount} consumidor(es) atualizado(s) com a licença do CRM.`);
}

main()
  .catch((err) => {
    console.error('Erro no backfill:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
