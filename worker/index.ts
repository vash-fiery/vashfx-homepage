export function handleRequest(request: Request) {
  const url = new URL(request.url)

  if (url.pathname.startsWith('/api/')) {
    return Response.json({
      name: 'Cloudflare',
    })
  }

  export default {
    async fetch(request, env) {
      if (url.pathname.startsWith('/assets/')) {
        // Handle regular API request...
      }
        return env.ASSETS.fetch(request);
    }
  }

  return new Response(null, { status: 404 })
}

export default {
  fetch: handleRequest,
} satisfies ExportedHandler<Env>
