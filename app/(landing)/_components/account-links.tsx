'use client'

import { Button } from '@/components/ui/button'
import { AuthPath, PrivatePath, buildPath } from '@/lib/paths'
import Link from 'next/link'
import { useSyncExternalStore } from 'react'

// Clerk keeps the time of the last sign-in in this cookie, and 0 when signed
// out. It only decides which links to show; the server checks the real session.
const isSignedIn = () => /(?:^|; )__client_uat(?:_\w+)?=[1-9]/.test(document.cookie)
const neverChanges = () => () => {}

export default function AccountLinks() {
  const signedIn = useSyncExternalStore(neverChanges, isSignedIn, () => false)

  // "Get started" below is the way to sign up, so one link is enough here.
  return (
    <Button asChild variant="ghost">
      {signedIn ? (
        <Link href={buildPath({ path: PrivatePath.Home })}>Your receipts</Link>
      ) : (
        <Link href={buildPath({ path: AuthPath.SignIn })}>Log in</Link>
      )}
    </Button>
  )
}
