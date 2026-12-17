import type { BudgetPlansError } from '#modules/budget-plans/server/domain/errors/budget-plans.errors.ts'

/**
 * Traduz a falta de acesso para o módulo, que não separa a falha de conexão das outras falhas inesperadas.
 *
 * @param error - Por que não há acesso ao core-api.
 * @returns O erro do módulo.
 */
export const sessionAccessError = (error: 'unauthorized' | 'connectivity'): BudgetPlansError =>
  error === 'unauthorized' ? 'unauthorized' : 'unexpected'
