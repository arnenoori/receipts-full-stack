'use client'

import { TableSearchParamsKeys } from '@/lib/paths'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { useDebouncedCallback } from 'use-debounce'
import { SearchInput } from '../input'

export default function TableSearch({
  placeholder,
  className,
}: {
  placeholder: string
  className?: string
}) {
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const { replace } = useRouter()
  const input = useRef<HTMLInputElement>(null)
  const query = searchParams.get(TableSearchParamsKeys.Query) ?? ''

  // The address can change without typing, for example through "Show all
  // receipts" or the back button. Never touch the text while someone types.
  useEffect(() => {
    if (input.current && input.current !== document.activeElement)
      input.current.value = query
  }, [query])

  const handleSearch = useDebouncedCallback((term: string) => {
    const params = new URLSearchParams(searchParams)
    params.delete(TableSearchParamsKeys.Page)

    if (term) {
      params.set(TableSearchParamsKeys.Query, term)
    } else {
      params.delete(TableSearchParamsKeys.Query)
    }

    replace(`${pathname}?${params.toString()}`)
  }, 300)

  return (
    <SearchInput
      ref={input}
      placeholder={placeholder}
      className={className}
      onChange={(e) => handleSearch(e.target.value)}
      defaultValue={query}
    />
  )
}
