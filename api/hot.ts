/**
 * Vercel Function: public hot-list endpoint.
 *
 * The response is cached by Vercel's CDN for five minutes. The first request
 * after expiry refreshes the upstream sources; visitors inside the cache window
 * only read the cached response.
 */
import { getHotData } from '../server/sources.js'

const CACHE_SECONDS = 5 * 60
const STALE_SECONDS = 60

function cacheHeaders(): HeadersInit {
  return {
    'Cache-Control': `public, max-age=0, s-maxage=${CACHE_SECONDS}, stale-while-revalidate=${STALE_SECONDS}`,
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
  }
}

async function handle(request: Request): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return Response.json(
      { error: 'method not allowed' },
      { status: 405, headers: { Allow: 'GET, HEAD', 'Cache-Control': 'no-store' } }
    )
  }

  // Keep a single canonical CDN cache key and reject query-string cache busting.
  if (new URL(request.url).search) {
    return Response.json(
      { error: 'query parameters are not supported' },
      { status: 400, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } }
    )
  }

  try {
    const data = await getHotData(false)
    if (request.method === 'HEAD') return new Response(null, { status: 200, headers: cacheHeaders() })
    return new Response(JSON.stringify(data), { status: 200, headers: cacheHeaders() })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'aggregate failed'
    return Response.json(
      { error: message },
      { status: 503, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } }
    )
  }
}

export default { fetch: handle }
