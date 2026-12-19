import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { trackPageView } from '@/features/tracking/trackingService'

/** Records a page view whenever the route changes. Renders nothing. */
export default function TrackPageViews() {
  const { pathname } = useLocation()

  useEffect(() => {
    trackPageView(pathname)
  }, [pathname])

  return null
}