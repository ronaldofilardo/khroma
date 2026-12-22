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
          'Na aba "A Pagar à Khroma (Suporte)", você vê comodato, fechamento mensal (com taxas operacionais Asaas), ativações e contestações.',
        ],
      },
      {
        type: 'steps',
        items: [
          { title: 'Abra "Cobranças aos Meus Clientes"', description: 'No cartão "Sua conta Asaas (recebimento direto)", o dinheiro cai 100% na sua conta.' },
          { title: 'Gere a chave no Asaas', description: 'No site do Asaas, vá em Integrações → Chaves de API e crie uma chave.' },
          { title: 'Cole a chave e conecte', description: 'Cole no campo "Chave de API do Asaas" e clique em "Conectar Asaas". O aviso automático de pagamento é configurado sozinho.' },
          { title: 'Teste se quiser confirmar', description: 'Clique em "Testar conexão (Pix R$ 5,00)" e pague de outra conta bancária.' },
        ],
      },
      {
        type: 'steps',
        items: [
          { title: 'Escolha cliente e mês', description: 'No bloco "Gerar link de parcela no seu Asaas", selecione "Cliente" e "Competência".' },
          { title: 'Gere o link de pagamento', description: 'Clique em "Gerar link Asaas". O cliente escolhe Pix, boleto ou cartão.' },
          { title: 'Envie para o cliente', description: 'Clique em "Enviar no WhatsApp" ou em "Copiar mensagem" para colar onde preferir.' },
          { title: 'Confira quem já pagou', description: 'Clique em "Atualizar status" para atualizar os contadores "Recebido", "Pendente" e "Em atraso".' },
        ],
      },
      {
        type: 'callout',
        tone: 'warn',
        title: 'Aviso sobre cobranças Asaas',
        text: 'Só aparecem aqui parcelas criadas pelo KHROMA. Cobranças feitas direto no site do Asaas não entram na lista. Se sua conta for de cobrança própria, peça ao seu Gestor para liberar o Asaas.',
      },
      {
        type: 'paragraphs',
        items: [
          'Na aba "A Pagar à Khroma (Suporte)", clique em informar pagamento ao pagar a 1ª licença. Se algum valor do fechamento estiver errado, abra contestação para congelar a linha.',
        ],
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
  {
    id: 'problemas-comuns',
    title: 'Deu erro ou travou? O que fazer na hora',
    blocks: [
      {
        type: 'faq',
        items: [
          { question: 'A caixa chegou, mas o aparelho não aparece para registrar GPS.', answer: 'Abra o cliente e veja o aviso azul "Equipamentos recebidos para este cliente aguardando vínculo". Clique em "Vincular agora ↓" primeiro.' },
          { question: 'Estou no subsolo e o GPS não pega sinal.', answer: 'Marque "Ambiente interno (subsolo/galpão — exige QR com GPS fraco)" e leia o QR Code da etiqueta. Sem sinal nenhum, marque "Sem sinal GPS (exige justificativa e QR/Série)".' },
          { question: 'Fiquei sem internet na casa do cliente.', answer: 'O sistema salva na fila do aparelho. Assim que voltar o sinal, abra o cliente e clique em "Sincronizar agora". Não clique em "Sair" antes disso.' },
          { question: 'O cliente pagou, mas ainda aparece "Pendente".', answer: 'Vá em Financeiro > "Cobranças aos Meus Clientes" e clique em "Atualizar status". Lembre que cobranças feitas fora do KHROMA não aparecem aqui.' },
          { question: 'Errei o CPF, CNPJ ou endereço do cliente.', answer: 'Abra o cliente, clique em "Editar dados", corrija os campos e toque em "Salvar alterações".' },
          { question: 'Por que não consigo colocar serviço no totem ou painel?', answer: 'Serviços extras só entram em câmeras. Totem e painel não recebem serviço extra. A licença CRM e a Personalização de APP valem para a conta toda.' },
        ],
      },
    ],
  },
  {
    id: 'rotas-complementares',
    title: 'Atalhos úteis do painel',
    blocks: [
      {
        type: 'cards',
        items: [
          { title: 'Central de Notificações', description: 'Veja pendências que exigem ação e avisos recentes.', href: '/painel/notificacoes', icon: 'inbox' },
          { title: 'Meus leads', description: 'Fila de contatos para atender e converter.', href: '/painel/meus-leads', icon: 'users' },
          { title: 'Clientes', description: 'Contas, equipamentos, localização e serviços.', href: '/painel/consumidores', icon: 'briefcase' },
        ],
      },
    ],
  },
];
