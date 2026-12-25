import { api } from '@/trpc/server'
import { isNotFoundError } from '@/trpc/shared'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import PurchasesForm from './_components/purchases-form'

export default async function ReceiptPage({
  params,
}: {
  params: Promise<{ receiptId: string }>
}) {
  const data = await api.receipts.getReceiptById.query(await params).catch((err) => {
    if (isNotFoundError(err)) notFound()
    throw err
  })

  return (
    <div className="flex gap-10 justify-start">
      <div className="flex-1 h-[90vh] relative">
        <Image
          alt="receipt image"
          className="object-fit"
          src={data.imageUrl}
          fill={true}
        />
      </div>
      <div className="flex-1 pb-16">
        <PurchasesForm receipt={data} />
      </div>
    </div>
  )
}
