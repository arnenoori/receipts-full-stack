import Logo from '@/components/ui/logo'
import UserDropdown from '@/components/user/user-dropdown'

export default function AppNav() {
  return (
    <header className="flex h-20 w-full items-center justify-center">
      <div className="mx-5 flex w-full items-center px-16 py-4">
        <div className="flex flex-1 gap-2">
          <Logo />
        </div>
        <div className="hidden flex-1 justify-end gap-2 lg:flex">
          <UserDropdown />
        </div>
      </div>
    </header>
  )
}
