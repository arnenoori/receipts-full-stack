import Logo from '@/components/ui/logo'
import AccountLinks from './account-links'

export default function LandingNav() {
  return (
    <header className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
      <Logo />
      <nav aria-label="Account" className="-mr-3 flex items-center">
        <AccountLinks />
      </nav>
    </header>
  )
}
