import type { AcademySection } from '../types';

export const SUPORTE_SETUP_SECTIONS: readonly AcademySection[] = [
  {
    id: 'configuracoes',
    title: 'Setup do SUPORTE (/painel/configuracoes)',
    blocks: [
      {
        type: 'paragraphs',
        items: [
          'Acesso exclusivo do SUPORTE pelo menu lateral "Setup", organizado em 6 subabas: "Produtos & Serviços", "Empresas Fornecedoras", "Inadimplência", "Prazos do fechamento", "Geolocalização" e "Usuários".',
        ],
      },
      {
        type: 'defgrid',
        items: [
          {
            term: 'Produtos & Serviços',
            definition:
              'Cadastre produtos, preços e repasses. Defina a categoria do hardware (CAMERA, CONECTIVIDADE, TOTEM, PAINEL, OUTRO): serviços complementares só entram em CAMERA; Personalização de APP (KMS-0101) fica no nível da conta.',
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
            definition:
              'Ajuste os 6 parâmetros (precisão máxima 30m, raio padrão 50m, raio máximo 500m, alerta 200m, SLA 48h, fila offline 48h) e clique em "Salvar política".',
          },
          {
            term: 'Usuários',
            definition:
              'Consulta contas de todas as organizações (CPF cifrado/mascarado) com busca por nome, e-mail, CPF ou organização. Use "+ Novo usuário" para criar acessos SUPORTE e PROCESSADOR (senha inicial mín. 12 caracteres).',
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
