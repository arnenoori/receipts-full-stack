import { categoryLabel, Category } from '@/lib/categories'
import { receiptTotal } from '@/lib/receipt'
import { formatMoney } from '@/lib/utils'

const items: {
  printed: string
  item: string
  category: Category
  price: number
  quantity: number
}[] = [
  {
    printed: 'SOURDOUGH LOAF',
    item: 'Sourdough loaf',
    category: 'groceries',
    price: 4.99,
    quantity: 1,
  },
  {
    printed: 'OAT MILK 2 @ 3.49',
    item: 'Oat milk',
    category: 'groceries',
    price: 3.49,
    quantity: 2,
  },
  {
    printed: 'BEESWAX CANDLE',
    item: 'Beeswax candle',
    category: 'home_and_garden',
    price: 7.5,
    quantity: 1,
  },
  {
    printed: 'SALMON FILLETS',
    item: 'Salmon fillets',
    category: 'groceries',
    price: 13.27,
    quantity: 1,
  },
]

const total = formatMoney(receiptTotal(items))

/** The same receipt twice: as it was printed, and as the app lists it. */
export default function Example() {
  return (
    <figure
      className="paired-lines grid items-center gap-10 tabular-nums md:grid-cols-[17rem_minmax(0,1fr)] md:gap-14"
    >
      <figcaption className="sr-only">
        An example: a printed receipt, and the same receipt in the app
      </figcaption>

      {/* paper stays paper, also in the dark */}
      <div className="mx-auto w-full max-w-[17rem] -rotate-2 bg-[#fdfdfb] px-5 py-7 text-[13px] leading-6 text-neutral-800 shadow-[0_1px_2px_rgb(0_0_0/0.12),0_12px_32px_-8px_rgb(0_0_0/0.18)]">
        <p className="text-center font-medium">Trader Joe&apos;s</p>
        <p className="mb-4 text-center text-neutral-500">12/22/2026 17:41</p>
        {items.map(({ printed, price, quantity }, line) => (
          <p
            key={printed}
            data-line={line}
            className="-mx-2 flex justify-between px-2 transition-colors"
          >
            <span>{printed}</span>
            <span>{(price * quantity).toFixed(2)}</span>
          </p>
        ))}
        <p className="mt-3 flex justify-between border-t border-dashed border-neutral-300 pt-3 font-medium">
          <span>TOTAL</span>
          <span>{total.slice(1)}</span>
        </p>
      </div>

      <div className="-mx-2 min-w-0 text-sm">
        <div className="flex justify-between border-b px-2 pb-3">
          <div>
            <p className="text-base font-medium">Trader Joe&apos;s</p>
            <p className="text-muted-foreground">Weekly groceries</p>
          </div>
          <p className="self-end text-base font-medium">{total}</p>
        </div>
        {items.map(({ item, category, price, quantity }, line) => (
          <div
            key={item}
            data-line={line}
            className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 border-b px-2 py-3 transition-colors sm:grid-cols-[minmax(0,1fr)_10rem_5rem]"
          >
            <span className="truncate">
              {item}
              {quantity > 1 && (
                <span className="text-muted-foreground"> × {quantity}</span>
              )}
            </span>
            <span className="hidden text-muted-foreground sm:block">
              {categoryLabel(category)}
            </span>
            <span className="text-right">{formatMoney(price * quantity)}</span>
          </div>
        ))}
      </div>
    </figure>
  )
}
