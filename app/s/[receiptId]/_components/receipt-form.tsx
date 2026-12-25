'use client'

import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import Spinner from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import { ToastAction } from '@/components/ui/toast'
import { useToast } from '@/components/ui/use-toast'
import { CATEGORIES, categoryLabel } from '@/lib/categories'
import { ReceiptSchema, ReceiptValues, receiptTotal } from '@/lib/receipt'
import { cn, formatMoney } from '@/lib/utils'
import { api } from '@/trpc/react'
import { zodResolver } from '@hookform/resolvers/zod'
import { PlusIcon, XIcon } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Control, useFieldArray, useForm, useWatch } from 'react-hook-form'

// One line of the ledger. On a phone the item takes the first row, and the
// rest lines up below it.
const line =
  'grid grid-cols-[minmax(0,1fr)_3.5rem_5.5rem_2.5rem] items-start gap-x-1 sm:grid-cols-[minmax(0,1fr)_9.5rem_3.5rem_5.5rem_5rem_2.5rem]'

// Inside the ledger the lines between rows are enough, so fields only show
// their box when you can use them: on hover, on focus, and always on touch.
const cell =
  'border-transparent bg-transparent px-2 hover:bg-muted [@media(hover:none)]:bg-muted/60'

function LineTotal({
  control,
  index,
}: {
  control: Control<ReceiptValues>
  index: number
}) {
  const purchase = useWatch({ control, name: `purchases.${index}` })
  return (
    <span className="hidden py-2.5 text-right text-sm sm:block">
      {purchase && formatMoney(receiptTotal([purchase]))}
    </span>
  )
}

function Total({ control }: { control: Control<ReceiptValues> }) {
  const purchases = useWatch({ control, name: 'purchases' })
  return <>{formatMoney(receiptTotal(purchases))}</>
}

export default function ReceiptForm({
  receiptId,
  version: openedVersion,
  values,
}: {
  receiptId: string
  version: Date
  values: ReceiptValues
}) {
  const { toast } = useToast()
  const router = useRouter()
  const [version, setVersion] = useState(openedVersion)

  const form = useForm<ReceiptValues>({
    resolver: zodResolver(ReceiptSchema),
    defaultValues: values,
  })
  const { control, register } = form
  const { fields, append, remove } = useFieldArray({
    control,
    name: 'purchases',
  })

  const removeItem = (index: number) => {
    remove(index)
    // keep the keyboard where it was: on the next cross, or on "Add item"
    requestAnimationFrame(() => {
      const next = Math.min(index, fields.length - 2)
      document.getElementById(next < 0 ? 'add-item' : `remove-${next}`)?.focus()
    })
  }

  const read = api.receipts.extractReceiptData.useMutation({
    onSuccess: (data) => {
      const before = form.getValues()
      const fill = (next: ReceiptValues) => {
        form.setValue('merchant', next.merchant, { shouldDirty: true })
        form.setValue('description', next.description, { shouldDirty: true })
        form.setValue('purchases', next.purchases, { shouldDirty: true })
        form.clearErrors()
      }
      fill(data)
      toast({
        title: 'Filled in from the photo',
        description: 'Check it, then save.',
        // the way back has to stay as long as it may be needed
        duration: Infinity,
        action: (
          <ToastAction altText="Undo" onClick={() => fill(before)}>
            Undo
          </ToastAction>
        ),
      })
    },
    onError: (err) => toast({ description: err.message, status: 'error' }),
  })

  const save = api.receipts.updateReceipt.useMutation({
    onError: (err) => toast({ description: err.message, status: 'error' }),
    onSuccess: ({ version }) => {
      setVersion(version)
      toast({ title: 'Receipt saved', variant: 'success' })
      router.refresh()
    },
  })

  return (
    <Form {...form}>
      <form
        noValidate
        onSubmit={form.handleSubmit((data) => 
          save.mutate({ data, receiptId, version })
        )}
        className="flex flex-col gap-6"
      >
        <FormField
          control={control}
          name="merchant"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Merchant</FormLabel>
              <FormControl>
                <Input placeholder="Where was this?" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Textarea rows={2} className="min-h-0" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <section aria-label="Items" className="tabular-nums">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium">Items</h2>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="-mr-3 text-muted-foreground"
              disabled={read.isLoading}
              onClick={() => read.mutate({ receiptId })}
            >
              {read.isLoading && <Spinner className="mr-2 h-4 w-4" />}
              {read.isLoading ? 'Reading the photo' : 'Read from photo'}
            </Button>
          </div>

          <div
            aria-hidden
            className={cn(
              line,
              'hidden border-b pb-2 pt-1 text-sm text-muted-foreground sm:grid'
            )}
          >
            <span className="pl-2">Item</span>
            <span className="pl-2">Category</span>
            <span className="pr-2 text-right">Qty</span>
            <span className="pr-2 text-right">Price each</span>
            <span className="text-right">Total</span>
          </div>

          <ul>
            {fields.map((row, index) => {
              const errors = form.formState.errors.purchases?.[index]
              const message = [
                errors?.item?.message,
                errors?.quantity?.message,
                errors?.price?.message,
              ]
                .filter(Boolean)
                .join('. ')
              const name = `Item ${index + 1}`
              const errorId = `item-${index}-error`
              return (
                <li key={row.id} className="border-b py-1.5">
                  <div className={line}>
                    <Input
                      aria-label={`${name}, name`}
                      aria-invalid={!!errors?.item}
                      aria-describedby={message ? errorId : undefined}
                      placeholder="What did you buy?"
                      defaultValue={row.item}
                      className={cn(
                        cell,
                        'col-span-3 font-medium sm:col-span-1 sm:font-normal'
                      )}
                      {...register(`purchases.${index}.item`)}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      id={`remove-${index}`}
                      aria-label={`Remove ${name.toLowerCase()}`}
                      className="text-muted-foreground sm:order-last"
                      onClick={() => removeItem(index)}
                    >
                      <XIcon className="h-4 w-4" />
                    </Button>
                    <FormField
                      control={control}
                      name={`purchases.${index}.category`}
                      render={({ field }) => (
                        <Select
                          value={field.value ?? ''}
                          // the browser's hidden copy of the list reports an
                          // empty choice while the form is being refilled
                          onValueChange={(v) => v && field.onChange(v)}
                        >
                          <SelectTrigger
                            aria-label={`${name}, category`}
                            className={cn(cell, '[&>span]:truncate')}
                          >
                            <SelectValue placeholder="Category" />
                          </SelectTrigger>
                          <SelectContent>
                            {CATEGORIES.map((category) => (
                              <SelectItem key={category} value={category}>
                                {categoryLabel(category)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                    <Input
                      aria-label={`${name}, quantity`}
                      aria-invalid={!!errors?.quantity}
                      aria-describedby={message ? errorId : undefined}
                      type="number"
                      inputMode="numeric"
                      min={1}
                      defaultValue={row.quantity}
                      className={cn(cell, 'text-right')}
                      {...register(`purchases.${index}.quantity`, {
                        valueAsNumber: true,
                      })}
                    />
                    <Input
                      aria-label={`${name}, price each`}
                      aria-invalid={!!errors?.price}
                      aria-describedby={message ? errorId : undefined}
                      type="number"
                      inputMode="decimal"
                      step="0.01"
                      defaultValue={Number.isNaN(row.price) ? '' : row.price}
                      placeholder="0.00"
                      className={cn(cell, 'text-right')}
                      {...register(`purchases.${index}.price`, {
                        valueAsNumber: true,
                      })}
                    />
                    <LineTotal control={control} index={index} />
                  </div>
                  {message && (
                    <p
                      id={errorId}
                      role="alert"
                      className="px-2 pb-1 text-sm text-destructive dark:text-red-400"
                    >
                      {message}
                    </p>
                  )}
                </li>
              )
            })}
          </ul>

          <div className="flex items-center justify-between py-3">
            <Button
              id="add-item"
              type="button"
              variant="ghost"
              size="sm"
              className="-ml-1 px-3"
              onClick={() =>
                append({
                  item: '',
                  // most receipts are for one kind of thing
                  category: form.getValues('purchases').at(-1)?.category ?? null,
                  quantity: 1,
                  price: NaN,
                })
              }
            >
              <PlusIcon className="mr-2 h-4 w-4" />
              Add item
            </Button>
            <p className="pr-11 text-lg font-medium">
              <span className="mr-3 text-sm font-normal text-muted-foreground">
                Total
              </span>
              <Total control={control} />
            </p>
          </div>
        </section>

        <Button
          type="submit"
          disabled={save.isLoading || read.isLoading}
          className="sm:self-end"
        >
          {save.isLoading && <Spinner className="mr-2 h-4 w-4" />}
          {save.isLoading ? 'Saving' : 'Save receipt'}
        </Button>
      </form>
    </Form>
  )
}
