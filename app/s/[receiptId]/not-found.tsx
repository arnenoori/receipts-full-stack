import NotFoundError from '@/components/errors/not-found-error'
import { PrivatePath, buildPath } from '@/lib/paths'

export default function ReceiptNotFound() {
  return (
    <NotFoundError
      title="Receipt not found"
      message="It may have been deleted, or it belongs to another account."
      href={buildPath({ path: PrivatePath.Home })}
      action="Back to receipts"
    />
  )
}
