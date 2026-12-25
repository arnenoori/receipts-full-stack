import { useRef, useState } from 'react'

export type ChatMessage = { role: 'user' | 'assistant'; content: string }

/** Talk to /api/chat, which answers with plain text that arrives in pieces. */
export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string>()
  const request = useRef<AbortController>(null)

  /** Returns false when the question got no answer at all. */
  const ask = async (question: string) => {
    const history = [
      ...messages,
      { role: 'user', content: question } satisfies ChatMessage,
    ]
    const controller = new AbortController()
    request.current = controller
    setMessages(history)
    setError(undefined)
    setIsLoading(true)

    let answer = ''
    let failed = false
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: history }),
        signal: controller.signal,
      })
      if (!res.ok || !res.body) throw new Error(await res.text())

      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
      for (;;) {
        const { done, value } = await reader.read()
        if (done || controller.signal.aborted) break
        answer += value
        setMessages([...history, { role: 'assistant', content: answer }])
      }
    } catch (err) {
      // Stopping is a choice, not a failure
      if (!controller.signal.aborted) {
        failed = !answer
        // forget it, or every later question would send it along again
        if (failed) setMessages(messages)
        setError(
          (!answer && err instanceof Error && err.message) ||
            'The answer was cut off. Please ask again.'
        )
      }
    } finally {
      if (request.current === controller) setIsLoading(false)
    }
    return !failed
  }

  const stop = () => {
    request.current?.abort()
    setIsLoading(false)
  }

  const clear = () => {
    stop()
    setMessages([])
    setError(undefined)
  }

  return { messages, isLoading, error, ask, stop, clear }
}
