import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const formatDateToLocal = (
  d: Date | string,
  opts?: {
    locale?: string
    includeTime?: boolean
  }
) => {
  const date = typeof d === 'string' ? new Date(d) : d
  const options: Intl.DateTimeFormatOptions = {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }

  const includeTime = opts?.includeTime ?? false
  if (includeTime) {
    options.hour = 'numeric'
    options.minute = 'numeric'
    options.timeZoneName = 'short'
  }

  const locale = opts?.locale || 'en-US'

  const formatter = new Intl.DateTimeFormat(locale, options)
  return formatter.format(date)
}

export const toTitleCase = (str: string) => {
  return str.replace(/\w\S*/g, (txt) => {
    return txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase()
  })
}

export const truncate = (str: string, n: number) => {
  return str.length > n ? str.substr(0, n - 1) + '...' : str
}

export const startsWithVowel = (str: string) => {
  return /^[aeiou]/i.test(str)
}

export const camelCaseToTitleCase = (str: string) => {
  return str
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (str) => str.toUpperCase())
}

export const snakeCaseToTitleCase = (str: string) => {
  return str
    .replace(/_/g, ' ')
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (str) => str.toUpperCase())
}
