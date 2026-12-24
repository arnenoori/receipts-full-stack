import Example from './_components/example'
import Hero from './_components/hero'

function Bar({ share }: { share: number }) {
  return (
    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
      <div
        className="h-full rounded-full bg-primary"
        style={{ width: `${share * 100}%` }}
      />
    </div>
  )
}

export default function Page() {
  return (
    <main className="mx-auto max-w-5xl px-4 pb-20 sm:px-6">
      <Hero />
      <Example />

      <section className="mt-24 grid gap-16 sm:mt-32 md:grid-cols-2 md:gap-20">
        <div>
          <h2 className="text-balance text-2xl font-medium tracking-tight">
            Know how the month is going
          </h2>
          <div className="mt-6 text-sm tabular-nums">
            <p className="text-xl font-medium">$1,309.44 left</p>
            <p className="mt-1 text-muted-foreground">
              $640.56 spent of $1,950.00, 8 days to go
            </p>
            <Bar share={640.56 / 1950} />
            <div className="mt-6 flex justify-between">
              <span>Groceries</span>
              <span>$341.28 left</span>
            </div>
            <Bar share={58.72 / 400} />
            <div className="mt-4 flex justify-between">
              <span>Home and garden</span>
              <span>$9.57 left</span>
            </div>
            <Bar share={90.43 / 100} />
          </div>
        </div>

        <div>
          <h2 className="text-balance text-2xl font-medium tracking-tight">
            Ask about your spending
          </h2>
          <div className="mt-6 flex flex-col gap-5">
            <p className="max-w-[85%] self-end rounded-lg bg-muted px-4 py-2.5">
              How much of my grocery budget is left?
            </p>
            <p className="leading-relaxed tabular-nums">
              You have $341.28 left for groceries this month. You spent $58.72
              of $400.00, at Trader Joe&apos;s and Costco.
            </p>
          </div>
        </div>
      </section>
    </main>
  )
}
