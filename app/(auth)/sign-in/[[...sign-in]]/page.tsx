import Logo from '@/components/ui/logo'
import { ClerkStyledElements } from '@/lib/clerk'
import {
  AuthPath,
  PathToSearchParamsMap,
  PrivatePath,
  buildPath,
} from '@/lib/paths'
import { SignIn } from '@clerk/nextjs'

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<PathToSearchParamsMap[typeof AuthPath.SignIn]>
}) {
  const redirectUrl =
    (await searchParams).redirect ?? buildPath({ path: PrivatePath.Home })

  return (
    <div className="w-screen h-screen flex justify-center items-center gap-14 flex flex-col">
      <Logo withText={false} className="-mt-20" size="lg" />
      <SignIn
        forceRedirectUrl={redirectUrl}
        // a new person signing in with Google is signed up on the way
        signUpForceRedirectUrl={redirectUrl}
        appearance={{
          elements: { ...ClerkStyledElements },
        }}
      />
    </div>
  )
}
