import NotFoundError from '@/components/errors/not-found-error'
import { PublicPath, buildPath } from '@/lib/paths'

export default function NotFound() {
  return (
    <main>
      <NotFoundError
        title="Page not found"
        message="This address doesn't lead anywhere. It may have been mistyped or moved."
        href={buildPath({ path: PublicPath.Home })}
        action="Go to the home page"
      />
    </main>
  )
}
