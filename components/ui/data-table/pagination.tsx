'use client'

import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { TableSearchParamsKeys } from '@/lib/paths'
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'

const PAGE_SIZES = [5, 10, 20, 30]
const DEFAULT_PAGE_SIZE = 10

export default function Pagination({
  page,
  pageSize,
  total,
}: {
  page: number
  pageSize: number
  total: number
}) {
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const { replace } = useRouter()

  // Everything fits, and nobody asked for another page size: nothing to choose.
  if (total <= pageSize && pageSize === DEFAULT_PAGE_SIZE) return null

  const pages = Math.max(1, Math.ceil(total / pageSize))

  const go = (key: string, value: number) => {
    const params = new URLSearchParams(searchParams)
    // another page size starts again at the first page
    params.delete(TableSearchParamsKeys.Page)
    params.set(key, value.toString())
    replace(`${pathname}?${params.toString()}`)
  }

  const step = (
    label: string,
    to: number,
    Icon: typeof ChevronLeft,
    className = ''
  ) => (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      className={className}
      disabled={to < 1 || to > pages || to === page}
      onClick={() => go(TableSearchParamsKeys.Page, to)}
    >
      <Icon className="h-4 w-4" />
    </Button>
  )

  const first = (page - 1) * pageSize + 1

  return (
    <nav
      aria-label="Pages"
      className="flex items-center justify-between pt-3 text-sm text-muted-foreground"
    >
      <p>
        {first} to {Math.min(total, first + pageSize - 1)} of {total}
      </p>
      <div className="flex items-center">
        <Select
          value={`${pageSize}`}
          onValueChange={(v) => go(TableSearchParamsKeys.PageSize, Number(v))}
        >
          <SelectTrigger
            aria-label="Rows per page"
            className="mr-2 w-auto gap-1.5 border-0 bg-transparent"
          >
            <SelectValue>{pageSize} per page</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {PAGE_SIZES.map((size) => (
              <SelectItem key={size} value={`${size}`}>
                {size}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {step('First page', 1, ChevronsLeft, 'hidden sm:flex')}
        {step('Previous page', page - 1, ChevronLeft)}
        {step('Next page', page + 1, ChevronRight)}
        {step('Last page', pages, ChevronsRight, 'hidden sm:flex')}
      </div>
    </nav>
  )
}
