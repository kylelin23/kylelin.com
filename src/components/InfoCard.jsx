// Side panel with the shop's info. Different content per shop.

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

function Content({ shop }) {
  switch (shop.id) {
    case 'about':
      return (
        <>
          <p>{shop.description}</p>
          <h3>Education</h3>
          <p>
            {shop.education.school} · {shop.education.degree}
            <br />
            <span className="meta">{shop.education.dates}</span>
          </p>
          <h3>Certifications</h3>
          <p>{shop.certifications.join(', ')}</p>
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
          <h3>{item.role}</h3>
          <p className="meta">
            {item.org} · {item.dates}
          </p>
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
        <ul className="contact">
          {shop.links.map((link) => (
            <li key={link.label}>
              <span>{link.label}</span>
              {link.href ? <ExternalLink href={link.href}>{link.text}</ExternalLink> : link.text}
            </li>
          ))}
        </ul>
      )
    default:
      return null
  }
}

export default function InfoCard({ shop, onClose }) {
  return (
    <aside className="panel" style={{ '--accent': shop.color }}>
      <header className="panel-header">
        <h2>{shop.name}</h2>
        <button className="close" onClick={onClose} aria-label="Close">
          ×
        </button>
      </header>
      <div className="panel-body">
        <Content shop={shop} />
      </div>
    </aside>
  )
}
