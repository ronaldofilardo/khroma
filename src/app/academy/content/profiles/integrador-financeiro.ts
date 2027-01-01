import type { AcademySection } from '../types';

export const INTEGRADOR_FINANCEIRO_SECTIONS: readonly AcademySection[] = [
  {
    id: 'financeiro',
    title: 'Financeiro: pagar a Khroma e cobrar clientes (/painel/financeiro)',
    blocks: [
      {
        type: 'paragraphs',
        items: [
          'A tela tem duas abas separadas: "A Pagar à Khroma (Suporte)" e "Cobranças aos Meus Clientes".',
          'Na aba "A Pagar à Khroma (Suporte)", você vê comodato, fechamento mensal (com taxas operacionais Asaas), ativações e contestações. Parcelas de comodato vencidas são marcadas automaticamente como VENCIDA e bloqueiam o sinal dos aparelhos afetados até a quitação.',
        ],
      },
      {
        type: 'steps',
        items: [
          { title: 'Abra "Cobranças aos Meus Clientes"', description: 'No cartão "Sua conta Asaas (recebimento direto)", o dinheiro cai 100% na sua conta.' },
          { title: 'Gere a chave no Asaas', description: 'No site do Asaas, vá em Integrações → Chaves de API e crie uma chave.' },
          { title: 'Cole a chave e conecte', description: 'Cole no campo "Chave de API do Asaas" e clique em "Conectar Asaas". O aviso automático é configurado sozinho.' },
          { title: 'Teste se quiser confirmar', description: 'Clique em "Testar conexão (Pix R$ 5,00)" e pague de outra conta bancária.' },
        ],
      },
      {
        type: 'steps',
        items: [
          { title: 'Escolha cliente e mês', description: 'No bloco "Gerar link de parcela no seu Asaas", selecione "Cliente" e "Competência".' },
          { title: 'Gere e envie o link', description: 'Clique em "Gerar link Asaas", depois em "Enviar no WhatsApp" ou "Copiar mensagem".' },
          { title: 'Confira quem já pagou', description: 'Clique em "Atualizar status" para atualizar "Recebido", "Pendente" e "Em atraso".' },
        ],
      },
      {
        type: 'callout',
        tone: 'warn',
        title: 'Aviso sobre cobranças Asaas',
        text: 'Só aparecem aqui parcelas criadas pelo KHROMA. Cobranças feitas direto no site do Asaas não entram na lista. Se sua conta for de cobrança própria, peça ao seu Gestor para liberar o Asaas.',
      },
    ],
  },
  {
    id: 'equipe',
    title: 'Equipe técnica (/painel/equipe)',
    blocks: [
      {
        type: 'paragraphs',
        items: ['Cadastre técnicos para ajudar nas visitas e no check-in de localização dos clientes.'],
      },
      {
        type: 'steps',
        items: [
          { title: 'Clique em "+ Novo Funcionário Técnico"', description: 'Preencha nome completo, e-mail e uma senha de pelo menos 8 letras ou números.' },
          { title: 'Clique em "Cadastrar Funcionário"', description: 'Ele já pode entrar no painel, consultar clientes e fazer check-in GPS.' },
        ],
      },
    ],
  },
];
