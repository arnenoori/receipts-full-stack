import { Button } from '@/components/ui/button'
import Link from 'next/link'

export default function NotFoundError({
  title,
  message,
  href,
  action,
}: {
  title: string
  message: string
  href: string
  action: string
}) {
  return (
    <main className="mx-auto flex max-w-sm flex-col items-center gap-2 px-5 py-32 text-center">
      <h1 className="text-xl font-medium">{title}</h1>
      <p className="text-balance text-muted-foreground">{message}</p>
      <Button asChild className="mt-4">
        <Link href={href}>{action}</Link>
      </Button>
    </main>
  )
}
