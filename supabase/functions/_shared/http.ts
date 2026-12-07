// Utilidades HTTP comunes a todas las Edge Functions.

export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly code = 'error',
  ) {
    super(message)
  }
}

export const corsHeaders: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-cron-secret',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
}

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

/** Envuelve un handler: CORS, errores tipados y log sin datos personales. */
export function serve(name: string, handler: (req: Request) => Promise<Response>) {
  Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
    try {
      return await handler(req)
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message, code: e.code }, e.status)
      console.error(`[${name}]`, e instanceof Error ? e.message : 'error desconocido')
      return json({ error: 'Error interno', code: 'internal' }, 500)
    }
  })
}

export function env(name: string): string {
  const v = Deno.env.get(name)
  if (!v) throw new HttpError(503, `Falta configurar ${name} en el servidor`, 'not_configured')
  return v
}
