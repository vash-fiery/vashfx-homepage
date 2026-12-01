import assert from 'node:assert/strict'
import test from 'node:test'
import { handleRequest } from './index.ts'

test('returns the API name for API routes', async () => {
  for (const path of ['/api/', '/api/status?source=test']) {
    const response = await handleRequest(
      new Request(`https://www.vashfx.org${path}`),
    )

    assert.equal(response.status, 200, path)
    assert.match(response.headers.get('Content-Type') ?? '', /application\/json/)
    assert.deepEqual(await response.json(), { name: 'Cloudflare' })
  }
})

test('returns an empty 404 response outside the API namespace', async () => {
  for (const path of ['/', '/api', '/apiary']) {
    const response = await handleRequest(
      new Request(`https://www.vashfx.org${path}`),
    )

    assert.equal(response.status, 404, path)
    assert.equal(await response.text(), '')
  }
})

test('answers HEAD on API routes like GET', async () => {
  const response = await handleRequest(
    new Request('https://www.vashfx.org/api/', { method: 'HEAD' }),
  )

  assert.equal(response.status, 200)
  assert.match(response.headers.get('Content-Type') ?? '', /application\/json/)
})

test('rejects other methods on API routes with 405 and an Allow header', async () => {
  for (const method of ['POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']) {
    const response = await handleRequest(
      new Request('https://www.vashfx.org/api/status', { method }),
    )

    assert.equal(response.status, 405, method)
    assert.equal(response.headers.get('Allow'), 'GET, HEAD', method)
    assert.equal(await response.text(), '', method)
  }
})

test('keeps non-API paths as an empty 404 for any method', async () => {
  for (const path of ['/', '/api', '/apiary']) {
    const response = await handleRequest(
      new Request(`https://www.vashfx.org${path}`, { method: 'POST' }),
    )

    assert.equal(response.status, 404, path)
    assert.equal(await response.text(), '')
  }
})
