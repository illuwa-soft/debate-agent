import assert from 'node:assert/strict'
import test from 'node:test'
import { parse, TYPE } from '@formatjs/icu-messageformat-parser'
import { resources } from '../app/i18n/resources.server.ts'

function placeholders(message) {
  const argumentsFound = new Set()
  function visit(elements) {
    for (const element of elements) {
      if (
        [
          TYPE.argument,
          TYPE.number,
          TYPE.date,
          TYPE.time,
          TYPE.select,
          TYPE.plural,
        ].includes(element.type)
      ) {
        argumentsFound.add(`${element.value}:${element.type}`)
      }
      if ('options' in element) {
        for (const option of Object.values(element.options)) visit(option.value)
      }
      if ('children' in element) visit(element.children)
    }
  }
  visit(parse(message))
  return [...argumentsFound].sort()
}

test('every translated message preserves Korean ICU argument names and formats', () => {
  function compare(source, translation, path) {
    for (const [key, message] of Object.entries(source)) {
      const label = `${path}.${key}`
      if (typeof message === 'string') {
        assert.deepEqual(
          placeholders(translation[key]),
          placeholders(message),
          label,
        )
      } else {
        compare(message, translation[key], label)
      }
    }
  }
  for (const locale of ['en', 'ja', 'zh-Hant', 'zh-Hans']) {
    compare(resources.ko.translation, resources[locale].translation, locale)
  }
})
