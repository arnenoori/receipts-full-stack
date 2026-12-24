import LandingNav from './_components/landing-nav'

export default function LandingLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <>
      <LandingNav />
      {children}
      <footer className="mx-auto max-w-5xl px-4 sm:px-6">
        <p className="border-t py-8 text-sm text-muted-foreground">
          <a
            href="https://github.com/arnenoori/receipts-full-stack"
            className="underline-offset-4 hover:text-foreground hover:underline"
          >
            See how it is built on GitHub
          </a>
        </p>
      </footer>
    </>
  )
}
