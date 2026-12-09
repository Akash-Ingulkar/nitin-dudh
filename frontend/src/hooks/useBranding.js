import { useQuery } from '@tanstack/react-query'
import { brandingApi } from '../services/api'

const STORAGE_URL = import.meta.env.VITE_STORAGE_URL || 'http://localhost:8000/storage'

/** Full URL for an uploaded brand file (logo / favicon) */
export const brandAsset = (path) => (path ? `${STORAGE_URL}/${path}` : null)

/** Logo, favicon and WhatsApp order number set by the admin (cached; refreshed after profile edits) */
export function useBranding() {
  const { data } = useQuery({
    queryKey: ['branding'],
    queryFn: () => brandingApi.get().then(r => r.data),
    staleTime: 10 * 60 * 1000,
  })
  return data ?? {}
}
