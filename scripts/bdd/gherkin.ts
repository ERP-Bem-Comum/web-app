import { err, isErr, ok, type Result } from '#shared/primitives/result.ts'

/** Papel de um passo no cenário: situação inicial, ação ou resultado. */
export type StepKind = 'given' | 'when' | 'then'

/** Passo de um cenário, sem a palavra-chave. */
export type Step = Readonly<{ kind: StepKind; text: string }>

/** Cenário com os passos do contexto já incluídos no começo. */
export type Scenario = Readonly<{
  id: string
  title: string
  pending: boolean
  steps: readonly Step[]
}>

/** Funcionalidade lida de um arquivo `.feature`. */
export type Feature = Readonly<{ title: string; scenarios: readonly Scenario[] }>

/** Motivo da recusa de um arquivo `.feature`. */
export type GherkinErrorCode =
  | 'feature-title-missing'
  | 'scenario-id-missing'
  | 'scenario-id-duplicated'
  | 'step-outside-scenario'
  | 'step-without-predecessor'
  | 'line-not-recognized'

/** Recusa de um arquivo `.feature`, com a linha contada a partir de 1. */
export type GherkinError = Readonly<{ code: GherkinErrorCode; line: number }>

type Section = 'start' | 'description' | 'background' | 'scenario' | 'examples'

type Reading = Readonly<{
  section: Section
  title: string | null
  tags: readonly string[]
  background: readonly Step[]
  scenarios: readonly Scenario[]
}>

type LineOutcome = Result<Reading, GherkinErrorCode>

type LineRule = Readonly<{
  pattern: RegExp
  read: (reading: Reading, content: string) => LineOutcome
}>

const PENDING_TAG = '@pendente'
const SCENARIO_ID = /^@CT-\d+$/

const EMPTY_READING: Reading = {
  section: 'start',
  title: null,
  tags: [],
  background: [],
  scenarios: [],
}

const openScenario = (reading: Reading, title: string): LineOutcome => {
  const id = reading.tags.find((tag) => SCENARIO_ID.test(tag))
  if (id === undefined) return err('scenario-id-missing')
  if (reading.scenarios.some((scenario) => scenario.id === id)) return err('scenario-id-duplicated')
  const scenario: Scenario = {
    id,
    title,
    pending: reading.tags.includes(PENDING_TAG),
    steps: reading.background,
  }
  return ok({ ...reading, section: 'scenario', tags: [], scenarios: [...reading.scenarios, scenario] })
}

const currentSteps = (reading: Reading): readonly Step[] | null => {
  if (reading.section === 'background') return reading.background
  if (reading.section === 'scenario') return reading.scenarios.at(-1)?.steps ?? null
  return null
}

const withSteps = (reading: Reading, steps: readonly Step[]): Reading =>
  reading.section === 'background'
    ? { ...reading, background: steps }
    : {
        ...reading,
        scenarios: reading.scenarios.map((scenario, index) =>
          index === reading.scenarios.length - 1 ? { ...scenario, steps } : scenario,
        ),
      }

const appendStep =
  (kindAfter: (previous: StepKind | undefined) => StepKind | undefined): LineRule['read'] =>
  (reading, text) => {
    const steps = currentSteps(reading)
    if (steps === null) return err('step-outside-scenario')
    const kind = kindAfter(steps.at(-1)?.kind)
    return kind === undefined
      ? err('step-without-predecessor')
      : ok(withSteps(reading, [...steps, { kind, text }]))
  }

const LINE_RULES: readonly LineRule[] = [
  { pattern: /^$/, read: (reading) => ok(reading) },
  { pattern: /^#/, read: (reading) => ok(reading) },
  {
    pattern: /^Funcionalidade:\s*(.+)$/,
    read: (reading, title) => ok({ ...reading, section: 'description', title }),
  },
  { pattern: /^Contexto:$/, read: (reading) => ok({ ...reading, section: 'background' }) },
  { pattern: /^(@.+)$/, read: (reading, tags) => ok({ ...reading, tags: tags.split(/\s+/) }) },
  { pattern: /^(?:Cenário|Esquema do Cenário):\s*(.+)$/, read: openScenario },
  { pattern: /^Dad[oa]s?\s+(.+)$/, read: appendStep(() => 'given') },
  { pattern: /^Quando\s+(.+)$/, read: appendStep(() => 'when') },
  { pattern: /^Então\s+(.+)$/, read: appendStep(() => 'then') },
  { pattern: /^(?:E|Mas)\s+(.+)$/, read: appendStep((previous) => previous) },
  { pattern: /^Exemplos:$/, read: (reading) => ok({ ...reading, section: 'examples' }) },
  {
    pattern: /^\|.*\|$/,
    read: (reading) => (reading.section === 'examples' ? ok(reading) : err('line-not-recognized')),
  },
]

const readLine = (reading: Reading, line: string): LineOutcome => {
  for (const { pattern, read } of LINE_RULES) {
    const match = pattern.exec(line)
    if (match !== null) return read(reading, match[1] ?? '')
  }
  return reading.section === 'description' ? ok(reading) : err('line-not-recognized')
}

/**
 * Lê um arquivo `.feature` em português.
 *
 * @param source - Texto do arquivo.
 * @returns A funcionalidade, ou a primeira recusa com a linha em que ocorreu.
 */
export const parseFeature = (source: string): Result<Feature, GherkinError> => {
  let reading = EMPTY_READING
  for (const [index, line] of source.split(/\r?\n/).entries()) {
    const outcome = readLine(reading, line.trim())
    if (isErr(outcome)) return err({ code: outcome.error, line: index + 1 })
    reading = outcome.value
  }
  return reading.title === null
    ? err({ code: 'feature-title-missing', line: 1 })
    : ok({ title: reading.title, scenarios: reading.scenarios })
}
