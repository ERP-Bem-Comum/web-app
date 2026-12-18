import type { Scenario } from './gherkin.ts'

/** Cenário de uma spec, identificada pelo número. */
export type SpecScenario = Readonly<{ spec: string }> & Pick<Scenario, 'id' | 'pending'>

/** Diferenças entre os cenários e os testes, cada uma no formato `135 @CT-001`. */
export type CoverageGaps = Readonly<{
  uncovered: readonly string[]
  stalePending: readonly string[]
  duplicated: readonly string[]
}>

const TEST_TITLE_KEY = /\b(?:it|test|describe)\(\s*['"`]\[(\d+ @CT-\d+)\]/g

const keyOf = (scenario: SpecScenario): string => `${scenario.spec} ${scenario.id}`

const testedKeys = (testSources: readonly string[]): ReadonlySet<string> =>
  new Set(
    testSources.flatMap((source) => Array.from(source.matchAll(TEST_TITLE_KEY), (match) => match[1] ?? '')),
  )

const repeated = (keys: readonly string[]): readonly string[] => [
  ...new Set(keys.filter((key, index) => keys.indexOf(key) !== index)),
]

/**
 * Compara os cenários com os testes que declaram o identificador no título, como em
 * `it('[135 @CT-001] ...')`.
 *
 * @param scenarios - Cenários de todas as specs.
 * @param testSources - Código dos arquivos de teste.
 * @returns Os cenários sem teste, os marcados com `@pendente` que já têm teste e os identificadores
 * repetidos na mesma spec.
 */
export const findCoverageGaps = (
  scenarios: readonly SpecScenario[],
  testSources: readonly string[],
): CoverageGaps => {
  const tested = testedKeys(testSources)
  const isTested = (scenario: SpecScenario): boolean => tested.has(keyOf(scenario))
  return {
    uncovered: scenarios.filter((scenario) => !scenario.pending && !isTested(scenario)).map(keyOf),
    stalePending: scenarios.filter((scenario) => scenario.pending && isTested(scenario)).map(keyOf),
    duplicated: repeated(scenarios.map(keyOf)),
  }
}
