import { describe, it } from 'node:test'

import { RuleTester } from 'eslint'

import { tsdocOnly } from '../../../scripts/eslint/tsdoc-only.ts'

RuleTester.describe = describe
RuleTester.it = it

const refused = (code: string): RuleTester.InvalidTestCase => ({
  code,
  errors: [{ messageId: 'proseComment' }],
})

new RuleTester().run('tsdoc-only', tsdocOnly, {
  valid: [
    '/** Soma dois números. */\nexport const add = (a, b) => a + b',
    '/* eslint-disable no-console */\nconst a = 1',
    '// eslint-disable-next-line no-console\nconst a = 1',
    '// @ts-expect-error\nconst a = 1',
    "const url = 'https://exemplo'",
  ],
  invalid: [
    refused('// explica o código\nconst a = 1'),
    refused('/* explica o código */\nconst a = 1'),
    refused('const a = 1 // explica'),
  ],
})
