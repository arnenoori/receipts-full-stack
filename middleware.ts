import {
  AuthPath,
  Path,
  PermissionsMap,
  PrivatePath,
  buildPath,
  getPermissions,
} from '@/lib/paths'
import { authMiddleware } from '@clerk/nextjs'
import { NextRequest, NextResponse } from 'next/server'
import { pathToRegexp } from 'path-to-regexp'

const redirectToPath = (path: string, base: string): NextResponse => {
  const url = new URL(path, base)
  return NextResponse.redirect(url)
}

// Unlisted paths stay closed: send them to an address that has no page, so
// Next answers with app/not-found.tsx and a real 404 status.
const showNotFound = (req: NextRequest): NextResponse => {
  return NextResponse.rewrite(new URL('/not-found', req.url))
}

const redirectToApp = (req: NextRequest): NextResponse => {
  const home = buildPath({
    path: PrivatePath.Home,
  })

  return redirectToPath(home, req.url)
}

export default authMiddleware({
  // Clerk skips addresses that look like a file unless told otherwise. The
  // matcher below already leaves real files out, and a receipt address with a
  // dot in it still needs a login.
  ignoredRoutes: ['/_next(.*)'],
  afterAuth: async (auth, req) => {
    const pathname = req.nextUrl.pathname

    const matchingPath = (Object.keys(PermissionsMap) as Path[]).find(
      (path) => {
        const re = pathToRegexp(path)
        const match = re.exec(pathname)

        if (!match) {
          return false
        }

        return true
      }
    )

    if (!matchingPath) {
      return showNotFound(req)
    }

    const permissions = getPermissions(matchingPath)
    const isLoggedIn = auth.userId

    if (!isLoggedIn && permissions.authState === 'logged-in') {
      // if the user is not logged in and the path requires them to be logged in
      // redirect them to the sign in page
      return redirectToPath(
        buildPath({
          path: AuthPath.SignIn,
          searchParams: { redirect: new URL(req.url).pathname },
        }),
        req.url
      )
    } else if (isLoggedIn && permissions.authState === 'logged-out') {
      // if the user is logged in and the path requires them to be logged out
      // take them to their receipts
      return redirectToApp(req)
    }

    return NextResponse.next()
  },
})

export const config = {
  // The home page (an empty path after the slash) is left out: it needs no
  // login, and Clerk would otherwise answer first-time visitors with a blank
  // page and search engines with an error. The first entry also skips anything
  // that looks like a file, so list /s again: a receipt address with a dot in
  // it still needs a login.
  matcher: [
    '/((?!$|.+\\.[\\w]+$|_next).*)',
    '/s/(.*)',
    '/(api|trpc)(.*)',
  ],
}
