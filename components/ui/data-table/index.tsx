'use client'

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { TableSearchParamsKeys } from '@/lib/paths'
import { cn } from '@/lib/utils'
import { parseTableState } from '@/types/table-types'
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table'
import { useSearchParams } from 'next/navigation'
import Pagination from './pagination'

/**
 * A ledger: rows between thin lines. The order and the page live in the
 * address, and the server does the sorting. Without `data` it shows
 * placeholder rows of the same height.
 */
export default function DataTable<TData>({
  columns,
  data,
}: {
  columns: ColumnDef<TData>[]
  data?: { items: TData[]; total: number }
}) {
  const searchParams = useSearchParams()
  const { page, pageSize, sortDirection } = parseTableState(
    Object.fromEntries(searchParams)
  )
  const sortBy = searchParams.get(TableSearchParamsKeys.SortBy)

  const table = useReactTable({
    data: data?.items ?? [],
    columns,
    getCoreRowModel: getCoreRowModel(),
    state: {
      sorting: sortBy ? [{ id: sortBy, desc: sortDirection === 'desc' }] : [],
    },
    manualPagination: true,
    manualSorting: true,
  })

  return (
    <div className="tabular-nums">
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id} className="hover:bg-transparent">
              {headerGroup.headers.map((header) => (
                <TableHead
                  key={header.id}
                  aria-sort={
                    header.column.getIsSorted() === 'asc'
                      ? 'ascending'
                      : header.column.getIsSorted()
                        ? 'descending'
                        : undefined
                  }
                  className={cn(
                    'h-10 px-0 pr-4 font-normal',
                    header.column.columnDef.meta?.className
                  )}
                >
                  {flexRender(
                    header.column.columnDef.header,
                    header.getContext()
                  )}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {data
            ? table.getRowModel().rows.map((row) => (
                <TableRow key={row.id} className="relative">
                  {row.getVisibleCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      className={cn(
                        'h-14 px-0 py-1.5 pr-4',
                        cell.column.columnDef.meta?.className
                      )}
                    >
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            : Array.from({ length: pageSize }, (_, i) => (
                <TableRow key={i} className="animate-pulse">
                  {table.getVisibleLeafColumns().map((column) => (
                    <TableCell
                      key={column.id}
                      className={cn(
                        'h-14 px-0 py-1.5 pr-4',
                        column.columnDef.meta?.className
                      )}
                    >
                      <div className="ml-auto h-4 w-full max-w-24 rounded bg-muted first:ml-0" />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
        </TableBody>
      </Table>
      {data && <Pagination page={page} pageSize={pageSize} total={data.total} />}
    </div>
  )
}
