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
 * value that makes no sense falls back to its default instead of failing.
 */
const AddressTableStateSchema = z.object({
  query: z.string().optional().catch(undefined),
  page: z.coerce.number().int().positive().max(100_000).catch(1),
  pageSize: z.coerce.number().int().positive().max(100).catch(10),
  sortBy: z.string().optional().catch(undefined),
  sortDirection: z.enum(['asc', 'desc']).catch('desc'),
})

export const parseTableState = (searchParams: Record<string, unknown> = {}) =>
  AddressTableStateSchema.parse(searchParams)
