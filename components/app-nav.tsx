'use client'

import Logo from '@/components/ui/logo'
import UserDropdown from '@/components/user/user-dropdown'
import { PrivatePath, buildPath } from '@/lib/paths'
import { cn } from '@/lib/utils'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const home = buildPath({ path: PrivatePath.Home })
const budget = buildPath({ path: PrivatePath.Budget })
const chat = buildPath({ path: PrivatePath.Chat })

const links = [
  { name: 'Receipts', href: home },
  { name: 'Budget', href: budget },
  { name: 'Chat', href: chat },
]

export default function AppNav() {
  const pathname = usePathname()
  // A single receipt lives under /s, next to the other pages.
  const current = [budget, chat].includes(pathname) ? pathname : home

  return (
    <header className="border-b">
      <div className="mx-auto flex h-14 max-w-5xl items-center gap-3 px-4 sm:gap-5 sm:px-6">
        <Logo withText={false} />
        <nav aria-label="Main" className="flex h-full gap-1">
          {links.map(({ name, href }) => (
            <Link
              key={href}
              href={href}
              aria-current={href === current ? 'page' : undefined}
              className={cn(
                'relative flex items-center rounded-sm px-2.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
                'aria-[current]:text-foreground aria-[current]:after:absolute aria-[current]:after:inset-x-2.5 aria-[current]:after:-bottom-px aria-[current]:after:h-0.5 aria-[current]:after:bg-primary'
              )}
            >
              {name}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex">
          <UserDropdown />
        </div>
      </div>
    </header>
  )
}
