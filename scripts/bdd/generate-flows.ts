import { join } from 'node:path'

import { isErr } from '#shared/primitives/result.ts'

import { writeFlows } from './feature-files.ts'

const written = writeFlows(join(import.meta.dirname, '..', '..', 'specs'))

if (isErr(written)) {
  const { path, line, code } = written.error
  process.stderr.write(`${path}:${String(line)} ${code}\n`)
  process.exitCode = 1
} else {
  process.stdout.write(written.value.map((path) => `${path}\n`).join(''))
}
