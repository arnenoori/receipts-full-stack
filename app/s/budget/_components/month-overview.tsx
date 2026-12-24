import { categoryLabel } from '@/lib/categories'
import { cn, formatMoney } from '@/lib/utils'
import type { RouterOutputs } from '@/trpc/shared'

type Month = RouterOutputs['budgets']['getMonth']

const DAY = 24 * 60 * 60 * 1000

/** How full the bar is, from 0 to 100. Spending without a budget fills it. */
const percent = (spent: number, budget: number) =>
  spent <= 0 ? 0 : Math.min(100, budget > 0 ? (spent / budget) * 100 : 100)

function Bar({ spent, budget }: { spent: number; budget: number }) {
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-muted">
      <div
        className={cn(
          'h-full rounded-full',
          spent > budget ? 'bg-destructive dark:bg-red-400' : 'bg-primary'
        )}
        style={{ width: `${percent(spent, budget)}%` }}
      />
    </div>
  )
}

// The red of buttons is too dark to read as text on a dark page.
const overText = 'text-destructive dark:text-red-400'

export default function MonthOverview({ month }: { month: Month }) {
  const { spent, budget } = month
  const name = month.start.toLocaleString('en-US', {
    month: 'long',
    timeZone: 'UTC',
  })
  const daysLeft = Math.ceil((month.end.getTime() - Date.now()) / DAY)

  // What was spent most comes first; untouched categories keep their order.
  const categories = [...month.categories].sort((a, b) => b.spent - a.spent)

  return (
    <div className="tabular-nums">
      <h1 className="text-3xl font-medium tracking-tight">
        <span className={cn(spent > budget && overText)}>
          {formatMoney(Math.abs(budget - spent))}{' '}
          {spent > budget ? 'over' : 'left'}
        </span>{' '}
        in {name}
      </h1>
      <p className="mb-4 mt-1 text-muted-foreground">
        {formatMoney(spent)} spent of {formatMoney(budget)}, {daysLeft}{' '}
        {daysLeft === 1 ? 'day' : 'days'} to go
      </p>
      <Bar spent={spent} budget={budget} />

      <table className="mt-10 w-full text-sm">
        <thead className="text-muted-foreground">
          <tr className="border-b text-right [&>th]:pb-2 [&>th]:font-normal">
            <th className="text-left">Category</th>
            <th>Spent</th>
            <th className="hidden sm:table-cell">Budget</th>
            <th>Left</th>
          </tr>
        </thead>
        <tbody>
          {categories.map((c) => (
            <tr
              key={c.category}
              className={cn(
                'whitespace-nowrap border-b text-right [&>td]:py-3',
                c.spent === 0 && 'text-muted-foreground'
              )}
            >
              <td className="w-1/2 whitespace-normal pr-4 text-left">
                {categoryLabel(c.category)}
                {c.spent > 0 && (
                  <div className="mt-2 max-w-60">
                    <Bar spent={c.spent} budget={c.budget} />
                  </div>
                )}
              </td>
              <td>{formatMoney(c.spent)}</td>
              <td className="hidden sm:table-cell">{formatMoney(c.budget)}</td>
              <td className={cn('pl-4', c.spent > c.budget && overText)}>
                {formatMoney(c.budget - c.spent)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
