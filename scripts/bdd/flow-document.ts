import { isErr, ok, type Result } from '#shared/primitives/result.ts'

import { parseFeature, type GherkinError } from './gherkin.ts'
import { renderFlowchart } from './mermaid.ts'
import { growScenarioTree } from './scenario-tree.ts'

/**
 * Converte um arquivo `.feature` num documento Markdown com o fluxograma dos cenários.
 *
 * @param fileName - Nome do arquivo de origem, citado no documento.
 * @param source - Texto do arquivo de origem.
 * @returns O documento, ou a recusa da leitura.
 */
export const renderFlowDocument = (fileName: string, source: string): Result<string, GherkinError> => {
  const feature = parseFeature(source)
  if (isErr(feature)) return feature
  const { title, scenarios } = feature.value
  return ok(
    [
      `# ${title}`,
      '',
      `Gerado de \`${fileName}\` por \`pnpm bdd:flow\`. Não editar à mão.`,
      '',
      '```mermaid',
      renderFlowchart(growScenarioTree(scenarios)),
      '```',
      '',
    ].join('\n'),
  )
}
