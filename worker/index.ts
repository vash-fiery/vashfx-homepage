export function handleRequest(request: Request) {
  const url = new URL(request.url)

  if (url.pathname.startsWith('/api/')) {
    return Response.json({
      name: 'Cloudflare',
    })
  }

  // export default {
    async fetch(request, env) {
      if (url.pathname.startsWith('/assets/')) {
        for (const path of ['/assets/']) {
          const response = await handleRequest(new Request(`https://assets.vashfx.org${path}`),)
        }
      }
        return env.ASSETS.fetch(request);
    }
  // }

  return new Response(null, { status: 404 })
}

export default {
  fetch: handleRequest,
} satisfies ExportedHandler<Env>
