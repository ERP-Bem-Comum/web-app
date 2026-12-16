import { existsSync, globSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'

import { err, isErr, ok, type Result } from '#shared/primitives/result.ts'

import { renderFlowDocument } from './flow-document.ts'
import type { GherkinError } from './gherkin.ts'

/** Arquivo `.feature` e o número da spec a que pertence. */
export type FeatureFile = Readonly<{ path: string; spec: string; source: string }>

/** Recusa de um arquivo `.feature`, com o caminho dele. */
export type FeatureFileError = GherkinError & Readonly<{ path: string }>

type Flow = Readonly<{ featurePath: string; flowPath: string; document: string }>

const flowPathOf = (featurePath: string): string => featurePath.replace(/\.feature$/, '.flow.md')

const specNumberOf = (relativePath: string): string => /^\d+/.exec(relativePath)?.[0] ?? ''

const isUpToDate = ({ flowPath, document }: Flow): boolean =>
  existsSync(flowPath) && readFileSync(flowPath, 'utf8') === document

const renderFlows = (specsDir: string): Result<readonly Flow[], FeatureFileError> => {
  const flows: Flow[] = []
  for (const { path, source } of readFeatureFiles(specsDir)) {
    const document = renderFlowDocument(basename(path), source)
    if (isErr(document)) return err({ path, ...document.error })
    flows.push({ featurePath: path, flowPath: flowPathOf(path), document: document.value })
  }
  return ok(flows)
}

/**
 * Lê os arquivos `bdd/*.feature` das specs.
 *
 * @param specsDir - Pasta das specs.
 * @returns Os arquivos em ordem de caminho.
 */
export const readFeatureFiles = (specsDir: string): readonly FeatureFile[] =>
  globSync('*/bdd/*.feature', { cwd: specsDir })
    .sort()
    .map((relativePath) => {
      const path = join(specsDir, relativePath)
      return { path, spec: specNumberOf(relativePath), source: readFileSync(path, 'utf8') }
    })

/**
 * Procura os arquivos `.feature` cujo fluxograma falta ou não corresponde ao conteúdo atual.
 *
 * @param specsDir - Pasta das specs.
 * @returns Os caminhos dos arquivos `.feature`, ou a primeira recusa de leitura.
 */
export const findOutdatedFlows = (specsDir: string): Result<readonly string[], FeatureFileError> => {
  const flows = renderFlows(specsDir)
  return isErr(flows)
    ? flows
    : ok(flows.value.filter((flow) => !isUpToDate(flow)).map((flow) => flow.featurePath))
}

/**
 * Grava o fluxograma `.flow.md` ao lado de cada arquivo `.feature`.
 *
 * @param specsDir - Pasta das specs.
 * @returns Os caminhos gravados, ou a primeira recusa de leitura, caso em que nada é gravado.
 */
export const writeFlows = (specsDir: string): Result<readonly string[], FeatureFileError> => {
  const flows = renderFlows(specsDir)
  if (isErr(flows)) return flows
  for (const { flowPath, document } of flows.value) writeFileSync(flowPath, document)
  return ok(flows.value.map((flow) => flow.flowPath))
}
