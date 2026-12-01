const API_METHODS = 'GET, HEAD'

export function handleRequest(request: Request) {
  const url = new URL(request.url)

  if (url.pathname.startsWith('/api/')) {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response(null, { status: 405, headers: { Allow: API_METHODS } })
    }

    return Response.json({
      name: 'Cloudflare',
    })
  }

  return new Response(null, { status: 404 })
}

export default {
  fetch: handleRequest,
} satisfies ExportedHandler<Env>
