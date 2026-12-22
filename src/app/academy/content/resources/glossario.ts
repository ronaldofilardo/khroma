import type { AcademyPage } from '../types';
import { GLOSSARIO_EXTRA_SECTIONS } from './glossario-termos';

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
            { term: 'Gestor', definition: 'Parceiro que administra uma região e sua carteira de integradores.' },
            { term: 'Integrador', definition: 'Parceiro que atende clientes finais: cadastra, instala e acompanha cobranças.' },
            { term: 'Coordenador', definition: 'Profissional da equipe do gestor focado na triagem e acompanhamento de leads da região.' },
            { term: 'Custódia', definition: 'Situação em que a carteira de um integrador fica sob cuidado de um gestor titular.' },
            { term: 'Lead', definition: 'Contato de cliente interessado, roteado por DDD até o responsável.' },
            { term: 'Cliente', definition: 'Condomínio ou empresa final atendida pelo integrador.' },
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
            { term: 'Comodato', definition: 'Empréstimo do equipamento ao cliente, pago em parcelas — não é venda.' },
            { term: 'Ativação (1ª licença)', definition: 'Primeira cobrança de licença liberada após o pagamento do boleto inicial.' },
            { term: 'Fechamento', definition: 'Resumo mensal das cobranças do período (GERADO, AGUARDANDO_PAGAMENTO, QUITADO, VENCIDO).' },
            { term: 'Contestação', definition: 'Pedido de revisão de um valor do fechamento — congela a linha até a resposta.' },
            { term: 'Apuração / Repasse', definition: 'Cálculo da distribuição de receitas gerado pelo SUPORTE por mês.' },
            { term: 'Fornecedor', definition: 'Empresa fornecedora ou provedora que recebe repasses por produto.' },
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
            { term: 'S/N (número de série)', definition: 'Código único na etiqueta do aparelho — tudo é rastreado por ele.' },
            { term: 'Kit', definition: 'Conjunto de equipamentos e serviços montado para um cliente.' },
            { term: 'RMA', definition: 'Troca ou conserto de equipamento com defeito.' },
            { term: 'Licença', definition: 'Autorização de uso ligada ao equipamento ou à conta do cliente.' },
            { term: 'Sinal KHROMA', definition: 'Sinal lógico que libera ou bloqueia o serviço conforme licença, comodato e localização.' },
          ],
        },
      ],
    },
    ...GLOSSARIO_EXTRA_SECTIONS,
  ],
};
