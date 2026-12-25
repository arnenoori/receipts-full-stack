import { chatTools, runChatTool } from '@/server/chat-tools'
import { AI_MODEL, explainAiError, openai } from '@/server/openai'
import { auth } from '@clerk/nextjs/server'
import type { ChatCompletionMessageParam } from 'openai/resources'
import { z } from 'zod'

// The first words can take a while when an answer needs a retry.
export const maxDuration = 60

// A question can need a few lookups, but never an endless chain of them.
const MAX_LOOKUPS = 5

const BodySchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(20_000),
      })
    )
    .min(1),
})

export async function POST(req: Request) {
  const { userId } = await auth()
  if (!userId) return new Response('Please sign in first.', { status: 401 })

  const body = BodySchema.safeParse(await req.json().catch(() => null))
  if (!body.success)
    return new Response("That question couldn't be sent.", { status: 400 })

  const messages: ChatCompletionMessageParam[] = [
    {
      role: 'system',
      content: `You answer questions about the user's own receipts, spending and budget. Amounts are in US dollars. Today is ${new Date().toDateString()}. Look numbers up with the tools and never guess them. Answer in a few plain sentences, without Markdown.`,
    },
    ...body.data.messages.slice(-20),
  ]

  const ask = (allowTools: boolean) =>
    openai.chat.completions.create(
      {
        ...AI_MODEL,
        messages,
        tools: chatTools,
        tool_choice: allowTools ? 'auto' : 'none',
        stream: true,
      },
      { signal: req.signal }
    )

  let answer: Awaited<ReturnType<typeof ask>>
  try {
    answer = await ask(true)
  } catch (error) {
    console.error('Chat failed', error)
    return new Response(explainAiError(error), { status: 502 })
  }

  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    async start(controller) {
      try {
        for (let lookups = 1; ; lookups++) {
          const calls: { id: string; name: string; arguments: string }[] = []

          for await (const chunk of answer) {
            const delta = chunk.choices[0]?.delta
            if (delta?.content) controller.enqueue(encoder.encode(delta.content))
            // a call arrives in pieces, so collect it first
            for (const part of delta?.tool_calls ?? []) {
              const call = (calls[part.index] ??= {
                id: '',
                name: '',
                arguments: '',
              })
              call.id += part.id ?? ''
              call.name += part.function?.name ?? ''
              call.arguments += part.function?.arguments ?? ''
            }
          }

          if (calls.length === 0) break

          messages.push({
            role: 'assistant',
            tool_calls: calls.map(({ id, ...fn }) => ({
              id,
              type: 'function',
              function: fn,
            })),
          })
          messages.push(
            ...(await Promise.all(
              calls.map(async (call) => ({
                role: 'tool' as const,
                tool_call_id: call.id,
                content: JSON.stringify(
                  await runChatTool(userId, call.name, call.arguments).catch(
                    (error) => {
                      console.error(`Lookup ${call.name} failed`, error)
                      return { error: 'That lookup failed' }
                    }
                  )
                ),
              }))
            ))
          )
          answer = await ask(lookups < MAX_LOOKUPS)
        }
        controller.close()
      } catch (error) {
        if (!req.signal.aborted) console.error('Chat stopped early', error)
        controller.error(error)
      }
    },
  })

  return new Response(stream, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
