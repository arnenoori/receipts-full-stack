import { api } from '@/trpc/server'
import MonthOverview from './_components/month-overview'

const DAY = 24 * 60 * 60 * 1000

export default async function Page() {
  const month = await api.budgets.getMonth.query()

  return (
    <MonthOverview
      month={month}
      name={month.start.toLocaleString('en-US', {
        month: 'long',
        timeZone: 'UTC',
      })}
      daysLeft={Math.ceil((month.end.getTime() - Date.now()) / DAY)}
    />
  )
}
