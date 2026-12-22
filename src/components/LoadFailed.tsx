import { Button } from './Button'
import { Cover } from './Cover'

export function LoadFailed({ reason, onRetry }: { reason: string; onRetry: () => void }) {
  return (
    <Cover title="Belum terbuka">
      <div role="alert">
        <h1 className="text-title font-bold">Datamu belum bisa dibuka</h1>
        <p className="mt-2">{reason}</p>
      </div>
      <Button variant="onPanel" onClick={onRetry}>
        Coba lagi
      </Button>
    </Cover>
  )
}
