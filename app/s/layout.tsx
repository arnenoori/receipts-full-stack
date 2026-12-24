import AppNav from '@/components/app-nav'
import { TRPCReactProvider } from '@/trpc/react'
import { ClerkProvider } from '@clerk/nextjs'

// Every page here shows one person's data, so never build them ahead of time.
export const dynamic = 'force-dynamic'

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider>
      <TRPCReactProvider>
        <AppNav />
        <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </main>
      </TRPCReactProvider>
    </ClerkProvider>
  )
}
