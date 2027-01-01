import type { AcademySection } from '../types';

export const GESTOR_EXTRATO_SECTIONS: readonly AcademySection[] = [
  {
    id: 'extrato',
    title: 'Extrato B2B & Repasse (/painel/extrato)',
    blocks: [
      {
        type: 'paragraphs',
        items: [
          'A tela "Extrato B2B & Repasse" (menu "Extrato de Repasse") exibe exclusivamente indicadores B2B: Fechamentos B2B Emitidos, Quitados, Em Atraso e Comodatos Vencidos — sem expor valores cobrados de clientes finais.',
          'Também traz o ranking B2B por integrador e a seção "Notas Fiscais de Repasse" para envio da NF e acompanhamento da validação.',
        ],
      },
      {
        type: 'steps',
        items: [
          { title: 'Informe a NF de repasse', description: 'Preencha Período (AAAA-MM), Nº da Nota Fiscal e Valor (R$) na seção "Notas Fiscais de Repasse".' },
          { title: 'Acompanhe a validação', description: 'Status: Aguardando validação → Validada pelo suporte.' },
        ],
      },
      {
        type: 'callout',
        tone: 'trust',
        text: 'Os valores de repasse são apurados pelo suporte. Você envia a NF de repasse correspondente e acompanha o status sem alterar a apuração.',
      },
    ],
  },
  {
    id: 'detalhe-integrador',
    title: 'Detalhes do integrador e aba Financeiro B2B',
    blocks: [
      {
        type: 'paragraphs',
        items: [
          'No card do integrador, clique no botão "Ver Detalhes" para abrir o painel individual com 5 abas: Saúde · Financeiro B2B · Clientes · Equipamentos · Alterações.',
        ],
      },
      {
        type: 'defgrid',
        title: 'O que mostra a aba Financeiro B2B',
        items: [
          { term: 'Fechamentos e comodatos', definition: 'Situação de fechamentos B2B, parcelas de comodato e retiradas de 30 dias da carteira.' },
          { term: 'Pipeline de 1ª licença', definition: 'Etapas operacionais (Solicitação → Boleto enviado → Pagamento informado / Vencida), sem valores cobrados dos clientes finais.' },
        ],
      },
    ],
  },
];
