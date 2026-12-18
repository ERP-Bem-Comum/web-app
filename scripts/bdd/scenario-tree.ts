import type { Scenario, Step } from './gherkin.ts'

/** Ramo da árvore: um passo e o que vem depois dele. */
export type ScenarioBranch = Readonly<{ step: Step; next: ScenarioTree }>

/** Árvore de prefixos dos cenários: os que terminam aqui e os ramos que continuam. */
export type ScenarioTree = Readonly<{
  endings: readonly Scenario[]
  branches: readonly ScenarioBranch[]
}>

const isSameStep = (a: Step, b: Step): boolean => a.kind === b.kind && a.text === b.text

const distinctSteps = (steps: readonly Step[]): readonly Step[] =>
  steps.filter((step, index) => steps.findIndex((other) => isSameStep(step, other)) === index)

const growFrom = (scenarios: readonly Scenario[], depth: number): ScenarioTree => {
  const paths = scenarios.flatMap((scenario) => {
    const step = scenario.steps[depth]
    return step === undefined ? [] : [{ scenario, step }]
  })
  const scenariosAfter = (step: Step): readonly Scenario[] =>
    paths.filter((path) => isSameStep(path.step, step)).map((path) => path.scenario)
  return {
    endings: scenarios.filter((scenario) => scenario.steps.length === depth),
    branches: distinctSteps(paths.map((path) => path.step)).map((step) => ({
      step,
      next: growFrom(scenariosAfter(step), depth + 1),
    })),
  }
}

/**
 * Junta os passos iguais do começo dos cenários num tronco só.
 *
 * @param scenarios - Cenários na ordem em que devem aparecer.
 * @returns A árvore, com os ramos na ordem da primeira ocorrência de cada passo.
 */
export const growScenarioTree = (scenarios: readonly Scenario[]): ScenarioTree => growFrom(scenarios, 0)
