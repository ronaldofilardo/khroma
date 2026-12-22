import type { AcademySection } from '../types';

export const SUPORTE_ESTOQUE_CONFIG_SECTIONS: readonly AcademySection[] = [
  {
    id: 'distribuicao',
    title: 'Gestão de estoque & demanda (/painel/distribuicao)',
    blocks: [
      {
        type: 'paragraphs',
        items: [
          'Rastreio físico por número de série em 4 abas: "Estoque & Rastreamento", "Lotes", "Expedição & Comodato" e "Demanda & Compras".',
        ],
      },
      {
        type: 'defgrid',
        title: 'Aba Demanda & Compras e Lotes',
        items: [
          {
            term: 'Demanda Consolidada',
            definition: 'Mostra Demanda, Reservado, Disponível (livre), A caminho, Falta e Previsão (Gestores). Use "Ocultar zerados" para focar no que falta.',
          },
          {
            term: 'Pedidos ao Fornecedor',
            definition: 'Clique em "Pré-montar pedido". Depois use "Exportar CSV (sigiloso)" (sem dados de clientes), "Marcar enviado", "Cancelar" ou "Gerar lote de entrada".',
          },
          {
            term: 'Modal de lotes (produto × serial)',
            definition: 'Permite vincular cada S/N ao produto correto ao dar entrada e já respeita as reservas em ordem de chegada (FIFO).',
          },
          {
            term: 'Expedição & Comodato',
            definition: 'Despacho para distribuidores ou manual, atendimento de solicitações e filtro por status, destino e período.',
          },
        ],
      },
    ],
  },
  {
    id: 'configuracoes',
    title: 'Configurações do SUPORTE (/painel/configuracoes)',
    blocks: [
      {
        type: 'paragraphs',
        items: [
          'Acesso exclusivo do SUPORTE em 5 subabas: "Produtos & Serviços", "Empresas Fornecedoras", "Inadimplência", "Prazos do fechamento" e "Geolocalização".',
        ],
      },
      {
        type: 'defgrid',
        items: [
          {
            term: 'Produtos & Serviços',
            definition: 'Cadastre produtos, preços e repasses. Defina a categoria do hardware (CAMERA, CONECTIVIDADE, TOTEM, PAINEL, OUTRO): serviços complementares só entram em CAMERA; Personalização de APP (KMS-0101) fica no nível da conta.',
          },
          {
            term: 'Empresas Fornecedoras',
            definition: 'Criar e editar Fornecedores e adicionar produtos a cada Fornecedor.',
          },
          {
            term: 'Inadimplência & Prazos',
            definition: 'Política de inadimplência e datas de corte do fechamento ("Salvar nova vigência").',
          },
          {
            term: 'Geolocalização',
            definition: 'Ajuste os 6 parâmetros (precisão máxima 30m, raio padrão 50m, raio máximo 500m, alerta 200m, SLA 48h, fila offline 48h) e clique em "Salvar política".',
          },
        ],
      },
      {
        type: 'callout',
        tone: 'warn',
        text: 'Mudanças de preço, repasse, prazo ou política valem para operações futuras. Confira a vigência antes de salvar.',
      },
    ],
  },
];
