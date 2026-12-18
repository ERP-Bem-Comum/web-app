import type { StepKind } from './gherkin.ts'
import type { ScenarioTree } from './scenario-tree.ts'

type Shape = (label: string) => string

type FlowNode = Readonly<{ shape: string; children: readonly FlowNode[] }>

type Drawing = Readonly<{ lines: readonly string[]; lastNumber: number }>

const STEP_SHAPES: Readonly<Record<StepKind, Shape>> = {
  given: (label) => `["${label}"]`,
  when: (label) => `(["${label}"])`,
  then: (label) => `[/"${label}"/]`,
}

const scenarioShape: Shape = (label) => `{{"${label}"}}`

const ENTITIES: Readonly<Record<string, string>> = {
  '#': '#35;',
  '"': '#quot;',
  '<': '#lt;',
  '>': '#gt;',
}

const escapeLabel = (text: string): string => text.replace(/[#"<>]/g, (char) => ENTITIES[char] ?? char)

const toNodes = (tree: ScenarioTree): readonly FlowNode[] => [
  ...tree.endings.map((scenario) => ({
    shape: scenarioShape(escapeLabel(`${scenario.id} · ${scenario.title}`)),
    children: [],
  })),
  ...tree.branches.map(({ step, next }) => ({
    shape: STEP_SHAPES[step.kind](escapeLabel(step.text)),
    children: toNodes(next),
  })),
]

const draw = (nodes: readonly FlowNode[], parent: number | null, start: Drawing): Drawing =>
  nodes.reduce((drawing, node) => {
    const number = drawing.lastNumber + 1
    const edge = parent === null ? [] : [`  n${String(parent)} --> n${String(number)}`]
    const lines = [...drawing.lines, `  n${String(number)}${node.shape}`, ...edge]
    return draw(node.children, number, { lines, lastNumber: number })
  }, start)

/**
 * Desenha a árvore de cenários como fluxograma Mermaid.
 *
 * @param tree - Árvore dos cenários.
 * @returns O texto do diagrama: retângulo para a situação inicial, cápsula para a ação, paralelogramo
 * para o resultado e hexágono para o cenário. A mesma árvore produz sempre o mesmo texto.
 */
export const renderFlowchart = (tree: ScenarioTree): string =>
  draw(toNodes(tree), null, { lines: ['flowchart TD'], lastNumber: 0 }).lines.join('\n')
