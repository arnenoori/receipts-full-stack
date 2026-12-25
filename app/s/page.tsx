import { Button } from '@/components/ui/button'
import DataTable from '@/components/ui/data-table'
import TableSearch from '@/components/ui/data-table/table-search'
import UploadReceipt from '@/components/upload-receipt'
import {
  PathToSearchParamsMap,
  PrivatePath,
  TableSearchParamsKeys,
  buildPath,
} from '@/lib/paths'
import { api } from '@/trpc/server'
import { parseTableState } from '@/types/table-types'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import receiptColumns from './_components/columns'

type SearchParams = PathToSearchParamsMap[typeof PrivatePath.Home]

const upload = (
  <UploadReceipt>
    <Button>Upload receipt</Button>
  </UploadReceipt>
)

function Message({
  title,
  detail,
  children,
}: {
  title: string
  detail?: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col items-center gap-1 px-4 py-20 text-center">
      <h2 className="max-w-full break-words text-lg font-medium">{title}</h2>
      {detail && (
        <p className="max-w-sm text-balance text-muted-foreground">{detail}</p>
      )}
      <div className="mt-4">{children}</div>
    </div>
  )
}

function Toolbar() {
  return (
    <div className="mb-4 flex gap-2">
      <TableSearch
        placeholder="Search merchants"
        className="min-w-0 flex-1 sm:max-w-xs"
      />
      <div className="ml-auto">{upload}</div>
    </div>
  )
}

async function Receipts({ searchParams }: { searchParams?: SearchParams }) {
  const state = parseTableState(searchParams)
  const receipts = await api.receipts.getReceipts.query(state)

  // Past the end, for example after deleting the last receipt on a page.
  if (receipts.items.length === 0 && receipts.total > 0) {
    const params = new URLSearchParams(
      Object.entries(searchParams ?? {}).filter(
        (entry): entry is [string, string] => typeof entry[1] === 'string'
      )
    )
    const last = Math.ceil(receipts.total / state.pageSize)
    params.set(TableSearchParamsKeys.Page, String(last))
    redirect(`${buildPath({ path: PrivatePath.Home })}?${params}`)
  }

  if (receipts.total === 0 && !state.query) {
    return (
      <Message
        title="No receipts yet"
        detail="Upload a photo of one. We list what you bought, and your budget keeps count."
      >
        {upload}
      </Message>
    )
  }

  return (
    <>
      <Toolbar />
      {receipts.items.length > 0 ? (
        <DataTable columns={receiptColumns} data={receipts} />
      ) : (
        <Message title={`No merchant matches “${state.query}”`}>
          <Button asChild variant="outline">
            <Link href={buildPath({ path: PrivatePath.Home })}>
              Show all receipts
            </Link>
          </Button>
        </Message>
      )}
    </>
  )
}

export default async function ReceiptsPage({
  searchParams,
}: {
  searchParams?: Promise<SearchParams>
}) {
  return (
    <>
      <h1 className="sr-only">Receipts</h1>
      <Suspense
        fallback={
          <>
            <Toolbar />
            <DataTable columns={receiptColumns} />
          </>
        }
      >
        <Receipts searchParams={await searchParams} />
      </Suspense>
    </>
  )
}
