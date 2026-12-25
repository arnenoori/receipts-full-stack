'use client'

import ColumnHeader from '@/components/ui/data-table/column-header'
import DateCell from '@/components/ui/data-table/date-cell'
import DateText from '@/components/ui/date-text'
import { ReceiptPath, buildPath } from '@/lib/paths'
import { formatMoney } from '@/lib/utils'
import { RouterOutputs } from '@/trpc/shared'
import { ColumnDef } from '@tanstack/react-table'
import Link from 'next/link'
import ReceiptTableActions from './table-actions'

export type ReceiptRow =
  RouterOutputs['receipts']['getReceipts']['items'][number]

const receiptHref = ({ id }: ReceiptRow) =>
  buildPath({ path: ReceiptPath.Home, params: { receiptId: id } })

const receiptColumns: ColumnDef<ReceiptRow>[] = [
  {
    id: 'merchant',
    accessorKey: 'merchant',
    header: ({ column, table }) => (
      <ColumnHeader
        column={column}
        table={table}
        title="Merchant"
        ascending="A to Z"
        descending="Z to A"
      />
    ),
    cell: ({ row }) => (
      <>
        <Link
          href={receiptHref(row.original)}
          // the link covers the whole row
          className="font-medium after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring"
        >
          {row.original.merchant}
        </Link>
        <span className="block text-muted-foreground sm:hidden">
          <DateText date={row.original.createdAt} />
        </span>
      </>
    ),
    // it holds the link to the receipt, and the menu that brings others back
    enableHiding: false,
    meta: { className: 'w-full max-w-0 truncate sm:w-1/4' },
  },
  {
    id: 'description',
    accessorKey: 'description',
    header: ({ column, table }) => (
      <ColumnHeader column={column} table={table} title="Description" />
    ),
    cell: ({ row }) => row.original.description,
    enableSorting: false,
    meta: {
      className:
        'hidden w-1/2 max-w-0 truncate text-muted-foreground sm:table-cell',
    },
  },
  {
    accessorKey: 'createdAt',
    header: ({ column, table }) => (
      <ColumnHeader
        column={column}
        table={table}
        title="Added"
        ascending="Oldest first"
        descending="Newest first"
      />
    ),
    cell: ({ row }) => (
      <DateCell
        date={row.original.createdAt}
        changed={row.original.updatedAt}
        href={receiptHref(row.original)}
      />
    ),
    meta: { className: 'hidden text-muted-foreground sm:table-cell' },
  },
  {
    id: 'amount',
    header: 'Total',
    cell: ({ row }) =>
      row.original.amount === null ? (
        <span className="text-muted-foreground">No items</span>
      ) : (
        formatMoney(row.original.amount)
      ),
    meta: { className: 'whitespace-nowrap text-right' },
  },
  {
    id: 'actions',
    cell: ({ row }) => <ReceiptTableActions row={row.original} />,
    meta: { className: 'w-12 pl-0 pr-0 text-right sm:pr-0' },
  },
]

export default receiptColumns
