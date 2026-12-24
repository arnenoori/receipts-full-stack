import { env } from '@/env/server'
import OpenAI from 'openai'

/**
 * The one place that names the model. It has to accept images, function calls
 * and JSON output through Chat Completions. When it is retired, pick the
 * replacement from https://developers.openai.com/api/docs/deprecations
 */
export const AI_MODEL = {
  model: 'gpt-6-luna',
  // This model only accepts function calls here with reasoning turned off. The
  // installed types are older than the value 'none'.
  reasoning_effort: 'none' as unknown as null,
}

export const openai = new OpenAI({
  apiKey: env.OPENAI_API_KEY,
  // two tries have to fit in the 60 seconds a request may take
  timeout: 25_000,
  maxRetries: 1,
})

/** A sentence a person can act on, for any way a call to OpenAI can fail. */
export function explainAiError(error: unknown) {
  if (error instanceof OpenAI.APIConnectionTimeoutError)
    return 'That took too long. Please try again.'
  if (error instanceof OpenAI.RateLimitError)
    return 'Too many requests right now. Please try again in a minute.'
  return "The assistant isn't available right now. Please try again later."
}
