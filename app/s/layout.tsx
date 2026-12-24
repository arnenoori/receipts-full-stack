import AppNav from '@/components/app-nav'
import TabNav from '@/components/ui/tab-nav'
import { TRPCReactProvider } from '@/trpc/react'
import { ClerkProvider } from '@clerk/nextjs'

// Every page here shows one person's data, so never build them ahead of time.
export const dynamic = 'force-dynamic'

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider>
      <TRPCReactProvider>
        <AppNav />
        <div className="px-20 flex flex-col gap-4">
          <TabNav
            items={[
              {
                name: 'Receipts',
                href: '/s',
              },
              {
                name: 'Budgets',
                href: '/s/budget',
              },
              {
                name: 'Chat',
                href: '/s/chat',
              },
            ]}
          />
          {children}
        </div>
      </TRPCReactProvider>
    </ClerkProvider>
  )
}
