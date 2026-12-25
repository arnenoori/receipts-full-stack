import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { api } from '@/trpc/server'
import BudgetForm from './_components/budget-form'
import MonthOverview from './_components/month-overview'

export default async function Page() {
  const month = await api.budgets.getMonth.query()

  return (
    <Tabs defaultValue="month" className="mx-auto w-full max-w-3xl pb-16">
      <TabsList>
        <TabsTrigger value="month">This month</TabsTrigger>
        <TabsTrigger value="update">Update your budget</TabsTrigger>
      </TabsList>
      <TabsContent value="month" className="mt-8">
        <MonthOverview month={month} />
      </TabsContent>
      <TabsContent value="update">
        <BudgetForm categories={month.categories} />
      </TabsContent>
    </Tabs>
  )
}
