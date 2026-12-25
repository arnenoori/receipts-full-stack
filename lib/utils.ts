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
    timeZone?: string
  }
) => {
  const date = typeof d === 'string' ? new Date(d) : d
  const options: Intl.DateTimeFormatOptions = {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: opts?.timeZone,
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

const dollars = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
})
/** 9.5 → "$9.50", and a real minus sign so columns line up: "−$65.95" */
export const formatMoney = (amount: number) =>
  dollars.format(amount).replace('-', '−')

/** "$1,250.50" → 1250.5. Empty means 0, and anything else that isn't an amount null. */
export const parseMoney = (typed: string) => {
  const digits = typed.replace(/[$,\s]/g, '')
  if (digits === '') return 0
  if (!/^\d*\.?\d*$/.test(digits) || digits === '.') return null
  const amount = Math.round(Number(digits) * 100) / 100
  return amount <= 1_000_000 ? amount : null
}
