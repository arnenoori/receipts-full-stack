import { CATEGORIES } from '@/lib/categories'
import type { ReceiptValues } from '@/lib/receipt'
import { z } from 'zod'
import { AI_MODEL, openai } from './openai'

const ReceiptPhotoSchema = z.object({
  merchant: z.string().nullable(),
  description: z.string().nullable(),
  purchases: z.array(
    z.object({
      item: z.string().nullable(),
      price: z.number(),
      // one odd line should not cost the whole receipt
      quantity: z.number().positive().catch(1),
      category: z.enum(CATEGORIES).catch('other'),
    })
  ),
})

// The same shape again, in the form OpenAI enforces.
const responseFormat = {
  type: 'json_schema' as const,
  json_schema: {
    name: 'receipt',
    strict: true,
    schema: {
      type: 'object',
      additionalProperties: false,
      required: ['merchant', 'description', 'purchases'],
      properties: {
        merchant: { type: ['string', 'null'], description: 'Name of the shop' },
        description: {
          type: ['string', 'null'],
          description: 'What was bought, in a few words',
        },
        purchases: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['item', 'price', 'quantity', 'category'],
            properties: {
              item: { type: ['string', 'null'] },
              price: {
                type: 'number',
                description: 'Price of one, after any discount on that line',
              },
              quantity: { type: 'number' },
              category: { type: 'string', enum: CATEGORIES },
            },
          },
        },
      },
    },
  },
}

export const cents = (amount: number) => Math.round(amount * 100) / 100

/**
 * Turn the model's answer into a receipt we can store. Quantities are whole
 * numbers there, so 1.32 lb at $3.99 becomes one item at $5.27.
 */
export function parseReceiptAnswer(answer: string): ReceiptValues {
  const { merchant, description, purchases } = ReceiptPhotoSchema.parse(
    JSON.parse(answer)
  )

  return {
    merchant: (merchant ?? '').slice(0, 256),
    description: description ?? '',
    purchases: purchases.map(({ item, price, quantity, category }) => {
      const whole = Number.isInteger(quantity)
      return {
        item: (item ?? '').slice(0, 256),
        category,
        price: cents(whole ? price : price * quantity),
        quantity: whole ? quantity : 1,
      }
    }),
  }
}

export async function readReceiptPhoto(imageUrl: string) {
  const response = await openai.chat.completions.create({
    ...AI_MODEL,
    response_format: responseFormat,
    messages: [
      {
        role: 'system',
        content:
          'Read the photo of a shop receipt. List every item that was bought, exactly as priced. Add sales tax as its own item named "Tax" in the category that fits most of the items. Leave out subtotals, totals and payment lines. If the photo is not a receipt, return null for the merchant and an empty list.',
      },
      {
        role: 'user',
        content: [{ type: 'image_url', image_url: { url: imageUrl } }],
      },
    ],
  })

  return parseReceiptAnswer(response.choices[0]?.message.content ?? '')
}
