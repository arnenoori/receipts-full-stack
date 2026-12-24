import { Button } from '@/components/ui/button'
import { AuthPath, buildPath } from '@/lib/paths'
import Link from 'next/link'
import MoneyCloud from './money-cloud'

export default function Hero() {
  return (
    <section className="flex flex-col items-center pb-16 pt-10 text-center sm:pb-24 sm:pt-16">
      <MoneyCloud className="w-36 sm:w-44" />
      <h1 className="mt-8 max-w-3xl text-balance text-4xl font-medium tracking-tight sm:text-6xl">
        Use AI to spend your money wisely
      </h1>
      <p className="mt-5 max-w-md text-pretty text-lg text-muted-foreground">
        Take a photo of a receipt. We list what you bought and show what is left
        of this month&apos;s budget.
      </p>
      <Button asChild size="lg" className="mt-8 text-base">
        {/* someone already signed in is sent on to their receipts */}
        <Link href={buildPath({ path: AuthPath.SignUp })}>Get started</Link>
      </Button>
    </section>
  )
}
