'use client'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import Spinner from '@/components/ui/spinner'
import { useToast } from '@/components/ui/use-toast'
import { Category, budgetColumn, categoryLabel } from '@/lib/categories'
import { cn, formatMoney, parseMoney } from '@/lib/utils'
import { api } from '@/trpc/react'
import type { RouterInputs, RouterOutputs } from '@/trpc/shared'
import { useRouter } from 'next/navigation'
import { useRef, useState, useTransition } from 'react'

type Month = RouterOutputs['budgets']['getMonth']

// The red of buttons is too dark to read as text on a dark page.
const overText = 'text-destructive dark:text-red-400'

function Bar({ spent, budget }: { spent: number; budget: number }) {
  // spending without a budget fills the bar
  const full = budget > 0 ? Math.min(1, spent / budget) : 1
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-muted">
      <div
        className={cn(
          'h-full rounded-full',
          spent > budget ? 'bg-destructive dark:bg-red-400' : 'bg-primary'
        )}
        style={{ width: `${Math.max(0, spent > 0 ? full : 0) * 100}%` }}
      />
    </div>
  )
}

export default function MonthOverview({
  month,
  name,
  daysLeft,
}: {
  month: Month
  name: string
  daysLeft: number
}) {
  const { toast } = useToast()
  const router = useRouter()

  // While editing: what is typed in each budget field, exactly as typed.
  const [draft, setDraft] = useState<Record<string, string>>()

  const [isRefreshing, startRefresh] = useTransition()
  // Set on the way out of editing, so the button takes the focus back.
  const wasEditing = useRef(false)

  const close = () => {
    wasEditing.current = true
    setDraft(undefined)
  }

  const save = api.budgets.updateBudget.useMutation({
    onSuccess: () => {
      toast({ title: 'Budget saved', variant: 'success' })
      // Both change in one step, so the old numbers never flash by.
      startRefresh(() => {
        router.refresh()
        close()
      })
    },
    onError: (err) => toast({ description: err.message, status: 'error' }),
  })

  const isSaving = save.isLoading || isRefreshing

  const budgetOf = (c: { category: Category; budget: number }) =>
    draft ? parseMoney(draft[c.category] ?? '') : c.budget

  const wrong = month.categories.filter((c) => budgetOf(c) === null)
  const budget = month.categories.reduce((sum, c) => sum + (budgetOf(c) ?? 0), 0)
  const { spent } = month
  const over = spent > budget

  // What was spent most comes first; untouched categories keep their order.
  const categories = [...month.categories].sort((a, b) => b.spent - a.spent)

  const edit = () => {
    setDraft(
      Object.fromEntries(
        month.categories.map((c) => [c.category, String(c.budget)])
      )
    )
    requestAnimationFrame(() =>
      document.getElementById(categories[0]?.category ?? '')?.focus()
    )
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const first = wrong[0]
    if (first) return document.getElementById(first.category)?.focus()
    save.mutate(
      Object.fromEntries(
        month.categories.map((c) => [budgetColumn(c.category), budgetOf(c)])
      ) as RouterInputs['budgets']['updateBudget']
    )
  }

  return (
    <form
      noValidate
      onSubmit={submit}
      className="mx-auto max-w-3xl tabular-nums"
    >
      <h1 className="text-3xl font-medium tracking-tight sm:text-4xl">
        <span className={cn(over && overText)}>
          {formatMoney(Math.abs(budget - spent))} {over ? 'over' : 'left'}
        </span>{' '}
        in {name}
      </h1>
      <p className="mb-4 mt-2 text-muted-foreground">
        {formatMoney(spent)} spent of {formatMoney(budget)}, {daysLeft}{' '}
        {daysLeft === 1 ? 'day' : 'days'} to go
      </p>
      <Bar spent={spent} budget={budget} />

      <div className="-mr-3 mt-4 flex h-9 justify-end">
        {!draft && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-muted-foreground"
            ref={(button) => {
              if (!button || !wasEditing.current) return
              wasEditing.current = false
              button.focus()
            }}
            onClick={edit}
          >
            Edit budget
          </Button>
        )}
      </div>

      <table className="w-full text-sm">
        <thead className="text-muted-foreground">
          <tr className="border-b text-right [&>th]:h-10 [&>th]:font-normal">
            <th className="text-left">Category</th>
            <th className={cn(draft && 'hidden sm:table-cell')}>Spent</th>
            <th className={cn(!draft && 'hidden sm:table-cell')}>Budget</th>
            <th className={cn(draft && 'hidden sm:table-cell')}>Left</th>
          </tr>
        </thead>
        <tbody>
          {categories.map((c) => {
            const amount = budgetOf(c)
            const isWrong = amount === null
            const left = (amount ?? 0) - c.spent
            return (
              <tr
                key={c.category}
                className={cn(
                  'h-14 whitespace-nowrap border-b text-right',
                  c.spent === 0 && !draft && 'text-muted-foreground'
                )}
              >
                <td className="w-1/2 whitespace-normal pr-4 text-left">
                  <label htmlFor={draft && c.category}>
                    {categoryLabel(c.category)}
                  </label>
                  {c.spent > 0 && (
                    <div className="mt-1.5 max-w-60">
                      <Bar spent={c.spent} budget={amount ?? 0} />
                    </div>
                  )}
                </td>
                <td className={cn(draft && 'hidden sm:table-cell')}>
                  {formatMoney(c.spent)}
                </td>
                <td className={cn('pl-4', !draft && 'hidden sm:table-cell')}>
                  {draft ? (
                    <>
                      <Input
                        id={c.category}
                        inputMode="decimal"
                        disabled={isSaving}
                        autoComplete="off"
                        className="ml-auto h-9 w-28 text-right"
                        value={draft[c.category]}
                        aria-invalid={isWrong}
                        aria-describedby={
                          isWrong ? `${c.category}-error` : undefined
                        }
                        onFocus={(e) => e.target.select()}
                        onChange={(e) =>
                          setDraft({ ...draft, [c.category]: e.target.value })
                        }
                      />
                      {isWrong && (
                        <p
                          id={`${c.category}-error`}
                          className={cn('py-1 text-xs', overText)}
                        >
                          Enter an amount, like 250
                        </p>
                      )}
                    </>
                  ) : (
                    formatMoney(c.budget)
                  )}
                </td>
                <td
                  className={cn(
                    'pl-4',
                    draft && 'hidden sm:table-cell',
                    left < 0 && overText
                  )}
                >
                  {isWrong ? '' : formatMoney(left)}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>

      {draft && (
        // stays in reach while you go down the list
        <div className="sticky bottom-0 flex justify-end gap-2 bg-background py-4">
          <Button
            type="button"
            variant="ghost"
            disabled={isSaving}
            onClick={close}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={isSaving}>
            {isSaving && <Spinner className="mr-2 h-4 w-4" />}
            {isSaving ? 'Saving' : 'Save budget'}
          </Button>
        </div>
      )}
    </form>
  )
}
