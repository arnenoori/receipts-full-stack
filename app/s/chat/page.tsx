'use client'

import { Button } from '@/components/ui/button'
import { useChat } from '@/lib/hooks/use-chat'
import { ArrowUpIcon, SquareIcon } from 'lucide-react'
import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from 'react'

export default function Chat() {
  const { messages, isLoading, error, ask, stop, clear } = useChat()
  const [input, setInput] = useState('')
  const box = useRef<HTMLTextAreaElement>(null)

  // Follow the answer as it grows, unless someone scrolled up to read.
  useEffect(() => {
    const { scrollHeight } = document.documentElement
    const fromBottom = scrollHeight - window.scrollY - window.innerHeight
    if (messages.at(-1)?.role === 'user' || fromBottom < 120)
      window.scrollTo({ top: scrollHeight })
  }, [messages])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const question = input.trim()
    if (!question || isLoading) return
    setInput('')
    // hand the question back so it can be tried again
    if (!(await ask(question))) setInput((typed) => typed || question)
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter also confirms a word in Japanese or Chinese; leave that alone
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      e.currentTarget.form?.requestSubmit()
    }
  }

  const isWaiting = isLoading && messages.at(-1)?.role === 'user'

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-7rem)] max-w-2xl flex-col sm:min-h-[calc(100dvh-8rem)]">
      {messages.length === 0 ? (
        <div className="flex flex-1 flex-col justify-center pb-10 text-center">
          <h1 className="text-balance text-2xl font-medium tracking-tight">
            Ask about your receipts and budget
          </h1>
        </div>
      ) : (
        <h1 className="sr-only">Chat</h1>
      )}

      <div
        role="log"
        aria-label="Conversation"
        className={messages.length > 0 ? 'flex flex-1 flex-col gap-6 pb-8' : ''}
      >
        {messages.map(({ role, content }, index) => (
          <div
            key={index}
            data-role={role}
            className={
              role === 'user'
                ? 'max-w-[85%] self-end whitespace-pre-wrap break-words rounded-lg bg-muted px-4 py-2.5'
                : 'whitespace-pre-wrap break-words leading-relaxed tabular-nums'
            }
          >
            {content}
          </div>
        ))}
        {isWaiting && (
          <p role="status" className="animate-pulse text-muted-foreground">
            Looking through your receipts
          </p>
        )}
      </div>

      <div className="sticky bottom-0 bg-background pb-4">
        {error && (
          <p role="alert" className="pb-3 text-destructive dark:text-red-400">
            {error}
          </p>
        )}
        <form
          onSubmit={handleSubmit}
          className="flex items-end gap-2 rounded-xl bg-muted p-2 pl-4 focus-within:ring-2 focus-within:ring-ring"
        >
          <textarea
            ref={box}
            aria-label="Your question"
            className="max-h-48 min-h-10 flex-1 resize-none self-center bg-transparent py-2 outline-none [field-sizing:content] placeholder:text-muted-foreground"
            placeholder="How much did I spend on groceries?"
            rows={1}
            maxLength={4000}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          {isLoading ? (
            <Button
              type="button"
              size="icon"
              variant="secondary"
              aria-label="Stop"
              className="shrink-0"
              onClick={() => {
                stop()
                box.current?.focus()
              }}
            >
              <SquareIcon className="h-3.5 w-3.5 fill-current" />
            </Button>
          ) : (
            <Button
              type="submit"
              size="icon"
              aria-label="Send"
              className="shrink-0"
              disabled={!input.trim()}
            >
              <ArrowUpIcon className="h-5 w-5" />
            </Button>
          )}
        </form>
        {messages.length > 0 && (
          <div className="flex justify-center pt-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-muted-foreground"
              onClick={() => {
                clear()
                box.current?.focus()
              }}
            >
              Clear chat
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
