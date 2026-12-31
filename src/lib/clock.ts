import { useEffect, useState } from 'react'

/** The time in a time zone, such as "2:05 PM". */
export const timeIn = (zone: string, at = new Date()) => new Intl.DateTimeFormat('en-US', { timeZone: zone, hour: 'numeric', minute: '2-digit' }).format(at)

/** The hour (0 to 23) in a time zone. */
export const hourIn = (zone: string, at = new Date()) => Number(new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: '2-digit', hourCycle: 'h23' }).format(at))

/** The zone's offset from UTC, such as "UTC+5:45" for Nepal. */
export function offsetIn(zone: string, at = new Date()) {
  const name = new Intl.DateTimeFormat('en-US', { timeZone: zone, timeZoneName: 'shortOffset' }).formatToParts(at).find((p) => p.type === 'timeZoneName')?.value ?? ''
  return name.replace(/^GMT/, 'UTC') || 'UTC'
}

/** Whether someone in that zone is usually awake and working: 8 AM to 10 PM. */
export const isAwake = (zone: string, at = new Date()) => { const h = hourIn(zone, at); return h >= 8 && h < 22 }

/**
 * The current time in a zone, kept up to date on the minute.
 * It is empty until the page runs in the browser. Pages are built ahead of time, so a time worked out
 * on the server would be the build time, not the visitor's moment.
 */
export function useZoneTime(zone: string) {
  const [now, setNow] = useState<Date | null>(null)
  useEffect(() => {
    let timer = 0
    const tick = () => { const d = new Date(); setNow(d); timer = window.setTimeout(tick, 60_000 - (d.getTime() % 60_000) + 50) }
    tick()
    // Phones pause timers in the background, so catch up when the tab is shown again.
    const wake = () => { if (document.visibilityState === 'visible') { clearTimeout(timer); tick() } }
    document.addEventListener('visibilitychange', wake)
    return () => { clearTimeout(timer); document.removeEventListener('visibilitychange', wake) }
  }, [zone])
  return now && { time: timeIn(zone, now), awake: isAwake(zone, now), offset: offsetIn(zone, now) }
}
