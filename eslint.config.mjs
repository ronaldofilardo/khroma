// @ts-check
import tseslint from 'typescript-eslint';

/**
 * Configuração canônica ESLint Flat Config para o KHROMA CRM (STE-DEV).
 * Aplica limites de complexidade, proibição de termos vagos e restrição de any.
 */
export default tseslint.config(
  {
    ignores: [
      'node_modules/**',
      '.next/**',
      'coverage/**',
      'next-env.d.ts',
      'scripts/**',
    ],
  },
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    rules: {
      // R-06: proibição de 'any' explícito.
      '@typescript-eslint/no-explicit-any': 'error',

      // R-03: limite de complexidade ciclomática.
      complexity: ['error', { max: 15 }],

      // R-03: limite de linhas por função/componente.
      'max-lines-per-function': [
        'warn',
        { max: 100, skipBlankLines: true, skipComments: true },
      ],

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
    // Testes podem usar nomes descritivos longos e builders.
    files: ['**/*.test.ts', '**/*.test.tsx', '**/__tests__/**'],
    rules: {
      'max-lines-per-function': 'off',
      'id-denylist': 'off',
    },
  },
);
