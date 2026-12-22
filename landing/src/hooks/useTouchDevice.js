import { useEffect, useState } from 'react'
import { usesOnScreenKeyboard } from '../utils/device.js'

/**
 * landing/src/hooks/useTouchDevice.js
 *
 * Whether this device should get the mobile file tree instead of the CLI.
 *
 * The check runs on mount and again on every resize — the legacy app did
 * the same. A window resized from wide to narrow on a tablet flips the
 * terminal into the file tree, and back again.
 *
 * The FIRST result is deliberately ignored: the check is a window
 * measurement, and the measurement is only meaningful in a browser. On the
 * server (and during the prerender) there is no window, so the hook
 * reports false — the CLI — until the client takes over.
 */
export function useTouchDevice() {
  const [isTouch, setIsTouch] = useState(false)

  useEffect(() => {
    const check = () => setIsTouch(usesOnScreenKeyboard())

    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  return isTouch
}

export default useTouchDevice
