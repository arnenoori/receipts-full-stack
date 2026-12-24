'use client'

import { formatDateToLocal } from '@/lib/utils'
import { useSyncExternalStore } from 'react'

const neverChanges = () => () => {}

/**
 * A date in the time zone of the person looking at it. The server doesn't know
 * that zone, so it starts with UTC and the browser corrects it.
 */
export default function DateText({ date }: { date: Date }) {
  const inBrowser = useSyncExternalStore(
    neverChanges,
    () => true,
    () => false
  )
  return formatDateToLocal(date, { timeZone: inBrowser ? undefined : 'UTC' })
}
