'use client'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { TableSearchParamsKeys } from '@/lib/paths'
import { Column, Table } from '@tanstack/react-table'
import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'

export default function ColumnHeader<TData, TValue>({
  column,
  table,
  title,
  ascending,
  descending,
}: {
  column: Column<TData, TValue>
  table: Table<TData>
  title: string
  ascending?: string
  descending?: string
}) {
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const { replace } = useRouter()

  const sorted = column.getIsSorted()
  const Icon =
    sorted === 'desc' ? ArrowDown : sorted === 'asc' ? ArrowUp : ChevronsUpDown

  const setSort = (direction: string) => {
    const params = new URLSearchParams(searchParams)
    params.delete(TableSearchParamsKeys.Page)
    if (direction === sorted) {
      // choosing the current order again goes back to the default
      params.delete(TableSearchParamsKeys.SortBy)
      params.delete(TableSearchParamsKeys.SortDirection)
    } else {
      params.set(TableSearchParamsKeys.SortBy, column.id)
      params.set(TableSearchParamsKeys.SortDirection, direction)
    }
    replace(`${pathname}?${params.toString()}`)
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="-ml-3 h-8 font-normal text-muted-foreground data-[state=open]:bg-accent"
        >
          {title}
          {column.getCanSort() && <Icon className="ml-1.5 h-3.5 w-3.5" />}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {column.getCanSort() && (
          <>
            <DropdownMenuRadioGroup value={sorted || ''} onValueChange={setSort}>
              <DropdownMenuRadioItem value="asc">
                {ascending}
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="desc">
                {descending}
              </DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
            {(column.getCanHide() || !table.getIsAllColumnsVisible()) && (
              <DropdownMenuSeparator />
            )}
          </>
        )}
        {column.getCanHide() && (
          <DropdownMenuItem
            inset
            onSelect={() => {
              column.toggleVisibility(false)
              // once the menu has closed and its button is gone
              setTimeout(() => document.querySelector('main')?.focus())
            }}
          >
            Hide this column
          </DropdownMenuItem>
        )}
        {!table.getIsAllColumnsVisible() && (
          <DropdownMenuItem
            inset
            onSelect={() => table.toggleAllColumnsVisible(true)}
          >
            Show all columns
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
