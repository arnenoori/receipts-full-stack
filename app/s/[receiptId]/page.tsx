import { UNKNOWN_MERCHANT } from '@/lib/receipt'
import { formatDateToLocal } from '@/lib/utils'
import { api } from '@/trpc/server'
import { isNotFoundError } from '@/trpc/shared'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import ReceiptForm from './_components/receipt-form'

export default async function ReceiptPage({
  params,
}: {
  params: Promise<{ receiptId: string }>
}) {
  const receipt = await api.receipts.getReceiptById
    .query(await params)
    .catch((err) => {
      if (isNotFoundError(err)) notFound()
      throw err
    })

  return (
    <div className="grid gap-8 pb-16 pt-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-12">
      <a
        href={receipt.imageUrl}
        target="_blank"
        rel="noreferrer"
        aria-label="Open the photo in a new tab"
        className="justify-self-center lg:sticky lg:top-6 lg:self-start"
      >
        <Image
          alt={`Photo of the receipt, added ${formatDateToLocal(receipt.createdAt)}`}
          src={receipt.imageUrl}
          // Only a first guess: the browser uses the photo's own shape.
          width={900}
          height={1200}
          sizes="(min-width: 1024px) 40vw, 90vw"
          priority
          className="h-auto max-h-[45vh] w-auto max-w-full rounded-md outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10 lg:max-h-[85vh]"
        />
      </a>
      <ReceiptForm
        receiptId={receipt.id}
        version={receipt.updatedAt}
        values={{
          merchant:
            receipt.merchant === UNKNOWN_MERCHANT ? '' : receipt.merchant,
          description: receipt.description ?? '',
          purchases: receipt.purchases.map((p) => ({
            item: p.item ?? '',
            category: p.category,
            quantity: p.quantity,
            price: p.price,
          })),
        }}
      />
    </div>
  )
}
