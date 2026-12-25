import { Button } from '@/components/ui/button'
import DataTable from '@/components/ui/data-table'
import DataTableLoading from '@/components/ui/data-table/loading'
import TableSearch from '@/components/ui/data-table/table-search'
import UploadReceipt from '@/components/upload-receipt'
import { PathToSearchParamsMap, PrivatePath } from '@/lib/paths'
import { api } from '@/trpc/server'
import { parseTableState } from '@/types/table-types'
import { UploadIcon } from 'lucide-react'
import { Suspense } from 'react'
import receiptColumns from './_components/columns'

async function Table({
  searchParams,
}: {
  searchParams?: Promise<PathToSearchParamsMap[typeof PrivatePath.Home]>
}) {
  const discoveries = await api.receipts.getReceipts.query(
    parseTableState(await searchParams)
  )

  return <DataTable columns={receiptColumns} data={discoveries} />
}

export default async function DiscoveriesPage({
  searchParams,
}: {
  searchParams?: Promise<PathToSearchParamsMap[typeof PrivatePath.Home]>
}) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2">
        <TableSearch placeholder="Search" className="min-w-0 flex-1" />
        <UploadReceipt>
          <Button>
            <UploadIcon className="w-4 h-4 mr-2" />
            Upload receipt
          </Button>
        </UploadReceipt>
      </div>
      <Suspense fallback={<DataTableLoading columns={receiptColumns} />}>
        <Table searchParams={searchParams} />
      </Suspense>
    </div>
  )
}
