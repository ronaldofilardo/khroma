import type { AcademyPage } from '../types';

export const GLOSSARIO_PAGE: AcademyPage = {
  slug: 'glossario',
  kind: 'resource',
  title: 'Glossário',
  description: 'Termos do sistema KHROMA CRM explicados em linguagem simples.',
  icon: 'book',
  sections: [
    {
      id: 'operacao',
      title: 'Operação & rede',
      blocks: [
        {
          type: 'defgrid',
          items: [
            { term: 'Gestor (Master)', definition: 'Parceiro que administra uma região e sua carteira de integradores.' },
            { term: 'Integrador', definition: 'Parceiro que opera com clientes finais: capta, cadastra e atende.' },
            { term: 'Coordenador', definition: 'Profissional da equipe do gestor focado na triagem de leads da região.' },
            { term: 'Custódia', definition: 'Situação em que a carteira de um integrador fica sob tutela de um gestor titular.' },
            { term: 'Lead', definition: 'Contato capturado pela landing page, roteado por DDD até chegar ao responsável.' },
            { term: 'DDD', definition: 'Código regional usado para rotear automaticamente os leads.' },
          ],
        },
      ],
    },
    {
      id: 'financeiro',
      title: 'Financeiro & faturamento',
      blocks: [
        {
          type: 'defgrid',
          items: [
            { term: 'Comodato', definition: 'Empréstimo do equipamento ao cliente, cobrado em parcelas — não é venda.' },
            { term: 'Ativação (1ª licença)', definition: 'Primeira cobrança de licença liberada após o pagamento do boleto de ativação.' },
            { term: 'Fechamento', definition: 'Geração mensal de cobranças do período; tem status (GERADO, AGUARDANDO_PAGAMENTO, QUITADO, VENCIDO).' },
            { term: 'Contestação', definition: 'Disputa de um valor do fechamento — congela a linha até a resolução.' },
            { term: 'Apuração / Repasse', definition: 'Cálculo da distribuição de receitas gerado pelo SUPORTE por período (lote AAAA-MM).' },
            { term: 'Fornecedor', definition: 'Empresa fornecedora ou provedora de solução que recebe repasses por produto.' },
            { term: 'Inadimplência', definition: 'Cobranças vencidas; a política define prazos e efeitos sobre o fechamento.' },
          ],
        },
      ],
    },
    {
      id: 'equipamentos',
      title: 'Equipamentos & licenças',
      blocks: [
        {
          type: 'defgrid',
          items: [
            { term: 'S/N (número de série)', definition: 'Identificador único do equipamento — tudo no sistema é rastreado por ele.' },
            { term: 'Kit', definition: 'Conjunto de equipamentos solicitado de uma vez para um cliente.' },
            { term: 'RMA', definition: 'Devolução/reposição de equipamento com defeito.' },
            { term: 'Bucket', definition: 'Etapa do equipamento: em trânsito, estoque, com o integrador, etc.' },
            { term: 'Licença', definition: 'Autorização de uso vinculada ao equipamento; ativa, bloqueada ou desativada.' },
            { term: 'Sinal KHROMA', definition: 'Conector lógico da plataforma que libera ou bloqueia a imagem na conta do cliente conforme licença e comodato.' },
          ],
        },
      ],
    },
    {
      id: 'plataforma',
      title: 'Plataforma & segurança',
      blocks: [
        {
          type: 'defgrid',
          items: [
            { term: 'SUPORTE', definition: 'Papel com acesso global: leads, faturamento, estoque, compliance e auditoria.' },
            { term: 'RLS / escopo', definition: 'Isolamento de dados por organização: cada papel vê apenas sua carteira.' },
            { term: 'AuditLog', definition: 'Trilha imutável (append-only) de operações críticas, com antes → depois.' },
            { term: 'Outbox', definition: 'Fila de eventos transacionais enviados a sistemas externos.' },
            { term: 'Asaas', definition: 'Processador de pagamentos usado por integradores com fluxo de cobrança direto.' },
          ],
        },
      ],
    },
  ],
};
