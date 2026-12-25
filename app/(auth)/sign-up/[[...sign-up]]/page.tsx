import Logo from '@/components/ui/logo'
import { ClerkStyledElements } from '@/lib/clerk'
import {
  AuthPath,
  PathToSearchParamsMap,
  PrivatePath,
  buildPath,
} from '@/lib/paths'
import { SignUp } from '@clerk/nextjs'

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<PathToSearchParamsMap[typeof AuthPath.SignUp]>
}) {
  const redirectUrl =
    (await searchParams).redirect ?? buildPath({ path: PrivatePath.Home })

  return (
    <div className="w-screen h-screen flex justify-center items-center gap-14 flex flex-col">
      <Logo withText={false} className="-mt-20" size="lg" />
      <SignUp
        forceRedirectUrl={redirectUrl}
        signInForceRedirectUrl={redirectUrl}
        appearance={{
          elements: ClerkStyledElements,
        }}
      />
    </div>
  )
}
