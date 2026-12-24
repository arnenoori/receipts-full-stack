import { z } from 'zod'

export const TableStateSchema = z.object({
  query: z.string().optional(),
  page: z.number().int().positive().default(1),
  pageSize: z.number().int().positive().default(10),
  sortBy: z.string().optional(),
  sortDirection: z.enum(['asc', 'desc']).default('desc'),
})

/**
 * Read the table state from the address. Anyone can type anything there, so a
 * value that makes no sense falls back to its default instead of failing. When
 * a setting is there twice, the first one counts, on the server and in the
 * browser alike.
 */
const first = (value: unknown) => (Array.isArray(value) ? value[0] : value)

const AddressTableStateSchema = z.object({
  query: z.preprocess(first, z.string().optional()).catch(undefined),
  page: z
    .preprocess(first, z.coerce.number().int().positive().max(100_000))
    .catch(1),
  pageSize: z
    .preprocess(first, z.coerce.number().int().positive().max(100))
    .catch(10),
  sortBy: z.preprocess(first, z.string().optional()).catch(undefined),
  sortDirection: z.preprocess(first, z.enum(['asc', 'desc'])).catch('desc'),
})

export const parseTableState = (
  searchParams: Record<string, unknown> | Iterable<[string, string]> = {}
) =>
  AddressTableStateSchema.parse(
    Symbol.iterator in searchParams
      ? // later entries win here, so turn the order around to keep the first
        Object.fromEntries(Array.from(searchParams).reverse())
      : searchParams
  )
