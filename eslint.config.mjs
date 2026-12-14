// @ts-check
import nextPlugin from '@next/eslint-plugin-next';
import tseslint from 'typescript-eslint';

/**
 * Configuração canônica ESLint Flat Config para o KHROMA CRM (STE-DEV 3.4.1).
 * Aplica limites de complexidade, limite de linhas por arquivo e por função,
 * proibição de termos vagos e restrição de any.
 *
 * R-03: limite padrão de 100 linhas significativas por arquivo, com limites
 * específicos por tipo (STE-DEV 3.4.1): ações de servidor 80, repositórios 150,
 * regras de domínio 60, index.ts 15 e arquivos de teste 120.
 *
 * @param {number} max limite de linhas significativas
 * @returns {['error', { max: number, skipBlankLines: true, skipComments: true }]}
 */
const limiteLinhas = (max) => [
  'error',
  { max, skipBlankLines: true, skipComments: true },
];

/**
 * R-15/R-03: testes lineares. Ciclomática ≤ 5 e sem estruturas de decisão
 * (if, switch, laços). O ternário continua permitido e é contado pela
 * complexidade ciclomática.
 * @type {import('eslint').Linter.Config['rules']}
 */
const linearidadeTeste = {
  complexity: ['error', { max: 5 }],
  'no-restricted-syntax': [
    'error',
    { selector: 'IfStatement', message: 'Teste deve ser linear: extraia o caso para um teste separado.' },
    { selector: 'SwitchStatement', message: 'Teste deve ser linear: um comportamento por teste.' },
    { selector: 'ForStatement', message: 'Teste deve ser linear: sem laços.' },
    { selector: 'ForInStatement', message: 'Teste deve ser linear: sem laços.' },
    { selector: 'ForOfStatement', message: 'Teste deve ser linear: sem laços.' },
    { selector: 'WhileStatement', message: 'Teste deve ser linear: sem laços.' },
    { selector: 'DoWhileStatement', message: 'Teste deve ser linear: sem laços.' },
  ],
};

export default tseslint.config(
  {
    ignores: [
      'node_modules/**',
      '.next/**',
      'coverage/**',
      'next-env.d.ts',
    ],
  },
  ...tseslint.configs.recommended,
  nextPlugin.flatConfig.coreWebVitals,
  {
    files: ['**/*.{ts,tsx}'],
    rules: {
      // R-06: proibição de 'any' explícito.
      '@typescript-eslint/no-explicit-any': 'error',

      // R-03: limite de complexidade ciclomática.
      complexity: ['error', { max: 15 }],

      // R-03: limite de linhas por arquivo (STE-DEV 3.4.1).
      'max-lines': limiteLinhas(100),

      // R-03: limite de linhas por função/componente.
      'max-lines-per-function': limiteLinhas(100),

      // R-08: console estruturado apenas via logger.
      'no-console': ['error', { allow: ['warn', 'error', 'info'] }],

      // R-29: proibição de diálogos nativos do navegador.
      'no-alert': 'error',

      // R-02 e R-23: identificadores vagos proibidos.
      'id-denylist': [
        'error',
        'info',
        'item',
        'thing',
        'temp',
        'tmp',
        'doAction',
        'handleData',
        'processData',
        'manageData',
        'helper',
        'helpers',
        'utils',
      ],

      // Comprimento mínimo para evitar abreviações crípticas.
      'id-length': ['error', { min: 2, exceptions: ['x', 'y', 'z', '_'] }],

      // R-06: sem 'any' implícito em fronteiras.
      '@typescript-eslint/no-unsafe-assignment': 'off',
    },
  },
  {
    // R-03: ações de servidor (STE-DEV 3.4.1).
    files: ['**/server/*-action.ts'],
    rules: { 'max-lines': limiteLinhas(80) },
  },
  {
    // R-03: repositórios (STE-DEV 3.4.1).
    files: ['**/*-repository.ts'],
    rules: { 'max-lines': limiteLinhas(150) },
  },
  {
    // R-03: regras de domínio puras (STE-DEV 3.4.1).
    files: ['**/domain/*.ts'],
    ignores: ['**/*.test.ts'],
    rules: { 'max-lines': limiteLinhas(60) },
  },
  {
    // R-03: barrel index (STE-DEV 3.4.1).
    files: ['**/index.ts'],
    rules: { 'max-lines': limiteLinhas(15) },
  },
  {
    // R-15/R-03: testes lineares e com teto de 120 linhas significativas.
    files: ['**/*.test.ts', '**/*.test.tsx', '**/__tests__/**'],
    rules: {
      ...linearidadeTeste,
      'max-lines': limiteLinhas(120),
      'max-lines-per-function': 'off',
      'id-denylist': 'off',
    },
  },
);
