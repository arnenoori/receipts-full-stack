'use client'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import Spinner from '@/components/ui/spinner'
import { useToast } from '@/components/ui/use-toast'
import { formatMoney } from '@/lib/utils'
import { api } from '@/trpc/react'
import { CopyIcon, MoreHorizontal, TrashIcon } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import type { ReceiptRow } from './columns'

export default function ReceiptTableActions({ row }: { row: ReceiptRow }) {
  const [confirming, setConfirming] = useState(false)
  const { toast } = useToast()
  const router = useRouter()

  const remove = api.receipts.hardDeleteReceipt.useMutation({
    onSuccess: () => {
      setConfirming(false)
      toast({ title: 'Receipt deleted', variant: 'success' })
      router.refresh()
    },
    onError: (err) => toast({ description: err.message, status: 'error' }),
  })

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(row.merchant)
      toast({ title: `Copied “${row.merchant}”`, variant: 'success' })
    } catch {
      toast({ title: "Your browser didn't allow copying", status: 'error' })
    }
  }

  return (
    // above the link that covers the row
    <div className="relative z-10">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`More for ${row.merchant}`}
            className="text-muted-foreground"
          >
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={copy}>
            <CopyIcon className="mr-2 h-4 w-4" />
            Copy merchant
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setConfirming(true)}>
            <TrashIcon className="mr-2 h-4 w-4" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent
          className="sm:max-w-sm"
          onCloseAutoFocus={(e) => {
            // the row and its menu button are gone after a delete
            if (!remove.isSuccess) return
            e.preventDefault()
            document.querySelector('main')?.focus()
          }}
        >
          <DialogHeader className="min-w-0">
            <DialogTitle>Delete this receipt?</DialogTitle>
            <DialogDescription className="[overflow-wrap:anywhere]">
              {row.merchant}
              {row.amount !== null && `, ${formatMoney(row.amount)}`}. Its items
              go too, and this can&apos;t be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:space-x-0">
            <DialogClose asChild>
              <Button variant="ghost">Cancel</Button>
            </DialogClose>
            <Button
              variant="destructive"
              disabled={remove.isLoading}
              onClick={() => remove.mutate({ receiptId: row.id })}
            >
              {remove.isLoading && <Spinner className="mr-2 h-4 w-4" />}
              Delete receipt
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
