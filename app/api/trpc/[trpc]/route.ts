import { fetchRequestHandler } from '@trpc/server/adapters/fetch'
import { type NextRequest } from 'next/server'

import { env } from '@/env/server'
import { appRouter } from '@/server/api/root'
import { createTRPCContext } from '@/server/api/trpc'
import { ZodError } from 'zod'

// Reading a receipt photo can take a while.
export const maxDuration = 60

/**
 * This wraps the `createTRPCContext` helper and provides the required context for the tRPC API when
 * handling a HTTP request (e.g. when you make requests from Client Components).
 */
const createContext = async (req: NextRequest) => {
  return createTRPCContext({
    headers: req.headers,
  })
}

const handler = (req: NextRequest) => {
  return fetchRequestHandler({
    endpoint: '/api/trpc',
    req,
    router: appRouter,
    createContext: () => createContext(req),
    onError: ({ path, error }) => {
      if (
        env.NODE_ENV === 'development' ||
        error.code === 'INTERNAL_SERVER_ERROR'
      ) {
        console.error(
          `❌ tRPC failed on ${path ?? '<no-path>'}: ${error.message}`,
          error.cause ?? ''
        )
      }

      if (error.cause instanceof ZodError) {
        // Returning only first zod error message to client
        error.message = JSON.parse(error.message)[0].message
      }
    },
  })
}

export { handler as GET, handler as POST }
