import type { AcademySection } from '../types';

export const SUPORTE_APURACAO_SECTIONS: readonly AcademySection[] = [
  {
    id: 'apuracao',
    title: 'Apuração & distribuição de receitas (/painel/apuracao)',
    blocks: [
      {
        type: 'paragraphs',
        items: [
          'A tela "Fechamento por Referência e Fornecedor" agrupa repasses por período (AAAA-MM) e por empresa fornecedora ou gestor, consolidando todos os equipamentos e serviços vinculados.',
          'Filtros por estágio: Todos · Pendentes de NF · NF a validar · Prontos para pagar · Pagos.',
        ],
      },
      {
        type: 'steps',
        items: [
          {
            title: 'Gerar fechamentos do período',
            description: 'Base: licenças quitadas nos fechamentos do mês.',
          },
          {
            title: '+ Gerar Lote de Apuração (AAAA-MM)',
            description: 'Consolida as parcelas por período e ator beneficiário.',
          },
          {
            title: 'Nota Fiscal de Distribuição',
            description:
              'Valide a NF enviada pelo Gestor em /painel/extrato ("Concordar e validar NF do gestor") ou registre a "NF recebida do fornecedor" com Nº da NF e valor em R$. O sistema detecta automaticamente divergências em relação ao total apurado.',
          },
          {
            title: 'Marcar como pago e conciliar',
            description: 'Status PREVISTO → PAGO → CONCILIADO.',
          },
        ],
      },
      {
        type: 'callout',
        tone: 'trust',
        title: 'Regras de ouro',
        text: 'A taxa de R$ 2,00 fica fora da base e pertence ao SUPORTE. Participações aprovadas somam 100% da base (Gestor e Fornecedor). O integrador nunca entra na distribuição.',
      },
    ],
  },
];
