// Side panel with the shop's info. Different content per shop.
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { climbs } from '../data/climbs.js'
import { dances } from '../data/dances.js'

// Panels of photo and video days: wider, and able to fill the tab
const MEDIA_PANELS = ['climbs', 'dances']

function ExternalLink({ href, children }) {
  const external = !href.startsWith('mailto:')
  return (
    <a href={href} {...(external && { target: '_blank', rel: 'noreferrer' })}>
      {children}
    </a>
  )
}

function Tags({ items }) {
  return (
    <ul className="tags">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  )
}

// '2026-10-10' -> 'Oct 10, 2026' (read as a calendar day, not shifted by time zone)
function formatDate(date) {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function Content({ shop }) {
  switch (shop.id) {
    case 'about':
      return (
        <>
          {shop.photo && <img className="headshot" src={shop.photo} alt="Kyle Lin" />}
          <p>{shop.description}</p>
          <h3>Education</h3>
          <div className="school">
            {shop.education.logo && <img src={shop.education.logo} alt="" />}
            <p>
              {shop.education.school} · {shop.education.degree}
              <br />
              <span className="meta">{shop.education.dates}</span>
            </p>
          </div>
          <h3>Certifications</h3>
          {shop.certifications.map(({ name, logo }) => (
            <div className="school" key={name}>
              {logo && <img src={logo} alt="" />}
              <p>{name}</p>
            </div>
          ))}
          {shop.skills.map(({ group, items }) => (
            <div className="skill-group" key={group}>
              <h3>{group}</h3>
              <Tags items={items} />
            </div>
          ))}
        </>
      )
    case 'projects':
      return shop.items.map((item) => (
        <div className="entry" key={item.title}>
          {item.image && <img className="entry-banner" src={item.image} alt={`${item.title} screenshot`} />}
          <h3>{item.title}</h3>
          <p className="meta">{item.kind}</p>
          <p>{item.description}</p>
          <Tags items={item.tech} />
          <div className="links">
            {item.links.map((link) => (
              <ExternalLink key={link.label} href={link.href}>
                {link.label} →
              </ExternalLink>
            ))}
          </div>
        </div>
      ))
    case 'experience':
      return shop.items.map((item) => (
        <div className="entry" key={item.org}>
          {item.logo && item.logoWide && <img className="entry-banner" src={item.logo} alt="" />}
          <div className="entry-head">
            {item.logo && !item.logoWide && <img src={item.logo} alt="" />}
            <div>
              <h3>{item.role}</h3>
              <p className="meta">
                {item.org} · {item.dates}
              </p>
            </div>
          </div>
          <p>{item.description}</p>
          <Tags items={item.tech} />
          {item.link && (
            <div className="links">
              <ExternalLink href={item.link.href}>{item.link.label} →</ExternalLink>
            </div>
          )}
        </div>
      ))
    case 'contact':
      return (
        <>
          {shop.photo && <img className="headshot" src={shop.photo} alt="Kyle Lin" />}
          <ul className="contact">
            {shop.links.map((link) => (
              <li key={link.label}>
                <span>
                  {link.icon && <img src={link.icon} alt="" />}
                  {link.label}
                </span>
                {link.href ? <ExternalLink href={link.href}>{link.text}</ExternalLink> : link.text}
              </li>
            ))}
          </ul>
        </>
      )
    case 'climbs':
      return <MediaDays days={climbs} kind="Climbing" empty="No climbs logged yet. Check back soon." />
    case 'dances':
      return <MediaDays days={dances} kind="Dancing" empty="No dance videos yet. Check back soon." />
    case 'music':
      return <Music />
    default:
      return <p className="meta">Nothing here yet. Check back soon.</p>
  }
}

const EXPAND_ICON = (
  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
    <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" strokeWidth="2.2" />
  </svg>
)

// Days of photos and videos (climbs, dances), newest first. Every photo and
// video has a full screen button. A day without a place is headed by its date.
function MediaDays({ days, kind, empty }) {
  // Index into `all` of the item shown full screen, or null
  const [open, setOpen] = useState(null)
  if (days.length === 0) return <p className="meta">{empty}</p>
  const latest = [...days].sort((a, b) => b.date.localeCompare(a.date))
  const all = latest.flatMap((day) => day.media.map((item) => ({ ...item, day })))

  const expand = (item, event) => {
    // Pause the small player so the clip doesn't play twice
    event.currentTarget.closest('figure').querySelector('video')?.pause()
    setOpen(all.findIndex((other) => other === item || (other.photo ?? other.video) === (item.photo ?? item.video)))
  }

  return (
    <>
      {latest.map((day) => (
        <div className="entry" key={day.date}>
          <h3>{day.place || formatDate(day.date)}</h3>
          {day.place && <p className="meta">{formatDate(day.date)}</p>}
          <div className="climb-grid">
          {day.media.map((item) => (
            <figure className="climb" key={item.photo ?? item.video}>
              <div className="climb-media">
                {item.photo && (
                  <img
                    className="entry-banner"
                    src={item.photo}
                    alt={item.title ?? kind}
                    onClick={(e) => expand(item, e)}
                  />
                )}
                {item.video && (
                  // #t=0.1 makes browsers show the first frame before it plays
                  <video className="entry-banner" src={`${item.video}#t=0.1`} controls playsInline preload="metadata" />
                )}
                <button className="expand" onClick={(e) => expand(item, e)} aria-label="Full screen">
                  {EXPAND_ICON}
                </button>
              </div>
              {(item.title || item.grade) && (
                <figcaption>
                  {item.title} {item.grade && <span className="grade">{item.grade}</span>}
                </figcaption>
              )}
            </figure>
          ))}
          </div>
        </div>
      ))}
      {open !== null && <Lightbox items={all} kind={kind} index={open} onChange={setOpen} onClose={() => setOpen(null)} />}
    </>
  )
}

// A photo or video filling the whole screen. Esc closes it, arrow keys step
// through every item. Rendered on <body>, outside the blurred panel.
function Lightbox({ items, kind, index, onChange, onClose }) {
  const item = items[index]
  const step = (by) => onChange((index + by + items.length) % items.length)

  useEffect(() => {
    const onKey = (e) => {
      if (!['Escape', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return
      // Captured first so Esc closes only this, not the climbs panel behind it
      e.stopPropagation()
      if (e.key === 'Escape') onClose()
      else step(e.key === 'ArrowRight' ? 1 : -1)
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  })

  return createPortal(
    <div className="lightbox" onClick={onClose} role="dialog" aria-label={`Full screen: ${kind.toLowerCase()}`}>
      <div className="lightbox-media" onClick={(e) => e.stopPropagation()}>
        {item.photo && <img src={item.photo} alt={item.title ?? kind} />}
        {item.video && <video key={item.video} src={item.video} controls autoPlay playsInline />}
      </div>
      <div className="lightbox-caption" onClick={(e) => e.stopPropagation()}>
        {item.title && <strong>{item.title}</strong>}
        <span>
          {[item.day.place, formatDate(item.day.date)].filter(Boolean).join(' · ')}
        </span>
      </div>
      <button className="lightbox-close" onClick={onClose} aria-label="Close">
        ×
      </button>
      {items.length > 1 && (
        <>
          <button className="lightbox-nav prev" onClick={(e) => (e.stopPropagation(), step(-1))} aria-label="Previous">
            ‹
          </button>
          <button className="lightbox-nav next" onClick={(e) => (e.stopPropagation(), step(1))} aria-label="Next">
            ›
          </button>
        </>
      )}
    </div>,
    document.body,
  )
}

const SHRINK_ICON = (
  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
    <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" fill="none" stroke="currentColor" strokeWidth="2.2" />
  </svg>
)

// 3:07 style time from milliseconds
function formatTime(ms) {
  const seconds = Math.floor(ms / 1000)
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

// "5 min ago", "3 h ago", or the date
function timeAgo(iso) {
  const minutes = Math.round((Date.now() - new Date(iso)) / 60000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  if (minutes < 24 * 60) return `${Math.round(minutes / 60)} h ago`
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

// Live Spotify stats from /api/spotify, refreshed every 30 seconds while open
function Music() {
  const [stats, setStats] = useState(null)
  const [failed, setFailed] = useState(false)
  // Ticks every second so the progress bar moves between refreshes
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    let live = true
    const load = () =>
      fetch('/api/spotify')
        .then((response) => (response.ok ? response.json() : Promise.reject(response)))
        .then((data) => live && (setStats(data), setFailed(false)))
        .catch(() => live && setFailed(true))
    load()
    const refresh = setInterval(load, 30000)
    const tick = setInterval(() => setNow(Date.now()), 1000)
    return () => {
      live = false
      clearInterval(refresh)
      clearInterval(tick)
    }
  }, [])

  if (failed && !stats) return <p className="meta">Spotify isn't connected right now. Check back soon.</p>
  if (!stats) return <p className="meta">Loading…</p>

  const playing = stats.nowPlaying
  const track = playing ?? stats.lastPlayed
  const progress = playing && Math.min(playing.durationMs, playing.progressMs + (playing.isPlaying ? now - stats.fetchedAt : 0))

  return (
    <>
      {track && (
        <div className="entry now-playing">
          <p className="now-label">
            {playing?.isPlaying && <span className="equalizer" aria-hidden="true"><i /><i /><i /></span>}
            {playing ? (playing.isPlaying ? 'Now playing' : 'Paused') : `Last played · ${timeAgo(track.playedAt)}`}
          </p>
          <a className="track big" href={track.url} target="_blank" rel="noreferrer">
            {track.image && <img src={track.image} alt="" />}
            <span>
              <strong>{track.title}</strong>
              <span className="meta">{track.artist}</span>
              <span className="meta">{track.album}</span>
            </span>
          </a>
          {playing && (
            <div className="progress">
              <span>{formatTime(progress)}</span>
              <div className="bar">
                <div style={{ width: `${(progress / playing.durationMs) * 100}%` }} />
              </div>
              <span>{formatTime(playing.durationMs)}</span>
            </div>
          )}
        </div>
      )}

      {stats.topArtists.length > 0 && (
        <div className="entry">
          <h3>Top artists this month</h3>
          <div className="artists">
            {stats.topArtists.map((artist) => (
              <a key={artist.url} href={artist.url} target="_blank" rel="noreferrer">
                {artist.image && <img src={artist.image} alt="" />}
                <span>{artist.name}</span>
              </a>
            ))}
          </div>
        </div>
      )}

      {stats.topTracks.length > 0 && (
        <div className="entry">
          <h3>Top tracks this month</h3>
          {stats.topTracks.map((top, i) => (
            <a className="track" key={top.url} href={top.url} target="_blank" rel="noreferrer">
              <span className="rank">{i + 1}</span>
              {top.image && <img src={top.image} alt="" />}
              <span>
                <strong>{top.title}</strong>
                <span className="meta">{top.artist}</span>
              </span>
            </a>
          ))}
        </div>
      )}
      <p className="meta spotify-credit">Live from Spotify</p>
    </>
  )
}

export default function InfoCard({ shop, onClose }) {
  // Whether the panel fills the whole tab instead of sitting on the right
  const [full, setFull] = useState(false)
  const media = MEDIA_PANELS.includes(shop.id)
  const classes = ['panel', media && 'panel-wide', full && 'panel-full'].filter(Boolean).join(' ')
  return (
    <aside className={classes} style={{ '--accent': shop.color }}>
      <header className="panel-header">
        <h2>{shop.name}</h2>
        <div className="panel-actions">
          {/* Only the photo and video panels can fill the tab */}
          {media && (
          <button
            className="close panel-fullscreen"
            onClick={() => setFull(!full)}
            aria-label={full ? 'Exit full screen' : 'Full screen'}
            title={full ? 'Exit full screen' : 'Full screen'}
          >
            {full ? SHRINK_ICON : EXPAND_ICON}
          </button>
          )}
          <button className="close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
      </header>
      <div className="panel-body">
        <Content shop={shop} />
      </div>
    </aside>
  )
}
