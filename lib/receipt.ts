import { z } from 'zod'
import { CATEGORIES } from './categories'

/** What someone can change on a receipt. The form and the server both check it. */
export const ReceiptSchema = z.object({
  merchant: z.string().trim().max(256, 'Keep this under 256 characters'),
  description: z.string().trim().max(5000, 'Keep this under 5,000 characters'),
  purchases: z
    .array(
      z.object({
        item: z.string().trim().max(256, 'Keep this under 256 characters'),
        category: z.enum(CATEGORIES).nullable(),
        quantity: z
          .number({ invalid_type_error: 'How many?' })
          .int('Use a whole number')
          .min(1, 'At least 1')
          .max(100_000, 'That is too many'),
        // below zero is fine: coupons and returns
        price: z
          .number({ invalid_type_error: 'Add a price' })
          // the database column keeps six digits
          .min(-9_999.99, 'That is too low')
          .max(9_999.99, 'Up to $9,999.99'),
      })
    )
    .max(1000),
})

export type ReceiptValues = z.infer<typeof ReceiptSchema>

/** The name a receipt has until someone fills it in. */
export const UNKNOWN_MERCHANT = 'Unknown'

export const receiptTotal = (
  purchases: { price: number; quantity: number }[]
) =>
  Math.round(
    purchases.reduce(
      (sum, { price, quantity }) => sum + (price * quantity || 0),
      0
    ) * 100
  ) / 100 || 0
