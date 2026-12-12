import { shallowRef } from 'vue'

import { getElevation, type Elevation } from '@/api/settings'

interface Pending {
  elevation: Elevation
  resolve: (elevated: boolean) => void
}

export const pendingElevation = shallowRef<Pending | null>(null)

/**
 * Settings that change credentials need an elevated session: resolves true at once when
 * the session already is, otherwise once the person proves who they are in the dialog.
 */
export async function ensureElevated(): Promise<boolean> {
  const elevation = await getElevation()
  if (elevation.elevated) return true
  return new Promise((resolve) => {
    pendingElevation.value = {
      elevation,
      resolve: (elevated) => {
        pendingElevation.value = null
        resolve(elevated)
      },
    }
  })
}
