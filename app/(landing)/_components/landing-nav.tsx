import AccountLinks from './account-links'

import Logo from '@/components/ui/logo'

export default function LandingNav() {
  return (
    <header className="flex h-20 w-full items-center justify-center">
      <div className="mx-5 flex w-full items-center px-16 py-4">
        <div className="flex flex-1 gap-2">
          <Logo />
        </div>
        <div className="hidden flex-1 justify-end gap-2 lg:flex">
          <AccountLinks />
        </div>
      </div>
    </header>
  )
}
