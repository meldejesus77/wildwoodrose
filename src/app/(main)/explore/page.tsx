import Link from 'next/link';

export const metadata = { title: 'Explore' };

// Explore: tools for thinking and talking together. Add a card here when a new tool is
// added. Static tools live in public/explore/<tool>/index.html; link straight to the
// index.html (a plain <a>, since they aren't Next.js routes).
const tools = [
  {
    href: '/explore/conversation/index.html',
    title: 'Our Map',
    description:
      'A shared map for thinking alone and talking together: Meaning at the center, Learn & Make above, Sustain and Relate below.',
    color: '#574a8c',
  },
];

// The five-element mark: four alchemical triangles around a circle (Ether).
function ElementsMark() {
  const s = { fill: 'none', stroke: '#fff', strokeWidth: 2.2, strokeLinejoin: 'round' as const };
  return (
    <svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true">
      <circle cx="28" cy="28" r="28" fill="#574a8c" />
      <circle cx="28" cy="28" r="5" {...s} />
      <path d="M17 11 L22.2 20 L11.8 20 Z M11.8 16.3 H22.2" {...s} />
      <path d="M39 11 L44.2 20 L33.8 20 Z" {...s} />
      <path d="M17 45 L22.2 36 L11.8 36 Z M11.8 39.7 H22.2" {...s} />
      <path d="M39 45 L44.2 36 L33.8 36 Z" {...s} />
    </svg>
  );
}

export default function ExplorePage() {
  return (
    <main
      style={{
        minHeight: '100vh',
        background: '#fbfaf7',
        color: '#1b1a17',
        fontFamily: 'system-ui, sans-serif',
        padding: '32px 20px 48px',
      }}
    >
      <div style={{ maxWidth: 880, margin: '0 auto' }}>
        <Link href="/dashboard" style={{ color: '#6b6860', fontSize: 14, textDecoration: 'none' }}>
          ‹ Dashboard
        </Link>
        <h1 style={{ fontFamily: 'Georgia, serif', fontSize: 40, fontWeight: 600, margin: '16px 0 6px' }}>
          Explore
        </h1>
        <p style={{ color: '#6b6860', fontSize: 17, margin: 0 }}>Tools for thinking and talking together.</p>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
            gap: 16,
            marginTop: 28,
          }}
        >
          {tools.map((tool) => (
            <a
              key={tool.href}
              href={tool.href}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
                textDecoration: 'none',
                color: 'inherit',
                background: '#fff',
                border: '1px solid #e4e0d8',
                borderTop: `4px solid ${tool.color}`,
                borderRadius: 18,
                padding: 22,
              }}
            >
              <ElementsMark />
              <div>
                <h2 style={{ fontSize: 22, fontWeight: 700, margin: '0 0 6px' }}>{tool.title}</h2>
                <p style={{ fontSize: 15, lineHeight: 1.5, margin: 0, color: '#4a4842' }}>{tool.description}</p>
              </div>
              <span style={{ marginTop: 'auto', color: tool.color, fontWeight: 600, fontSize: 14 }}>Open ›</span>
            </a>
          ))}
          <div
            style={{
              borderRadius: 18,
              border: '2px dashed #e4e0d8',
              color: '#9a978f',
              display: 'grid',
              placeItems: 'center',
              textAlign: 'center',
              fontSize: 15,
              minHeight: 160,
              padding: 22,
            }}
          >
            More tools coming soon
          </div>
        </div>
      </div>
    </main>
  );
}
