import { contact } from '../content'
import { useZoneTime } from '../lib/clock'

/** A green "online" dot for a profile photo, as in a messaging app. Overnight in your time zone it turns amber, for away. */
export function Presence({ className = '' }: { className?: string }) {
  const now = useZoneTime(contact.timeZone)
  const away = now ? !now.awake : false
  const label = away ? `Away, it is ${now?.time} where I am. I will reply in the morning.` : 'Active now'
  return <span className={`presence ${className}`} data-away={away || undefined} role="img" aria-label={label} title={label} />
}
