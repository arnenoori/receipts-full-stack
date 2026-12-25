'use client'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import Spinner from '@/components/ui/spinner'
import { useToast } from '@/components/ui/use-toast'
import { ReceiptPath, buildPath } from '@/lib/paths'
import { useUploadThing } from '@/lib/uploadthing'
import { cn } from '@/lib/utils'
import { api } from '@/trpc/react'
import { useDropzone } from '@uploadthing/react'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

type Step = 'choose' | 'uploading' | 'reading'

const receiptPath = (receiptId: string) =>
  buildPath({ path: ReceiptPath.Home, params: { receiptId } })

/** Choose a photo, upload it, have it read, and open the result to check. */
export default function UploadReceipt({
  children,
}: {
  children: React.ReactNode
}) {
  const { toast } = useToast()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState<Step>('choose')
  const [receiptId, setReceiptId] = useState<string>()
  // Is someone looking at this window? If not, the work goes on in the
  // background and never pulls them away from what they are doing.
  const watching = useRef(false)
  // Receipts people chose to fill in themselves: leave those alone.
  const byHand = useRef(new Set<string>())

  useEffect(
    () => () => {
      watching.current = false
    },
    []
  )

  const read = api.receipts.extractReceiptData.useMutation()
  const fill = api.receipts.fillNewReceipt.useMutation()

  const change = (next: boolean) => {
    setOpen(next)
    watching.current = next
  }

  const openReceipt = (id: string) => {
    change(false)
    setStep('choose')
    router.push(receiptPath(id))
  }

  const { startUpload } = useUploadThing('imageUploader', {
    onUploadError: (err) => {
      setStep('choose')
      toast({
        title: "The photo didn't upload",
        description: err.message,
        status: 'error',
      })
    },
    onClientUploadComplete: async ([file]) => {
      const id = file?.serverData?.receiptId
      if (!id) {
        change(false)
        setStep('choose')
        return router.refresh()
      }

      setReceiptId(id)
      setStep('reading')
      let filled = true
      try {
        const data = await read.mutateAsync({ receiptId: id })
        if (byHand.current.has(id)) return
        await fill.mutateAsync({ receiptId: id, data })
      } catch (err) {
        if (byHand.current.has(id)) return
        filled = false
        toast({
          title: 'The photo is saved, but not filled in',
          description: err instanceof Error ? err.message : undefined,
          status: 'error',
        })
      }
      if (watching.current) return openReceipt(id)
      setStep('choose')
      if (filled) toast({ title: 'Receipt added', variant: 'success' })
      router.refresh()
    },
  })

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { 'image/*': [] },
    multiple: false,
    disabled: step !== 'choose',
    onDrop: (files) => {
      if (files.length === 0) {
        toast({ description: 'Please choose one photo.', status: 'error' })
        return
      }
      setStep('uploading')
      void startUpload(files.slice(0, 1))
    },
  })

  return (
    <Dialog onOpenChange={change} open={open}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add a receipt</DialogTitle>
          <DialogDescription>
            We read the photo and list the items for you to check.
          </DialogDescription>
        </DialogHeader>

        {step === 'choose' ? (
          <div
            {...getRootProps()}
            className={cn(
              'flex h-48 cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-dashed text-center transition-colors hover:bg-muted/50',
              isDragActive && 'border-primary bg-primary/5'
            )}
          >
            <input {...getInputProps()} />
            <p className="font-medium">
              {isDragActive ? 'Drop it here' : 'Choose a photo'}
            </p>
            <p className="text-sm text-muted-foreground first-letter:uppercase">
              <span className="[@media(hover:none)]:hidden">
                or drag one here,{' '}
              </span>
              up to 4 MB
            </p>
          </div>
        ) : (
          <div
            role="status"
            className="flex h-48 flex-col items-center justify-center gap-3 text-center"
          >
            <Spinner className="h-6 w-6 text-primary" />
            <p className="font-medium">
              {step === 'uploading'
                ? 'Uploading the photo'
                : 'Reading your receipt'}
            </p>
            {step === 'reading' && receiptId && (
              <Button
                variant="ghost"
                size="sm"
                className="text-muted-foreground"
                onClick={() => {
                  byHand.current.add(receiptId)
                  openReceipt(receiptId)
                }}
              >
                Fill it in myself
              </Button>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
