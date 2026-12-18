/** Linha de uma tabela de exemplos, com o valor de cada coluna. */
export type ExampleRow = Readonly<Record<string, string>>

const SCENARIO_TITLE = /^(?:Cenário|Esquema do Cenário):(.+)$/
const TABLE_LINE = /^\|.*\|$/

const cellsOf = (line: string): readonly string[] =>
  line
    .slice(1, -1)
    .split('|')
    .map((cell) => cell.trim())

const rowOf = (columns: readonly string[], cells: readonly string[]): ExampleRow =>
  Object.fromEntries(columns.map((column, index) => [column, cells[index] ?? '']))

/**
 * Lê as tabelas de exemplos de um arquivo `.feature` em português.
 *
 * @param source - Texto do arquivo.
 * @returns As linhas de exemplo pelo título do cenário, na ordem do arquivo. O cenário sem tabela
 * aparece sem linhas.
 */
export const readScenarioExamples = (source: string): ReadonlyMap<string, readonly ExampleRow[]> => {
  const examples = new Map<string, ExampleRow[]>()
  let rows: ExampleRow[] = []
  let columns: readonly string[] | null = null

  for (const line of source.split(/\r?\n/).map((text) => text.trim())) {
    const title = SCENARIO_TITLE.exec(line)?.[1]?.trim()
    if (title !== undefined) {
      rows = []
      examples.set(title, rows)
    } else if (line.startsWith('Exemplos:')) {
      columns = null
    } else if (TABLE_LINE.test(line)) {
      if (columns === null) columns = cellsOf(line)
      else rows.push(rowOf(columns, cellsOf(line)))
    }
  }
  return examples
}
