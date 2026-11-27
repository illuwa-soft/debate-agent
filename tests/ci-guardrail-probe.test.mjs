import assert from 'node:assert/strict'
import test from 'node:test'

test('CI guardrail failure propagation probe', () => {
  assert.fail('Intentional CI failure probe; removed after verification')
})
