import { parseErrorEnvelope } from '#shared/http/error-envelope.ts'
import type { HttpError } from '#shared/http/http-error.types.ts'

const ROUTER_NOT_FOUND_MESSAGE = 'Route not found'

/**
 * Diz se o core-api respondeu que a rota não existe, e não que o recurso não existe. Acontece quando a
 * versão publicada dele é anterior à rota.
 *
 * @param error - Erro da chamada.
 * @returns `true` quando o 404 veio do roteador.
 */
export const isRouteMissing = (error: HttpError): boolean =>
  error.kind === 'http' && parseErrorEnvelope(error.body)?.error.message === ROUTER_NOT_FOUND_MESSAGE

/**
 * Extrai a mensagem do core-api quando ela fala do negócio. A tela prefere esta mensagem ao próprio texto,
 * porque ela separa recusas que chegam com o mesmo status.
 *
 * @param error - Erro da chamada.
 * @returns A mensagem em português, ou `null` quando não há ou quando a rota não existe.
 */
export const domainMessage = (error: HttpError): string | null => {
  if (error.kind !== 'http' || isRouteMissing(error)) return null
  return parseErrorEnvelope(error.body)?.error.message ?? null
}
