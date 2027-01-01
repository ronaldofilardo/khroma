import type { AcademySection } from '../types';

export const SUPORTE_ESTOQUE_SECTIONS: readonly AcademySection[] = [
  {
    id: 'distribuicao',
    title: 'Gestão de estoque & demanda (/painel/distribuicao)',
    blocks: [
      {
        type: 'paragraphs',
        items: [
          'Rastreio físico por número de série em 5 abas: "Visão Consolidada" (padrão), "Estoque & Rastreamento", "Lotes", "Expedição & Comodato" e "Demanda & Compras".',
        ],
      },
      {
        type: 'defgrid',
        title: 'Principais abas e operações',
        items: [
          {
            term: 'Visão Consolidada',
            definition:
              'Aba inicial com KPIs e tabelas consolidadas de equipamentos e serviços da rede, carregadas sob demanda.',
          },
          {
            term: 'Demanda Consolidada',
            definition:
              'Mostra Demanda, Reservado, Disponível (livre), A caminho, Falta e Previsão (Gestores). Use "Ocultar zerados" para focar no que falta.',
          },
          {
            term: 'Pedidos ao Fornecedor',
            definition:
              'Clique em "Pré-montar pedido". Depois use "Exportar CSV (sigiloso)" (sem dados de clientes), "Marcar enviado", "Cancelar" ou "Gerar lote de entrada".',
          },
          {
            term: 'Modal de lotes (produto × serial)',
            definition:
              'Permite vincular cada S/N ao produto correto ao dar entrada e já respeita as reservas em ordem de chegada (FIFO).',
          },
          {
            term: 'Expedição & Comodato',
            definition:
              'Despacho para distribuidores ou manual, atendimento de solicitações e filtro por status, destino e período.',
          },
        ],
      },
    ],
  },
];
