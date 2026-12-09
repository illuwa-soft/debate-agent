import assert from 'node:assert/strict'
import test from 'node:test'
import {
  isMaintenance,
  maintenanceApiResponse,
} from '../workers/maintenance/maintenance.ts'

test('the service stays open unless MAINTENANCE_MODE is exactly on', () => {
  for (const mode of [undefined, '', 'off', 'ON', 'true'])
    assert.equal(isMaintenance(mode), false)
  assert.equal(isMaintenance('on'), true)
})

test('consultation calls get an uncached 503 instead of reaching a model', async () => {
  const response = maintenanceApiResponse()
  assert.equal(response.status, 503)
  assert.equal(response.headers.get('Cache-Control'), 'no-store')
  assert.deepEqual(await response.json(), {
    error: { code: 'maintenance', message: 'maintenance' },
  })
})
