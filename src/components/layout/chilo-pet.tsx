import { Suspense, lazy } from 'react'
import { useUIStore } from '@/stores/ui.store'

const ChiloPet3D = lazy(() => import('./chilo-pet-3d'))

export function ChiloPet() {
  const enabled = useUIStore((s) => s.chiloPetEnabled)
  if (!enabled) return null

  return (
    <Suspense fallback={null}>
      <ChiloPet3D />
    </Suspense>
  )
}
