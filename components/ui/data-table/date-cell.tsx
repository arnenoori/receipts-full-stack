import { formatDateToLocal } from '@/lib/utils'
import Link from 'next/link'
import DateText from '../date-text'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '../tooltip'

/** A date, with the exact time and the last change on hover. */
export default function DateCell({
  date,
  changed,
  href,
}: {
  date: Date
  changed: Date
  href: string
}) {
  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>
          {/* Sits above the link that covers the row so it can be hovered, and
              leads to the same place so a click still works. */}
          <Link
            href={href}
            tabIndex={-1}
            className="relative z-10 whitespace-nowrap py-4"
          >
            <DateText date={date} />
          </Link>
        </TooltipTrigger>
        <TooltipContent className="whitespace-nowrap tabular-nums">
          <p>Added {formatDateToLocal(date, { includeTime: true })}</p>
          {changed > date && (
            <p>Changed {formatDateToLocal(changed, { includeTime: true })}</p>
          )}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}
